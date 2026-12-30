import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";

test("home LCP images are discoverable and prioritized without lazy loading", () => {
  const home = readFileSync("src/components/home/HomeScreen.tsx", "utf8");
  const invitation = readFileSync("src/components/anniversary/Invitation.tsx", "utf8");
  const event = readFileSync("src/components/GlobalEventTheme.tsx", "utf8");

  expect(home).toContain('className="premiere-landscape"');
  expect(home).toContain('loading="eager"\n                fetchPriority="high"');
  expect(invitation).toContain('src={data.image || "/anniversary/castelo.webp"}');
  expect(invitation).toContain('loading="eager"');
  expect(invitation).toContain('fetchPriority="high"');
  expect(invitation).not.toContain('url("${data.image}")');
  expect(event).toContain('className="event-announcement__image"');
  expect(event).toContain('loading="eager"');
  expect(event).not.toContain('className="event-announcement__image"\n            loading="lazy"');
});

test("the large home landscape does not delay its first paint with a fade animation", () => {
  const css = readFileSync("src/components/home/premiere.css", "utf8");
  expect(css).not.toContain(".premiere-landscape img {\n    animation: premiere-pan");
  expect(css).not.toContain("@keyframes premiere-pan");
});
