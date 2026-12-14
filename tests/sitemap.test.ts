import { expect, test } from "bun:test";
import { createRootRoute, createRoute, createRouter } from "@tanstack/react-router";
import { isSitemapRouteIncluded, sitemapStaticPaths, sitemapXML } from "../src/lib/sitemap";

function inventory() {
  const root = createRootRoute({ staticData: { sitemap: false } });
  const home = createRoute({ getParentRoute: () => root, path: "/", staticData: { sitemap: true } });
  const privacy = createRoute({ getParentRoute: () => root, path: "privacidade", staticData: { sitemap: true } });
  const login = createRoute({ getParentRoute: () => root, path: "login", staticData: { sitemap: false } });
  const members = createRoute({ getParentRoute: () => root, id: "_authenticated", staticData: { sitemap: "exclude-subtree" } });
  const catalog = createRoute({ getParentRoute: () => members, path: "explorar", staticData: { sitemap: true } });
  const work = createRoute({ getParentRoute: () => members, path: "obra/$slug", staticData: { sitemap: true } });
  const api = createRoute({ getParentRoute: () => root, path: "api/public/webhook", staticData: { sitemap: false } });
  const tree = root.addChildren([home, privacy, login, api, members.addChildren([catalog, work])]);
  return { router: createRouter({ routeTree: tree }), catalog, work, login };
}

test("somente páginas públicas explicitamente incluídas aparecem no mapa", () => {
  expect(sitemapStaticPaths(inventory().router)).toEqual(["/", "/privacidade"]);
});

test("descendentes não podem reabrir a área privada no mapa", () => {
  const { catalog, work, login } = inventory();
  expect(isSitemapRouteIncluded(catalog)).toBe(false);
  expect(isSitemapRouteIncluded(work)).toBe(false);
  expect(isSitemapRouteIncluded(login)).toBe(false);
});

test("o XML usa o domínio público sem inventar datas e remove duplicatas", () => {
  const xml = sitemapXML("https://eternalreading.lovable.app", [{ path: "/" }, { path: "/" }]);
  expect(xml).toContain("<loc>https://eternalreading.lovable.app/</loc>");
  expect(xml.match(/<url>/g)).toHaveLength(1);
  expect(xml).not.toContain("lastmod");
});

test("o XML rejeita destinos externos e caminhos ambíguos", () => {
  for (const path of ["//other.example", "/../admin", "/?token=private", "/#private", "/\\admin"]) {
    expect(() => sitemapXML("https://eternalreading.lovable.app", [{ path }])).toThrow();
  }
});