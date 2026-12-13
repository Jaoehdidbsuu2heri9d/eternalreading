import type { Page } from "@playwright/test";
import { installCosmeticShopFixture } from "./cosmetic-shop.fixtures";

export const demoWork = {
  id: "53000000-0000-4000-8000-000000000001",
  slug: "regressor",
  title: "O Regressor e a Santa Cega",
  status: "ongoing",
  type: "manhwa",
  cover_url: "/demo/cover-3.jpg",
  banner_url: "/demo/hero.jpg",
  views: 3876,
  author: "Estúdio Aurora",
  artist: "Mina",
  manga_genres: [
    { genres: { name: "Fantasia", id: "f", slug: "fantasia" } },
    { genres: { name: "Aventura", id: "a", slug: "aventura" } },
  ],
  synopsis:
    "Depois de atravessar o último portal, um viajante acorda no dia em que sua jornada começou. Desta vez, uma desconhecida parece se lembrar dele. ".repeat(
      4,
    ),
};
export async function installAwards(
  page: Page,
  options: {
    team?: boolean;
    swap?: boolean;
    missing?: boolean;
    stale?: boolean;
    empty?: boolean;
  } = {},
) {
  await installCosmeticShopFixture(page);
  const leaders = [
    "O Regressor e a Santa Cega",
    "A Torre das Histórias",
    "Crônicas do Portal",
    "A biblioteca da madrugada",
  ].map((title, i) => ({
    title,
    slug: i === 0 ? "regressor" : "demo-" + i,
    work_id: demoWork.id.slice(0, -1) + (i + 1),
    place: i + 1,
    readers: 24 - i * 5,
    staff: 3 - i,
    points: 30 - i * 7,
    cover_url: "/demo/cover-" + (i + 3) + ".jpg",
  }));
  const edition = "2026-12-01";
  const state = { calls: [] as unknown[], voted: false };
  await page.route("**/rest/v1/manga?*", (route) => route.fulfill({ json: [demoWork] }));
  await page.route("**/rest/v1/chapters?*", (route) =>
    route.fulfill({
      json: [4, 3, 2, 1].map((n) => ({
        id: "ch" + n,
        number: n,
        title: ["", "A chegada", "O retorno", "A promessa", "O encontro"][n],
        manga_id: demoWork.id,
        published_at: "2026-12-01T12:00:00Z",
      })),
    }),
  );
  await page.route("**/rest/v1/chapter_reads?*", (route) =>
    route.fulfill({ json: [{ chapter_id: "ch1" }] }),
  );
  await page.route("**/rpc/eternal_awards", (route) => {
    if (options.missing)
      return route.fulfill({ status: 404, json: { code: "PGRST202", message: "missing" } });
    const live = leaders.map((item, index) => {
      const delta = state.voted ? (index === 0 ? 1 : options.swap && index === 1 ? -1 : 0) : 0;
      return {
        ...item,
        readers: item.readers + (options.team ? 0 : delta),
        staff: item.staff + (options.team ? delta : 0),
        points: item.points + delta * (options.team ? 2 : 1),
      };
    });
    const pick = state.voted ? live[0] : options.swap ? live[1] : null;
    return route.fulfill({
      json: {
        edition,
        closes_at: "2027-01-01T03:00:00Z",
        team: !!options.team,
        votes: options.empty ? 0 : live.reduce((sum, item) => sum + item.readers + item.staff, 0),
        work: options.empty ? null : live[0],
        mine: pick ? { ...pick, id: pick.work_id, team: !!options.team } : null,
        leaders: options.empty ? [] : live,
        history: options.empty
          ? []
          : leaders
              .slice(0, 3)
              .filter(
                (r) =>
                  !route.request().postDataJSON().p_work ||
                  r.work_id === route.request().postDataJSON().p_work,
              )
              .map((r) => ({ ...r, edition: "2026-11-01" })),
      },
    });
  });
  await page.route("**/rpc/nominate_eternal_work", (route) => {
    state.calls.push(route.request().postDataJSON());
    if (options.stale)
      return route.fulfill({ status: 400, json: { message: "edition_closed", code: "P0001" } });
    state.voted = true;
    return route.fulfill({ status: 204 });
  });
  return state;
}
