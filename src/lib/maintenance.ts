export const maintenancePath = "/api/public/eternal-maintenance";
export const maintenanceMessage =
  "Estamos transferindo a Eternal para um novo servidor. A leitura e os pagamentos estão pausados. Para preservar posições salvas neste aparelho, mantenha o app instalado e não limpe os dados do navegador.";

export function maintenanceResponse(request: Request, active: boolean) {
  const path = new URL(request.url).pathname;
  const head = request.method === "HEAD";
  if (path === maintenancePath && (head || request.method === "GET")) {
    return new Response(null, {
      status: 204,
      headers: { "cache-control": "no-store", "x-eternal-maintenance": active ? "on" : "off" },
    });
  }
  if (!active) return null;

  const document =
    (request.method === "GET" || head) &&
    !path.startsWith("/api/") &&
    request.headers.get("accept")?.includes("text/html");
  const body = document
    ? `<!doctype html><html lang="pt-BR"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Eternal Reading · Manutenção</title>
<style>
body{margin:0;display:grid;place-items:center;min-height:100svh;color:#faf8ff;background:radial-gradient(ellipse at top,#311957,#0c0915 68%);font:1rem/1.6 system-ui}
main{max-width:29rem;padding:2rem}strong{color:#d3b5ff;letter-spacing:.1em}
h1{font-size:clamp(2rem,6vw,3rem);line-height:1.1}p{color:#ddd4ec}
a{display:inline-block;margin-top:1rem;background:#d3b5ff;color:#190d32;font-weight:bold;text-decoration:none;padding:.85rem 1.4rem;border-radius:1rem}
</style><main><strong>✦ ETERNAL READING</strong><h1>Estamos em manutenção</h1>
<p>${maintenanceMessage}</p><a href="/inicio">Tentar novamente</a></main></html>`
    : JSON.stringify({ error: "maintenance", retryAfter: 60 });
  return new Response(head ? null : body, {
    status: 503,
    headers: {
      "content-type": document ? "text/html; charset=utf-8" : "application/json",
      "cache-control": "no-store",
      "retry-after": "60",
      "x-eternal-maintenance": "on",
    },
  });
}
