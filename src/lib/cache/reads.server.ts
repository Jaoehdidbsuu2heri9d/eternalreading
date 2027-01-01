import { z } from "zod";
import { admissible, decode, encode } from "./codec.server";
import { policy, scopes, type SharedRequest, type Scope } from "./policy";
import { Transport } from "./redis.server";

type Rule = ReturnType<typeof policy>;
type Item = { json: string; until: number };
type Loader = () => Promise<unknown[]>;
type Revision = Record<Scope, string>;
const revisions = z.record(z.enum(scopes), z.string().uuid());
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// One bounded aggregate per validated request kind. Never include a key, slug,
// reader, or response in the report, and never spend a command to sample it.
const counters = () => ({
  hits: 0,
  misses: 0,
  local: 0,
  joined: 0,
  loads: 0,
  bypass: 0,
  errors: 0,
});
type Counters = ReturnType<typeof counters>;

export class SharedReads {
  private readonly aggregates = new Map<SharedRequest["kind"], Counters>();
  private readonly local = new Map<string, Item>();
  private chars = 0;
  private readonly flights = new Map<string, Promise<string>>();
  private readonly seen = new Map<string, number>();
  private versions: Revision | null = null;
  private refresh?: Promise<Revision | null>;
  private nextCheck = 0;
  private generation = 0;
  private readonly started: number;
  private readonly stats = {
    hits: 0,
    misses: 0,
    localHits: 0,
    joined: 0,
    fallbacks: 0,
    loads: 0,
    checks: 0,
    skipped: 0,
    rejected: 0,
  };
  constructor(
    readonly transport: Transport,
    private readonly now = Date.now,
  ) {
    this.started = now();
  }
  status() {
    return {
      ...this.stats,
      ...this.transport.status(),
      byKind: Array.from(this.aggregates, ([kind, counts]) => ({ kind, ...counts })),
      started: this.started,
      sampled: this.now(),
      versionsReady: this.versions !== null,
      entries: this.local.size,
      avoided: this.stats.hits + this.stats.localHits + this.stats.joined,
    };
  }
  forget(group: Scope) {
    this.generation++;
    this.nextCheck = 0;
    delete this.refresh;
    for (const key of this.local.keys()) if (key.startsWith(group + ":")) this.drop(key);
  }
  // One short, demand-driven check for ALL groups per warm instance, no timers.
  async revision(read: () => Promise<unknown>) {
    if (this.nextCheck > this.now()) return this.versions;
    if (!this.refresh) {
      const generation = this.generation;
      this.stats.checks++;
      this.refresh = read()
        .then((value) => {
          const parsed = revisions.safeParse(value);
          return parsed.success && scopes.every((s) => parsed.data[s])
            ? (parsed.data as Revision)
            : null;
        })
        .catch(() => null)
        .then((value) => {
          if (generation !== this.generation) return null;
          this.versions = value;
          this.nextCheck = this.now() + (value ? 10000 : 30000);
          delete this.refresh;
          return value;
        });
    }
    return this.refresh;
  }
  private drop(key: string) {
    this.chars -= this.local.get(key)?.json.length ?? 0;
    this.local.delete(key);
  }
  private remember(key: string, item: Item, seconds: number) {
    this.drop(key);
    while (this.local.size >= 96 || this.chars + item.json.length > 2 * 1024 * 1024) {
      const first = this.local.keys().next().value;
      if (!first) break;
      this.drop(first);
    }
    this.local.set(key, {
      json: item.json,
      until: Math.min(item.until, this.now() + seconds * 1000),
    });
    this.chars += item.json.length;
  }
  private hot(variant: string) {
    const previous = this.seen.get(variant);
    if (this.seen.size >= 256) this.seen.delete(this.seen.keys().next().value!);
    this.seen.set(variant, this.now());
    return previous !== undefined && previous > this.now() - 120000;
  }
  async read(
    request: SharedRequest,
    revision: () => Promise<unknown>,
    load: Loader,
  ): Promise<string | null> {
    const counts = this.aggregates.get(request.kind) ?? counters();
    this.aggregates.set(request.kind, counts);
    if (!this.transport.configured) {
      this.stats.fallbacks++;
      counts.bypass++;
      return null;
    }
    const rule = policy(request, this.now());
    const versions = await this.revision(revision);
    // Missing migration or version check unavailable: use the original RLS query.
    if (!versions) {
      this.stats.fallbacks++;
      counts.bypass++;
      return null;
    }
    // The Home also depends on the presence of at least one readable page.
    const key = [
      rule.group,
      versions[rule.group],
      rule.variant,
      ...(request.kind === "home" ? [versions.readable] : []),
    ].join(":");
    const item = this.local.get(key);
    if (item && item.until > this.now()) {
      this.stats.localHits++;
      counts.local++;
      return item.json;
    }
    if (item) this.drop(key);
    const pending = this.flights.get(key);
    if (pending) {
      const json = await pending;
      this.stats.joined++;
      counts.joined++;
      return json;
    }
    if (this.flights.size >= 64) {
      this.stats.fallbacks++;
      counts.bypass++;
      return null;
    }
    const task = this.fill(key, rule, load, counts).finally(() => this.flights.delete(key));
    this.flights.set(key, task);
    return task;
  }
  private async fill(key: string, rule: Rule, load: Loader, counts: Counters) {
    const remote = this.transport.prefix + ":" + key;
    let lease = false;
    let fallback = false;
    // One-off titles stay local. Do not spend commands on every link a reader opens.
    if (!rule.hotOnly || this.hot(rule.variant)) {
      try {
        for (let attempt = 0; attempt < 3; attempt++) {
          const wire = await this.transport.run((db) => db.get<string>(remote));
          if (wire) {
            const item = await decode(wire, this.now(), rule.ttl);
            if (item) {
              this.stats.hits++;
              counts.hits++;
              this.remember(key, item, rule.local);
              return item.json;
            }
          }
          // Count every completed GET, including contention retries.
          counts.misses++;
          this.stats.misses++;
          if (!attempt) {
            // Short self-expiring lease. No unconditional unlock of another writer's lease.
            lease = !!(await this.transport.run((db) =>
              db.set(remote + ":lease", "1", { ex: 8, nx: true }),
            ));
            if (lease) break;
          }
          if (attempt < 2) await wait(120 * (attempt + 1) + Math.floor(Math.random() * 80));
        }
        if (!lease) fallback = true;
      } catch {
        counts.errors++;
        fallback = true;
      }
    } else this.stats.skipped++;

    if (fallback) this.stats.fallbacks++;
    this.stats.loads++;
    counts.loads++;
    const rows = await load(); // Database errors propagate. Never cache a failure.
    const json = JSON.stringify(rows);
    if (!admissible(json) || (rule.hotOnly && !rows.length)) {
      if (rule.hotOnly) this.seen.delete(rule.variant);
      this.stats.rejected++;
      return json;
    }
    const seconds = Math.ceil(rule.ttl * (0.9 + Math.random() * 0.1));
    const until = this.now() + seconds * 1000;
    this.remember(key, { json, until }, rule.local);
    if (lease) {
      try {
        const wire = await encode(json, until);
        if (wire) await this.transport.run((db) => db.set(remote, wire, { ex: seconds, nx: true }));
        else this.stats.rejected++;
      } catch {
        this.stats.rejected++;
      }
    }
    return json;
  }
}
