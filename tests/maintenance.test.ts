import { expect, test } from "bun:test";
import { maintenancePath, maintenanceResponse } from "../src/lib/maintenance";

function request(path: string, method = "GET") {
  return new Request("https://example.org" + path, { method, headers: { accept: "text/html" } });
}

test("desligado preserva rotas e o sinal não depende do banco", () => {
  for (const active of [false, true]) {
    const res = maintenanceResponse(request(maintenancePath, "HEAD"), active);
    expect(res?.status).toBe(204);
    expect(res?.headers.get("x-eternal-maintenance")).toBe(active ? "on" : "off");
  }
  expect(maintenanceResponse(request("/inicio"), false)).toBeNull();
  expect(maintenanceResponse(request("/api/public/webhook", "POST"), false)).toBeNull();
});

test("ativa protege documentos, APIs, webhooks e funções sem confirmar operações", async () => {
  const res = maintenanceResponse(request("/ler/obra/1"), true)!;
  expect(res.status).toBe(503);
  expect(res.headers.get("cache-control")).toBe("no-store");
  expect(await res.text()).toContain("Estamos em manutenção");
  for (const path of ["/api/public/webhook", "/_serverFn/save", maintenancePath]) {
    const blocked = maintenanceResponse(request(path, "POST"), true)!;
    expect(blocked.status).toBe(503);
    expect(blocked.headers.get("retry-after")).toBe("60");
    expect(await blocked.json()).toEqual({ error: "maintenance", retryAfter: 60 });
  }
});
