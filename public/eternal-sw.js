/* Eternal PWA: deliberately cache ONLY the public offline document.
 * Never cache authenticated HTML, API data, protected media or app bundles.
 * Keeping runtime requests network-only also avoids mixing deployments. */
const CACHE_PREFIX = "eternal-pwa-public-";
const CACHE_NAME = CACHE_PREFIX + "v1";
const OFFLINE_URL = "/pwa/offline.html";

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const response = await fetch(new URL(OFFLINE_URL, self.location.origin), {
      method: "GET", cache: "reload", credentials: "omit", redirect: "error",
    });
    if (!response.ok || !response.headers.get("content-type")?.includes("text/html") ||
        !(await response.clone().text()).includes('id="eternal-offline"')) {
      throw new Error("Invalid public offline document");
    }
    const cache = await caches.open(CACHE_NAME);
    await cache.put(OFFLINE_URL, response);
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
      .map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET" || request.mode !== "navigate") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin ||
      /^\/(api(?:\/|$)|assets(?:\/|$)|__l5e(?:\/|$)|_server(?:\/|$)|auth(?:\/|$))/.test(url.pathname)) return;
  // Only a failed document navigation gets a public, generic offline response.
  // HTTP errors, redirects and all successful responses stay untouched.
  event.respondWith((async () => {
    try { return await fetch(request, { cache: "no-cache" }); }
    catch {
      try {
        const cache = await caches.open(CACHE_NAME);
        const fallback = await cache.match(OFFLINE_URL);
        if (fallback) return fallback;
      } catch { /* Cache Storage may be unavailable. */ }
      return new Response("<!doctype html><html lang=\"pt-BR\"><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><title>Eternal offline</title><h1>Sem conexão</h1><p>Verifique sua internet e tente novamente.</p><a href=\"/inicio\">Tentar novamente</a></html>",
        { status: 503, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
    }
  })());
});

// Only a category crosses the push service. Never expose messages or reader names.
self.addEventListener("push", (event) => {
  const labels = {
    reading: "Novos capítulos no seu Radar", social: "Novidades de amigos e conversas",
    gift: "Recompensas na Eternal", guild: "Convite de guilda", news: "Notícias da Eternal",
    live: "Transmissão da comunidade", collection: "Nova coleção", event: "Novidades de eventos",
    maintenance: "Aviso de manutenção", status: "Atualização de status",
  };
  let category;
  try { category = event.data?.json().category; } catch { /* generic notice */ }
  if (!Object.hasOwn(labels, category)) category = "system";
  event.waitUntil(self.registration.showNotification("Eternal Pulse", {
    body: labels[category] || "Há novidades na sua central.",
    icon: "/favicon.png", tag: "eternal-" + category,
  }));
});
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil((async () => {
    const url = new URL("/pulse", self.location.origin);
    const pages = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    const center = pages.find(client => client.url === url.href);
    if (center) return center.focus();
    return self.clients.openWindow(url.href);
  })());
});
