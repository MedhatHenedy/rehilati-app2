

const CACHE_NAME = "rahilati-pwa-v10";
const CORE_FILES = [
  "./",
  "./index.html",
  "./style.css",
  "./manifest.webmanifest",
  "./icons/icon-192.png",
  "./icons/icon-512.png"
];


// تثبيت النسخة الجديدة
self.addEventListener("install", event => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_NAME);

      for (const file of CORE_FILES) {
        try {
          const response = await fetch(file, {
            cache: "reload"
          });

          if (response.ok) {
            await cache.put(file, response);
          }
        } catch (error) {
          console.log("تعذر تحميل:", file);
        }
      }

      await self.skipWaiting();
    })()
  );
});

// تفعيل النسخة الجديدة وحذف الكاش القديم
self.addEventListener("activate", event => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();

      await Promise.all(
        keys
          .filter(key =>
            key.startsWith("rahilati-pwa-") &&
            key !== CACHE_NAME
          )
          .map(key => caches.delete(key))
      );

      await self.clients.claim();
    })()
  );
});

// تحميل الصفحات والملفات
self.addEventListener("fetch", event => {
  const request = event.request;

  if (request.method !== "GET") return;

  const url = new URL(request.url);

  if (url.origin !== self.location.origin) return;

  // الصفحة الرئيسية: نحاول تحميل أحدث نسخة أولًا
  if (
    request.mode === "navigate" ||
    url.pathname.endsWith("/index.html") ||
    url.pathname.endsWith("/")
  ) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(CACHE_NAME);

        try {
          const response = await fetch(request, {
            cache: "no-store"
          });

          if (response.ok) {
            await cache.put("./index.html", response.clone());
            return response;
          }
        } catch (error) {
          console.log("استخدام النسخة المحفوظة");
        }

        return (
          await cache.match(request) ||
          await cache.match("./index.html") ||
          Response.error()
        );
      })()
    );

    return;
  }

  // باقي الملفات
  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      const saved = await cache.match(request);

      if (saved) return saved;

      try {
        const response = await fetch(request);

        if (response.ok) {
          await cache.put(request, response.clone());
        }

        return response;
      } catch (error) {
        return Response.error();
      }
    })()
  );
});
