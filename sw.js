// Técnico de Botão: service worker (jogo funciona offline e abre rápido).
// ESTRATÉGIA: "rede primeiro, cache de reserva". Online, o jogo sempre carrega a versão mais nova publicada (nenhum número para lembrar de mudar);
// sem internet (ou com internet muito lenta), usa a cópia guardada. Todos os endereços são RELATIVOS, então funciona em qualquer pasta (ex.: GitHub Pages).
// Se você ADICIONAR um arquivo novo ao jogo (ex.: outro .js), coloque o nome dele em ARQUIVOS.
const CACHE = "tb-jogo-v1";                     // arquivos do jogo
const CACHE_FONTES = "tb-fontes-v1";            // fontes do Google (guardadas na primeira visita para funcionar offline)
const LIMITE = 4000;                            // ms de espera pela rede antes de usar a cópia guardada (só quando já existe cópia)
const ARQUIVOS = ["./", "index.html", "style.css", "dados.js", "app.js", "manifest.webmanifest",
    "icons/icon-192.png", "icons/icon-512.png", "icons/icon-maskable-512.png", "icons/apple-touch-icon.png", "icons/favicon-32.png"];

self.addEventListener("install", e => {
    e.waitUntil(caches.open(CACHE).then(c => Promise.all(ARQUIVOS.map(u => fetch(new Request(u, { cache: "reload" })).then(r => { if (!r.ok) throw new Error(u + " " + r.status); return c.put(u, r) })))).then(() => self.skipWaiting()))
});
self.addEventListener("activate", e => {
    e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k != CACHE && k != CACHE_FONTES).map(k => caches.delete(k)))).then(() => self.clients.claim()))
});
// Rede com limite de tempo: se demorar demais, devolve a cópia guardada
const corrida = (req, guardada) => new Promise((ok, falha) => {
    let fim = false; const t = setTimeout(() => { if (!fim) { fim = true; ok(guardada) } }, LIMITE);
    fetch(req, { cache: "no-cache" }).then(r => { if (!fim) { fim = true; clearTimeout(t); ok(r) } }, err => { if (!fim) { fim = true; clearTimeout(t); falha(err) } })
});
self.addEventListener("fetch", e => {
    const req = e.request, url = new URL(req.url);
    if (req.method != "GET") return;
    if (url.origin == self.location.origin) {
        e.respondWith((async () => {
            const guardada = await caches.match(req, { ignoreSearch: true });
            try {
                const r = await (guardada ? corrida(req, guardada) : fetch(req, { cache: "no-cache" }));
                if (r && r.ok && r !== guardada) { const c = await caches.open(CACHE); c.put(url.origin + url.pathname, r.clone()) }          // uma cópia por arquivo (sem parâmetros do endereço)
                return r
            } catch (err) {
                if (guardada) return guardada;
                if (req.mode == "navigate") { const i = await caches.match("index.html") || await caches.match("./"); if (i) return i }
                throw err
            }
        })())
    } else if (/(^|\.)(fonts\.googleapis\.com|fonts\.gstatic\.com)$/.test(url.hostname)) {          // fontes: guarda na 1ª vez e usa sempre (atualiza em segundo plano)
        e.respondWith(caches.open(CACHE_FONTES).then(async c => {
            const g = await c.match(req), rede = fetch(req).then(r => { if (r && (r.ok || r.type == "opaque")) c.put(req, r.clone()); return r }).catch(() => g);
            return g || rede
        }))
    }
});
