import { Redis } from "@upstash/redis/cloudflare";

type Env = Record<string, string | undefined>;
const bounded = (value: string | undefined, fallback: number, min: number, max: number) => {
  const n = Number(value);
  return Number.isInteger(n) && n >= min && n <= max ? n : fallback;
};
export function connect(env: Env) {
  if (/^(0|false|off)$/i.test(env["UPSTASH_CACHE_ENABLED"] ?? "")) return "disabled";
  const url = env["UPSTASH_REDIS_REST_URL"]?.trim();
  const token = env["UPSTASH_REDIS_REST_TOKEN"]?.trim();
  if (!url || !token) return "missing";
  if (!/^https:\/\/[a-z0-9.-]+\.upstash\.io\/?$/i.test(url) || /\s/.test(token)) return "invalid";
  const timeout = bounded(env["UPSTASH_CACHE_TIMEOUT_MS"], 350, 50, 1500);
  return new Redis({
    url,
    token,
    signal: () => AbortSignal.timeout(timeout),
    retry: false,
    enableAutoPipelining: false,
    enableTelemetry: false,
    readYourWrites: false,
    automaticDeserialization: false,
  });
}

export class Transport {
  private readonly redis: ReturnType<typeof connect>;
  private blockedUntil = 0;
  private streak = 0;
  private recovering = false;
  private tickets = 0;
  private month = "";
  private booking?: Promise<void>;
  private reserved = 0;
  private readonly limit: number;
  private state = "unknown";
  private lastMs: number | null = null;
  private lastAt: number | null = null;
  commands = 0;
  failures = 0;
  constructor(
    readonly prefix: string,
    env: Env,
    private readonly now = Date.now,
  ) {
    this.redis = connect(env);
    this.limit = bounded(env["UPSTASH_CACHE_MAX_COMMANDS"], 400000, 32, 450000);
  }
  get configured() {
    return typeof this.redis !== "string";
  }
  status() {
    return {
      state: typeof this.redis === "string" ? this.redis : this.state,
      lastMs: this.lastMs,
      lastAt: this.lastAt,
      blockedUntil: this.blockedUntil,
      commands: this.commands,
      failures: this.failures,
      reserved: this.reserved,
      limit: this.limit,
      month: this.month,
    };
  }
  private async issue<T>(fn: (db: Redis) => Promise<T>) {
    if (typeof this.redis === "string") throw new Error("cache unavailable");
    const start = this.now();
    this.commands++;
    try {
      const result = await fn(this.redis);
      if (this.blockedUntil <= start) {
        this.state = "online";
        this.streak = 0;
        this.blockedUntil = 0;
      }
      return result;
    } catch (error) {
      // Upstash errors may contain the full command. Never forward, log or persist them.
      this.failures++;
      const message = error instanceof Error ? error.message : "";
      const quota = /quota|too many|limit exceeded|rate limit|429|max requests/i.test(message);
      const invalid = /unauthori|forbidden|wrongpass|401|403|invalid token/i.test(message);
      this.state = quota ? "quota" : invalid ? "invalid" : "offline";
      if (++this.streak >= 3 || quota || invalid)
        this.blockedUntil = Math.max(
          this.blockedUntil,
          this.now() + (quota ? 900000 : invalid ? 300000 : 30000),
        );
      throw new Error("cache unavailable");
    } finally {
      this.lastAt = this.now();
      this.lastMs = Math.max(0, this.lastAt - start);
    }
  }
  // Lease small command blocks across workers. The reservation includes its own
  // cost. Unused tickets on a recycled worker are intentionally never refunded.
  private async reserve(month: string) {
    const key = this.prefix + ":budget:" + month;
    const count = Number(await this.issue((db) => db.incrby(key, 32)));
    if (!Number.isSafeInteger(count) || count < 32) throw new Error("cache budget");
    this.reserved = count;
    if (count > this.limit) {
      this.state = "budget";
      const next = new Date(month + "-01T00:00:00Z");
      next.setUTCMonth(next.getUTCMonth() + 1);
      this.blockedUntil = next.getTime();
      throw new Error("cache budget");
    }
    if (count === 32) await this.issue((db) => db.expire(key, 35 * 86400));
    this.tickets = count === 32 ? 30 : 31;
  }
  async run<T>(fn: (db: Redis) => Promise<T>) {
    const now = this.now();
    const month = new Date(now).toISOString().slice(0, 7);
    if (month !== this.month) {
      this.tickets = 0;
      this.month = month;
      this.reserved = 0;
    }
    if (!this.configured || this.blockedUntil > now || this.recovering)
      throw new Error("cache unavailable");
    const probe = this.blockedUntil > 0;
    if (probe) this.recovering = true;
    try {
      while (this.tickets === 0) {
        if (!this.booking)
          this.booking = this.reserve(month).finally(() => {
            delete this.booking;
          });
        await this.booking;
        if (this.blockedUntil > this.now()) throw new Error("cache unavailable");
      }
      this.tickets--;
      return await this.issue(fn);
    } finally {
      if (probe) this.recovering = false;
    }
  }
}
