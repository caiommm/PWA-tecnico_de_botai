/* ============================================================================
   TÉCNICO DE BOTÃO — app.js  (a lógica; os DADOS ficam no dados.js, carregado antes)
   ----------------------------------------------------------------------------
   ÍNDICE (procure pelo número para pular de seção):
   0. Utilitários e variáveis globais (0b: efeitos sonoros)
   1. DADOS: nomes, clubes, craques, jogadores reais, estádios, clássicos  <-- aqui você adiciona conteúdo
   2. JOGADORES: criação, valor, salário, evolução por idade
   3. TIMES e CALENDÁRIO
   4. SAVE / LOAD / backup
   5. SIMULAÇÃO dos lances
   6. TABELA
   7. TELAS: início, novo jogo, hub (menu principal)
   8. FLUXO de rodadas: avançar, simular várias, fim de temporada, demissão
   9. PRANCHETA, PARTIDA, CONVERSA DE VESTIÁRIO, IMPRENSA
   10. MERCADO, JANELA, CONTRATOS, nova temporada
   11. Textos de narração e notícias
   12. Início do jogo
   ========================================================================== */

/* ===== 0. UTILITÁRIOS E VARIÁVEIS GLOBAIS ================================= */
const $ = s => document.querySelector(s);                                   // atalho: pega 1 elemento da página
const R = n => Math.floor(Math.random() * n);                               // inteiro aleatório de 0 a n-1
const pk = a => a[R(a.length)];                                             // sorteia 1 item de uma lista
const cl = v => Math.round(Math.max(0, Math.min(100, v)));                  // limita um valor entre 0 e 100
const cln = s => String(s == null ? "" : s).replace(/[<>&"'`]/g, "");       // limpa texto (segurança contra HTML malicioso)
const sg = v => (v > 0 ? "+" : "") + v;
// Se o dados.js não foi carregado (ou está na ordem errada no index.html), avisa em vez de quebrar em silêncio
if (typeof NAC === "undefined" || typeof PQ === "undefined") { document.getElementById("app").innerHTML = "<h2>Erro</h2><p>O arquivo <b>dados.js</b> não foi carregado. No index.html ele precisa vir ANTES do app.js: &lt;script src=\"dados.js\"&gt;&lt;/script&gt;.</p>"; throw new Error("dados.js ausente") }                                     // mostra sinal: +3, 0, -2
// G = estado do jogo | NM = nome do técnico | DD = década | DF = dificuldade (0,1,2) | SV = 1 se o save funcionou | MD = competição ("est" ou "nac")
let G = null, NM = "", DD = 1950, DF = 1, SV = 1, MD = "est";

// CSS extra criado pelo código (assim você não precisa mexer no arquivo .css)
// (o CSS agora fica em style.css e o ajuste de celular em index.html)
/* ===== 0b. SOM: efeitos sonoros gerados pelo navegador (não precisa de arquivos) ===== */
// Uso: SFX.play("gol") | SFX.crowd(1) liga a torcida de fundo, SFX.crowd(0) desliga | SFX.toggle() liga/desliga o som (fica salvo no navegador)
// Para criar um som novo: acrescente uma linha em S abaixo, usando tone() (nota) ou noise() (ruído, tipo torcida/chute).
const SFX = (() => {
    const VOL = 1.8;                                                         // VOLUME GERAL (1 = normal, 2 = bem alto). Edite aqui!
    let ac = null, bus = null, amb = null, nbf = null, on = true;           // ac = motor de áudio | bus = volume geral | amb = torcida de fundo | on = som ligado?
    try { on = localStorage.getItem("tbsom") != "0" } catch (e) { }
    const get = () => {                                                      // cria o motor de áudio só quando precisa (exige um clique do jogador)
        if (!on) return null;
        try {
            if (!ac) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; ac = new C(); bus = ac.createGain(); bus.gain.value = VOL; const cp = ac.createDynamicsCompressor(); bus.connect(cp); cp.connect(ac.destination) } // o compressor evita estourar o som
            if (ac.state == "suspended") ac.resume();
            return ac
        } catch (e) { return null }
    };
    const nbuf = c => nbf || (nbf = (() => { const b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b })()); // 2 segundos de ruído branco
    // Nota: de f0 a f1 Hz, d segundos, volume vol, tipo de onda, atraso at
    const tone = (f0, f1, d, vol, type, at = 0) => {
        const c = get(); if (!c) return; const t = c.currentTime + at, o = c.createOscillator(), g = c.createGain();
        o.type = type || "sine"; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + d);
        g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + d);
        o.connect(g); g.connect(bus); o.start(t); o.stop(t + d + .05)
    };
    // Ruído filtrado: faixa de f0 a f1 Hz (q = estreiteza). Serve para torcida, chute, defesa.
    const noise = (f0, f1, d, vol, at = 0, q = 1) => {
        const c = get(); if (!c) return; const t = c.currentTime + at, s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain();
        s.buffer = nbuf(c); fl.type = "bandpass"; fl.Q.value = q; fl.frequency.setValueAtTime(f0, t); fl.frequency.exponentialRampToValueAtTime(f1, t + d);
        g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + d * .25); g.gain.exponentialRampToValueAtTime(.0001, t + d);
        s.connect(fl); fl.connect(g); g.connect(bus); s.start(t); s.stop(t + d + .05)
    };
    // Lista de sons do jogo
    const S = {
        apito: () => { tone(2800, 2900, .35, .22, "triangle"); tone(3200, 3300, .35, .1, "triangle") },       // início de jogo/tempo
        fim: () => [0, .45, .9].forEach(a => tone(2800, 2900, .35, .22, "triangle", a)),                       // fim de jogo: 3 apitos
        falta: () => tone(2800, 2850, .2, .2, "triangle"),                                                    // falta: apito curto
        gol: () => { noise(500, 1400, 1.8, .9, 0, .7); noise(900, 2200, 1.2, .5, .1, .5); tone(520, 780, .6, .12, "sawtooth", .05) }, // gol: torcida explode
        defesa: () => { noise(300, 120, .25, .6); tone(180, 90, .2, .4) },                                    // pancada na luva
        trave: () => { tone(1100, 700, .5, .35, "triangle"); noise(2000, 800, .15, .3) },                      // "tlim" no poste
        chute: () => { noise(1500, 400, .12, .45, 0, 1.5); tone(160, 80, .12, .35) },                         // bola chutada
        fora: () => noise(600, 250, .7, .4, 0, .5),                                                           // "ohhh" da torcida
        passe: () => noise(2500, 1800, .05, .12, 0, 2),                                                       // toque na bola
        festa: () => { [523, 659, 784, 1047].forEach((f, i) => tone(f, f, .22, .2, "square", i * .13)); tone(1047, 1047, .9, .2, "square", .55); noise(500, 1400, 1.8, .9, .3, .7) }   // título: fanfarra e torcida
    };
    // Torcida de fundo (ruído grave contínuo) + chuva (ruído agudo). rn: 0 sem chuva, 1 garoa, 2 chuva forte
    const crowd = (f, rn) => {
        if (!f) { if (amb) { amb.forEach(x => { try { x.stop() } catch (e) { } }); amb = null } return }
        if (amb) return; const c = get(); if (!c) return;
        const mkl = (type, hz, vol) => { const x = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain(); x.buffer = nbuf(c); x.loop = true; fl.type = type; fl.frequency.value = hz; g.gain.value = vol; x.connect(fl); fl.connect(g); g.connect(bus); x.start(); return x };
        amb = [mkl("lowpass", 420, .12)];                                    // .12 = volume da torcida
        if (rn) amb.push(mkl("highpass", 2500, rn == 2 ? .1 : .05))          // chuva: garoa baixinha, forte mais alta
    };
    return {
        play: n => { try { S[n] && S[n]() } catch (e) { } },
        crowd: (f, r) => { try { crowd(f, r) } catch (e) { } },
        toggle: () => { on = !on; try { localStorage.setItem("tbsom", on ? "1" : "0") } catch (e) { } if (!on) { try { crowd(0) } catch (e) { } } return on },
        on: () => on
    }
})();

/* ===== 1. DADOS (ADICIONE CLUBES, JOGADORES, ESTÁDIOS AQUI) =============== */














// Qual lista de clubes está valendo (depende da competição e, no Brasileirão, da divisão: "A" ou "B")
const LG = d => MD == "nac" ? ((d || (G && G.div) || "A") == "B" ? NAB : NAC) : CLUBS;
// Nome bonito da competição (Brasileirão só existe a partir de 1971; antes disso é a Taça Brasil)
const compName = () => MD == "nac" ? (((G && G.yr) || DD) < 1971 ? "Taça Brasil" : "Campeonato Brasileiro") + (G && G.div == "B" ? " · Série B" : "") : "Campeonato Carioca";













// Verifica se a partida entre os times de índices h e a é clássico
const nat_ = t => t.nat || "BRA";
const isCl = (h, a) => (nat_(G.T[h]) != nat_(G.T[a]) && (h == G.me || a == G.me)) || CL.some(p => p.slice().sort().join() == [G.T[h].n, G.T[a].n].sort().join()) || !!(G.rvn && (h == G.me || a == G.me) && (G.T[h].n == G.rvn || G.T[a].n == G.rvn));   // clássico de verdade OU rival que provocou você





/* ===== 2. JOGADORES: criação, valor, salário, idade ======================= */


const pj = p => PEL[p.pe] || "";
const np = (n, k, q, r, ag) => ({ n, k, q, r: Math.max(40, Math.min(99, r)), e: 100, y: 0, inj: 0, ag: ag || 18 + R(18), mo: 70, ct: 1 + R(3), pe: PERS[n] || (Math.random() < .12 ? pk(["mid", "ind", "lid", "pq"]) : "") });
// Garoto da base (usado quando alguém se aposenta ou o elenco fica curto)
const youth = q => { const k = pk(NK); return np(pk(FN) + " " + k, k, q, 52 + R(14), 17 + R(3)) };
// Completa dados que saves antigos não tinham (idade, moral, contrato)
const fp = p => { if (p.ag == null) p.ag = 22 + R(10); if (p.mo == null) p.mo = 70; if (p.ct == null) p.ct = 1 + R(3); if (typeof p.r != "number") p.r = 60; return p };
// Inflação: os valores sobem com o passar dos anos
const infl = () => 1 + ((G.yr || 1950) - 1950) * .15;
// Valor de mercado: cresce com a força, cai com a idade
const val = p => Math.round((p.r - 50) ** 2 * 1500 * infl() * (p.ag >= 33 ? .5 : p.ag >= 30 ? .75 : p.ag <= 22 ? 1.25 : 1) * ({ mid: 1.3, ind: .85, lid: 1.1, pq: 1.05 }[p.pe] || 1) / 1000) * 1000;   // personalidade valoriza ou desvaloriza
// Salário por rodada (≈0,4% do valor)
const wg = p => p.sw ? p.sw : Math.max(1000, Math.round(val(p) * .004 / 500) * 500);                  // p.sw = salário negociado (se não houver, vem do valor do jogador)
// Folha salarial do seu clube por rodada
const wages = () => G.T[G.me].p.reduce((a, p) => a + wg(p), 0);
// Moeda de cada época
const cur = () => { const y = G && G.yr || 1950; return y >= 1994 ? "R$" : y >= 1993 ? "CR$" : y >= 1990 ? "Cr$" : y >= 1989 ? "NCz$" : y >= 1986 ? "Cz$" : y >= 1967 && y < 1970 ? "NCr$" : "Cr$" };   // moeda de cada época (Real a partir de 1994)
const fmt = n => cur() + " " + Math.round(n).toLocaleString("pt-BR"); // formata dinheiro
// Carinha de moral para mostrar na prancheta
const mj = p => p.mo >= 70 ? "😀" : p.mo >= 40 ? "😐" : "😠";
// Evolução anual: jovens crescem, veteranos caem; moral alta ajuda, baixa atrapalha
function evo(p, b = 0) {                                                       // b = chance extra de evoluir (centro de treinamento)
    p.ag++;
    let d = p.ag <= 22 ? R(6) : p.ag <= 28 ? R(4) - 1 : p.ag <= 31 ? R(4) - 2 : -(1 + R(4));
    if (p.pk && p.ag <= 24) d = 3 + R(4);                                       // JOIA: cresce rápido até os 24 anos, até o seu potencial (p.pk)
    if (p.mo >= 75) d++; else if (p.mo < 35) d--;
    if (b && Math.random() < b) d++;
    p.r = Math.max(40, Math.min(p.pk ? Math.max(p.pk, p.r) : 99, p.r + d))
}
// Aposentadoria: chance cresce a partir dos 35 anos
const retire = p => p.ag >= 35 && Math.random() < (p.ag - 33) * .2;
// Se o craque saiu/aposentou, o melhor jogador do clube vira o novo craque
function fixStar(t) { if (!t.p.some(p => p.n == t.s)) t.s = t.p.reduce((a, b) => b.r > a.r ? b : a).n }
// Apelido padrão de um craque (nome curto na prancheta). Exceções ficam neste mapa.
function nk(n) { return ({ "Roberto Dinamite": "Dinamite", "Paulo César Caju": "Caju", "Carlos Alberto Torres": "Carlos Alberto", "Jair da Rosa Pinto": "Jair" })[n] || n.split(" ")[0] }

/* ===== 3. TIMES e CALENDÁRIO ============================================== */
// Cria todos os times da competição atual, com 16 jogadores cada
function mk(list = LG()) {
    return list.map(([n, c, g, b0, nat]) => {
        const b = G && G.T && G.T[G.me] && G.T[G.me].n == n && G.cp ? Math.round(G.cp) : b0;   // o seu clube mantém o poder conquistado ao virar a década
        const st = (STARS[DD] || {})[n];                   // craque real deste clube nesta década (se existir)
        const u = new Set();                               // apelidos já usados no clube (evita repetidos)
        let s = "", si = 9, sk = "";                       // s=nome do craque, si=vaga dele, sk=apelido
        if (st) { s = st[0]; si = st[1]; sk = nk(s); u.add(sk) }
        const p = [];
        for (let i = 0; i < 16; i++) {
            if (i == si) {                                 // vaga do craque
                if (!s) { sk = pk(NK); s = pk(FN) + " " + sk; u.add(sk) } // sem craque real: cria um fictício
                p.push(np(s, sk, PS[i], b + 18, 24 + R(8))); continue
            }
            let k, f; do { f = pk(FN); k = pk(NK) } while (u.has(k)); u.add(k);   // jogador comum
            p.push(np(f + " " + k, k, PS[i], b + R(13) - 6 - (i > 10 ? 5 : 0)));  // reservas são mais fracos
        }
        const tm = { n, c, g, s, p, nat, str: p.slice(0, 11).reduce((a, x) => a + x.r, 0) / 11 }; tm.co = mkCoach(); tm.ti = aiTi(tm); return tm
    })
}
// Gera as rodadas de pontos corridos (ida e volta). Número ímpar de times ganha uma "folga" (-1).
function rr(ids) {
    let a = ids.length % 2 ? [...ids, -1] : [...ids], n = a.length, Rs = [];
    for (let r = 0; r < n - 1; r++) {
        let m = [];
        for (let i = 0; i < n / 2; i++) { let x = a[i], y = a[n - 1 - i]; if (x >= 0 && y >= 0) m.push(r % 2 ? [y, x] : [x, y]) }
        Rs.push(m); a.splice(1, 0, a.pop())
    }
    return Rs.concat(Rs.map(m => m.map(([x, y]) => [y, x])))   // returno = mando invertido
}
// SÉRIE B: simula uma divisão inteira de forma rápida (sem lances) e devolve os índices em ordem de classificação
function lite(Ts) {
    const pois = l => { const L = Math.exp(-l); let k = 0, p = 1; do { k++; p *= Math.random() } while (p > L); return k - 1 }; // sorteia gols (Poisson)
    const st = Ts.map(t => S(t)), pt = Ts.map(() => 0), sg_ = Ts.map(() => 0);
    for (let h = 0; h < Ts.length; h++) for (let a = 0; a < Ts.length; a++) if (h != a) {
        const gh = pois(1.35 * Math.exp((st[h] + 3 - st[a]) / 25)), ga = pois(1.05 * Math.exp((st[a] - st[h] - 3) / 25));
        sg_[h] += gh - ga; sg_[a] += ga - gh; if (gh > ga) pt[h] += 3; else if (gh < ga) pt[a] += 3; else { pt[h]++; pt[a]++ }
    }
    return Ts.map((t, i) => i).sort((x, y) => pt[y] - pt[x] || sg_[y] - sg_[x])
}
// Aplica subidas e descidas (guardadas em G.res no fim da temporada) e reorganiza as divisões
function applyDiv() {
    if (!G.res) return;
    const me = G.T[G.me].n, pool = G.T.concat(G.O), f = n => pool.find(t => t.n == n);
    const A = G.res.A.map(f), B = G.res.B.map(f);
    G.div = A.some(t => t.n == me) ? "A" : "B";
    G.T = G.div == "A" ? A : B; G.O = G.div == "A" ? B : A;
    G.me = G.T.findIndex(t => t.n == me); G.res = null
}
// Nova década: recria os 40 clubes mantendo quem está em cada divisão e o seu clube
function newEra() {
    const me = G.T[G.me].n, inA = (G.div == "B" ? G.O : G.T).map(t => t.n), all = mk(NAC).concat(mk(NAB));
    const A = all.filter(t => inA.includes(t.n)), B = all.filter(t => !inA.includes(t.n));
    G.T = G.div == "B" ? B : A; G.O = G.div == "B" ? A : B; G.me = G.T.findIndex(t => t.n == me);
    G.I = mk(INT)                                                                // clubes internacionais também ganham elencos novos
}
// Calendário da temporada: Brasileirão = 38 rodadas; Carioca = 2 grupos de 5, 10 rodadas
const fixt = () => MD == "nac" ? rr([...Array(20).keys()])
    : rr([0, 1, 2, 3, 4]).map((m, i) => m.map(([x, y]) => [x, y]).concat(rr([5, 6, 7, 8, 9])[i]));
// JANELA DE TRANSFERÊNCIAS: aberta nos primeiros 10% das rodadas e em duas rodadas na metade da temporada
const jw = r => { const n = G.F.length; return r < Math.ceil(n * .1) || (r >= Math.floor(n / 2) - 1 && r < Math.floor(n / 2) + 1) };
const janela = () => G.st == "liga" && jw(G.r);
const nextWin = () => { for (let x = G.r + 1; x < G.F.length; x++) if (jw(x)) return x + 1; return 0 }; // rodada em que a próxima janela abre

/* ===== 4. SAVE / LOAD / BACKUP ============================================ */
// ===== SEGURANÇA: versão do save, backups automáticos, restauração e tela de erro =====
const SAVE_V = 3;                                                               // versão do formato do save (aumente ao mudar a estrutura; o san() atualiza saves antigos)
const rawSave = k => { try { return localStorage.getItem(k) } catch (e) { return null } };
// Grava no navegador. Antes de gravar, guarda a cópia anterior em "tb2b" (backup de um passo atrás). "tb2s" é o início da temporada (veja newSeason).
function save() {
    try { const prev = localStorage.getItem("tb2"); if (prev) localStorage.setItem("tb2b", prev) } catch (e) { }
    try { G.v = SAVE_V; localStorage.setItem("tb2", JSON.stringify(G)); SV = 1 } catch (e) { SV = 0 }
}
// Baixa um texto como arquivo (usado nos backups)
function baixar(txt, nome) { try { const b = new Blob([txt], { type: "application/json" }), a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = nome; document.body.appendChild(a); a.click(); a.remove() } catch (e) { } }
// Tela de restauração: cópias automáticas do save
function recover() {
    const lst = [["tb2b", "Estado anterior (um passo atrás)"], ["tb2s", "Início da temporada atual"]].map(([k, n]) => { let z = null; try { z = san(JSON.parse(rawSave(k))) } catch (e) { } return { k, n, z } });
    put("mas", `<h2>Restaurar save</h2><div class="card"><p>O jogo guarda cópias automáticas do seu save. Escolha uma para restaurar:</p>${lst.map((x, i) => `<button class="w my4" data-r="${i}"${x.z ? "" : " disabled"}>${x.n}${x.z ? " · " + x.z.T[x.z.me].n + ", " + x.z.yr + ", rodada " + x.z.r : " · indisponível"}</button>`).join("")}<button class="w my4" id="rd1">Baixar o save atual (mesmo com problema)</button></div><button class="w" id="rb">Voltar</button>`);
    document.querySelectorAll("[data-r]").forEach(b => b.onclick = () => { const x = lst[+b.dataset.r]; if (!x || !x.z) return; G = x.z; hub() });
    $("#rd1").onclick = () => baixar(rawSave("tb2") || JSON.stringify(G || {}), "tecnico-de-botao-save-atual.json");
    $("#rb").onclick = () => G ? ir(G.nav) : start()
}
// Tela de erro amigável: aparece por cima do jogo se algo quebrar, com backup, relatório e opção de continuar
function crash(msg, stack) {
    if (document.getElementById("crash")) return;
    const esc = t => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;"), rep = "Técnico de Botão " + ver() + " · erro: " + msg + "\n" + stack + "\nano " + (G && G.yr) + " rodada " + (G && G.r) + " estado " + (G && G.st);
    const d = document.createElement("div"); d.id = "crash"; d.className = "crash";
    d.innerHTML = `<div class="card"><h2>Ops! Algo deu errado</h2><p>O jogo encontrou um erro inesperado. O último save automático (feito a cada volta ao menu principal) está guardado. Baixe um backup por segurança e tente continuar ou recarregar.</p><button class="g w" id="cr1">Baixar backup do save</button><button class="w mt8" id="cr2">Copiar relatório do erro</button><button class="w mt8" id="cr3">Tentar continuar</button><button class="w mt8" id="cr4">Recarregar o jogo</button><details class="mt8"><summary>Detalhes técnicos</summary><pre>${esc(rep)}</pre></details></div>`;
    document.body.appendChild(d);
    d.querySelector("#cr1").onclick = () => baixar(rawSave("tb2") || JSON.stringify(G || {}), "tecnico-de-botao-backup.json");
    d.querySelector("#cr2").onclick = () => { try { navigator.clipboard.writeText(rep) } catch (e) { prompt("Copie o relatório:", rep) } };
    d.querySelector("#cr3").onclick = () => d.remove();
    d.querySelector("#cr4").onclick = () => location.reload()
}
if (typeof window !== "undefined" && window.addEventListener) {
    window.addEventListener("error", e => { if (e.filename && !/(app|dados)\.js/.test(e.filename)) return; crash(e.message, (e.error && e.error.stack) || (e.filename + ":" + e.lineno)) });   // ignora erros de extensões do navegador
    window.addEventListener("unhandledrejection", e => crash(String(e.reason), ""))
} // grava no navegador
function load() { try { return san(JSON.parse(localStorage.getItem("tb2"))) } catch (e) { return null } } // lê do navegador
// Valida e limpa um save (também serve para backups colados). Saves antigos são atualizados aqui.
function san(o) {
    if (!o || !Array.isArray(o.T) || !o.b || !Array.isArray(o.F) || !["liga", "semi", "final", "fim"].includes(o.st)) return null;
    o.coach = cln(o.coach).slice(0, 24); o.msg = cln(o.msg); o.bpw = cln(o.bpw);
    o.nw = null; o.nk = 0; o.of = null; o.tb = 0;
    o.mode = o.mode == "nac" ? "nac" : "est";                      // saves antigos = Carioca
    o.tab = o.tab == "B" ? "B" : "A";
    if (o.fm && !FM[o.fm]) o.fm = "4-3-3";
    const a = {}; Object.entries(o.art || {}).forEach(([k, v]) => a[cln(k)] = +v || 0); o.art = a;
    const fix = p => {
        p.n = cln(p.n); p.k = cln(p.k); if (!"GDMA".includes(p.q)) p.q = "M"; if (!["mid", "ind", "lid", "pq"].includes(p.pe)) p.pe = ""; fp(p);
        const ks = p.q == "G" ? ATK.gk : ATK.out, lim = (v, m) => Math.max(0, Math.min(m, +v || 0));                                  // treino: pontos conquistados (xa), progresso parcial (tx) e foco individual (tf)
        const xa = {}, tx = {}; ks.forEach(k => { if (p.xa && lim(p.xa[k], 40) >= 1) xa[k] = Math.floor(lim(p.xa[k], 40)); if (p.tx && lim(p.tx[k], 1.5) > 0) tx[k] = Math.round(lim(p.tx[k], 1.5) * 100) / 100 });
        if (p.sw != null) { p.sw = Math.max(0, Math.min(1e9, Math.round(+p.sw || 0))); if (!p.sw) delete p.sw } if (p.ln && typeof p.ln == "object") p.ln = { de: cln(p.ln.de), para: cln(p.ln.para), ate: +p.ln.ate || 0 }; else delete p.ln;
        ["jg", "bn", "lm", "cv2"].forEach(k => { if (p[k] != null) { p[k] = Math.max(0, Math.min(1e6, Math.floor(+p[k] || 0))); if (!p[k]) delete p[k] } });
        if (p.cl != null) p.cl = Math.max(0, Math.min(3, Math.floor(+p.cl) || 0)); if (p.tl) p.tl = true; else delete p.tl;
        if (p.pm && typeof p.pm == "object") p.pm = { ate: +p.pm.ate || 0, n: Math.min(10, +p.pm.n || 4), c: Math.min(99, +p.pm.c || 0) }; else delete p.pm;
        if (p.rq && typeof p.rq == "object") p.rq = Object.fromEntries(Object.entries(p.rq).slice(0, 6).map(([k, v]) => [cln(k).slice(0, 6), +v || 0])); else delete p.rq;
        if (Object.keys(xa).length) p.xa = xa; else delete p.xa; if (Object.keys(tx).length) p.tx = tx; else delete p.tx; if (!ks.includes(p.tf)) delete p.tf
    };
    const cti = x => x && typeof x == "object" ? { pr: Math.max(0, Math.min(2, Math.round(+x.pr) || 0)), es: Math.max(0, Math.min(4, Math.round(+x.es) || 0)), mc: Math.max(0, Math.min(1, Math.round(+x.mc) || 0)) } : null;
    o.ti = cti(o.ti) || { pr: 1, es: 1, mc: 0 };
    const ft = t => { t.ti = cti(t.ti); if (t.co && typeof t.co == "object") t.co = { n: cln(t.co.n), s: cln(t.co.s), ap: cln(t.co.ap), pf: PERF[t.co.pf] ? t.co.pf : "estrategista", full: cln(t.co.full), pr: Math.max(0, Math.min(100, +t.co.pr || 30)) }; else t.co = null; t.n = cln(t.n); t.s = cln(t.s); if (!/^#[0-9a-f]{3,6}$/i.test(t.c)) t.c = "#555"; t.p.forEach(fix) };
    o.T.forEach(ft); o.O = Array.isArray(o.O) ? o.O : null; if (o.O) o.O.forEach(ft);          // times da outra divisão
    o.div = o.div == "B" ? "B" : "A";
    o.hist = Array.isArray(o.hist) ? o.hist.slice(-60).map(h => ({ yr: +h.yr || 0, club: cln(h.club), comp: cln(h.comp), res: cln(h.res), t: h.t ? 1 : 0 })) : [];   // histórico de temporadas
    o.rep = Math.max(0, Math.min(100, +o.rep || 20));
    if (Array.isArray(o.I)) o.I.forEach(ft); else o.I = null;                                          // clubes internacionais
    const dc = v => typeof v == "string" ? cln(v) : Array.isArray(v) ? v.map(dc) : v && typeof v == "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [cln(k), dc(x)])) : v;   // limpa textos de qualquer estrutura
    o.cmp = o.mode == "nac" && o.cmp && typeof o.cmp == "object" ? dc(o.cmp) : null; o.chm = Array.isArray(o.chm) ? dc(o.chm).slice(-40) : []; o.h2h = o.h2h && typeof o.h2h == "object" ? dc(o.h2h) : {};
    o.ch = o.ch && typeof o.ch == "object" ? dc(o.ch) : null; o.lq = Array.isArray(o.lq) ? o.lq.map(cln).slice(0, 4) : null; o.wch = Array.isArray(o.wch) ? dc(o.wch).slice(-14) : []; o.wcy = +o.wcy || 0; o.form = Array.isArray(o.form) ? o.form.map(x => +x || 0).slice(-5) : []; o.pc = null; o.rx = Array.isArray(o.rx) ? dc(o.rx).slice(-8) : []; const hx = x => /^#[0-9a-f]{6}$/i.test(x) ? x : null, sce = x => x && typeof x == "object" ? { k: cln(x.k), w: cln(x.w), u: cln(x.u), h: cln(x.h), s: cln(x.s), n: cln(x.n), c: hx(x.c) || "#2E7D32", sh: hx(x.sh) || undefined } : null; o.cq = Array.isArray(o.cq) ? o.cq.map(sce).filter(Boolean).slice(-4) : []; o.jn = Array.isArray(o.jn) ? o.jn.slice(-160).map(x => x && typeof x == "object" ? Object.assign({ y: +x.y || 0, k: cln(x.k) || "n", h: cln(x.h), v: +x.v || 0 }, sce(x.cel) ? { cel: sce(x.cel) } : {}) : null).filter(Boolean) : []; o.pzs = +o.pzs || 0; o.cx = Array.isArray(o.cx) ? o.cx.slice(-100).map(m => m && typeof m == "object" ? { id: +m.id || 0, y: +m.y || 0, r: +m.r || 0, tipo: CXT[m.tipo] ? m.tipo : "aux", ass: cln(m.ass), txt: cln(m.txt), lida: !!m.lida, acao: m.acao == "treino" || m.acao == "mercado" || m.acao == "conversa" || m.acao == "contrato" || NAVT.some(x => x[0] == m.acao) ? m.acao : null, rot: cln(m.rot), ext: cln(m.ext).slice(0, 80), imp: m.imp ? 1 : 0 } : null).filter(Boolean) : [];
    o.cxn = Math.max(+o.cxn || 0, ...o.cx.map(m => m.id)); o.cxk = o.cxk && typeof o.cxk == "object" ? Object.fromEntries(Object.entries(o.cxk).slice(-160).map(([k, v]) => [cln(k).slice(0, 60), +v || 0])) : {};
    o.ijn = Array.isArray(o.ijn) ? o.ijn.map(cln).slice(0, 30) : []; o.sus = Array.isArray(o.sus) ? o.sus.map(cln).slice(0, 30) : []; o.cxf = CXF.some(x => x[0] == o.cxf) ? o.cxf : "todas"; o.cxo = +o.cxo || 0; o.cxy = +o.cxy || 0; o.jwp = o.jwp == null ? null : !!o.jwp;
    o.tr = o.tr && TFO[o.tr.f] && TINT[o.tr.i] ? { f: o.tr.f, i: +o.tr.i } : { f: "eq", i: 1 }; o.trr = Array.isArray(o.trr) ? o.trr.map(cln).slice(0, 20) : []; o.trs = o.trs && typeof o.trs == "object" ? Object.fromEntries(Object.entries(o.trs).slice(0, 40).map(([k, v]) => [cln(k), Math.min(99, +v || 0)])) : {}; o.trw = {}; o.elo = cln(o.elo);
    const ok1 = (v, l) => l.some(x => x[0] == v), mf0 = o.mf && typeof o.mf == "object" ? o.mf : {};
    o.mt = ["bus", "des", "pro", "ven", "olh", "his"].includes(o.mt) ? o.mt : "bus"; o.mpv = cln(o.mpv).slice(0, 80); o.ng = null;
    o.mf = { q: ok1(mf0.q, MFQ) ? mf0.q : "*", i: ok1(mf0.i, MFI) ? mf0.i : "*", p: ok1(mf0.p, MFP) ? mf0.p : "*", o: ok1(mf0.o, MFO) ? mf0.o : "*", s: ok1(mf0.s, MFS) ? mf0.s : "r" };
    o.wl = Array.isArray(o.wl) ? o.wl.map(x => cln(x).slice(0, 80)).slice(-30) : []; o.pro = +o.pro || 0;
    o.pr = Array.isArray(o.pr) ? o.pr.filter(x => x && typeof x == "object").map(x => ({ id: +x.id || 0, c: cln(x.c), n: cln(x.n), tipo: x.tipo == "emp" ? "emp" : "compra", v: Math.max(0, Math.min(1e10, +x.v || 0)), ate: +x.ate || 0 })).slice(0, 5) : [];
    o.kn = o.kn && typeof o.kn == "object" ? Object.fromEntries(Object.entries(o.kn).slice(-120).map(([k, v]) => [cln(k).slice(0, 80), +v == 2 ? 2 : 1])) : {};
    o.sq = Array.isArray(o.sq) ? o.sq.filter(x => x && typeof x == "object").map(x => ({ key: cln(x.key).slice(0, 80), ate: +x.ate || 0 })).slice(0, 10) : [];
    o.ol = { n: o.ol && SCT[+o.ol.n] ? +o.ol.n : 0 }; const sf0 = o.scf && typeof o.scf == "object" ? o.scf : {}; o.scf = { q: ok1(sf0.q, MFQ) ? sf0.q : "*", t: ok1(sf0.t, SCTP) ? sf0.t : "*" }; o.olt = +o.olt || 0;
    o.ht = Array.isArray(o.ht) ? o.ht.filter(x => x && typeof x == "object").map(x => ({ y: +x.y || 0, r: +x.r || 0, tipo: cln(x.tipo).slice(0, 10), n: cln(x.n), c: cln(x.c), v: Math.max(0, +x.v || 0) })).slice(-40) : [];
    o.nc = o.nc && typeof o.nc == "object" ? Object.fromEntries(Object.entries(o.nc).slice(-40).map(([k, v]) => [cln(k).slice(0, 40), +v || 0])) : {};
    o.pd = Array.isArray(o.pd) ? o.pd.filter(x => x && typeof x == "object").map(x => ({ id: +x.id || 0, k: cln(x.k), tipo: ["min", "sai", "ren"].includes(x.tipo) ? x.tipo : "min", ate: +x.ate || 0 })).slice(0, 4) : [];
    o.pcn = Array.isArray(o.pcn) ? o.pcn.filter(x => x && typeof x == "object").map(x => ({ key: cln(x.key).slice(0, 80), n: cln(x.n), de: cln(x.de), sal: Math.max(0, Math.min(1e9, +x.sal || 0)), anos: Math.max(1, Math.min(5, Math.floor(+x.anos) || 1)), cl: Math.max(0, Math.min(3, Math.floor(+x.cl) || 0)), lv: Math.max(0, Math.min(1e10, +x.lv || 0)) })).slice(0, 3) : [];
    o.cvn = Math.max(0, +o.cvn || 0); o.cvr = +o.cvr || 0; o.rgt = o.rgt == null ? null : +o.rgt || 0; o.pdn = +o.pdn || 0;
    o.nav = NAVT.some(x => x[0] == o.nav) ? o.nav : "ini"; o.jv = +o.jv || 0; o.nxs = cln(o.nxs); o.tp = Array.isArray(o.tp) ? dc(o.tp).slice(-12).filter(c => PERF[c.pf]) : []; o.mn = Array.isArray(o.mn) ? dc(o.mn).slice(-14) : []; o.rvl = o.rvl && typeof o.rvl == "object" ? dc(o.rvl) : {}; o.tut = Number.isInteger(o.tut) ? o.tut : -1; o.dd = o.dd && typeof o.dd == "object" ? o.dd : {}; o.hi = ""; o.evl = Array.isArray(o.evl) ? o.evl.map(x => +x || 0).slice(-12) : []; o.evc = cln(o.evc); o.rvm = null; const nn = x => +x || 0; o.ld = o.ld && typeof o.ld == "object" ? { inc: nn(o.ld.inc), wg: nn(o.ld.wg), mt: nn(o.ld.mt), bn: nn(o.ld.bn), gt: nn(o.ld.gt) } : null; o.lr = o.lr && typeof o.lr == "object" ? { inc: nn(o.lr.inc), wg: nn(o.lr.wg), mt: nn(o.lr.mt), bn: nn(o.lr.bn), gt: nn(o.lr.gt) } : null; o.cs = nn(o.cs); o.rbn = nn(o.rbn); o.rgt = nn(o.rgt); o.ac = []; o.lx = null; o.md = null; o.noArt = 0; o.cdr = cln(o.cdr) || null; o.cdp = cln(o.cdp) || null;
    o.cp = Math.max(30, Math.min(99, +o.cp || clubForce(o.T[o.me] ? o.T[o.me].n : ""))); const fl = x => Math.max(1, Math.min(5, Math.round(+x) || 1));
    o.fac = o.fac ? { est: fl(o.fac.est), cat: fl(o.fac.cat), ct: fl(o.fac.ct), med: fl(o.fac.med) } : facFor(o.cp);   // instalações
    o.ev = Number.isInteger(o.ev) && o.ev >= 0 && o.ev < EV.length ? o.ev : null; o.sc = Number.isInteger(o.sc) && o.sc >= 0 && o.sc < SC.length ? o.sc : null; o.evr = cln(o.evr); o.evp = cln(o.evp); o.rvn = cln(o.rvn); o.lsc = +o.lsc || 0; o.goal = +o.goal || 0; o.wk = null; o.wkd = null; o.jm = cln(o.jm); o.pm = []; o.yn = [];                                              // prestígio do treinador
    o.res = o.res && Array.isArray(o.res.A) && Array.isArray(o.res.B) ? { A: o.res.A.map(cln), B: o.res.B.map(cln) } : null;
    (o.mk || []).forEach(fix); o.v = SAVE_V; return o
}
// Tela de backup (copiar/colar o save)
function bk() {
    const js = G ? JSON.stringify(G).replace(/&/g, "&amp;").replace(/</g, "&lt;") : "", st = "width:100%;background:var(--card);color:var(--ink);border:2px solid var(--ink);border-radius:6px";
    put("mas", `<h2>Backup do save</h2><div class="card"><p>Copie este código e guarde num lugar seguro:</p><textarea class="ta" id="ex" rows="4" readonly>${js}</textarea><p>Para restaurar, cole o código aqui:</p><textarea class="ta" id="im" rows="4"></textarea><p class="cb" id="er"></p><button class="w g" id="ld">Carregar backup</button></div><button class="w" id="bv">Voltar</button>`);
    $("#ex").onclick = e => e.target.select();
    $("#ld").onclick = () => { try { const z = san(JSON.parse($("#im").value)); if (!z) throw 0; if (G && !$("#ld").dataset.c) { $("#ld").dataset.c = 1; $("#ld").textContent = "Substituir o save atual? Toque de novo"; return } G = z; hub() } catch (e) { $("#er").textContent = "Código inválido." } };
    $("#bv").onclick = () => G ? ir(G.nav) : start()
}

/* ===== 5. SIMULAÇÃO DOS LANCES ============================================ */
// Força de um time: média dos 11 titulares, considerando energia, lesão, posição certa e MORAL individual
const S = T => T.p.slice(0, 11).reduce((a, x, i) => a + x.r * (1 - (100 - x.e) / 300) * (x.out ? 0 : x.inj ? .5 : 1) * (x.q == FF(T).r[i] ? 1 : .82) * (1 + ((x.mo == null ? 70 : x.mo) - 70) / 800), 0) / 11;
const FV = () => FMV[G.fm || "4-3-3"];                                         // bônus da formação do seu time
const FF = T => FM[T == G.T[G.me] ? G.fm || "4-3-3" : "4-3-3"];                // formação do time (IA sempre 4-3-3)
const sl = (T, c) => FF(T).r.split("").map((x, i) => x == c ? i : -1).filter(i => i >= 0); // índices dos titulares de uma posição
const AD = () => [-.04, 0, .04][G.dif == null ? 1 : G.dif];                    // ajuste da dificuldade
const ef = (p, T, i) => p.r * (p.q == FF(T).r[i] ? 1 : .82);                   // força efetiva (fora de posição rende menos)
const al = (T, a) => { const f = a.filter(i => !T.p[i].out); return f.length ? f : a }; // tira expulsos da lista
// Sorteia n lances de um jogo. lo/sp = faixa de minutos. tH/tA = tática (ataque/retranca) de cada lado.
// Sorteia UM lance no minuto m. É chamado na hora em que o lance acontece, assim cansaço, lesões e substituições entram na conta.
// ===== TÉCNICOS DA IA, DEMISSÕES E MERCADO VIVO =====
// Cria um técnico (nome, apelido, perfil e pressão do cargo). pf = perfil (ou sorteado).
function mkCoach(pf) {
    const n = pk(TFN), sn = pk(TSN), ap = pk(TAP), hon = ["Professor", "Dr.", "Seu", "Coronel", "Sargento"].includes(ap);
    return { n, s: sn, ap, pf: pf || pk(Object.keys(PERF)), full: hon ? ap + " " + n + " " + sn : n + " \"" + ap + "\" " + sn, pr: 25 + R(20) }
}
// Registra uma notícia dos bastidores (demissões, contratações e transferências entre clubes da IA)
function mnews(t) { G.mn = (G.mn || []).concat([{ t, r: G.r, y: G.yr }]).slice(-14) }
const coachThr = t => 78 + (PERF[t.co.pf].pac - 50);                                           // pressão que derruba o técnico (diretoria paciente = limite maior)
// Demite o técnico de um clube da IA; o clube contrata um desempregado (se houver) ou um novo nome. why = motivo para a manchete.
function fireCoach(t, why) {
    const old = t.co, pool = G.tp = G.tp || [];
    pool.push({ n: old.n, s: old.s, ap: old.ap, pf: old.pf, full: old.full, from: t.n });         // o demitido vai para a fila de desempregados
    const cand = pool.filter(c => c.from != t.n).sort(() => Math.random() - .5)[0];
    if (cand) pool.splice(pool.indexOf(cand), 1);
    const nw = cand || mkCoach();
    t.co = { n: nw.n, s: nw.s, ap: nw.ap, pf: nw.pf, full: nw.full, pr: 30 }; t.ti = aiTi(t);
    t.p.forEach(p => p.mo = cl((p.mo == null ? 70 : p.mo) + 8));                                   // "efeito técnico novo": o elenco ganha moral
    mnews(old.full + " é demitido do " + t.n + " (" + why + "). " + t.co.full + " assume" + (cand ? ", vindo do desemprego" : "") + ".");
    G.tp = pool.slice(-12)
}
// A cada rodada, a diretoria de cada clube avalia o técnico pela posição na tabela em relação ao que o elenco prometia
function coachCheck() {
    if (G.st != "liga" || !G.m.length || G.r < Math.max(3, Math.floor(G.F.length * .2))) return; const my = G.T[G.me];
    [...new Set(G.T.map(t => t.g))].forEach(g => {
        const rows = tab(g), ex = G.T.map((t, i) => i).filter(i => G.T[i].g == g).sort((a, b) => G.T[b].str - G.T[a].str);
        rows.forEach((x, p) => {
            const t = G.T[x.i]; if (t == my || !t.co) return;
            const diff = p - ex.indexOf(x.i);                                                       // positivo = abaixo do esperado
            t.co.pr = Math.max(0, Math.min(100, t.co.pr + (diff >= 5 ? 4 : diff >= 3 ? 2 : diff <= -3 ? -3 : diff <= -1 ? -1 : 0)));
            if (t.co.pr >= coachThr(t)) fireCoach(t, diff >= 3 ? "campanha abaixo do esperado" : "pressão da diretoria")
        })
    })
}
// Balanço do fim da temporada: ordens = listas de times na ordem final de cada divisão/grupo (do campeão ao último)
function coachSeason(ordens) {
    const my = G.T[G.me];
    ordens.forEach(ord => {
        const ex = ord.slice().sort((a, b) => b.str - a.str);
        ord.forEach((t, p) => {
            if (t == my || !t.co) return; const diff = p - ex.indexOf(t);
            t.co.pr = Math.max(0, Math.min(100, t.co.pr + (diff >= 6 ? 25 : diff >= 4 ? 12 : diff <= -4 ? -15 : 0) + (p == 0 ? -30 : 0) + (p >= ord.length - (ord.length >= 8 ? 3 : 1) ? 20 : 0)));
            if (t.co.pr >= coachThr(t) || (p >= ord.length - (ord.length >= 8 ? 3 : 1) && Math.random() < .25)) fireCoach(t, ord.length >= 8 && p >= ord.length - 3 ? "rebaixamento" : "má temporada");
            else t.co.pr = Math.max(20, t.co.pr - 25)                                               // nova temporada, novo crédito
        })
    })
}
// Quando você muda de clube, o clube antigo contrata um técnico e o técnico do clube novo vai para a fila de desempregados
function swapCoach(old, nw) {
    if (nw.co) { (G.tp = G.tp || []).push({ n: nw.co.n, s: nw.co.s, ap: nw.co.ap, pf: nw.co.pf, full: nw.co.full, from: nw.n }); nw.co = null }
    old.co = mkCoach(); old.ti = aiTi(old); mnews(old.co.full + " assume o " + old.n + ".")
}
// MERCADO VIVO: nas janelas, clubes da IA com um titular fraco procuram reforço em outros clubes (troca com dinheiro) e a notícia vai para os bastidores
function aiMarket() {
    const my = G.T[G.me], all = G.T.concat(G.O || []).filter(t => t != my).sort(() => Math.random() - .5); let n = 0;
    all.forEach(b => {
        if (n >= 7 || Math.random() < .5) return;                                                   // nem todo clube mexe a cada janela
        const st = b.p.slice(0, 11), avg = st.reduce((a, p) => a + p.r, 0) / 11, wi = st.map((p, i) => i).filter(i => i > 0).reduce((a, i) => st[i].r < st[a].r ? i : a, 1), w = st[wi];
        if (w.r > avg - 2) return;                                                                  // sem carência clara
        const bud = Math.round(Math.pow(Math.max(0, b.str - 55), 2) * 3000 * infl() * (.6 + R(8) / 10)); let bst = null;   // orçamento da janela
        all.forEach(s2 => { if (s2 == b) return; s2.p.forEach((p, j) => { if (p.q != w.q || p.n == s2.s || p.r < w.r + 4 || p.r > w.r + 14 || p.ag > 33) return; const price = Math.round(val(p) * 1.15), net = price - Math.round(val(w) * .6); if (net > bud || net < 0) return; if (!bst || p.r > bst.p.r) bst = { s: s2, j, p, net } }) });
        if (!bst) return;
        const bi = b.p.indexOf(w); b.p[bi] = bst.p; bst.s.p[bst.j] = w; bst.p.ct = 2 + R(3); w.ct = 2 + R(3); bst.p.mo = 75;   // troca: o comprador leva o reforço e cede o jogador fraco
        b.str = S(b); bst.s.str = S(bst.s); n++;
        mnews(bst.p.n + " (" + bst.p.q + " " + Math.round(bst.p.r) + ") deixa o " + bst.s.n + " e vai para o " + b.n + ". O " + bst.s.n + " recebe " + w.n + " e " + fmt(bst.net) + ".")
    })
}
// Textos dos bastidores e da rivalidade
const mnHtml = () => { const l = (G.mn || []).filter(x => x.y == G.yr && G.r - x.r <= 4).slice(-4).reverse(); return l.length ? `<b class="db mt6">📋 Bastidores do futebol</b>${l.map(x => `<p class="my4">• ${x.t}</p>`).join("")}` : "" };
const rvLbl = n => { const v = (G.rvl || {})[n] || 0; return v < 15 ? "fria" : v < 40 ? "morna" : v < 70 ? "quente" : "fervendo" };
// Tela dos técnicos: quem treina cada clube, perfil, situação no cargo, desempregados e notícias
function bastidores() {
    const my = G.T[G.me], rows = [...new Set(G.T.map(t => t.g))].flatMap(g => tab(g).map(x => G.T[x.i]));
    const sit = t => t.co.pr >= coachThr(t) - 10 ? "🔥 ameaçado" : t.co.pr >= coachThr(t) - 30 ? "⚠️ pressionado" : "🙂 tranquilo";
    put("jor", `<h2>📋 Técnicos e bastidores</h2>
<div class="card"><b>Técnicos dos clubes</b>${rows.filter(t => t != my && t.co).map(t => `<div class="my6"><b>${t.n}</b> · ${t.co.full}<small class="db">${PERF[t.co.pf].n}: ${PERF[t.co.pf].d}. ${sit(t)}${(G.rvl || {})[t.n] ? " · rivalidade " + rvLbl(t.n) : ""}</small></div>`).join("")}</div>
<div class="card"><b>Técnicos desempregados</b>${(G.tp || []).length ? (G.tp || []).map(c => `<div class="my4">${c.full} <small>(${PERF[c.pf] ? PERF[c.pf].n : ""}, ex-${c.from})</small></div>`).join("") : "<p class=\"my4\">Nenhum no momento.</p>"}</div>
<div class="card"><b>Últimas notícias dos bastidores</b>${(G.mn || []).slice(-8).reverse().map(x => `<p class="my4">• ${x.t}</p>`).join("") || "<p class=\"my4\">Ainda nada.</p>"}</div>
<button class="w" id="bb">Voltar ao clube</button>`);
    $("#bb").onclick = () => ir(G.nav)
}
// ===== TREINAMENTO SEMANAL (TFO, TPAR e TINT, em dados.js) =====
// Toda rodada o time treina: o foco e a intensidade mudam a evolução dos atributos, o cansaço e o risco de lesão. Cada ponto de atributo conquistado sobe a nota geral do jogador.
const TRS = 1;                                                                                   // VELOCIDADE do treino: 1 = padrão, 2 = o dobro (o efeito é sempre limitado pelo potencial do jogador)
let ELM = "";                                                                                    // aviso rápido na tela Elenco (não vai para o save)
const pctx = (p, k) => Math.min(99, Math.round(100 * ((p.tx || {})[k] || 0)));
// Treino de um time (o seu ou da IA). user = true: relatórios na caixa e foco individual.
function treinarTime(t, tr, ctn, mdn, user, rate = 1) {
    const fo = TPAR[tr.f] || TPAR.eq, it = TINT[tr.i] || TINT[1], kR = 38 / Math.max(10, G.F.length), ctf = 1 + .12 * (ctn - 1), tt = G.yr * 100 + G.r, sem = {};
    t.p.forEach(p => {
        p.e = Math.max(15, Math.min(100, p.e + fo.en + it[2].en));                              // o treino recupera ou gasta energia
        if (p.inj > 0) return;                                                                     // lesionado não treina
        if (Math.random() < .004 * fo.ri * it[2].ri * Math.max(.4, 1 - .12 * (mdn - 1))) {         // lesão no treino
            p.inj = 1 + R(3);
            if (user) { (G.ijn = G.ijn || []).push(p.k); msg("med", p.k + " se machucou no treino", "O departamento médico avisa: " + p.n + " se lesionou durante o treino e fica de fora por " + p.inj + (p.inj == 1 ? " jogo" : " jogos") + "." + (tr.i == 2 ? " A intensidade pesada aumenta o risco: considere aliviar a carga." : ""), { k: "lt|" + p.k + "|" + tt, acao: "treino", rot: "Ajustar o treino" }) }
            return
        }
        if (tr.f == "rec") return;
        const q = ARQ[p.q] ? p.q : "M", ks = q == "G" ? ATK.gk : ATK.out, ag = p.ag || 26, mo = p.mo == null ? 70 : p.mo;
        const agF = ag <= 21 ? 1.4 : ag <= 25 ? 1.15 : ag <= 29 ? 1 : ag <= 32 ? .7 : .45, pot = p.pk || p.r + (ag <= 23 ? 6 : ag <= 27 ? 3 : ag <= 30 ? 1.5 : .5), pf = Math.max(0, Math.min(1, (pot - p.r) / 5)), mf = mo >= 75 ? 1.1 : mo < 40 ? .8 : 1;
        const B = TRS * rate * .16 * kR * it[2].b * ctf * agF * pf * mf; if (B <= 0) return;           // verba de evolução da semana (cai perto do potencial, com a idade e com moral baixa)
        const grp = (TFO[tr.f][2] || ks).filter(k => ks.includes(k)), tf = user && p.tf && ks.includes(p.tf) ? p.tf : null, sh = {};
        grp.forEach(k => sh[k] = (sh[k] || 0) + B * (tf ? .45 : 1) / grp.length); if (tf) sh[tf] = (sh[tf] || 0) + B * .55;   // o foco individual leva 55% da verba
        p.tx = p.tx || {};
        for (const k in sh) {
            p.tx[k] = Math.round(((p.tx[k] || 0) + sh[k]) * 1000) / 1000;
            while (p.tx[k] >= 1) {
                const w = ARQ[q].w[k]; if (p.r + w > 99 || at(p)[k] >= 98) { p.tx[k] = 0; break }
                p.tx[k]--; p.xa = p.xa || {}; p.xa[k] = (p.xa[k] || 0) + 1; p.r = Math.round((p.r + w) * 100) / 100;
                if (user) { (sem[p.k] = sem[p.k] || []).push(k); G.trs = G.trs || {}; G.trs[p.k] = (G.trs[p.k] || 0) + 1; const a = G.trw[p.k] = G.trw[p.k] || {}; a[k] = (a[k] || 0) + 1 }
            }
        }
    });
    return sem
}
function treinar() {
    const tr = G.tr || (G.tr = { f: "eq", i: 1 }); G.trw = G.trw || {};
    const sem = treinarTime(G.T[G.me], tr, nvl("ct"), nvl("med"), true);
    G.trr = Object.entries(sem).map(([n, l]) => n + ": " + l.map(k => "+1 " + ATN[k]).join(", "));       // relatório da semana (aparece na tela de treino)
    if (G.r % 4 == 0 || G.r >= G.F.length - 1) {                                                      // a cada 4 semanas o preparador manda um relatório para a caixa de entrada
        const l = Object.entries(G.trw).map(([n, a]) => n + " (" + Object.entries(a).map(([k, v]) => "+" + v + " " + ATN[k]).join(", ") + ")");
        if (l.length) msg("trn", "Relatório do preparador: " + G.yr + ", rodada " + G.r, "Nas últimas semanas (" + TFO[tr.f][0] + ", intensidade " + TINT[tr.i][0].toLowerCase() + ") evoluíram: " + l.slice(0, 8).join("; ") + (l.length > 8 ? " e mais " + (l.length - 8) : "") + ".", { acao: "treino", rot: "Abrir o treinamento" });
        G.trw = {}
    }
}
const TRA = .35;                                                                                  // velocidade do treino da IA em relação ao seu (1 = igual; o equilíbrio da liga é ajustado junto com RAI)
// Os clubes da IA também treinam toda semana: o plano vem do perfil do técnico e o centro de treinamento vale mais nos clubes fortes (mantém a liga equilibrada com o seu treino)
function treinoIA() {
    const my = G.T[G.me];
    G.T.concat(G.O || [], G.I || []).forEach(t => { if (t == my) return; const pl = (t.co && PERF[t.co.pf] && PERF[t.co.pf].tr) || ["eq", 1], nv = Math.max(1, Math.min(5, 1 + Math.round(((t.str || 60) - 62) / 9))); treinarTime(t, { f: pl[0], i: pl[1] }, nv, nv, false, TRA) })
}
// Resumo do ano: quem mais evoluiu com o treino
function cxTreino() {
    const l = Object.entries(G.trs || {}).sort((a, b) => b[1] - a[1]).slice(0, 6);
    if (l.length) msg("trn", "Evolução por treino em " + G.yr, "Quem mais evoluiu com o treino na temporada: " + l.map(([n, v]) => n + " (+" + v + ")").join(", ") + ".", { k: "trs|" + G.yr, acao: "treino", rot: "Abrir o treinamento" });
    G.trs = {}; G.trw = {}
}
// Tela de treinamento
function treinoHtml() {
    const tr = G.tr || { f: "eq", i: 1 }, fo = TPAR[tr.f], it = TINT[tr.i][2], ct = nvl("ct"), my = G.T[G.me];
    const prog = tr.f == "rec" ? 0 : it.b * (1 + .12 * (ct - 1)), can = fo.en + it.en, ris = fo.ri * it.ri;
    const evl = prog < .01 ? "nenhuma" : prog < .7 ? "baixa" : prog < 1.5 ? "média" : "alta";
    const ind = my.p.filter(p => p.tf);
    return `<h2>Treinamento</h2><div class="card"><b>Foco da semana</b><div class="tg fw">${Object.keys(TFO).map(k => `<button data-tfo="${k}" class="${tr.f == k ? "on" : ""}">${TFO[k][0]}</button>`).join("")}</div><small class="db mt6">${TFO[tr.f][1]}</small><b class="db mt8">Intensidade</b><div class="tg">${TINT.map((x, i) => `<button data-tin="${i}" class="${tr.i == i ? "on" : ""}">${x[0]}</button>`).join("")}</div><small class="db mt6">${TINT[tr.i][1]}</small></div>
<div class="card"><b>O que esperar por semana</b><div class="row"><span>Evolução</span><b>${evl}</b></div><div class="row"><span>Energia</span><b>${can >= 4 ? "recupera bastante" : can >= 1 ? "recupera um pouco" : can > -3 ? "neutra" : can > -7 ? "cansa" : "cansa muito"}</b></div><div class="row"><span>Risco de lesão</span><b>${ris < .5 ? "muito baixo" : ris < 1.2 ? "baixo" : ris < 2 ? "médio" : "alto"}</b></div><small class="db mt6">Centro de treinamento nível ${ct}: ${Math.round(12 * (ct - 1))}% a mais de evolução. Departamento médico nível ${nvl("med")}: menos lesões. Jogadores jovens evoluem mais; os veteranos, menos. Ninguém passa do próprio potencial.</small></div>
<div class="card"><b>Treino individual (${ind.length}/5)</b>${ind.length ? ind.map(p => `<div class="row"><span>${p.k}: ${ATN[p.tf]}</span><span>${pctx(p, p.tf)}%</span></div>`).join("") : `<p class="my4">Ninguém ainda. Abra a ficha de um jogador em Elenco e escolha o atributo que ele vai treinar: esse atributo recebe mais da metade da evolução.</p>`}<button class="w mt6" id="tle">Ir ao Elenco</button></div>
<div class="card"><b>Última semana</b>${(G.trr || []).length ? (G.trr || []).map(x => `<p class="my4">• ${x}</p>`).join("") : `<p class="my4">Ninguém evoluiu um atributo inteiro nesta semana (o progresso é gradual).</p>`}</div><button class="w mt8" id="trb">Voltar ao Clube</button>`
}
function treino() { put("clb", treinoHtml()); treinoBind() }
function treinoBind() {
    G.tr = G.tr || { f: "eq", i: 1 };
    document.querySelectorAll("[data-tfo]").forEach(b => b.onclick = () => { G.tr.f = b.dataset.tfo; treino() });
    document.querySelectorAll("[data-tin]").forEach(b => b.onclick = () => { G.tr.i = +b.dataset.tin; treino() });
    if ($("#tle")) $("#tle").onclick = () => ir("elc");
    if ($("#trb")) $("#trb").onclick = () => ir("clb")
}
// ===== ATRIBUTOS DOS JOGADORES (ARQ, PRF e PERFN, em dados.js) =====
// Derivados da nota geral, da posição, da idade e do nome (nada disso vai para o save). Cada jogador tem a mesma "cara" sempre.
const hs = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) } return h >>> 0 };
const rng = sd => () => { sd = sd + 0x6D2B79F5 | 0; let t = Math.imul(sd ^ sd >>> 15, 1 | sd); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 };
const AGEF = ag => { const f = ag >= 30 ? -(ag - 29) * 1.3 : ag <= 21 ? -(22 - ag) * 1.5 : 0, m = ag >= 28 ? (ag - 27) * .9 : ag <= 22 ? -(23 - ag) * 1.8 : 0; return { vel: f, res: f, for: f * .4, vis: m, fri: m, des: m * .4, pas: m * .4 } };   // veteranos perdem físico e ganham cabeça; garotos o contrário
const PERO = { lid: { fri: 3, vis: 2 }, ind: { fri: -5, des: -2 }, pq: { fri: 2, fin: 2 } };                                                              // a personalidade mexe um pouco na frieza
const soft = x => x > 90 ? 90 + (x - 90) * .55 : x;                                                                                                 // no topo da escala os valores se comprimem (99 fica raro até para os craques)
function atc(p) {
    const c = p._a; if (c && c.r === p.r && c.ag === p.ag && c.pe === p.pe) return c;
    const q = ARQ[p.q] ? p.q : "M", ar = ARQ[q], ks = q == "G" ? ATK.gk : ATK.out, r0 = typeof p.r == "number" ? p.r : 60, rg = rng(hs(String(p.n || p.k || "?") + q)), af = AGEF(p.ag || 26), pf = PRF[p.n] || {}, po = PERO[p.pe] || {}, v = {}, d = {}, raw = {}, xa = p.xa || {};
    const rb = r0 - ks.reduce((a, k) => a + (xa[k] || 0) * ar.w[k], 0);                         // nota geral sem o que foi conquistado no treino (cada ponto de treino sobe a nota na proporção do peso do atributo)
    const base = k => rb + (ar.off[k] || 0) + (af[k] || 0), se = rb - ks.reduce((a, k) => a + base(k) * ar.w[k], 0);
    const sp = PRF[p.n] ? ar.sp * .35 : ar.sp;                                                  // craques reais com estilo definido têm menos ruído: o perfil dele é o do livro
    ks.forEach(k => raw[k] = base(k) + (rg() - .5) * 2 * sp + (pf[k] || 0) + (po[k] || 0));
    const sv = rb - ks.reduce((a, k) => a + raw[k] * ar.w[k], 0);                                // recentra: a média ponderada dos atributos bate com a nota geral
    ks.forEach(k => { const u = raw[k] + sv + (xa[k] || 0); v[k] = Math.max(15, Math.min(99, Math.round(soft(u)))); d[k] = u - (base(k) + se) });   // v = o atributo mostrado | d = desvio: quanto é mais (ou menos) forte do que o normal para essa nota, posição e idade
    const o = { r: p.r, ag: p.ag, pe: p.pe, v, d };
    try { Object.defineProperty(p, "_a", { value: o, writable: true, configurable: true, enumerable: false }) } catch (x) { }
    return o
}
const at = p => atc(p).v;
const dv = (p, k) => { const c = atc(p); return c.d[k] != null ? c.d[k] : 0 };         // desvio: quanto o jogador é mais (ou menos) forte nesse atributo do que o normal para a nota dele
// Perfil (estilo de jogo): o atributo em que ele mais se destaca para a posição (PERFP dá uma preferência aos atributos característicos de cada posição)
const PERFP = { A: { fin: 3, dri: 2, vel: 1, fri: -1, res: -2, des: -5 }, M: { pas: 2, vis: 2, des: 1, res: 1, dri: 1, for: -1, vel: -1, fri: -1 }, D: { des: 3, for: 2, dri: -1, fin: -3 }, G: { ref: 2, pgk: 1, aer: 1, fri: -1, res: -1 } };
function perfil(p) {
    const q = PERFN[p.q] ? p.q : "M", ks = Object.keys(atc(p).v).filter(k => PERFN[q][k]); let b = ks[0], bd = -99, mx = -99;
    ks.forEach(k => { const d = dv(p, k), s = d + (PERFP[q][k] || 0); if (s > bd) { bd = s; b = k } if (d > mx) mx = d });
    return mx < 3 ? ({ G: "Goleiro completo", D: "Zagueiro completo", M: "Meia completo", A: "Atacante completo" })[q] : PERFN[q][b]
}
function fortes(p) { const c = atc(p), q = ARQ[p.q] ? p.q : "M", ks = Object.keys(c.v).filter(k => ARQ[q].w[k] >= .08).sort((a, b) => c.v[b] - c.v[a]); return { f: ks.slice(0, 2), w: ks.slice(-2).reverse() } }
// Ficha com os atributos (barras verdes = forte, amarelas = médio, laranja = fraco)
function fichaAt(p, nv = 2) {
    const c = atc(p), fw = fortes(p), sh = v => nv == 1 ? "~" + Math.round(v / 5) * 5 : v;
    return `<p class="my4"><b>${perfil(p)}</b></p><div class="atw">${ATG[p.q == "G" ? "gk" : "out"].map(([t, ks]) => `<div class="atg"><b class="db">${t}</b>${ks.map(k => `<div class="atr"><span>${ATN[k]}</span><span class="ab"><i class="${c.v[k] >= 80 ? "hi" : c.v[k] >= 65 ? "md" : "lo"}" style="width:${c.v[k]}%"></i></span><b>${sh(c.v[k])}</b></div>`).join("")}</div>`).join("")}</div>${nv == 2 ? `<p class="my4"><small>Pontos fortes: ${fw.f.map(k => ATN[k]).join(", ")}. Pontos fracos: ${fw.w.map(k => ATN[k]).join(", ")}.</small></p>` : ""}`
}
// Efeito dos atributos na partida (pequeno e sem viés: só o desvio de cada jogador conta, então times parecidos continuam parecidos)
const avd = (T, c, key) => { const f = FF(T).r; let s = 0, n = 0; for (let i = 0; i < 11; i++) if (f[i] == c && !T.p[i].out) { s += dv(T.p[i], key); n++ } return n ? s / n : 0 };   // desvio médio de um setor
const ATS = 3;                                                                                                          // INTENSIDADE dos atributos na partida: 1 = discreto, 3 = forte (o efeito médio é sempre zero; só muda quem é bom em quê)
const sty = T => { const es = tiOf(T).es; return ATS * (es == 2 ? avd(T, "A", "vel") / 1800 : es == 4 ? (avd(T, "A", "dri") + avd(T, "A", "vel")) / 3200 : es == 3 ? avd(T, "A", "for") / 1800 : es == 0 ? avd(T, "M", "pas") / 2200 : 0) };   // o estilo rende mais quando o elenco tem o atributo certo
const cr = T => ATS * (avd(T, "M", "pas") + avd(T, "M", "vis")) * .04;                                                 // criação do meio: passe e visão aumentam a posse de ataque
const atx = (a, k, d, T) => ATS * ((dv(a, "fin") + dv(a, "fri") * .4) / 600 - (dv(k, "ref") + dv(k, "pgk") * .5) / 700 + dv(a, "dri") / 1500 - dv(d, "des") / 900) + sty(T);   // finalizador x goleiro, drible x marcação e estilo da equipe
// ===== INSTRUÇÕES TÁTICAS (TAC e TM, em dados.js) =====
const DEFTI = { pr: 1, es: 1, mc: 0 };                                          // padrão: pressão média, estilo equilibrado, marcação por zona
const tiOf = T => T === G.T[G.me] ? (G.ti || DEFTI) : (T.ti || DEFTI);         // instruções do time (as suas ficam em G.ti; as da IA no próprio time)
const tmod = T => { const t = tiOf(T), r = { atk: 0, pg: 0, pd: 0, fat: 0, card: 0 }; [TAC.press[t.pr][2], TAC.estilo[t.es][2], TAC.marc[t.mc][2]].forEach(m => { for (const k in r) r[k] += m[k] || 0 }); return r };   // soma dos efeitos das 3 instruções
// Instruções de um clube da IA: pelo perfil do técnico (se houver) ou pela força de cada setor
function aiTi(t) {
    const pf = t.co && PERF[t.co.pf];
    if (pf && Math.random() > .2) return { pr: pf.ti[0], es: pf.ti[1], mc: pf.ti[2] };                     // em 80% das vezes o time joga como o perfil do técnico manda
    const st = t.p.slice(0, 11), f = FM["4-3-3"], avg = k => { const a = st.filter((p, i) => f.r[i] == k); return a.length ? a.reduce((x, p) => x + p.r, 0) / a.length : 0 }, at = avg("A"), df = avg("D");
    return { pr: at - df >= 4 ? 2 : df - at >= 4 ? 0 : 1, es: at - df >= 4 ? pk([0, 4]) : df - at >= 4 ? pk([2, 3]) : pk([1, 1, 0, 2]), mc: Math.random() < .25 ? 1 : 0 }
}
function simOne(H, A, tH, tA, m) {
    const me = G.T[G.me], tb = (G.tb || 0) + (G.wk ? G.wk.tb : 0);             // tb = ânimo do vestiário + preparação da semana decisiva
    const opp = H == me ? A : A == me ? H : null, rb = opp && G.rvm && opp.n == G.rvm ? 3 : 0;   // rb: rival provocado chega com sangue nos olhos (+3 de força e mais chance de gol)
    const mH = tmod(H), mA = tmod(A);                                           // efeitos das instruções dos dois times
    const st = [S(H) + (G.nt ? (H == me ? tb : 0) : (H == me ? G.b.t / 17 + tb : 3)) + (opp === H ? rb : 0) + mH.atk + cr(H), S(A) + (A == me ? tb : 0) + (opp === A ? rb : 0) + mA.atk + cr(A)];   // força (com fator casa/torcida)
    const s = Math.random() < st[0] / (st[0] + st[1]) ? 0 : 1;                  // quem ataca neste lance
    const T = s ? A : H, D = s ? H : A, ta = s ? tA : tH, td = s ? tH : tA;
    const ai = pk(al(T, sl(T, "A").concat(sl(T, "A"), sl(T, "M")))), a = T.p[ai]; // atacante
    const k = D.p[0], d = D.p[pk(al(D, sl(D, "D")))];                            // goleiro e zagueiro
    const pg = (.23 + (ef(a, T, ai) - ef(k, D, 0)) / 160 + .03 * ta - .02 * td + (T == me ? FV()[0] : 0) - (D == me ? FV()[1] : 0) + (D == me ? AD() : T == me ? -AD() : 0) + (s || G.nt ? 0 : .02) + (a.pe == "pq" ? .02 : 0) + (rb && T === opp ? .03 : 0) + (T === H ? mH.pg - mA.pd : mA.pg - mH.pd) + TM[tiOf(T).es][tiOf(D).es] - (tiOf(D).mc == 1 && a.r >= 88 ? .02 : 0) + atx(a, k, d, T)) * (G.wxi == 3 ? .85 : 1), r = Math.random(); // pg = chance de gol
    let t, x;                                                                    // t = texto, x = tipo (g gol, d defesa, t trave, f fora/falta)
    if (r < pg) { x = "g"; t = pk([`GOOOL! ${a.k} manda para as redes!`, `Que pancada de ${a.k}! É gol, meus senhores!`]) }
    else if (r < pg + .28) { x = "d"; t = `${a.k} chuta forte... ${k.k} espalma! Que defesa!` }
    else if (r < pg + .38) { x = "t"; t = `Bola na trave! ${a.k} quase abre o placar!` }
    else if (r < pg + .52) { x = "f"; t = `${a.k} finaliza... pra fora, tirando tinta do travessão.` }
    else {
        x = "f"; t = `Falta de ${d.k} em ${a.k}.`;
        if (Math.random() < (d.pe == "ind" ? .55 : .4) + (D === H ? mH.card : mA.card)) { d.y++; t += ` Cartão amarelo para ${d.k}!`; if (d.y > 1) { d.y = 0; d.out = 1; d.rd = 1; d.inj = 2; t += ` É o segundo! ${d.k} está expulso!` } } // indisciplinado leva mais cartões
        if (Math.random() < (T == me ? .15 - .025 * (nvl("med") - 1) : .15)) { a.inj = 3; t += ` ${a.k} fica caído... parece contusão.` }                                           // lesão
    }
    return { m, s, ai, x, t, k: a.k, gk: k.k, df: d.k }
}
// Sorteia n lances de uma vez (usado nos jogos rápidos). lo/sp = faixa de minutos.
function sim(H, A, tH, tA, n = 9, lo = 4, sp = 86) {
    const mins = []; for (let i = 0; i < n; i++) mins.push(lo + R(sp)); mins.sort((a, b) => a - b);
    const ev = mins.map(m => simOne(H, A, tH, tA, m)), g = [0, 0]; ev.forEach(e => { if (e.x == "g") g[e.s]++ });
    return { ev, g }
}
// Jogo rápido (sem tela): usado nos outros jogos da rodada e na simulação automática. mine=1 aplica a SUA tática.
const quick = (h, a, mine) => {
    const r = sim(G.T[h], G.T[a], mine && h == G.me ? G.tac : 0, mine && a == G.me ? G.tac : 0, 10);
    tire(G.T[h]); tire(G.T[a]);
    r.ev.forEach(e => e.x == "g" && art(e.s ? a : h, e.k));                    // registra artilheiros
    return r.g
};
const tire = T => T.p.slice(0, 11).forEach(p => p.e = Math.max(15, p.e - 10 - R(8) - (G.wxi == 4 ? 5 : 0) - tmod(T).fat + dv(p, "res") / 6)); // cansaço pós-jogo
const art = (t, k) => { if (G.noArt) return; const q = G.T[t].n + "|" + k; G.art[q] = (G.art[q] || 0) + 1 };                      // +1 gol para o artilheiro
const tp = () => Object.entries(G.art).sort((a, b) => b[1] - a[1]).slice(0, 3);                              // top 3 artilheiros
// Registra o resultado de um jogo (l=1 se vale para a liga)
function rec(h, a, g, l) { G.m.push({ h, a, gh: g[0], ga: g[1], l, r: G.r }) }
// Quem passa no mata-mata (empate decide por força + sorte)
const win = (h, a, [x, y]) => x > y ? h : y > x ? a : (Math.random() < G.T[h].str / (G.T[h].str + G.T[a].str) ? h : a);

/* ===== 6. TABELA ========================================================== */
// Classificação de um grupo: pontos, saldo de gols, gols pró
function tab(g) {
    const t = {}; G.T.forEach((x, i) => x.g == g && (t[i] = { i, P: 0, J: 0, V: 0, E: 0, D: 0, GP: 0, GC: 0 }));
    G.m.filter(m => m.l && t[m.h]).forEach(m => {
        [[m.h, m.gh, m.ga], [m.a, m.ga, m.gh]].forEach(([i, f, c]) => { const o = t[i]; o.J++; o.GP += f; o.GC += c; if (f > c) { o.V++; o.P += 3 } else if (f == c) { o.E++; o.P++ } else o.D++ })
    });
    return Object.values(t).sort((a, b) => b.P - a.P || (b.GP - b.GC) - (a.GP - a.GC) || b.GP - a.GP)
}
// Desenha a tabela. Carioca: 2 primeiros em verde. Brasileirão: 4 primeiros em verde e 4 últimos em vermelho.
function table(g) {
    const t = tab(g), nac = G.mode == "nac";
    return `<table><tr><th></th><th>Clube</th><th>P</th><th>J</th><th>V</th><th>E</th><th>D</th><th>SG</th></tr>${t.map((x, i) => `<tr class="${x.i == G.me ? "me " : ""}${i < (nac ? 4 : 2) ? "q" : ""}${nac && G.div != "B" && i >= t.length - 4 ? "z" : ""}"><td>${i + 1}</td><td>${G.T[x.i].n}</td><td>${x.P}</td><td>${x.J}</td><td>${x.V}</td><td>${x.E}</td><td>${x.D}</td><td>${x.GP - x.GC}</td></tr>`).join("")}</table>`
}
// Meta da diretoria (depende da força do clube e da competição)
const gn = () => {
    if (G.goal) return G.goal;                                                  // meta alterada pela diretoria no meio da temporada
    const c = NAC.concat(NAB, CLUBS).find(c => c[0] == G.T[G.me].n), b = Math.round(G.cp || (c ? c[3] : 66));
    if (MD == "nac") { if (G.div == "B") return b >= 64 ? 4 : 10; return b >= 88 ? 4 : b >= 76 ? 10 : 16 }
    return b >= 72 ? 2 : b >= 64 ? 3 : 4
};
const goalTxt = () => MD == "nac" && G.div == "B" ? (gn() == 4 ? "conquistar o acesso (G-4 da Série B)" : "terminar entre os 10 primeiros da Série B") : MD == "nac" ? (gn() >= 16 ? "escapar do rebaixamento (fora dos 4 últimos)" : `${gn() == 1 ? "terminar em 1º lugar" : "terminar entre os " + gn() + " primeiros"}`) : `${gn() == 1 ? "terminar em 1º lugar no grupo" : "terminar entre os " + gn() + " primeiros do grupo"}` + (gn() > 2 ? " (só os 2 primeiros avançam ao mata-mata; avançar é bônus)" : "");

/* ===== 7. TELAS: INÍCIO, NOVO JOGO, HUB ================================== */
// ===== PWA: instalar no celular, jogar offline e armazenamento protegido (veja manifest.webmanifest, sw.js e o index.html) =====
const ver = () => typeof VERSAO != "undefined" ? VERSAO : "";                         // versão do jogo (VERSAO, em dados.js): aparece na tela inicial, em Mais opções e no relatório de erro
let DEFINST = null;                                                                     // evento de instalação do Chrome/Android, guardado até o jogador tocar em "Instalar"
const instalado = () => { try { return (typeof matchMedia == "function" && matchMedia("(display-mode: standalone)").matches) || (typeof navigator != "undefined" && navigator.standalone === true) } catch (e) { return false } };
const ehIOS = () => typeof navigator != "undefined" && /iphone|ipad|ipod/i.test(navigator.userAgent || "");
const instDica = "No iPhone/iPad: toque em Compartilhar (o quadrado com a seta) e depois em “Adicionar à Tela de Início”.";
const pwaSlot = () => typeof document != "undefined" && document.getElementById ? document.getElementById("pwa-slot") : null;
// Convite para instalar (some depois de instalado ou de "Agora não")
function pwaCard() {
    if (instalado() || rawSave("tbinst") == "1" || !(DEFINST || ehIOS())) return "";
    return `<div class="card"><b>📲 Instale no celular</b><p class="my4">Jogue em tela cheia, como um aplicativo, e continue jogando mesmo sem internet.</p>${DEFINST ? `<button class="g w" id="pwa1">Instalar</button>` : `<p class="my4">${instDica}</p>`}<button class="w mt6" id="pwa2">Agora não</button></div>`
}
function pwaInstalar() {
    if (!DEFINST) return; const d = DEFINST; DEFINST = null;
    try { d.prompt(); Promise.resolve(d.userChoice).then(() => { const x = pwaSlot(); if (x) x.innerHTML = "" }) } catch (e) { }
}
function pwaBind() {
    if ($("#pwa1")) $("#pwa1").onclick = pwaInstalar;
    if ($("#pwa2")) $("#pwa2").onclick = () => { try { localStorage.setItem("tbinst", "1") } catch (e) { } const x = pwaSlot(); if (x) x.innerHTML = "" }
}
if (typeof window !== "undefined" && window.addEventListener) {
    window.addEventListener("beforeinstallprompt", e => { e.preventDefault(); DEFINST = e; const x = pwaSlot(); if (x) { x.innerHTML = pwaCard(); pwaBind() } });   // o Chrome avisa que dá para instalar
    window.addEventListener("appinstalled", () => { DEFINST = null; try { localStorage.setItem("tbinst", "1") } catch (e) { } const x = pwaSlot(); if (x) x.innerHTML = "" })
}
// ===== DIAGNÓSTICO DA INSTALAÇÃO: mostra, em português, o que falta para o jogo poder ser instalado e funcionar offline =====
async function diag() {
    put("mas", `<h2>🔧 Diagnóstico do app</h2><div class="card"><p>Verificando…</p></div>`);
    const L = [], add = (ok, t, dica) => L.push({ ok, t, dica: ok ? "" : dica || "" }), nav = typeof navigator != "undefined" ? navigator : {}, loc = typeof location != "undefined" ? location : {};
    add(loc.protocol == "https:" || loc.hostname == "localhost", "Endereço seguro (https)", "A instalação só funciona em endereço que começa com https:// (o GitHub Pages já é). Abrir o arquivo direto do computador não instala.");
    add("serviceWorker" in nav, "O navegador aceita o modo offline", "Use o Chrome (Android) ou o Safari (iPhone) atualizados.");
    const lk = document.querySelector('link[rel="manifest"]');
    add(!!lk, "O index.html tem a linha do manifesto", 'Falta, dentro do &lt;head&gt; do index.html, a linha: &lt;link rel="manifest" href="manifest.webmanifest"&gt;. O jeito mais fácil é usar o index.html novo inteiro.');
    let man = null;
    if (lk) {
        try { const r = await fetch(lk.href); if (r.ok) man = await r.json() } catch (e) { }
        add(!!man, "O arquivo manifest.webmanifest abre e está correto", "O arquivo não foi encontrado ou tem erro. Ele precisa ficar na mesma pasta do index.html, com o nome exato manifest.webmanifest (tudo minúsculo).")
    }
    if (man) {
        const ics = man.icons || [], falta = [];
        for (const i of ics) { try { const r = await fetch(new URL(i.src, lk.href).href); if (!r.ok) falta.push(i.src) } catch (e) { falta.push(i.src) } }
        add(ics.length >= 2 && !falta.length, "Os ícones do manifesto existem", falta.length ? "Não encontrei: " + falta.join(", ") + ". A pasta precisa se chamar icons (minúsculo) e ficar na mesma pasta do index.html." : "O manifesto precisa listar os ícones de 192 e de 512 pixels.")
    }
    let reg = null; try { reg = await nav.serviceWorker.getRegistration() } catch (e) { }
    add(!!reg, "O service worker (sw.js) está registrado", 'Não basta colocar &lt;script src="sw.js"&gt; no index.html: é preciso o bloco que REGISTRA (navigator.serviceWorker.register). Copie o index.html novo inteiro e confirme que o sw.js está na mesma pasta do index.html.');
    add(!!(reg && reg.active), "O service worker está ativo", "Feche o jogo e abra de novo com internet. Se continuar assim, digite o endereço do jogo seguido de sw.js e veja se o arquivo abre.");
    let ks = []; try { ks = await caches.keys() } catch (e) { }
    add(ks.some(k => /^tb-jogo/.test(k)), "Os arquivos do jogo foram guardados para jogar offline", "Abra o jogo uma vez com internet e espere alguns segundos.");
    const falhas = L.filter(x => !x.ok).length, inst = instalado(), oferta = !!DEFINST;
    const info = `Aberto como app instalado: ${inst ? "sim" : "não"} · O navegador ofereceu instalar agora: ${oferta ? "sim" : "não"} · Versão ${ver()}`;
    const dicaFinal = falhas ? "Corrija o primeiro ❌ da lista, publique de novo e abra o jogo com internet." : inst ? "Tudo certo: você já está usando o app instalado." : oferta ? "Tudo certo: toque em “Instalar” no convite da tela inicial." : "Tudo certo na configuração. Abra o menu ⋮ do Chrome e procure “Instalar app” ou “Adicionar à tela inicial” (o Chrome só oferece depois de alguns segundos de uso, e não oferece se o app já estiver instalado). No iPhone: Compartilhar → Adicionar à Tela de Início.";
    const txt = "Diagnóstico Técnico de Botão " + ver() + "\n" + L.map(x => (x.ok ? "OK  " : "ERRO ") + x.t + (x.dica ? " - " + x.dica.replace(/&lt;/g, "<").replace(/&gt;/g, ">") : "")).join("\n") + "\n" + info + "\nEndereço: " + (loc.href || "");
    put("mas", `<h2>🔧 Diagnóstico do app</h2><div class="card">${L.map(x => `<p class="my6">${x.ok ? "✅" : "❌"} <b>${x.t}</b>${x.dica ? `<small class="db">${x.dica}</small>` : ""}</p>`).join("")}<p class="my6">ℹ️ <small>${info}</small></p><p class="my6"><b>${dicaFinal}</b></p></div><button class="w" id="dgc">Copiar relatório</button><button class="w mt8" id="dgb">Voltar</button>`);
    $("#dgc").onclick = () => { try { navigator.clipboard.writeText(txt) } catch (e) { prompt("Copie o relatório:", txt) } };
    $("#dgb").onclick = () => G ? ir(G.nav) : start();
    diag.ultimo = { L, txt }
}
function start() {
    try { if (typeof navigator != "undefined" && navigator.storage && navigator.storage.persist) navigator.storage.persist() } catch (e) { }   // pede ao navegador para não apagar o save sozinho
    let bad = false; try { bad = !load() && !!rawSave("tb2") } catch (e) { }       // existe save, mas não foi possível ler?
    $("#app").innerHTML = `${bad ? `<div class="card"><b>⚠️ O save atual não pôde ser lido.</b><p class="my4">Mas há cópias automáticas guardadas.</p><button class="g w" id="rcv">Restaurar um backup</button></div>` : ""}<h1>Técnico de Botão</h1>
<p class="tc m0">${compName()}, era de ouro. Rádio GS Bebel no ar.<small class="db">Versão ${ver()}${instalado() ? " · app instalado" : ""}</small></p>
<div id="pwa-slot">${pwaCard()}</div>
<details class="card"><summary>🔧 Problemas para instalar ou jogar offline?</summary><button class="w mt8" id="dg">Rodar diagnóstico</button></details>
<details class="card"><summary>Como jogar</summary>
<p>Escolha a competição e um clube, monte o time na prancheta e jogue as rodadas. No Carioca, os 2 primeiros de cada grupo vão ao mata-mata; no Brasileirão, vale a tabela de pontos corridos. Cuide das três barras: se a diretoria zerar, você é demitido. Entrevistas, conversa de vestiário, moral dos jogadores, contratos e mercado também mexem nelas. O mercado só abre na janela de transferências.</p></details>
<div class="card">
<label>Nome do treinador<input id="nm" maxlength="24" value="${NM}" placeholder="Ex.: Professor Aymoré"></label>
<label>Década do campeonato<select id="dc">${[1950, 1960, 1970, 1980, 1990].map(y => `<option ${y == DD ? "selected" : ""}>${y}</option>`).join("")}</select></label>
<p class="lb">Competição:</p>
<div class="tg">${[["est", "Carioca"], ["nac", DD < 1971 ? "Taça Brasil" : "Brasileirão"]].map(([v, l]) => `<button data-m="${v}" class="${MD == v ? "on" : ""}">${l}</button>`).join("")}</div>
<p class="lb">Dificuldade do BOT :</p>
<div class="tg">${["Fácil", "Normal", "Difícil"].map((l, i) => `<button data-d="${i}" class="${DF == i ? "on" : ""}">${l}</button>`).join("")}</div>
<p class="lb">Escolha o clube:</p>
<div class="grid" id="tms"></div></div>
<button class="w g" id="go" disabled>Assinar contrato</button>
${load() ? '<button class="w mt8" id="ct">Continuar jogo salvo</button>' : ""}<button class="w mt8" id="ib">Carregar backup</button><button class="w mt8" id="ch0">🎯 Desafios</button><button class="w mt8" id="ac0">🏅 Conquistas</button>`;
    let sel = -1; const T = mk();                                                // T = times da competição escolhida
    $("#tms").innerHTML = T.map((t, i) => `<button class="tm" data-i="${i}"><b>${t.n}</b><small>${MD == "nac" ? "" : "Grupo " + t.g + " · "}craque ${t.s || "sem craque"}</small><small>Força ${Math.round(t.str)}</small></button>`).join("");
    document.querySelectorAll(".tm").forEach(b => b.onclick = () => { sel = +b.dataset.i; document.querySelectorAll(".tm").forEach(x => x.classList.toggle("on", x == b)); $("#go").disabled = false });
    document.querySelectorAll("[data-d]").forEach(b => b.onclick = () => { DF = +b.dataset.d; document.querySelectorAll("[data-d]").forEach(x => x.classList.toggle("on", x == b)) });
    document.querySelectorAll("[data-m]").forEach(b => b.onclick = () => { MD = b.dataset.m; NM = cln($("#nm").value); start() }); // troca de competição recarrega a tela
    $("#go").onclick = () => { if (load() && !$("#go").dataset.c) { $("#go").dataset.c = 1; $("#go").textContent = "Já existe um save! Toque de novo para substituir"; return } newGame(cln($("#nm").value) || "Professor", sel, T) };
    if ($("#ct")) $("#ct").onclick = () => { G = load(); hub() };
    $("#ib").onclick = bk; if ($("#rcv")) $("#rcv").onclick = recover; pwaBind(); if ($("#dg")) $("#dg").onclick = diag;
    $("#ch0").onclick = () => { NM = cln($("#nm").value); chalScreen() }; $("#ac0").onclick = () => achScreen(start);
    $("#dc").onchange = () => { NM = cln($("#nm").value); DD = +$("#dc").value; start() }
}
// Cria uma carreira nova. coach=nome, me=índice do seu clube, T=times
function newGame(coach, me, T, div) {
    G = { coach, me, T, mode: MD, div: div || "A", O: null, res: null, hist: [], rep: 20, cp: clubForce(T[me].n), fac: facFor(clubForce(T[me].n)), ev: null, chm: [], h2h: {}, ac: [], ch: null, lq: null, wch: [], form: [], rx: [], cq: [], jn: [], pzs: 0, nav: "ini", jv: 0, cx: [], cxn: 0, cxk: {}, cxf: "todas", cxo: 0, ijn: [], sus: [], tr: { f: "eq", i: 1 }, trr: [], trs: {}, trw: {}, elo: "", mt: "bus", mpv: "", mf: { q: "*", i: "*", p: "*", o: "*", s: "r" }, wl: [], pr: [], pro: 0, kn: {}, sq: [], ol: { n: 0 }, scf: { q: "*", t: "*" }, olt: 0, ht: [], nc: {}, ng: null, pd: [], pcn: [], cvn: 0, cvr: 0, rgt: null, pdn: 0, ti: { pr: 1, es: 1, mc: 0 }, tut: tutDone() ? -1 : 0, dd: {}, v: SAVE_V, yr: DD, dif: DF, r: 0, st: "liga", m: [], tac: 0, tb: 0, b: { t: 60, d: 60, v: 60 }, K: [], msg: "", tab: T[me].g };
    // b = barras (t torcida, d diretoria, v vestiário) | K = jogos do mata-mata | tac = tática | tb = ânimo do intervalo
    if (MD == "nac") { G.O = mk(G.div == "B" ? NAC : NAB); G.I = mk(INT); G.cmp = { lib: buildLib(), cdb: buildCdb() } }   // outra divisão, clubes internacionais e copas
    G.F = fixt(); injectProsp(); G.msg = (G.pm || []).join(" "); G.pm = []; hub()
}
// Barra de pressão (torcida/diretoria/vestiário)
function bar(l, v, c) { return `<div class="bar"><div class="bare row"><span>${l}</span><span>${v}</span></div><div><i style="width:${v}%;background:${c}"></i></div></div>` }
// MENU PRINCIPAL da carreira
function hub(keep) {
    if (G && G.T) cxScan();                                                      // escreve na caixa de entrada o que mudou desde a última vez
    if (!G.hist) G.hist = []; if (G.rep == null) G.rep = 20;                    // saves antigos ganham histórico e prestígio
    SFX.crowd(0);                                                               // garante que a torcida de fundo parou
    G.cq = G.cq || []; if (G.cq.length) return celebra(G.cq.shift(), hub);   // título conquistado: edição especial do jornal
    if (G.sc != null && SC[G.sc]) return scandal();                             // escândalo no jornal: aparece antes do menu
    if (G.cp == null) G.cp = clubForce(G.T[G.me].n); if (!G.fac) G.fac = facFor(G.cp);   // saves antigos ganham poder e instalações
    MD = G.mode = G.mode || "est";                                              // garante a competição (saves antigos = Carioca)
    G.art = G.art || {}; G.yr = G.yr || 1950; DD = Math.floor(G.yr / 10) * 10;
    if (G.mode == "nac" && !G.O) { G.div = G.div || "A"; G.O = mk(G.div == "B" ? NAC : NAB) } // saves antigos ganham a outra divisão
    if (G.mode == "nac" && !G.I) { G.I = mk(INT); G.cmp = { lib: buildLib(), cdb: buildCdb() } }   // saves antigos ganham clubes internacionais e copas
    G.chm = G.chm || []; G.h2h = G.h2h || {}; G.rx = G.rx || []; G.ti = G.ti || { pr: 1, es: 1, mc: 0 }; G.T.concat(G.O || [], G.I || []).forEach(t => { if (!t.co && t != G.T[G.me]) t.co = mkCoach(); if (!t.ti) t.ti = aiTi(t) });   // saves antigos ganham instruções if (G.tut == null) G.tut = -1; G.dd = G.dd || {};
    if (G.cash == null) G.cash = 3e6 * infl();                                  // caixa inicial
    if (!G.ld) { G.ld = { inc: 0, wg: 0, mt: 0, bn: 0, gt: 0 }; G.cs = G.cash }  // balanço da temporada (cs = caixa no início)
    if (!G.mk) G.mk = mkm();                                                    // lista de jogadores à venda
    bpz();                                                                      // calcula a Bola de Prata no fim da temporada
    const kk = G.yr + G.st + G.r; if (G.nk != kk) { G.nk = kk; G.nw = news().sort(() => Math.random() - .5).slice(0, 3) } // sorteia notícias 1x por rodada
    save();
    const me = G.T[G.me], b = G.b; let nx = "";                                 // nx = texto do próximo jogo
    if (G.st == "liga") { const f = G.F[G.r].find(([h, a]) => h == G.me || a == G.me); nx = f ? `Rodada ${G.r + 1}/${G.F.length}: ${G.T[f[0]].n} x ${G.T[f[1]].n}${isCl(f[0], f[1]) ? " (CLÁSSICO)" : ""}` : `Rodada ${G.r + 1}/${G.F.length}: seu time folga` }
    else if (G.st == "fim") nx = "Temporada encerrada";
    else { const f = G.K.find(([h, a]) => h == G.me || a == G.me); nx = (G.st == "semi" ? "Semifinal: " : "FINAL: ") + G.T[f[0]].n + " x " + G.T[f[1]].n }
    const cm_ = G.st == "liga" && G.cdr !== G.yr + "|" + G.r ? cupMine(G.r) : null;   // jogo de copa pendente nesta rodada?
    if (cm_) nx = CUPN[cm_.c] + (cm_.k == "g" ? " (fase de grupos)" : cm_.k == "f" ? " (final em campo neutro)" : cm_.leg == 1 ? " (ida)" : " (volta)") + ": " + cm_.h + " x " + cm_.a;
    if (G.cp >= 99) unlock("p99"); if (G.fac.est >= 5) unlock("est5"); if (me.p.some(p => p.bs && p.r >= 85)) unlock("joia"); if (me.p.some(p => p.pr)) unlock("prom");   // conquistas de estado
    if (wcDue()) nx = "🌍 Copa do Mundo " + G.yr + ": a rádio GS Bebel transmite os jogos do Brasil!";
    const acH = (G.ac || []).length ? `<div class="card"><b>🏅 Nova conquista!</b>${G.ac.map(x => `<p class="my4">${x}</p>`).join("")}</div>` : ""; G.ac = [];
    const warn = b.d < 30 ? "A diretoria já procura outro nome para o seu lugar." : b.t < 30 ? "A torcida lota a arquibancada de lenços brancos." : b.v < 30 ? "O vestiário está rachado." : G.cash < 0 ? "O clube está no vermelho e a diretoria cobra." : "";
    // ----- seções do menu principal: cada botão do menu mostra uma parte do que antes era uma tela só -----
    G.nxs = nx; const aba = keep === 1 && NAVT.some(x => x[0] == G.nav) ? G.nav : "ini"; G.nav = aba;
    const cardClube = `<div class="card">
<div class="row"><div><h2>${me.n}</h2>Téc. ${G.coach}</div><small>${G.mode == "nac" ? compName() : "Grupo " + me.g} · ${G.yr}</small></div>
${bar("Torcida", b.t, "#C9A227")}${bar("Diretoria", b.d, "#5B3A6B")}${bar("Vestiário", b.v, "#4A5D3A")}${bar("Poder do clube", Math.round(G.cp), "#2D5BA8")}${warn || SV === 0 ? `<p class="cb">${warn || "Não foi possível salvar neste navegador. Faça o backup do save."}</p>` : ""}
<p class="my6">Meta da diretoria: ${goalTxt()}.</p>
<p class="my4">🏋️ Treino: <b>${TFO[(G.tr || { f: "eq" }).f][0]}</b>, ${TINT[(G.tr || { i: 1 }).i][0].toLowerCase()} <button class="sm" id="trn2">Mudar</button></p></div>`;
    const cardJogo = `<div class="card"><b>${nx}</b>${G.msg ? `<p>${G.msg}</p>` : ""}
${G.st != "fim" ? `<p class="lb">Tática:</p><div class="tg">${[[1, "Ataque"], [0, "Equilíbrio"], [-1, "Retranca"]].map(([v, l]) => `<button data-t="${v}" class="${G.tac == v ? "on" : ""}">${l}</button>`).join("")}</div>
<button class="w mt10 g" id="pl">${wcDue() ? "🌍 Ouvir a Copa do Mundo" : G.st == "liga" && !G.F[G.r].some(([h, a]) => h == G.me || a == G.me) ? "Passar a rodada" : "Abrir prancheta"}</button>
${G.st == "liga" ? `<div class="mt8 tg"><button id="s5">Simular 5 rodadas</button><button id="sa">Simular até o fim</button></div>` : ""}` : `<button class="w g" id="ns">Próxima temporada</button><button class="w mt8" id="nv">Nova carreira</button>`}</div>`;
    const tabela = `<div class="card">${G.mode == "nac" ? "" : `<div class="mb8 tg">${["A", "B"].map(g => `<button data-g="${g}" class="${G.tab == g ? "on" : ""}">Grupo ${g}</button>`).join("")}</div>`}${table(G.mode == "nac" ? "A" : G.tab)}
<small>${G.mode == "nac" ? G.div == "B" ? "Verde: G-4, acesso à Série A." : "Verde: G-4. Vermelho: rebaixamento para a Série B." : "Barra verde: classificados ao mata-mata."}</small></div>`;
    let corpo = "";
    if (aba == "ini") corpo = `${tutCard()}${hintCard()}${cardClube}${cardJogo}${cxCard()}${acH}${chCard()}${wkCard()}${evCard()}${propostas()}${advCard()}`;
    else if (aba == "cx") corpo = caixaHtml();
    else if (aba == "elc") corpo = elencoHtml();
    else if (aba == "jog") corpo = `<h2>Jogos</h2>${rnd()}${tabela}${artCard()}${G.cmp && (G.cmp.lib || G.cmp.cdb) ? `<button class="w mt8" id="cp2">🌎 Copas e Intercontinental</button>` : ""}`;
    else if (aba == "clb") corpo = clubeHtml();
    else if (aba == "jor") { G.jv = (G.jn || []).length; corpo = jornalHtml() }
    else corpo = maisHtml();
    $("#app").innerHTML = shell(aba, corpo, sideHtml(aba));
    navBind(); if (aba == "cx") cxBind(); if (aba == "elc") document.querySelectorAll("[data-tfa]").forEach(b => b.onclick = () => { const [k, a] = b.dataset.tfa.split("|"), my = G.T[G.me], p = my.p.find(x => x.k == k); if (!p) return; G.elo = k; if (a == "-") delete p.tf; else if (!p.tf && my.p.filter(x => x.tf).length >= 5) ELM = "Você já definiu treino individual para 5 jogadores. Tire o de algum antes."; else p.tf = a; hub(1) }); if ($("#trn")) $("#trn").onclick = treino; if ($("#trn2")) $("#trn2").onclick = treino; gestBind(); if ($("#cxo")) $("#cxo").onclick = () => ir("cx");
    // ligações dos botões
    document.querySelectorAll("[data-t]").forEach(x => x.onclick = () => { G.tac = +x.dataset.t; hub() });
    document.querySelectorAll("[data-g]").forEach(x => x.onclick = () => { G.tab = x.dataset.g; hub(1) });
    document.querySelectorAll("[data-d]").forEach(x => x.onclick = () => { G.dif = +x.dataset.d; hub(1) });
    if ($("#pl")) $("#pl").onclick = adv;
    if ($("#s5")) $("#s5").onclick = () => auto(5);
    if ($("#sa")) $("#sa").onclick = () => auto(-1);
    if ($("#mk")) $("#mk").onclick = mkt;
    if ($("#ns")) $("#ns").onclick = ns;
    if ($("#sv")) $("#sv").onclick = bk;
    if ($("#tp")) $("#tp").onclick = trophies;
    if ($("#cb2")) $("#cb2").onclick = club;
    if ($("#cp2")) $("#cp2").onclick = cups;
    if ($("#ad1")) $("#ad1").onclick = club;
    if ($("#sgt")) $("#sgt").onclick = () => { G.tac = G.tacS; G.ti = Object.assign({}, G.tiS); hub() };
    if ($("#tu1")) $("#tu1").onclick = () => { G.tut++; if (G.tut >= TUT.length) tutEnd(); hub() };      // guia: próximo passo
    if ($("#tu2")) $("#tu2").onclick = () => { tutEnd(); hub() };                                       // guia: pular
    if ($("#tu3")) $("#tu3").onclick = () => { G.tut = 0; hub() };                                      // rever o guia
    if ($("#hd")) $("#hd").onclick = () => { G.dd[G.hi] = 1; hub() };                                   // dica entendida
    if ($("#rcv2")) $("#rcv2").onclick = recover;
    if ($("#bsb")) $("#bsb").onclick = bastidores;
    if ($("#jn1")) $("#jn1").onclick = jornal;
    if ($("#dg2")) $("#dg2").onclick = diag;
    if ($("#pwa3")) $("#pwa3").onclick = () => { if (DEFINST) pwaInstalar(); else { G.msg = instDica; hub() } };                  // aplica a tática sugerida pelo auxiliar
    if ($("#ad2")) $("#ad2").onclick = mkt;
    if ($("#wk0")) { for (let k = 0; k < 3; k++) $("#wk" + k).onclick = () => prep(k) }
    if ($("#ev0")) $("#ev0").onclick = () => resolveEv(0);
    if ($("#ev1")) $("#ev1").onclick = () => resolveEv(1);
    if ($("#snd")) $("#snd").onclick = () => { SFX.toggle(); hub(1) };
    if ($("#of1")) $("#of1").onclick = () => prop(1);
    if ($("#of0")) $("#of0").onclick = () => prop(0);
    if ($("#nv")) $("#nv").onclick = () => { const b = $("#nv"); if (!b.dataset.c) { b.dataset.c = 1; b.textContent = "Apagar a carreira? Toque de novo para confirmar"; return } try { localStorage.removeItem("tb2") } catch (e) { } G = null; start() }
}
// ===== CAIXA DE ENTRADA: recados da diretoria, do auxiliar, do departamento médico, do mercado e das competições (tipos em CXT, dados.js) =====
// msg(tipo, assunto, texto, { k: chave para não repetir, cd: rodadas de espera para repetir, acao: seção do menu que o botão abre, rot: texto do botão, imp: importante })
function msg(tipo, ass, txt, o = {}) {
    G.cx = G.cx || []; G.cxk = G.cxk || {}; const tt = G.yr * 100 + G.r;
    if (o.k) { const u = G.cxk[o.k]; if (u != null && (o.cd == null || tt - u < o.cd)) return; G.cxk[o.k] = tt; const ks = Object.keys(G.cxk); if (ks.length > 160) ks.slice(0, 40).forEach(x => delete G.cxk[x]) }
    G.cxn = (G.cxn || 0) + 1;
    G.cx.push({ id: G.cxn, y: G.yr, r: G.r, tipo: CXT[tipo] ? tipo : "aux", ass: String(ass), txt: String(txt), lida: false, acao: o.acao || null, rot: o.rot || "", ext: o.ext || "", imp: o.imp ? 1 : 0 });
    if (G.cx.length > 100) G.cx = G.cx.slice(-100)
}
const cxBadge = () => { const n = (G.cx || []).filter(m => !m.lida).length; return n ? `<i class="bn">${n > 9 ? "9+" : n}</i>` : "" };
// Olha o estado do jogo toda vez que o menu abre e escreve as mensagens que ainda não existem (lesões, janela, humor da diretoria, contratos...)
function cxScan() {
    const me = G.T[G.me], tt = G.yr * 100 + G.r, st = me.p.slice(0, 11); G.cxk = G.cxk || {};
    if (G.cxy !== G.yr) {                                                        // temporada nova: metas e competições do ano
        G.cxy = G.yr;
        msg("dir", "Metas da temporada " + G.yr, "A diretoria do " + me.n + " espera de você: " + goalTxt() + ". Caixa inicial: " + fmt(G.cash) + ".", { k: "meta|" + G.yr, imp: 1, acao: "ini", rot: "Ir ao Início" });
        const L = G.cmp && G.cmp.lib, C = G.cmp && G.cmp.cdb, g = L && L.gr && L.gr.find(x => x.includes(me.n));
        if (g) msg("cmp", "Libertadores " + G.yr + ": grupo sorteado", "O " + me.n + " está na Libertadores. Seu grupo: " + g.join(", ") + ". Os dois melhores avançam.", { k: "lib|" + G.yr, acao: "jog", rot: "Ver as copas" });
        if (C) msg("cmp", "Copa do Brasil " + G.yr, "O " + me.n + " está na Copa do Brasil, em mata-mata. Cada fase é decidida em um jogo (ou ida e volta, conforme a rodada).", { k: "cdb|" + G.yr, acao: "jog", rot: "Ver as copas" })
    }
    const I = G.cmp && G.cmp.int; if (I && !I.champ && I.a == me.n) msg("cmp", "Copa Intercontinental: você é o campeão da América", "Na última rodada você enfrenta o campeão europeu, o " + I.b + ", em campo neutro. Prepare o time!", { k: "int|" + G.yr, imp: 1, acao: "jog", rot: "Ver as copas" });
    // lesões e suspensões novas
    const les = me.p.filter(p => p.inj > 0 && !p.cv && !p.rd).map(p => p.k), sus = me.p.filter(p => p.inj > 0 && (p.cv || p.rd)).map(p => p.k);
    les.filter(k => !(G.ijn || []).includes(k)).forEach(k => { const p = me.p.find(x => x.k == k); msg("med", p.k + " se machucou", pk(["O departamento médico avisa: ", "Má notícia do médico: ", "Parte médico: "]) + p.n + " sofreu uma lesão e fica de fora por " + p.inj + (p.inj == 1 ? " jogo" : " jogos") + "." + (st.includes(p) ? " Ele era titular: veja a prancheta antes do próximo jogo." : ""), { k: "les|" + k + "|" + tt, imp: st.includes(p) ? 1 : 0, acao: "elc", rot: "Ver o elenco" }) });
    sus.filter(k => !(G.sus || []).includes(k)).forEach(k => { const p = me.p.find(x => x.k == k); msg("aux", p.k + " está suspenso", p.n + " não joga as próximas " + p.inj + (p.inj == 1 ? " partida" : " partidas") + " por suspensão.", { k: "sus|" + k + "|" + tt, acao: "elc", rot: "Ver o elenco" }) });
    G.ijn = les; G.sus = sus;
    // janela de transferências abrindo ou fechando
    const jn = janela(); if (G.jwp != null && jn != G.jwp) msg("mer", jn ? "Janela de transferências aberta" : "Janela de transferências fechada", jn ? "O mercado está aberto: é hora de contratar reforços e vender quem não entra nos seus planos." : "O mercado fechou. Só será possível negociar de novo quando a próxima janela abrir.", { k: "jw|" + tt, acao: "clb", rot: "Abrir o Clube" }); G.jwp = jn;
    // humor da diretoria, da torcida e do vestiário
    if (G.b.d < 30) msg("dir", "A diretoria está preocupada", "O presidente do " + me.n + " conversou com a diretoria e o seu cargo está ameaçado. Resultados e boas decisões podem reverter o quadro.", { k: "dir-", cd: 6, imp: 1, acao: "jog", rot: "Ver a tabela" });
    else if (G.b.d > 85 && G.r >= 6) msg("dir", "Diretoria satisfeita", "A diretoria elogiou o seu trabalho no " + me.n + " e promete apoio na próxima janela.", { k: "dir+", cd: 15 });
    if (G.b.t < 30) msg("tor", "A torcida está revoltada", "Torcedores protestaram na saída do treino. A pressão das arquibancadas cresce a cada jogo sem vitória.", { k: "tor-", cd: 8 });
    if (G.b.v < 30) msg("aux", "Clima ruim no vestiário", "O auxiliar avisa que o elenco está dividido. Uma boa conversa ou uma vitória podem recompor o grupo.", { k: "ves-", cd: 8 });
    // cansaço do time e contratos
    if (G.st == "liga" && G.r >= 2 && st.reduce((a, p) => a + p.e, 0) / 11 < 58) msg("aux", "Elenco cansado", "A energia média dos titulares está em " + Math.round(st.reduce((a, p) => a + p.e, 0) / 11) + "%. Faça rodízio na prancheta ou alivie o treino (intensidade leve ou foco em recuperação) para não perder rendimento nem jogadores.", { k: "cans", cd: 4, acao: "treino", rot: "Ajustar o treino" });
    if (G.st == "liga" && G.r >= Math.floor(G.F.length * .6)) { const c = me.p.filter(p => p.ct <= 1 && p.r >= 75).map(p => p.k); if (c.length) msg("mer", "Contratos terminando", "Contratos que acabam no fim do ano: " + c.join(", ") + ". Na virada da temporada você poderá renovar, mas isso custa luvas.", { k: "ct|" + G.yr, acao: "elc", rot: "Ver o elenco" }) }
    if (G.of) msg("mer", "Proposta por " + me.s, G.of.c + " oferece " + fmt(G.of.v) + " por " + me.s + ". A resposta está na tela Início.", { k: "of|" + G.of.c + "|" + G.yr, imp: 1, acao: "ini", rot: "Ver a proposta" })
}
// Novidades do elenco na virada da temporada (aposentadorias, saídas, base e promessas)
function cxTemp(ret, gone) {
    const l = []; if (ret.length) l.push("Aposentados: " + ret.join(", ") + "."); if (gone.length) l.push("Deixaram o clube: " + gone.join(", ") + "."); if (G.yn && G.yn.length) l.push("Subiram da base: " + G.yn.join(", ") + "."); if (G.pm && G.pm.length) l.push(G.pm.join(" "));
    if (l.length) msg("aux", "Elenco " + G.yr + ": novidades", l.join(" "), { k: "elen|" + G.yr, acao: "elc", rot: "Ver o elenco" })
}
const CXF = [["todas", "Todas"], ["nao", "Não lidas"], ["dir", "Diretoria"], ["aux", "Auxiliar"], ["med", "Médico"], ["mer", "Mercado"], ["cmp", "Competições"], ["trn", "Treino"], ["fin", "Finanças"], ["tor", "Torcida"], ["jog", "Jogadores"]];
// Tela da caixa: lista à esquerda e a mensagem aberta à direita (no celular, uma de cada vez)
function caixaHtml() {
    const f = G.cxf || "todas", todas = (G.cx || []).slice().reverse(), L = todas.filter(m => f == "todas" || (f == "nao" ? !m.lida : m.tipo == f)), sel = todas.find(m => m.id == G.cxo), nn = todas.filter(m => !m.lida).length;
    const lin = m => `<button class="mi${m.lida ? "" : " nova"}${sel && m.id == sel.id ? " on" : ""}" data-m="${m.id}"><span class="mic">${CXT[m.tipo][0]}</span><span class="mit"><b>${m.ass}</b><small>${CXT[m.tipo][1]} · ${m.y}, rodada ${m.r}</small></span>${m.imp && !m.lida ? `<span class="ex">❗</span>` : ""}</button>`;
    const det = sel ? `<div class="cxd card"><button class="sm" id="cxv">‹ Voltar à lista</button><h3>${CXT[sel.tipo][0]} ${sel.ass}</h3><small class="db">${CXT[sel.tipo][1]} · ${sel.y}, rodada ${sel.r}</small><p class="my6">${sel.txt.replace(/\n/g, "<br>")}</p>${sel.acao ? `<button class="w g mt6" id="mac">${sel.rot || "Abrir"}</button>` : ""}<div class="tg mt6"><button id="mnl">Marcar como não lida</button><button id="mdel">Apagar</button></div></div>` : `<div class="cxd card vazio"><p>Selecione uma mensagem para ler.</p></div>`;
    return `<h2>Caixa de entrada${nn ? ` <small>(${nn} não lida${nn > 1 ? "s" : ""})</small>` : ""}</h2><div class="cx${sel ? " det" : ""}"><div class="cxl"><div class="chips">${CXF.map(([k, l]) => `<button data-cf="${k}" class="${f == k ? "on" : ""}">${l}</button>`).join("")}</div>${nn ? `<button class="w mt6" id="mall">Marcar todas como lidas</button>` : ""}<div class="mlist">${L.map(lin).join("") || `<p class="my6">Nenhuma mensagem aqui.</p>`}</div></div>${det}</div>`
}
function cxBind() {
    document.querySelectorAll("[data-m]").forEach(b => b.onclick = () => { const m = (G.cx || []).find(x => x.id == +b.dataset.m); if (m) { m.lida = true; G.cxo = m.id } hub(1) });
    document.querySelectorAll("[data-cf]").forEach(b => b.onclick = () => { G.cxf = b.dataset.cf; G.cxo = 0; hub(1) });
    if ($("#cxv")) $("#cxv").onclick = () => { G.cxo = 0; hub(1) };
    if ($("#mall")) $("#mall").onclick = () => { G.cx.forEach(m => m.lida = true); hub(1) };
    if ($("#mnl")) $("#mnl").onclick = () => { const m = G.cx.find(x => x.id == G.cxo); if (m) m.lida = false; G.cxo = 0; hub(1) };
    if ($("#mdel")) $("#mdel").onclick = () => { G.cx = G.cx.filter(x => x.id != G.cxo); G.cxo = 0; hub(1) };
    if ($("#mac")) $("#mac").onclick = () => { const m = G.cx.find(x => x.id == G.cxo); if (m && m.acao == "treino") treino(); else if (m && m.acao == "conversa") conversa(m.ext); else if (m && m.acao == "contrato") contrato(m.ext, true); else if (m && m.acao == "mercado") { const e = m.ext || ""; if (["bus", "des", "pro", "ven", "olh", "his"].includes(e)) { G.mpv = ""; G.ng = null; mkt(e) } else { G.mt = "bus"; G.ng = null; mkt("bus", e) } } else if (m && m.acao) ir(m.acao) }
}
// Resumo da caixa na tela Início
function cxCard() {
    const n = (G.cx || []).filter(m => !m.lida); if (!n.length) return "";
    const top = n.slice().sort((a, b) => b.imp - a.imp || b.id - a.id).slice(0, 2);
    return `<div class="card"><b>📥 Caixa de entrada: ${n.length} nova${n.length > 1 ? "s" : ""}</b>${top.map(m => `<p class="my4">${CXT[m.tipo][0]} ${m.ass}</p>`).join("")}<button class="w mt6" id="cxo">Abrir a caixa de entrada</button></div>`
}
// ===== MENU PRINCIPAL: 7 seções com botões (embaixo no celular, à esquerda em tela grande; o CSS está em style.css) =====
const NAVT = [["ini", "🏠", "Início"], ["cx", "📥", "Caixa"], ["elc", "👥", "Elenco"], ["jog", "📅", "Jogos"], ["clb", "🏟️", "Clube"], ["jor", "📰", "Jornal"], ["mas", "⚙️", "Mais"]];
const NAVB = k => k == "ini" ? (G.ev != null || !!G.of) : k == "clb" ? (janela() || !!G.of || (G.pr || []).length > 0) : k == "jor" ? (G.jn || []).length > (G.jv || 0) : false;   // bolinha vermelha de aviso em cada botão
// Monta a tela com o menu: tab = seção ativa | html = conteúdo | side = painel da direita (só aparece em telas muito largas)
function shell(aba, html, side) {
    return `<div class="shell"><nav class="nav" aria-label="Menu principal">${NAVT.map(([k, i, l]) => `<button data-nv="${k}" class="${k == aba ? "on" : ""}"${k == aba ? ' aria-current="page"' : ""}><span class="ni">${i}</span><span class="nl">${l}</span>${k == "cx" ? cxBadge() : NAVB(k) && k != aba ? `<i class="bd"></i>` : ""}</button>`).join("")}</nav><main class="pane">${html}</main><aside class="side">${side || ""}</aside></div>`
}
function navBind() { document.querySelectorAll("[data-nv]").forEach(x => x.onclick = () => ir(x.dataset.nv)) }
function ir(t) { if (t == "cx" && G.nav != "cx") G.cxo = 0; G.nav = t; hub(1) }                                                                      // vai para uma seção do menu
function put(aba, html) {                                                                                   // telas internas (mercado, clube, copas...) também aparecem com o menu
    if (!G || !G.T) { $("#app").innerHTML = html; return }
    G.nav = aba; $("#app").innerHTML = shell(aba, html, sideHtml(aba)); navBind()
}
// Painel da direita (tela larga): próximo jogo, classificação e barras
function sideHtml(aba) {
    const g = G.mode == "nac" ? "A" : G.T[G.me].g, r = tab(g), p = r.findIndex(x => x.i == G.me), b = G.b;
    const lin = (x, k) => `<div class="row"><span>${k + 1}º ${G.T[x.i].n}</span><span>${x.P} pts</span></div>`;
    return `${aba == "ini" ? "" : `<div class="card"><b>Próximo jogo</b><p class="my4">${G.nxs || "—"}</p></div>`}<div class="card"><b>Classificação</b>${r.slice(0, 5).map(lin).join("")}${p >= 5 ? `<div class="row"><b>${p + 1}º ${G.T[G.me].n}</b><b>${r[p].P} pts</b></div>` : ""}</div>${aba == "ini" ? "" : `<div class="card">${bar("Torcida", b.t, "#C9A227")}${bar("Diretoria", b.d, "#5B3A6B")}${bar("Vestiário", b.v, "#4A5D3A")}</div>`}`
}
// Propostas pelo craque e Bola de Prata (aparecem no Início)
function propostas() {
    return `${G.of ? `<div class="card"><b>Proposta pelo craque ${G.T[G.me].s}</b><p class="my4">${G.of.c} oferece ${fmt(G.of.v)}.</p><div class="tg"><button id="of1">Vender</button><button id="of0">Recusar</button></div></div>` : ""}${G.st == "fim" && G.bpw ? `<div class="card"><b>Bola de Prata ${G.yr}</b><p class="my4">${G.bpw}</p></div>` : ""}`
}
const artCard = () => `<details class="card" open><summary><b>Artilharia</b></summary>${tp().map(([k, n]) => `<div class="row"><span>${k.replace("|", " · ")}</span><span>${n}</span></div>`).join("") || "<br>Nenhum gol ainda."}</details>`;
// ELENCO: todos os jogadores por posição; toque num jogador para abrir a ficha
const PEN = { mid: "midiático", ind: "indisciplinado", lid: "líder", pq: "pé-quente" };
function elencoHtml() {
    const me = G.T[G.me], tit = new Set(me.p.slice(0, 11)), POSN = { G: "Goleiros", D: "Defensores", M: "Meio-campistas", A: "Atacantes" };
    const lin = p => {
        const ks_ = p.q == "G" ? ATK.gk : ATK.out;
        const sus = p.inj > 0 && (p.cv || p.rd), les = p.inj > 0 && !sus, g = (G.art || {})[me.n + "|" + p.k] || 0;
        return `<details class="card pj"${p.k == G.elo ? " open" : ""}><summary><span class="pq">${p.q}</span><b>${p.k}</b>${tit.has(p) ? " ⭐" : ""}${les ? " 🩹" : ""}${sus ? " 🟥" : ""}<span class="nt">${Math.round(p.r)}</span><span>${mj(p)}</span></summary>${fichaAt(p)}<p class="my4"><b>Treino individual:</b> ${p.tf ? ATN[p.tf] + " (" + pctx(p, p.tf) + "%)" : "nenhum"}</p><div class="chips">${ks_.map(k => `<button data-tfa="${p.k}|${k}" class="${p.tf == k ? "on" : ""}">${ATN[k]}</button>`).join("")}${p.tf ? `<button data-tfa="${p.k}|-">Nenhum</button>` : ""}</div>
<div class="row my4"><span>Moral</span><b>${mj(p)} ${Math.round(p.mo)}</b></div>${motivos(p).map(motivoLi).join("")}<div class="tg mt6"><button data-cv="${p.n}">💬 Conversar</button><button data-ct="${p.n}">📄 Contrato</button></div>
<div class="row"><span>${p.n}${p.bs ? " · Bola de Prata" : ""}${p.pr ? " · promessa" : ""}</span><span>${p.ag} anos</span></div>
<div class="row"><span>Energia ${Math.round(p.e)}%</span><span>Moral ${Math.round(p.mo)}</span></div>
<div class="row"><span>Contrato: ${p.ct} ${p.ct == 1 ? "ano" : "anos"}</span><span>Salário ${fmt(wg(p))}/rodada</span></div>
<div class="row"><span>Valor de mercado</span><span>${fmt(val(p))}</span></div>
<div class="row"><span>Gols na temporada</span><span>${g}</span></div>${p.pe ? `<p class="my4">Personalidade: ${PEN[p.pe]}.</p>` : ""}${les ? `<p class="my4">Lesionado: volta em ${p.inj} ${p.inj == 1 ? "jogo" : "jogos"}.</p>` : ""}${sus ? `<p class="my4">Suspenso por ${p.inj} ${p.inj == 1 ? "jogo" : "jogos"}.</p>` : ""}</details>`
    };
    const tt = me.p.slice(0, 11), media = tt.reduce((a, p) => a + p.r, 0) / 11, fora = me.p.filter(p => p.inj > 0).length;
    const aviso = ELM ? `<div class="card"><b>${ELM}</b></div>` : ""; ELM = "";
    return `<h2>Elenco</h2>${aviso}${gestaoTopo()}<div class="card"><div class="row"><span>Jogadores</span><b>${me.p.length}</b></div><div class="row"><span>Nota média dos titulares</span><b>${media.toFixed(1)}</b></div><div class="row"><span>Folha salarial</span><b>${fmt(wages())}/rodada</b></div><div class="row"><span>Lesionados ou suspensos</span><b>${fora}</b></div></div><small class="db">⭐ titular · 🩹 lesionado · 🟥 suspenso. Toque num jogador para ver a ficha. A escalação é feita na prancheta, antes do jogo.</small>${["G", "D", "M", "A"].map(q => `<b class="db mt8">${POSN[q]}</b><div class="plist">${me.p.filter(p => p.q == q).sort((a, b) => b.r - a.r).map(lin).join("")}</div>`).join("")}`
}
// CLUBE: caixa, janela de transferências e atalhos
function clubeHtml() {
    const jn = janela() ? "🔓 janela de transferências ABERTA" : "🔒 janela fechada" + (G.st == "liga" && nextWin() ? " (abre na rodada " + nextWin() + ")" : "");
    return `<h2>Clube</h2><div class="card"><div class="row"><span>Caixa</span><b>${fmt(G.cash)}</b></div><small class="db">Folha salarial: ${fmt(wages())}/rodada</small><small class="db">${jn}</small></div>${G.of ? propostas() : ""}<button class="w mt8 g" id="mk">🛒 Mercado de transferências${(G.pr || []).length ? " (" + G.pr.length + " proposta" + (G.pr.length > 1 ? "s" : "") + ")" : ""}</button><button class="w mt8" id="cts">📄 Contratos (${G.T[G.me].p.filter(p => p.ct <= 1).length} acabando)</button><button class="w mt8" id="trn">🏋️ Treinamento: ${TFO[(G.tr || { f: "eq" }).f][0]}, ${TINT[(G.tr || { i: 1 }).i][0].toLowerCase()}</button><button class="w mt8" id="cb2">🏗️ Instalações do clube</button><button class="w mt8" id="tp">🏆 Sala de troféus (${G.hist.filter(h => h.t).length})</button>${G.cmp && (G.cmp.lib || G.cmp.cdb) ? `<button class="w mt8" id="cp2">🌎 Copas e Intercontinental</button>` : ""}`
}
// JORNAL: manchetes da semana, repercussão das suas decisões, bastidores e arquivo
function jornalHtml() {
    return `<h2>Jornal da Semana</h2><div class="card">${hlHtml()}${rxHtml()}${mnHtml()}${(G.nw || []).map(x => `<p class="my4">• ${x}</p>`).join("") || "<p>Sem novidades.</p>"}</div><button class="w mt8" id="jn1">📰 Arquivo do jornal${(G.jn || []).length ? " (" + G.jn.length + ")" : ""}</button><button class="w mt8" id="bsb">📋 Técnicos e bastidores</button>`
}
// MAIS: som, backup, guia, instalação, diagnóstico e dificuldade
function maisHtml() {
    return `<h2>Mais</h2><div class="card"><button class="w" id="snd">Som: ${SFX.on() ? "ligado" : "desligado"}</button><button class="w mt8" id="sv">Backup do save</button><button class="w mt8" id="rcv2">Restaurar backup automático</button><button class="w mt8" id="tu3">Rever o guia do técnico</button>${!instalado() && (DEFINST || ehIOS()) ? `<button class="w mt8" id="pwa3">📲 Instalar no celular</button>` : ""}<button class="w mt8" id="dg2">🔧 Diagnóstico do app (instalar e offline)</button><p class="lb6">Dificuldade da IA:</p><div class="tg">${["Fácil", "Normal", "Difícil"].map((l, i) => `<button data-d="${i}" class="${(G.dif == null ? 1 : G.dif) == i ? "on" : ""}">${l}</button>`).join("")}</div><button class="w mt8" id="nv">Nova carreira</button><small class="db mt6">Versão ${ver()}${instalado() ? " · instalado como app" : ""}</small></div>`
}
// Resultados da última rodada e jogos da próxima
function rnd() { if (G.st != "liga") return ""; const nm = i => G.T[i].n, last = G.m.filter(m => m.l && m.r == G.r - 1).map(m => `${nm(m.h)} ${m.gh} x ${m.ga} ${nm(m.a)}`), nx = G.F[G.r] ? G.F[G.r].map(([h, a]) => `${nm(h)} x ${nm(a)}`) : []; return `<details class="card" open><summary><b>Resultados da rodada</b></summary>${last.map(x => `<div>${x}</div>`).join("") || "<div>—</div>"}${nx.length ? `<b class="db mt6">Próxima rodada</b>${nx.map(x => `<div>${x}</div>`).join("")}` : ""}</details>` }

/* ===== 8. FLUXO DE RODADAS ================================================ */
// Efeito de um resultado nas barras e na moral. my/op = seus gols/gols do rival. lg=1 se for jogo de liga.
function after(my, op, lg) {
    const d = my > op ? 2 : my == op ? 1 : 0;                                   // 0 derrota, 1 empate, 2 vitória
    const mk_ = G.mode == "nac" ? .6 : 1;                                       // 38 rodadas: cada jogo pesa menos
    const k = (G.cl ? 1.5 : 1) * mk_ * (d < 2 ? [.8, 1, 1.25][G.dif == null ? 1 : G.dif] : 1); // clássico pesa mais; derrota pesa conforme a dificuldade
    G.b.t = cl(G.b.t + [-9, -1, 8][d] * k); G.b.v = cl(G.b.v + [-6, 0, 5][d] * k); G.b.d = cl(G.b.d + [-7, 0, 5][d] * k);
    if (lg) { const p = tab(G.T[G.me].g).findIndex(x => x.i == G.me); G.b.d = cl(G.b.d + Math.round((p < gn() ? 2 : -3) * mk_)) } // diretoria olha a meta
    mor(d);                                                                     // moral individual
    if (d == 2 && G.T[G.me].p.slice(0, 11).some(p => p.pe == "mid")) G.b.t = cl(G.b.t + 2);   // jogador midiático rende torcida nas vitórias
    if (d == 2) { const b_ = Math.round(wages() * .4); G.cash -= b_; led("bn", b_) }   // bicho: o elenco recebe prêmio pela vitória
    G.msg = ["Derrota amarga. A imprensa não perdoa.", "Empate magro.", "Vitória! A GS Bebel só fala do senhor."][d]
}
// MORAL INDIVIDUAL após um jogo: titulares sobem na vitória e caem na derrota; reservas fortes sofrem no banco
function mor(d) {
    G.form = (G.form || []).concat([d]).slice(-5);                              // últimos resultados (0 derrota, 1 empate, 2 vitória): a imprensa pergunta sobre fases boas e ruins
    const my = G.T[G.me], avg = my.p.slice(0, 11).reduce((a, p) => a + p.r, 0) / 11;
    my.p.forEach((p, i) => {
        if (p.inj || p.rd) return;
        if (i < 11) { p.mo = cl(p.mo + [-4, 1, 4][d]); p.jg = (p.jg || 0) + 1; p.bn = 0; if (p.pm) p.pm.c++ }          // jg = jogos seguidos como titular | bn = rodadas seguidas fora do time | pm = promessa
        else { p.jg = 0; p.bn = (p.bn || 0) + 1; p.mo = cl(p.mo - (p.r >= avg - 4 ? 3 : 1)) }
    });
    if (my.p.filter(p => p.mo < 30).length >= 3) G.b.v = cl(G.b.v - 2)          // 3+ insatisfeitos racham o vestiário
}
// Descanso entre rodadas: energia, lesões, moral, dinheiro, propostas, mercado
function rest() {
    const my = G.T[G.me];
    G.T.concat(G.O || [], G.I || []).forEach(t => {                              // todos os clubes (inclusive os da outra divisão e internacionais, que jogam copas)
        t.p.forEach(p => {
            p.e = Math.min(100, p.e + (t == my ? 12 + 3 * (nvl("ct") - 1) : [12, 24, 40][G.dif == null ? 1 : G.dif]));   // centro de treinamento: recupera mais // recupera energia (IA recupera mais no modo fácil)
            if (p.inj > 0) p.inj--; if (t == my && p.inj > 0 && !p.rd && nvl("med") >= 3) p.inj--; if (!p.inj) { p.rd = 0; p.cv = 0 }   // departamento médico cura mais rápido                                       // lesão/suspensão diminui
            if (t == my) p.mo = Math.round(p.mo + (G.b.v - p.mo) * .1)                          // moral tende ao clima do vestiário
        });
        if (t != my) best(t)                                                                    // IA reescala o melhor time disponível
    });
    G.mk = mkm();                                                                               // renova jogadores à venda
    treinar();                                                                                   // treinamento da semana: evolução, cansaço e risco de lesão
    treinoIA(); scoutar(); ofertasIA(); pedidos(); clausulas();                                                         // a IA treina; os olheiros trabalham; clubes fazem propostas pelos seus jogadores
    const inc = income(), wg = wages(), mt = maint(); G.cash += inc - wg - mt;   // receita - salários - manutenção das instalações
    G.ld = G.ld || { inc: 0, wg: 0, mt: 0, bn: 0, gt: 0 }; G.ld.inc += inc; G.ld.wg += wg; G.ld.mt += mt;
    G.lr = { inc, wg, mt, bn: G.rbn || 0, gt: G.rgt || 0 }; G.rbn = 0; G.rgt = 0;   // balanço da última rodada (o auxiliar mostra na tela inicial)
    if (G.cash < 0) G.b.d = cl(G.b.d - 3);                                                      // caixa negativo irrita a diretoria
    G.of = null;
    // IMPREVISTOS (12% por rodada) e ESCÂNDALOS (raros: mais chance com diretoria baixa e jogadores midiáticos/indisciplinados)
    if (G.ev == null && G.sc == null) {
        const med = my.p.slice(0, 11).filter(p => p.pe == "mid" || p.pe == "ind").length;
        if (G.r >= 3 && G.yr - (G.lsc || 0) >= 2 && Math.random() < .025 + (G.b.d < 40 ? .02 : 0) + med * .01) { G.sc = R(SC.length); G.lsc = G.yr }
        else if (Math.random() < .12) pickEv()
    }
    if (G.st == "liga" && G.r == Math.floor(G.F.length / 2)) midPlan();
    coachCheck();                                                                // diretorias da IA avaliam os técnicos
    if (G.st == "liga" && G.r > 0 && jw(G.r) && !jw(G.r - 1)) aiMarket();       // a janela do meio da temporada abriu: a IA negocia          // no meio da temporada a diretoria pode mudar o plano
    if (my.p.slice(0, 11).some(p => p.pe == "lid") && Math.random() < .5) G.b.v = cl(G.b.v + 1);   // líder ajuda o vestiário
    my.p.forEach(p => { if (p.pe == "ind" && Math.random() < .15) p.mo = cl(p.mo - 8) });        // indisciplinado se desmotiva fácil
    const s = my.p.find(p => p.n == my.s);                                                      // proposta pelo seu craque (só na janela)
    if (janela() && s && Math.random() < .3) G.of = { c: pk(G.T.filter(t => t != my)).n, v: Math.round(val(s) * (1.2 + R(5) / 10) / 1000) * 1000 }
}
const endSeason = () => G.mode == "nac" ? endNac() : endLg();                                   // fim da fase de liga conforme a competição
// AVANÇAR: joga a rodada (liga) ou o mata-mata
function adv() {
    G.tb = 0; G.pc = null;
    if (G.st == "liga") {
        if (wcDue()) return worldCup(hub);                                      // ano de Copa do Mundo: a rádio transmite os jogos do Brasil
        const ck = G.yr + "|" + G.r;                                            // jogo de copa antes da rodada?
        if (G.cdr !== ck) { const cm = cupPrep(G.r); if (cm) return playCup(cm); G.cdr = ck; cupAdvance(G.r) }
        let mine = null;
        G.F[G.r].forEach(([h, a]) => { if (h == G.me || a == G.me) mine = [h, a]; else rec(h, a, quick(h, a), 1) }); // joga os outros jogos
        const fin = () => { G.r++; rest(); if (G.b.d <= 0) return fired(); if (G.r >= G.F.length) return endSeason(); hub() };
        if (mine) play(mine[0], mine[1], g => { rec(mine[0], mine[1], g, 1); const me = mine[0] == G.me ? 0 : 1; after(g[me], g[1 - me], 1); h2hRec(G.T[mine[me ? 0 : 1]].n, g[me], g[1 - me]); matchAch(g, me, mine[0]); fin() });
        else { G.msg = "Dia de folga e de reunião com a diretoria. Aproveite a praia"; fin() }
    }
    else {                                                                      // mata-mata (Carioca)
        const w = []; let mine = null;
        G.K.forEach(([h, a]) => { if (h == G.me || a == G.me) mine = [h, a]; else w.push(win(h, a, quick(h, a))) });
        const fin = () => {
            rest(); const out = G.b.d <= 0, go = () => out ? fired() : hub();   // demissão só depois de fechar a rodada do mata-mata
            if (G.st == "final") {
                G.champ = w[0]; G.st = "fim";
                if (G.champ == G.me) { G.b.t = cl(G.b.t + 15); G.b.d = cl(G.b.d + 10); hist("Campeão", 1, 18); G.msg = "CAMPEÃO! A cidade parou. A diretoria quer renovar por dez anos. 🏆 Troféu na sala de troféus." }
                else { hist("Vice-campeão", 0, 6); G.msg = "Vice-campeão. A temporada foi digna." }
                G.msg += estDone(G.champ == G.me ? 0 : 1);
                return go()
            }
            if (!w.includes(G.me)) { G.st = "fim"; G.champ = win(w[0], w[1], quick(w[0], w[1])); G.msg = "Eliminado na semifinal. Xiiii. A diretoria reavalia o seu trabalho. Campeão: " + G.T[G.champ].n + "."; G.b.d = cl(G.b.d - 10); hist("Eliminado na semifinal", 0, 3); G.msg += estDone(2); return go() }
            G.K = [[w[0], w[1]]]; G.st = "final"; G.msg = "Você está na final!"; go()
        };
        if (mine) play(mine[0], mine[1], g => { const me = mine[0] == G.me ? 0 : 1, x = g[0] == g[1] && G.pw != null ? (G.pw ? [0, 1] : [1, 0]) : [...g]; w.push(win(mine[0], mine[1], x)); after(g[me], g[1 - me], 0); h2hRec(G.T[mine[me ? 0 : 1]].n, g[me], g[1 - me]); matchAch(g, me, mine[0]); fin() });
        else fin()
    }
}
// SIMULAR RODADAS: n rodadas (ou n=-1 até o fim). Escala o melhor time sozinho e para quando a janela de transferências abre.
function auto(n) {
    const my = G.T[G.me]; let prev = janela(), done = 0, opened = 0, evt = 0, wcs = 0;
    while (G.st == "liga" && G.r < G.F.length && (n < 0 || done < n)) {
        if (wcDue()) { wcs = 1; break }                                         // a Copa do Mundo é sempre ouvida (não é simulada em segundo plano)
        G.tb = 0; G.T.forEach(t => t.p.forEach(p => p.out = 0));
        best(my);                                                               // escalação automática
        cupAutoRound();                                                         // jogos de copa da rodada (Libertadores / Copa do Brasil)
        G.F[G.r].forEach(([h, a]) => {
            const g = quick(h, a, 1); rec(h, a, g, 1);
            if (h == G.me || a == G.me) { const i = h == G.me ? 0 : 1; G.cl = isCl(h, a); after(g[i], g[1 - i], 1) }
        });
        G.r++; rest(); done++;
        if (G.b.d <= 0) return fired();
        if (G.ev != null || G.sc != null) { evt = 1; break } const now = janela(); if (!prev && now) { opened = 1; break } prev = now // para ao abrir a janela
    }
    if (G.r >= G.F.length) return endSeason();
    G.msg = done + " rodada(s) simulada(s)." + (opened ? " A janela de transferências abriu!" : "") + (evt ? " Um imprevisto exige a sua decisão!" : "") + (wcs ? " A Copa do Mundo vai começar!" : "");
    hub()
}
// Fim da fase de liga do Carioca: classificados vão às semifinais
function endLg() {
    G.T.forEach(t => t.p.forEach(p => p.y = 0));
    const ar = tp()[0]; if (ar && ar[0].startsWith(G.T[G.me].n + "|")) { G.b.t = cl(G.b.t + 6); G.b.v = cl(G.b.v + 4) } // seu artilheiro = bônus
    const A = tab("A"), B = tab("B"), q = [A[0].i, A[1].i, B[0].i, B[1].i]; coachSeason([A.map(x => G.T[x.i]), B.map(x => G.T[x.i])]);
    if (!q.includes(G.me)) {
        const ps = tab(G.T[G.me].g).findIndex(x => x.i == G.me); G.st = "fim"; G.champ = bgKnock(q);   // o mata-mata é jogado em segundo plano
        if (ps < gn()) { G.b.d = cl(G.b.d + 6); G.msg = "Meta cumprida: " + (ps + 1) + "º lugar no grupo. A diretoria respira."; hist((ps + 1) + "º no grupo (meta cumprida)", 0, 2) } else { G.b.d = cl(G.b.d - 30); G.msg = "Fora do mata-mata e abaixo da meta."; hist("Fora do mata-mata", 0, -4) }
        G.msg += " Campeão: " + G.T[G.champ].n + "." + estDone(3);
        return G.b.d <= 0 ? fired() : hub()
    }
    G.K = [[A[0].i, B[1].i], [B[0].i, A[1].i]]; G.st = "semi"; G.msg = "Classificado! Semifinais: 1ºA x 2ºB e 1ºB x 2ºA."; hub()
}
// ===== CLUBE: PODER, INSTALAÇÕES, JOVENS PROMESSAS, IMPREVISTOS =====
// PODER DO CLUBE (G.cp, de 30 a 99): começa com a força do clube e cresce com resultados e instalações.
// Define a qualidade dos jogadores livres e dos garotos, a renda do clube e quais craques aceitam vir.
const clubForce = n => { const c = NAC.concat(NAB, CLUBS).find(c => c[0] == n); return c ? c[3] : 66 };   // força inicial de um clube
const facFor = f => { const l = Math.max(1, Math.min(3, Math.round((f - 55) / 12))); return { est: l, cat: l, ct: l, med: l } };   // clube forte já começa com boas instalações
const nvl = k => (G.fac && G.fac[k]) || 1;                                      // nível (1 a 5) de uma instalação



// Receita por rodada: torcida x estádio x poder do clube (Série B rende 40% menos)
const income = l => Math.round((G.b.t * 9000 - 300000) * infl() * CAPM[(l || nvl("est")) - 1] * (.6 + (G.cp || 60) / 150) * (G.div == "B" ? .6 : 1));
// Manutenção por rodada: cada nível acima do 1 custa dinheiro todo jogo
const maint = () => Math.round((nvl("est") + nvl("cat") + nvl("ct") + nvl("med") - 4) * 6000 * infl());
const cpTxt = () => G.cp < 55 ? "Clube pequeno." : G.cp < 70 ? "Clube de porte médio." : G.cp < 85 ? "Clube grande." : "Potência do futebol brasileiro.";

// Tela do clube: poder, caixa, manutenção e obras
function club() {
    let m = "";
    const draw = () => {
        const f = G.fac;
        put("clb", `<h2>Clube e instalações</h2>
<div class="card">${bar("Poder do clube", Math.round(G.cp), "#2D5BA8")}<small class="db">${cpTxt()} O poder cresce com resultados e obras, e define a qualidade dos jogadores que aceitam vir.</small>
<div class="row mt8"><span>Caixa: ${fmt(G.cash)}</span><span>Manutenção: ${fmt(maint())}/rod</span></div>${m ? `<p class="cp my4">${m}</p>` : ""}</div>
${FAC.map(([k, n, d, tx]) => `<div class="card"><div class="row"><b>${n}</b><span>${"▰".repeat(f[k])}${"▱".repeat(5 - f[k])}</span></div><small class="db">${d}</small><small class="db">Agora: ${tx(f[k] - 1)}${f[k] < 5 ? " · Próximo: " + tx(f[k]) : ""}</small>${f[k] < 5 ? `<button class="w mt8" data-u="${k}">Melhorar por ${fmt(UPC[f[k] - 1] * infl())}</button>` : `<p class="my4">Nível máximo.</p>`}</div>`).join("")}
<button class="w" id="cv2">Voltar ao clube</button>`);
        document.querySelectorAll("[data-u]").forEach(b => b.onclick = () => {
            const k = b.dataset.u; if (!(k in f) || f[k] >= 5) return;
            const c = UPC[f[k] - 1] * infl();
            if (G.cash < c) m = "Caixa insuficiente."; else { G.cash -= c; f[k]++; G.cp = Math.min(99, G.cp + 1); m = "Obra concluída!" }
            draw()
        });
        $("#cv2").onclick = () => ir(G.nav)
    };
    draw()
}
// CATEGORIAS DE BASE do seu clube: a cada temporada chegam garotos (devolve os nomes)
function youthIntake(my) {
    const L = nvl("cat"), out = [];
    for (let i = 0; i < [1, 1, 2, 2, 3][L - 1]; i++) {
        if (my.p.length >= 22) { const w = my.p.map((p, j) => j).filter(j => j > 10 && my.p[j].n != my.s && !my.p[j].pk).reduce((a, b) => a < 0 || my.p[b].r < my.p[a].r ? b : a, -1); if (w < 0) break; my.p.splice(w, 1) }  // elenco cheio: sai o pior reserva
        const k = pk(NK), p = np(pk(FN) + " " + k, k, pk(PS), Math.round(46 + (G.cp - 50) * .15 + L * 3) + R(10), 17 + R(3));    // força do garoto: nível da base + poder do clube
        if (Math.random() < L * .07 + (G.cp > 80 ? .05 : 0)) { p.r += 6; p.pk = 78 + L * 3 + R(6); out.push(p.n + " (joia)") } else out.push(p.n);
        p.ct = 3; p.mo = 80; p.bs = 1; my.p.push(p)
    }
    return out
}
const RAI = .90;                                                                                  // força dos reforços da IA em relação à média do time (junto com TRA, mantém o nível da liga estável)
// RENOVAÇÃO dos clubes da IA: veteranos saem, chegam reforços e garotos (mantém o nível do campeonato ao longo dos anos)
function refreshAI(t) {
    const avg = t.p.slice(0, 11).reduce((a, p) => a + p.r, 0) / 11;
    t.p.map((p, i) => ({ p, i })).filter(x => x.p.ag >= 31 && x.p.n != t.s).sort((a, b) => b.p.ag - a.p.ag).slice(0, 2).forEach(({ p, i }) => {   // os 2 mais velhos saem
        const k = pk(NK); t.p[i] = np(pk(FN) + " " + k, k, p.q, Math.round(avg * RAI) + R(7) - 3, 21 + R(6))                                    // reforço na mesma posição
    });
    const w = t.p.map((p, i) => i).filter(i => i > 10 && t.p[i].n != t.s && !t.p[i].pk).reduce((a, b) => a < 0 || t.p[b].r < t.p[a].r ? b : a, -1);          // pior reserva
    if (w >= 0) { const k = pk(NK); t.p[w] = np(pk(FN) + " " + k, k, t.p[w].q, Math.round(38 + (avg - 50) * .4) + R(12), 17 + R(3)) }         // vira garoto da base
}

function injectProsp() {
    G.mk = G.mk || mkm(); const all = G.T.concat(G.O || []), out = [];
    PROSP.filter(x => x[0] == G.yr).forEach(([y, n, q, c, r, ag, peak]) => {
        if (all.some(t => t.p.some(p => p.n == n))) return;                      // já existe no jogo
        G.mk = G.mk.filter(x => x.n != n);                                           // some do mercado se já estava lá
        const p = np(n, nk(n), q, r, ag); p.pk = peak; p.ct = 3; p.pr = 1; const t = all.find(t => t.n == c);
        if (!t) { G.mk.push(p); out.push("Jovem promessa à venda no mercado: " + n + " (" + c + ")."); return }   // clube fora da competição
        const rs = t.p.map((x, j) => j).filter(j => j > 10 && t.p[j].n != t.s), same = rs.filter(j => t.p[j].q == q), pool = same.length ? same : rs;
        if (!pool.length) return;
        t.p[pool.reduce((a, b) => t.p[b].r < t.p[a].r ? b : a)] = p;             // ocupa a vaga do pior reserva da posição
        out.push(t == G.T[G.me] ? "Joia da base do seu clube: " + n + "!" : "O jovem " + n + " desponta no " + c + ".")
    });
    G.pm = out
}

// ===== GUIA DO TÉCNICO (primeira carreira) E DICAS SOLTAS =====
const tutDone = () => rawSave("tbtut") == "1";                                  // o guia só aparece automaticamente se nunca foi concluído
const tutEnd = () => { G.tut = -1; try { localStorage.setItem("tbtut", "1") } catch (e) { } };
const tutCard = () => { if (G.tut == null || G.tut < 0 || !TUT[G.tut]) return ""; const [t, x] = TUT[G.tut]; return `<div class="card tut"><b>🎓 Guia do técnico (${G.tut + 1}/${TUT.length}) · ${t}</b><p class="my6">${x}</p><div class="tg"><button class="g" id="tu1">${G.tut + 1 < TUT.length ? "Entendi" : "Concluir"}</button><button id="tu2">Pular guia</button></div></div>` };
// Dica solta (uma por vez, só depois do guia): aparece na primeira vez que a situação acontece. Os textos estão em DICAS (dados.js).
function hintCard() {
    if (G.tut >= 0) return ""; const my = G.T[G.me], st = my.p.slice(0, 11);
    const c = [["evento", G.ev != null], ["janela", janela()], ["lesao", my.p.some(p => p.inj > 0 && !p.cv && !p.rd)], ["cansaco", st.reduce((a, p) => a + p.e, 0) / 11 < 70], ["contrato", G.st == "fim" || (G.r >= G.F.length * .6 && my.p.some(p => p.ct <= 1 && p.r >= 75))], ["copa", !!G.cmp && !!cupMine(G.r)]].find(([k, ok]) => ok && !G.dd[k]);
    if (!c) return ""; G.hi = c[0];
    return `<div class="card"><b>💡 Dica</b><p class="my4">${DICAS[c[0]]}</p><button class="w" id="hd">Entendi</button></div>`
}
const evTxt = x => x.replace(/\{r\}/g, G.evr || "o rival").replace(/\{p\}/g, G.evp || "um jogador").replace(/\{t\}/g, G.T[G.me].n).replace(/\{c\}/g, G.evc || "o técnico rival");   // troca {r} (rival) e {p} (jogador) pelo nome
// Escolhe o imprevisto: jogador midiático/indisciplinado (30%), provocação de rival (25%) ou evento comum
function pickEv() {
    const my = G.T[G.me], pm = my.p.slice(0, 11).filter(p => p.pe), roll = Math.random(), rec = G.evl || [];
    const idx = tag => { const a = EV.map((e, i) => e[3] == tag ? i : -1).filter(i => i >= 0), b = a.filter(i => !rec.includes(i)); return b.length ? b : a };   // evita repetir os últimos imprevistos
    if (roll < .3 && pm.length) { const pl = pk(pm); G.evp = pl.k; G.ev = pk(idx(pl.pe)) }                                              // jogador com personalidade (mid, ind, lid, pq)
    else if (roll < .55) { const cands = G.T.filter(t => t != my), ws = cands.map(t => 1 + ((G.rvl || {})[t.n] || 0) / 20 + (t.co && t.co.pf == "provocador" ? 2 : 0)), tot = ws.reduce((a, b2) => a + b2, 0); let x0 = Math.random() * tot, rt = cands[0]; for (let i = 0; i < cands.length; i++) { x0 -= ws[i]; if (x0 <= 0) { rt = cands[i]; break } } G.evr = rt.n; G.evc = rt.co ? rt.co.full : "o técnico"; G.ev = pk(idx(rt.co && rt.co.pf == "cavalheiro" ? "rive" : "riv")) }   // rival: provoca ou elogia, conforme o perfil do técnico
    else { const a = EV.map((e, i) => e[3] ? -1 : i).filter(i => i >= 0), b = a.filter(i => !rec.includes(i)); G.ev = pk(b.length ? b : a) }
    G.evl = rec.concat([G.ev]).slice(-12)
}


// Desenha o jornal em pixel art (canvas pequeno, ampliado sem suavizar). Edite as cores e posições à vontade.
function drawPaper(cv, head) {
    const c = cv.getContext("2d"); if (!c) return; const W = 160, Hh = 112;
    c.imageSmoothingEnabled = false;
    c.fillStyle = "#E8DCC0"; c.fillRect(0, 0, W, Hh);                           // papel
    c.fillStyle = "#2B2118"; c.fillRect(0, 0, W, 3); c.fillRect(0, Hh - 3, W, 3);
    c.font = "bold 11px monospace"; c.textAlign = "center"; c.textBaseline = "top"; c.fillText("O DIÁRIO DA BOLA", W / 2, 6);   // nome do jornal
    c.fillRect(6, 19, W - 12, 1); c.fillRect(6, 21, W - 12, 1);
    c.fillStyle = "#9B2D20"; c.fillRect(6, 25, 44, 9); c.fillStyle = "#F3EAD2"; c.font = "bold 8px monospace"; c.fillText("EXTRA!", 28, 26);   // tarja vermelha
    c.fillStyle = "#8A8A7A"; c.fillRect(6, 38, 44, 44);                         // foto
    c.fillStyle = "#C98F6B"; c.fillRect(22, 48, 12, 12); c.fillStyle = "#2B2118"; c.fillRect(22, 46, 12, 4); c.fillRect(16, 60, 24, 22);   // cabeça, cabelo e paletó
    c.fillStyle = "#F3EAD2"; c.fillRect(25, 60, 6, 10); c.fillStyle = "#9B2D20"; c.fillRect(27, 62, 2, 10);                      // camisa e gravata
    c.fillStyle = "#fff"; [[10, 42], [42, 66], [38, 42]].forEach(([x, y]) => { c.fillRect(x - 3, y, 7, 1); c.fillRect(x, y - 3, 1, 7) });   // flashes
    c.strokeStyle = "#2B2118"; c.lineWidth = 1; c.strokeRect(6.5, 38.5, 43, 43);
    c.fillStyle = "#2B2118"; c.textAlign = "left"; c.font = "bold 9px monospace";                                                // manchete quebrada em linhas
    const ls = []; let cur = ""; head.split(" ").forEach(w => { if ((cur + " " + w).trim().length > 17) { ls.push(cur); cur = w } else cur = (cur + " " + w).trim() }); ls.push(cur);
    ls.slice(0, 6).forEach((l, i) => c.fillText(l, 54, 26 + i * 10));
    for (let y = 88; y < 106; y += 5) { c.fillStyle = "rgba(43,33,24,.35)"; c.fillRect(6, y, W - 12 - R(30), 2) }                  // colunas de texto
}
// Tela do escândalo: aparece no lugar do hub e derruba a diretoria
function scandal() {
    const e = SC[G.sc];
    $("#app").innerHTML = `<h2>📰 EXTRA! EXTRA!</h2><div class="card"><canvas class="px" id="np" width="160" height="112"></canvas><p class="my6"><b>${e[0]}</b></p><p class="my4">${e[1]}</p><p class="cb my4">A diretoria está furiosa com o escândalo.</p>
<button class="w my4" id="s0">Pedir desculpas em público</button><button class="w my4" id="s1">Negar tudo e processar o jornal</button></div>`;
    drawPaper($("#np"), e[0]);
    const end = (t, v, m) => { const b = G.b, antes = { t: b.t, d: b.d, v: b.v, cash: G.cash }; b.d = cl(b.d - SCD); b.t = cl(b.t + t); b.v = cl(b.v + v); G.rep = cl(G.rep - 6); G.sc = null; G.msg = m; pub("Diário da Bola: " + e[0]); repercussao("Repercussão do escândalo", m + " A diretoria convocou uma reunião de emergência.", e[0], antes, ["Prestígio do técnico −6."], () => G.b.d <= 0 ? fired() : hub()) };
    $("#s0").onclick = () => end(3, -2, "Você pediu desculpas, mas a diretoria quase perdeu a paciência.");
    $("#s1").onclick = () => end(-4, 3, "Você bateu o pé e o elenco gostou, mas a diretoria ficou furiosa.")
}
// SEMANA DECISIVA: clássico, reta final e mata-mata. Devolve { key, why } ou null.
function decisive() {
    if (G.st == "fim") return null; let why = "";
    if (G.st == "liga") {
        const cm = G.cdr !== G.yr + "|" + G.r ? cupMine(G.r) : null;
        if (cm && cm.k == "k") why = cm.c == "lib" ? "Noite de Libertadores!" : "Jogo de Copa do Brasil: mata-mata!";
        else { const f = G.F[G.r].find(([h, a]) => h == G.me || a == G.me); if (!f) return null; if (isCl(f[0], f[1])) why = "É clássico!"; else if (G.r >= G.F.length - 3) why = "Reta final do campeonato!" }
    } else why = G.st == "final" ? "É a final!" : "É a semifinal!";
    return why ? { key: G.yr + G.st + G.r + (G.cdr === G.yr + "|" + G.r ? "l" : "c"), why } : null
}
const wkCard = () => { const d = decisive(); if (!d || G.wkd == d.key) return ""; return `<div class="card"><b>📅 Semana decisiva</b><p class="my6">${d.why} Como o professor prepara o time?</p><button class="w my4" id="wk0">Concentração no hotel</button><button class="w my4" id="wk1">Treino tático fechado</button><button class="w my4" id="wk2">Churrasco com o elenco</button></div>` };
// Preparação da semana: mexe em energia, moral, vestiário e dá um bônus de ânimo (tb) no jogo
function prep(k) {
    const my = G.T[G.me], d = decisive();
    const o = [{ e: 8, v: -2, tb: 1, m: 0, t: "A concentração deixou o elenco descansado, mas enjoado de hotel." }, { e: -5, v: 0, tb: 2, m: 0, t: "O treino tático deixou o time ligado no plano de jogo." }, { e: 4, v: 4, tb: 0, m: 6, t: "O churrasco aproximou o grupo e levantou o astral." }][k];
    my.p.forEach(p => { p.e = Math.max(15, Math.min(100, p.e + o.e)); p.mo = cl(p.mo + o.m) }); G.b.v = cl(G.b.v + o.v); G.wk = { tb: o.tb }; G.wkd = d ? d.key : null; G.msg = o.t; hub()
}
// META DE MEIO DE TEMPORADA: a diretoria muda o plano conforme a campanha
function midPlan() {
    if (G.gmid == G.yr) return; G.gmid = G.yr;
    const g = G.T[G.me].g, n = G.T.filter(t => t.g == g).length, base = gn(), pos = tab(g).findIndex(x => x.i == G.me) + 1;
    if (pos <= Math.max(1, base - 2)) { G.goal = Math.max(1, base - 2); G.msg = (G.msg || "") + " 📣 A diretoria ELEVOU a meta: agora o objetivo é " + (G.goal == 1 ? "terminar em 1º lugar." : "terminar entre os " + G.goal + " primeiros.") }
    else if (pos > base + 4) { G.goal = Math.min(n - 1, base + 4); G.msg = (G.msg || "") + " 📣 A diretoria REBAIXOU a meta: com a campanha ruim, o objetivo agora é terminar entre os " + G.goal + " primeiros." }
}
// ===== AUXILIAR TÉCNICO NA TELA INICIAL: balanço financeiro e onde investir =====
// Registra no balanço um valor recorrente: k = "bn" (bicho) ou "gt" (bilheteria de copa)
function led(k, v) { G.ld = G.ld || { inc: 0, wg: 0, mt: 0, bn: 0, gt: 0 }; G.ld[k] += v; if (k == "bn") G.rbn = (G.rbn || 0) + v; if (k == "gt") G.rgt = (G.rgt || 0) + v }
// Dicas do auxiliar (até 3), da mais importante para a menos importante. Cada "add(prioridade, texto)" é uma regra: edite os números à vontade.
function advisor() {
    const my = G.T[G.me], tips = [], inc = income(), fix = wages() + maint(), st = my.p.slice(0, 11), avgR = st.reduce((a, p) => a + p.r, 0) / 11;
    const cost = k => UPC[nvl(k) - 1] * infl(), can = (k, m) => nvl(k) < 5 && G.cash >= cost(k) * m;   // can: dá para pagar a próxima obra (com folga m vezes)?
    const add = (p, t) => tips.push({ p, t }), nf = x => x.toLocaleString("pt-BR");
    if (G.cash < 0) add(100, `⚠️ O caixa está no vermelho (${fmt(G.cash)}). A diretoria perde a paciência a cada rodada: segure obras e contratações e venda reservas na janela.`);
    else if (inc < 0) add(95, `Com a torcida tão fria, a receita por rodada está negativa (${fmt(inc)}). Vitórias e boa campanha são o melhor investimento agora.`);
    else if (inc - fix <= 0) add(90, `Os gastos fixos (salários ${fmt(wages())} + manutenção ${fmt(maint())}) já passam a receita de ${fmt(inc)} por rodada. Evite obras e contratos altos.`);
    const l = nvl("est"), cap = CAPS[l - 1], crowd = Math.round(G.b.t * 600);                         // estádio lotado = bilheteria travada
    if (l < 5 && crowd >= cap * .95) {
        const gain = income(l + 1) - inc, n = gain > 0 ? Math.ceil(cost("est") / gain) : 999;
        if (n > 6 * G.F.length) { }                                                                      // só se paga em muitas temporadas: o auxiliar não recomenda
        else if (can("est", 1.1)) add(80, `🏟️ O estádio (${nf(cap)} lugares) já lota: a torcida pede cerca de ${nf(crowd)}. Ampliar para ${nf(CAPS[l])} custa ${fmt(cost("est"))} e rende +${fmt(gain)} por rodada (retorno em ~${n} rodadas, ${(n / G.F.length).toFixed(1)} temporadas).`);
        else add(40, `🏟️ O estádio já lota (${nf(cap)} lugares). Quando o caixa chegar a ${fmt(cost("est") * 1.1)}, vale ampliar.`);
    }
    const old = my.p.filter(p => p.ag >= 31).length;                                                    // elenco velho: base
    if (old >= 3 && can("cat", 1.5) && 1999 - G.yr > 2) add(60, `Seu elenco está envelhecendo (${old} jogadores com 31+ anos). Categorias de base nível ${nvl("cat") + 1} (${fmt(cost("cat"))}) renovam o time sem pagar por craque.`);   // 1999 = último ano do jogo
    const hurt = my.p.filter(p => p.inj > 0 && !p.cv && !p.rd).length;                                  // lesões: departamento médico
    if (hurt >= 2 && can("med", 1.3)) add(65, `${hurt} jogadores no departamento médico. Subir para o nível ${nvl("med") + 1} (${fmt(cost("med"))}) reduz lesões e acelera a recuperação.`);
    const avgE = st.reduce((a, p) => a + p.e, 0) / 11;                                                  // cansaço: centro de treinamento
    if (avgE < 78 && can("ct", 1.3)) add(55, `Os titulares estão cansados (energia média ${Math.round(avgE)}%). O centro de treinamento nível ${nvl("ct") + 1} (${fmt(cost("ct"))}) recupera mais energia e faz o time evoluir mais.`);
    const w = st.reduce((a, p, i) => i > 0 && p.r < a.r ? p : a, st[1] || st[0]);                       // elo fraco do time e reforço
    const cand = (G.mk || []).filter(c => c.q == w.q && c.r >= w.r + 4 && val(c) <= G.cash * .6).sort((x, y) => y.r - x.r)[0];
    if (janela() && cand) add(70, `Janela aberta! ${w.k} (${w.q} ${Math.round(w.r)}) é o elo fraco do time. ${cand.n} (${cand.q} ${cand.r}, ${cand.ag} anos) custa ${fmt(val(cand))} e cabe no caixa.`);
    else if (!janela() && G.st == "liga" && nextWin() && w.r < avgR - 8) add(30, `${w.k} (${w.q} ${Math.round(w.r)}) é o elo fraco do time. Na próxima janela (rodada ${nextWin()}) vale procurar reforço para a posição.`);
    const ex = my.p.filter(p => p.ct <= 1 && p.r >= avgR - 3);                                          // contratos no fim
    if (ex.length && (G.st == "fim" || G.r >= G.F.length * .6)) add(50, `${ex.length} jogador(es) importante(s) com contrato no último ano (${ex.slice(0, 3).map(p => p.k).join(", ")}). Na virada da temporada você paga luvas para renovar; se não renovar, perde de graça. Reserve caixa.`);
    if (G.cash > Math.max(inc * 15, 2 * cost("est"))) {                                                 // caixa parado
        const k = FAC.map(f => f[0]).filter(x => nvl(x) < 5).sort((a, b) => nvl(a) - nvl(b))[0];
        if (k) add(45, `O caixa está folgado (${fmt(G.cash)}). O melhor investimento agora: ${FAC.find(f => f[0] == k)[1]} (nível ${nvl(k)} para ${nvl(k) + 1}, ${fmt(cost(k))}).`)
    }
    if (janela()) {                                                                                     // craque de outro clube que aceita vir
        const sp = p => Math.round(val(p) * 1.6 / 1000) * 1000;
        const s_ = G.T.filter(t => t != my).map(t => t.p.find(p => p.n == t.s)).filter(p => p && p.r <= G.cp + 20 && sp(p) <= G.cash * .8 && p.r > avgR + 3).sort((a, b) => b.r - a.r)[0];
        if (s_) add(42, `Craque à vista: ${s_.n} (${s_.q} ${Math.round(s_.r)}) aceita o seu clube e custa ${fmt(sp(s_))}.`)
    }
    return tips.sort((a, b) => b.p - a.p).slice(0, 3).map(x => x.t)
}
// Cartão da tela inicial: quanto o clube faturou e onde vale investir
// ===== PRELEÇÃO E OBSERVAÇÃO DO ADVERSÁRIO (auxiliar técnico) =====
// Próximo jogo do seu time: { opp, home, comp } ou null
function nextGame() {
    if (G.st == "liga") {
        const cm = G.cdr !== G.yr + "|" + G.r ? cupMine(G.r) : null;
        if (cm) { const my = G.T[G.me].n, o = byName(cm.h == my ? cm.a : cm.h); return o ? { opp: o, home: cm.h == my, comp: CUPN[cm.c] } : null }
        const f = G.F[G.r] && G.F[G.r].find(([h, a]) => h == G.me || a == G.me);
        return f ? { opp: G.T[f[0] == G.me ? f[1] : f[0]], home: f[0] == G.me, comp: "campeonato" } : null
    }
    if (G.st == "semi" || G.st == "final") { const f = G.K.find(([h, a]) => h == G.me || a == G.me); return f ? { opp: G.T[f[0] == G.me ? f[1] : f[0]], home: f[0] == G.me, comp: G.st == "final" ? "final" : "semifinal" } : null }
    return null
}
// Observa o adversário e devolve { html, tac }: estilo de jogo, craque, forma, desfalques e a tática sugerida. As frases da preleção ficam em PRL (dados.js).
function scout(opp, home, comp) {
    const my = G.T[G.me], f = FF(opp), st = opp.p.slice(0, 11), avg = k => { const a = st.filter((p, i) => f.r[i] == k); return a.length ? a.reduce((x, p) => x + p.r, 0) / a.length : 0 };
    const at = avg("A"), md = avg("M"), df = avg("D"), so = S(opp), sm = S(my), diff = so - sm;      // médias por setor e força dos dois times
    const estilo = at - df >= 4 ? "ofensivo" : df - at >= 4 ? "defensivo" : "equilibrado";           // estilo: onde o time é mais forte
    const star = opp.p.find(p => p.n == opp.s) || st.reduce((a, p) => p.r > a.r ? p : a);
    let tac = 0, why = "";                                                                          // tática sugerida (-1 retranca, 0 equilíbrio, 1 ataque)
    if (diff >= 4) { tac = estilo == "defensivo" ? 0 : -1; why = tac < 0 ? "O adversário é mais forte e ataca: feche a casa e jogue no contra-ataque." : "O adversário é mais forte, mas se fecha: equilíbrio, sem se expor." }
    else if (diff <= -4) { tac = estilo == "ofensivo" ? 0 : 1; why = tac > 0 ? "Somos mais fortes: ataque desde o início e não deixe o rival respirar." : "Somos mais fortes e eles atacam: equilibre e explore os espaços." }
    else { tac = estilo == "defensivo" ? 1 : 0; why = tac > 0 ? "Jogo parelho contra um time fechado: pressione e abra pelas pontas." : "Jogo parelho: equilíbrio e atenção aos detalhes." }
    const oti = opp.ti || { pr: 1, es: estilo == "ofensivo" ? 0 : estilo == "defensivo" ? 2 : 1, mc: 0 };      // instruções do rival (informação do auxiliar)
    let es = 1, bv = -9; TAC.estilo.forEach((x, i) => { const v = TM[i][oti.es] + (x[2].pg || 0) * .3; if (v > bv) { bv = v; es = i } });   // melhor estilo contra o estilo do rival
    const ti = { pr: oti.es == 3 ? 0 : diff <= -4 ? 2 : diff >= 4 ? 0 : 1, es, mc: star.r >= 90 ? 1 : 0 };      // contra bola longa a pressão alta não adianta; sendo mais forte, pressione; craque perigoso: individual
    const bonus = Math.round((TM[es][oti.es] + (TAC.estilo[es][2].pg || 0) * .3) * 1000) / 10;
    const oi = G.T.indexOf(opp), form = oi < 0 ? [] : G.m.filter(m => m.l && (m.h == oi || m.a == oi)).slice(-3).map(m => { const x = m.h == oi ? m.gh : m.ga, y = m.h == oi ? m.ga : m.gh; return x > y ? "V" : x == y ? "E" : "D" });
    const tired = st.filter(p => p.e < 70).length, hurt = opp.p.filter(p => p.inj > 0 && !p.cv).slice(0, 3).map(p => p.k);
    const fill = t => t.replace(/\{o\}/g, opp.n).replace(/\{p\}/g, star.k);
    const pre = [pk(PRL[estilo]), diff >= 4 ? pk(PRL.forte) : diff <= -4 ? pk(PRL.fraco) : "", pk(home ? PRL.casa : PRL.fora)].filter(Boolean).map(fill).join(" ");   // preleção do auxiliar
    const html = `<p class="my4"><b>${home ? "Em casa" : "Fora de casa"} contra o ${opp.n}</b> (${comp})</p>
<p class="my4">Força ${Math.round(so)} contra a nossa ${Math.round(sm)}: ${diff >= 4 ? "eles são mais fortes" : diff <= -4 ? "somos mais fortes" : "forças parecidas"}. Estilo <b>${estilo}</b> (ataque ${Math.round(at)}, meio ${Math.round(md)}, defesa ${Math.round(df)}).</p>
<p class="my4">⭐ Craque: <b>${star.k}</b> (${star.q} ${Math.round(star.r)}).${form.length ? " Últimos jogos: " + form.join(" ") + "." : ""}${tired >= 3 ? " Parte do time está cansada (" + tired + " titulares abaixo de 70% de energia)." : ""}${hurt.length ? " Desfalques: " + hurt.join(", ") + "." : ""}${G.rvn == opp.n ? " ⚔️ Chega com sangue nos olhos após a provocação!" : ""}</p>
${opp.co ? `<p class="my4">👔 Técnico: <b>${opp.co.full}</b> (${PERF[opp.co.pf].n.toLowerCase()}: ${PERF[opp.co.pf].d}).${(G.rvl || {})[opp.n] ? " Rivalidade " + rvLbl(opp.n) + "." : ""}</p>` : ""}
<p class="my4">🧩 O rival joga com <b>${TAC.estilo[oti.es][0].toLowerCase()}</b>, ${TAC.press[oti.pr][0].toLowerCase()} e ${TAC.marc[oti.mc][0].toLowerCase()}. Contra isso: <b>${TAC.estilo[es][0].toLowerCase()}</b>, ${TAC.press[ti.pr][0].toLowerCase()} e ${TAC.marc[ti.mc][0].toLowerCase()}${bonus > 0.2 ? " (vantagem de estilo de +" + bonus.toFixed(1) + "% de chance de gol)" : ""}.</p>
<p class="my6">🗣️ <b>Preleção:</b> ${pre}</p>
<p class="my4">Tática sugerida: <b>${["Retranca", "Equilíbrio", "Ataque"][tac + 1]}</b>. ${why}</p>`;
    return { html, tac, ti }
}
// Preleção para a prancheta (índices dos times do jogo que vai começar)
const scoutOf = (h, a) => { const mine = h == G.me; return scout(G.T[mine ? a : h], mine, G.pc ? CUPN[G.pc.c] : G.st == "liga" ? "campeonato" : G.st == "final" ? "final" : "semifinal") };
// Repercussão das suas decisões no Jornal da Semana (últimas rodadas)
const rxHtml = () => { const l = (G.rx || []).filter(x => x.y == G.yr && G.r - x.r <= 3).slice(-3).reverse(); return l.length ? `<b class="db mt6">Repercussão das suas decisões</b>${l.map(x => `<p class="my4 rx">📰 ${x.t}</p>`).join("")}` : "" };
// Cartão do auxiliar na tela inicial (recolhido): preleção do próximo jogo + finanças + dicas
const advCard = () => {
    const lr = G.lr, ld = G.ld || { inc: 0, wg: 0, mt: 0, bn: 0, gt: 0 }, tips = advisor(), ng = wcDue() ? null : nextGame(), sc = ng ? scout(ng.opp, ng.home, ng.comp) : null;
    G.tacS = sc ? sc.tac : G.tac; G.tiS = sc ? sc.ti : G.ti;
    const net = lr ? lr.inc + lr.gt - lr.wg - lr.mt - lr.bn : 0, ssn = ld.inc + ld.gt, gst = ld.wg + ld.mt + ld.bn, dc = G.cash - (G.cs == null ? G.cash : G.cs);
    return `<details class="card"><summary><b>🧑‍🏫 Auxiliar técnico</b> · preleção, finanças e ${tips.length ? tips.length + " dica(s)" : "contas em dia"}</summary>
${sc ? `<b class="db mt8">⚽ Próximo jogo</b>${sc.html}${G.tac != sc.tac || JSON.stringify(G.ti) != JSON.stringify(sc.ti) ? `<button class="w mt8" id="sgt">Aplicar a tática sugerida</button>` : `<p class="my4">✅ Você já está na tática sugerida.</p>`}` : ""}
<b class="db mt8">💰 Finanças</b>
${lr ? `<p class="my6">Última rodada: faturou ${fmt(lr.inc + lr.gt)}${lr.gt ? " (com bilheteria de copa)" : ""} e gastou ${fmt(lr.wg + lr.mt + lr.bn)} (salários ${fmt(lr.wg)}, manutenção ${fmt(lr.mt)}${lr.bn ? ", bicho " + fmt(lr.bn) : ""}). Saldo: <b class="${net < 0 ? "cb" : ""}">${net >= 0 ? "+" : ""}${fmt(net)}</b>.</p>` : `<p class="my6">Ainda sem rodadas jogadas. Previsão por rodada: receita ${fmt(income())} e gastos fixos ${fmt(wages() + maint())}.</p>`}
<p class="my4">📈 <b>Temporada ${G.yr}:</b> faturou ${fmt(ssn)} e gastou ${fmt(gst)} em salários, manutenção e bicho. O caixa variou ${dc >= 0 ? "+" : ""}${fmt(dc)} desde o início (inclui compras, vendas, obras e prêmios).${G.pzs ? " 🏆 Premiações de competições: +" + fmt(G.pzs) + "." : ""}</p>
${tips.length ? `<b class="db mt6">Onde vale investir:</b>${tips.map(t => `<p class="my4">💡 ${t}</p>`).join("")}` : `<p class="my4">💡 Nada urgente: as contas estão sob controle.</p>`}
<div class="tg mt8"><button id="ad1">Clube e instalações</button>${janela() ? `<button id="ad2">Mercado</button>` : ""}</div></details>`
};
// Cartão do imprevisto no hub
const evCard = () => { if (G.ev == null || !EV[G.ev]) return ""; const e = EV[G.ev]; return `<div class="card"><b>⚠️ Imprevisto</b><p class="my6">${evTxt(e[0])}</p><button class="w my4" id="ev0">${e[1][0]}</button><button class="w my4" id="ev1">${e[2][0]}</button></div>` };
// Aplica os efeitos da opção escolhida
function aplicaEv(e) {
    const my = G.T[G.me];
    if (e.t) G.b.t = cl(G.b.t + e.t); if (e.d) G.b.d = cl(G.b.d + e.d); if (e.v) G.b.v = cl(G.b.v + e.v);
    if (e.c) G.cash += Math.round(e.c * 1e6 * infl());
    if (e.m) my.p.forEach(p => p.mo = cl(p.mo + e.m));
    if (e.e) my.p.forEach(p => p.e = Math.max(15, Math.min(100, p.e + e.e)));
    if (e.rv && G.evr) { G.rvn = G.evr; G.rvl = G.rvl || {}; G.rvl[G.evr] = Math.min(100, (G.rvl[G.evr] || 0) + 25) }                                           // o rival que provocou vira alvo: próximo jogo = clássico
    if (e.sm) { const x = my.p.find(p => p.n == my.s); if (x) x.mo = cl(x.mo + e.sm) }
    if (e.y && my.p.length < 22) { const p = youth(pk(["D", "M", "A"])); p.r += 8; p.pk = 82; p.ct = 3; my.p.push(p) }
}
// Publica uma manchete no Jornal da Semana (a tela inicial mostra as das últimas rodadas)
// k = tipo (lg campeonato, lib, cdb, int, wc, n decisões) | v = prêmio | cel = dados da comemoração (para rever a animação)
function pub(t, k, v, cel) {
    G.rx = (G.rx || []).concat([{ t, r: G.r, y: G.yr }]).slice(-8);
    G.jn = (G.jn || []).concat([Object.assign({ y: G.yr, k: k || "n", h: t, v: v || 0 }, cel ? { cel } : {})]).slice(-160)                  // arquivo permanente do jornal
}
// Tela de repercussão: reação das pessoas, manchete no jornal e efeito nas barras (antes = { t, d, v, cash } de antes da decisão)
function repercussao(titulo, reacao, manchete, antes, extra, next) {
    const b = G.b, f = (l, v) => `<span class="${v < 0 ? "cb" : v > 0 ? "cp" : ""}">${l} ${sg(v)}</span>`, dc = G.cash - antes.cash;
    $("#app").innerHTML = `<h2>${titulo}</h2><div class="card"><b>🗣️ Reação</b><p class="my4">${reacao}</p><b>📰 Nos jornais</b><p class="my4 rx">${manchete}</p><b>📊 Efeito</b><p class="my4">${f("Torcida", b.t - antes.t)} · ${f("Diretoria", b.d - antes.d)} · ${f("Vestiário", b.v - antes.v)}${dc ? ` · <span class="${dc < 0 ? "cb" : "cp"}">Caixa ${dc > 0 ? "+" : ""}${fmt(dc)}</span>` : ""}</p>${(extra || []).map(x => `<p class="my4">${x}</p>`).join("")}<button class="g w" id="rc">Voltar ao clube</button></div>`;
    $("#rc").onclick = next
}
// Responde a um imprevisto: aplica os efeitos e mostra a repercussão (reação + manchete + barras). A manchete também vai para o Jornal da Semana.
function resolveEv(k) {
    const o = EV[G.ev][k + 1], b = G.b, antes = { t: b.t, d: b.d, v: b.v, cash: G.cash }, e = o[1], ex = [];
    aplicaEv(e);
    if (e.m) ex.push("Moral do elenco " + sg(e.m) + "."); if (e.e) ex.push("Energia do elenco " + sg(e.e) + "."); if (e.sm) ex.push("Moral do craque " + sg(e.sm) + ".");
    if (e.y) ex.push("🧒 Um garoto promissor chegou ao elenco.");
    if (e.rv && G.evr) ex.push("⚔️ O próximo jogo contra o " + G.evr + " vira clássico, e o rival promete chegar com sangue nos olhos.");
    const rea = evTxt(o[2]), man = evTxt(o[3] || o[2]);
    pub(man); G.msg = rea; G.ev = null;
    repercussao("Repercussão", rea, man, antes, ex, () => G.b.d <= 0 ? fired() : hub())
}
// Joga o mata-mata em segundo plano (quando o seu time não participa) e devolve o campeão
function bgKnock(q) { const f = (x, y) => win(x, y, quick(x, y)); return f(f(q[0], q[3]), f(q[2], q[1])) }

// ===== COPAS: LIBERTADORES E COPA DO BRASIL =====
// Só no modo Brasileirão. Os 4 primeiros da Série A vão à Libertadores do ano seguinte (G.lq). Copa do Brasil existe de 1989 em diante.
// Os jogos acontecem antes de certas rodadas do campeonato (veja LIBG, LIBK e CDBK) e cansam o elenco: use o rodízio!
const byName = n => G.T.find(t => t.n == n) || (G.O || []).find(t => t.n == n) || (G.I || []).find(t => t.n == n) || (G.cmp && G.cmp.int && G.cmp.int.eu && G.cmp.int.eu.n == n ? G.cmp.int.eu : null);   // acha um time pelo nome
const pairUp = ns => { const t = []; for (let i = 0; i + 1 < ns.length; i += 2) t.push({ a: ns[i], b: ns[i + 1], l1: null, l2: null, w: null, pw: null }); return t };   // monta os confrontos
// Libertadores do ano: 4 brasileiros (1 por grupo) + 12 clubes internacionais; 4 grupos de 4 (ida e volta), depois mata-mata
function buildLib() {
    if (MD != "nac" || G.yr < 1960 || !G.I) return null;
    const A = G.div == "B" ? G.O : G.T, q = (G.lq && G.lq.length >= 4 ? G.lq : A.slice().sort((x, y) => y.str - x.str).slice(0, 4).map(t => t.n)).slice(0, 4);
    const ints = G.I.map(t => t.n).sort(() => Math.random() - .5);
    return { yr: G.yr, gr: [0, 1, 2, 3].map(i => [q[i]].concat(ints.slice(i * 3, i * 3 + 3))), m: [], ks: -1, ties: [], log: [], champ: null }
}
// Copa do Brasil (1989+): 20 clubes da Série A + 12 da Série B, sempre com o seu clube
// Copa Intercontinental (1960–1999): campeão da Libertadores x campeão europeu do ano, em jogo único no dia INTR
function buildInt(champ) {
    if (MD != "nac" || G.yr < 1960 || G.yr > 1999 || !champ) return null;
    const e = EUC[G.yr - 1960], eu = mk([[e[0], e[1], "E", e[2] - 3, "EUR"]])[0];      // -3: equilibra o confronto (historicamente a América do Sul venceu mais da metade)
    return { yr: G.yr, a: champ, b: eu.n, eu, g: null, pw: null, champ: null }
}
function buildCdb() {
    if (MD != "nac" || G.yr < 1989) return null;
    const A = G.div == "B" ? G.O : G.T, B = G.div == "B" ? G.T : G.O, my = G.T[G.me].n;
    let b = B.slice().sort((x, y) => y.str - x.str).slice(0, 12).map(t => t.n); if (G.div == "B" && !b.includes(my)) b[11] = my;
    return { yr: G.yr, ks: 0, ties: pairUp(A.map(t => t.n).concat(b).sort(() => Math.random() - .5)), log: [], champ: null }
}
// Jogo rápido entre dois times (objetos), sem entrar na artilharia
const quickT = (H, A) => { const r = sim(H, A, 0, 0, 10); tire(H); tire(A); return r.g };
// Jogos de copa marcados para a rodada r: { c: copa, h: mandante, a: visitante, k: "g" grupo | "k" mata-mata, leg: 1 ida | 2 volta }
function cupMatches(r) {
    const o = [], L = G.cmp && G.cmp.lib, C = G.cmp && G.cmp.cdb;
    if (L && !L.champ) {
        if (L.ks < 0) { const md = LIBG.indexOf(r); if (md >= 0) { const rd = rr([0, 1, 2, 3])[md]; L.gr.forEach((g, gi) => rd.forEach(([x, y]) => o.push({ c: "lib", h: g[x], a: g[y], k: "g", gi }))) } }
        else if (L.ks < 3) { const sl_ = LIBK[L.ks]; if (r == sl_[0]) L.ties.forEach((t, ti) => o.push({ c: "lib", h: t.a, a: t.b, k: "k", ti, leg: 1 })); else if (r == sl_[1]) L.ties.forEach((t, ti) => o.push({ c: "lib", h: t.b, a: t.a, k: "k", ti, leg: 2 })) }
    }
    if (C && !C.champ && CDBK[C.ks]) { const sl_ = CDBK[C.ks]; if (r == sl_[0]) C.ties.forEach((t, ti) => o.push({ c: "cdb", h: t.a, a: t.b, k: "k", ti, leg: 1 })); else if (r == sl_[1]) C.ties.forEach((t, ti) => o.push({ c: "cdb", h: t.b, a: t.a, k: "k", ti, leg: 2 })) }
    const I = G.cmp && G.cmp.int; if (I && !I.champ && r == INTR) o.push({ c: "int", h: I.a, a: I.b, k: "f" });          // final única da Intercontinental, em campo neutro
    return o.filter(m => byName(m.h) && byName(m.a))
}
const cupMine = r => { if (!G.cmp) return null; const my = G.T[G.me].n; return cupMatches(r).find(m => m.h == my || m.a == my) || null };   // o seu jogo de copa na rodada r
// Guarda o resultado (g = [gols do mandante, gols do visitante])
function cupRec(m, g) {
    const o = G.cmp[m.c]; if (m.k == "f") { o.g = [g[0], g[1]]; return }
    if (m.k == "g") o.m.push({ gi: m.gi, h: m.h, a: m.a, gh: g[0], ga: g[1] });
    else { const t = o.ties[m.ti]; if (m.leg == 1) t.l1 = [g[0], g[1]]; else t.l2 = [g[0], g[1]] }       // ida: [gols de a, gols de b] | volta: [gols de b, gols de a]
}
// Quem passa no confronto: agregado, depois pênaltis (t.pw) ou sorteio pela força
function tieWin(t) {
    const x = (t.l1 ? t.l1[0] : 0) + (t.l2 ? t.l2[1] : 0), y = (t.l1 ? t.l1[1] : 0) + (t.l2 ? t.l2[0] : 0);
    if (x != y) return x > y ? t.a : t.b; if (t.pw) return t.pw;
    const p = byName(t.a), q = byName(t.b); return Math.random() < p.str / (p.str + q.str) ? t.a : t.b
}
// Tabela de um grupo da Libertadores
const grpRows = (L, gi) => L.gr[gi].map(n => { let P = 0, J = 0, GD = 0, GF = 0; L.m.filter(x => x.gi == gi && (x.h == n || x.a == n)).forEach(x => { const f = x.h == n ? x.gh : x.ga, c = x.h == n ? x.ga : x.gh; J++; GF += f; GD += f - c; P += f > c ? 3 : f == c ? 1 : 0 }); return { n, P, J, GD, GF } }).sort((a, b) => b.P - a.P || b.GD - a.GD || b.GF - a.GF);

// Depois de todos os jogos da rodada r: fecha a fase e monta a seguinte
function cupAdvance(r) {
    const L = G.cmp && G.cmp.lib, C = G.cmp && G.cmp.cdb;
    if (L && !L.champ) {
        if (L.ks < 0 && r == LIBG[5]) {                                         // fim da fase de grupos: 2 primeiros de cada grupo
            const t = [0, 1, 2, 3].map(gi => grpRows(L, gi)); L.top = t;
            L.ks = 0; L.ties = pairUp([t[0][0].n, t[1][1].n, t[1][0].n, t[0][1].n, t[2][0].n, t[3][1].n, t[3][0].n, t[2][1].n])
        } else if (L.ks >= 0 && L.ks < 3 && r == LIBK[L.ks][1]) {
            const w = L.ties.map(tieWin); L.ties.forEach((t, i) => t.w = w[i]); L.log.push({ s: STG.lib[L.ks], ties: JSON.parse(JSON.stringify(L.ties)) });
            if (L.ks == 2) { L.champ = w[0]; cupDone("lib"); G.cmp.int = buildInt(L.champ) } else { L.ks++; L.ties = pairUp(w) }
        }
    }
    const I = G.cmp && G.cmp.int;
    if (I && !I.champ && r == INTR) { const pa = byName(I.a), g = I.g || [0, 0]; I.champ = g[0] > g[1] ? I.a : g[1] > g[0] ? I.b : (I.pw || (Math.random() < pa.str / (pa.str + I.eu.str) ? I.a : I.b)); cupDone("int") }
    if (C && !C.champ && CDBK[C.ks] && r == CDBK[C.ks][1]) {
        const w = C.ties.map(tieWin); C.ties.forEach((t, i) => t.w = w[i]); C.log.push({ s: STG.cdb[C.ks], ties: JSON.parse(JSON.stringify(C.ties)) });
        if (C.ks == 4) { C.champ = w[0]; cupDone("cdb") } else { C.ks++; C.ties = pairUp(w.slice().sort(() => Math.random() - .5)) }
    }
}
// Registra uma conquista/vice de copa no histórico do técnico (sem contar como "temporada")
function histCup(comp, t, dr) { G.hist.push({ yr: G.yr, club: G.T[G.me].n, comp, res: t ? "Campeão" : "Vice-campeão", t: t ? 1 : 0 }); if (G.hist.length > 60) G.hist.shift(); G.rep = cl((G.rep || 0) + dr); G.cp = Math.max(30, Math.min(99, (G.cp || 60) + dr / 4)) }
// ===== ARQUIVO DO JORNAL E EDIÇÃO ESPECIAL (animação de campeão) =====
const JI = { lg: "🏟️", lib: "🌎", cdb: "🏅", int: "🌍", wc: "⚽", n: "📰" };
const hlHtml = () => { const e = (G.jn || []).filter(x => x.y == G.yr && x.cel).slice(-1)[0]; return e ? `<p class="hl">🏆 ${e.h}</p>` : "" };   // manchete em destaque do seu último título do ano
// Arquivo do jornal: tudo o que saiu (campeonatos, copas, prêmios e suas decisões), com a animação dos seus títulos para rever
function jornal() {
    const l = (G.jn || []).map((x, i) => Object.assign({ i }, x)).reverse(); let ano = null;
    const fy = (v, y) => { const o = G.yr; G.yr = y; const r = fmt(v); G.yr = o; return r };
    put("jor", `<h2>📰 Arquivo do jornal</h2>${l.length ? "" : `<div class="card"><p>Ainda não saiu nada. As manchetes dos campeonatos, das copas e das suas decisões ficam guardadas aqui.</p></div>`}${l.map(x => { const h = x.y != ano ? `<b class="db mt8">${ano = x.y}</b>` : ""; return h + `<div class="card jn"><p class="my4">${JI[x.k] || "📰"} ${x.h}</p>${x.v ? `<small class="cp">💰 ${fy(x.v, x.y)}</small>` : ""}${x.cel ? `<button class="mt6" data-j="${x.i}">🎬 Rever a comemoração</button>` : ""}</div>` }).join("")}<button class="w mt8" id="jb">Voltar ao clube</button>`);
    document.querySelectorAll("[data-j]").forEach(b => b.onclick = () => celebra(G.jn[+b.dataset.j].cel, jornal));
    $("#jb").onclick = () => ir(G.nav)
}
// EDIÇÃO ESPECIAL: primeira página em pixel art com a manchete em destaque e os jogadores comemorando com o troféu.
// e = { w: manchete curta, u: competição e ano, h: texto, s: complemento, c: cor da camisa, sh: cor do calção (opcional) }. Edite cores, posições e tempos à vontade.
function celebra(e, next) {
    SFX.play("festa");
    $("#app").innerHTML = `<h2>📰 EDIÇÃO ESPECIAL</h2><div class="card"><canvas class="px" id="cel" width="160" height="132"></canvas><p class="my6"><b>${e.h}</b></p>${e.s ? `<p class="my4">${e.s}</p>` : ""}<button class="w mt8" id="cc">Continuar</button></div>`;
    $("#cc").onclick = next;
    const cv = $("#cel"), c = cv && cv.getContext && cv.getContext("2d"); if (!c) return;
    const W = 160, H = 132, jc = e.c || "#2E7D32", lum = x => { const n = parseInt(x.slice(1), 16) || 0; return ((n >> 16) * 299 + ((n >> 8) & 255) * 587 + (n & 255) * 114) / 1000 };
    const light = lum(jc) > 170, sh = e.sh || (light ? "#1F2937" : "#F5F5F5"), tr = light ? "#222222" : "#F5F5F5", skins = ["#C98F6B", "#8D5A3B", "#E0B48F", "#6B4429", "#D9A27A", "#A56A45", "#F0C8A0"], hairs = ["#2B2118", "#111111", "#5A3A1A", "#1B1B1B"];
    const lines = []; let cur = ""; String(e.w || "CAMPEÃO!").split(" ").forEach(w => { if ((cur + " " + w).trim().length > 15) { lines.push(cur); cur = w } else cur = (cur + " " + w).trim() }); lines.push(cur);
    const PH = 48, top = 32 + 13 * Math.min(lines.length, 3) + 3, gy = top + PH - 4;                                                   // top = início da foto | gy = chão
    const conf = Array.from({ length: 46 }, () => ({ x: R(160), y: R(132), v: .3 + Math.random() * .7, c: pk(["#F2C500", "#C0392B", "#2E7D32", "#1E4DA1", "#FFFFFF", "#E67E22"]), w: 1 + R(2) }));
    const crowd = Array.from({ length: 70 }, () => ({ x: 8 + R(144), y: top + 2 + R(26), c: pk(["#C0392B", "#F2C500", "#EEEEEE", "#2E7D32", "#1E4DA1"]) }));
    const pl = [24, 44, 62, 80, 98, 116, 136].map((x, i) => ({ x, sk: skins[i % 7], hr: hairs[i % 4], ph: i * 1.3 }));
    const draw = t => {
        c.imageSmoothingEnabled = false; c.textBaseline = "top"; c.textAlign = "center";
        c.fillStyle = "#E8DCC0"; c.fillRect(0, 0, W, H);                                                              // papel
        c.fillStyle = "#2B2118"; c.fillRect(0, 0, W, 3); c.fillRect(0, H - 3, W, 3); c.font = "bold 10px monospace"; c.fillText("O DIÁRIO DA BOLA", W / 2, 5); c.fillRect(6, 17, W - 12, 1);
        c.fillStyle = Math.floor(t / 350) % 2 ? "#9B2D20" : "#D14A3A"; c.fillRect(6, 20, 68, 9);                    // tarja piscando
        c.fillStyle = "#F3EAD2"; c.font = "bold 7px monospace"; c.fillText("EDIÇÃO ESPECIAL", 40, 21);
        c.fillStyle = "#2B2118"; c.textAlign = "right"; c.fillText(String(e.u || ""), W - 6, 21); c.textAlign = "center";
        c.font = "bold " + (12 + (Math.floor(t / 260) % 2)) + "px monospace";                                         // manchete pulsando
        lines.slice(0, 3).forEach((l, i) => { c.fillStyle = "#B8860B"; c.fillText(l, W / 2 + 1, 32 + i * 13 + 1); c.fillStyle = "#2B2118"; c.fillText(l, W / 2, 32 + i * 13) });
        c.fillStyle = "#1B2A49"; c.fillRect(6, top, 148, PH); c.fillStyle = "#2F6B2F"; c.fillRect(6, gy - 5, 148, 9);        // foto: arquibancada e gramado
        crowd.forEach((d, i) => { if (((Math.floor(t / 180) + i) % 9) < 7) { c.fillStyle = d.c; c.fillRect(d.x, d.y, 2, 2) } });
        c.fillStyle = "#3C8A3C"; for (let x = 6; x < 154; x += 16) c.fillRect(x, gy - 5, 8, 9);
        pl.forEach((p, i) => {
            const mid = i == 3, jmp = Math.max(0, Math.sin(t / 150 + p.ph)) * (mid ? 3 : 7), x = p.x, y = gy - 18 - jmp, a = Math.floor(t / 210 + i) % 3;
            c.fillStyle = "rgba(0,0,0,.35)"; c.fillRect(x - 4, gy, 9, 1);                                               // sombra
            c.fillStyle = "#1B1B1B"; c.fillRect(x - 3, y + 17, 3, 1); c.fillRect(x + 1, y + 17, 3, 1);
            c.fillStyle = p.sk; c.fillRect(x - 3, y + 14, 2, 3); c.fillRect(x + 1, y + 14, 2, 3);                      // pernas
            c.fillStyle = sh; c.fillRect(x - 3, y + 11, 7, 4);                                                           // calção
            c.fillStyle = jc; c.fillRect(x - 3, y + 5, 7, 6); if (i % 2 == 0) { c.fillStyle = tr; c.fillRect(x - 3, y + 8, 7, 1) }   // camisa
            c.fillStyle = p.sk; c.fillRect(x - 2, y, 5, 5); c.fillStyle = p.hr; c.fillRect(x - 2, y, 5, 2);            // cabeça e cabelo
            c.fillStyle = p.sk;                                                                                            // braços para cima
            if (mid || a == 1) { c.fillRect(x - 5, y + (mid ? -1 : 1), 2, mid ? 8 : 6); c.fillRect(x + 4, y + (mid ? -1 : 1), 2, mid ? 8 : 6) }
            else if (a == 0) { c.fillRect(x - 5, y + 1, 2, 6); c.fillRect(x + 4, y + 6, 2, 3) } else { c.fillRect(x + 4, y + 1, 2, 6); c.fillRect(x - 5, y + 6, 2, 3) }
            c.fillStyle = jc; c.fillRect(x - 5, y + (mid ? 5 : 5), 2, 2); c.fillRect(x + 4, y + 5, 2, 2);               // mangas
            if (mid) {                                                                                                     // o capitão levanta o troféu
                const ty = y - 13 + Math.sin(t / 120) * 1.5;
                c.fillStyle = "#F2C500"; c.fillRect(x - 4, ty, 9, 6); c.fillRect(x - 6, ty + 1, 2, 3); c.fillRect(x + 5, ty + 1, 2, 3); c.fillRect(x - 1, ty + 6, 3, 4); c.fillRect(x - 3, ty + 10, 7, 2);
                c.fillStyle = "#FFF3A0"; c.fillRect(x - 3, ty + 1, 1, 4); c.fillStyle = "#B8860B"; c.fillRect(x + 2, ty + 2, 2, 3);
                if (Math.floor(t / 160) % 2) { c.fillStyle = "#FFFFFF"; [[-9, -2], [9, 1], [0, -6]].forEach(([dx, dy]) => { c.fillRect(x + dx - 2, ty + 3 + dy, 5, 1); c.fillRect(x + dx, ty + 1 + dy, 1, 5) }) }
            }
        });
        c.strokeStyle = "#2B2118"; c.lineWidth = 1; c.strokeRect(6.5, top + .5, 147, PH - 1);
        [[12, top + 4], [146, top + 8], [30, top + 34], [128, top + 32]].forEach(([x, y], k) => { if (((Math.floor(t / 130) + k * 3) % 7) < 2) { c.fillStyle = "#FFFFFF"; c.fillRect(x - 3, y, 7, 1); c.fillRect(x, y - 3, 1, 7) } });   // flashes
        for (let y = top + PH + 4; y < H - 6; y += 5) { c.fillStyle = "rgba(43,33,24,.35)"; c.fillRect(6, y, W - 12 - ((y * 7) % 30), 2) }   // colunas de texto
        conf.forEach(q => { c.fillStyle = q.c; c.fillRect(q.x + Math.sin(t / 300 + q.y) * 2, (q.y + t * q.v * .05) % H, q.w, 2) })      // confete
    };
    const reduz = typeof matchMedia == "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;       // quem prefere menos movimento vê só a imagem
    if (reduz) return draw(1800);
    let t0 = null; const loop = now => { if (cv.isConnected === false) return; if (t0 == null) t0 = now; draw(now - t0); requestAnimationFrame(loop) };
    requestAnimationFrame(loop)
}
// ===== PREMIAÇÃO, ARQUIVO DO JORNAL E COMEMORAÇÃO =====
// Premiação em dinheiro (PREM, em dados.js): entra no caixa e no balanço da temporada. mi = milhões antes da inflação.
function prize(mi) { const v = Math.round(mi * 1e6 * infl()); G.cash += v; G.pzs = (G.pzs || 0) + v; return v }
// Cria a "edição especial" de um título seu: entra na fila de comemorações (G.cq) e no arquivo do jornal
function titulo(k, w, u, h, s_, v, o = {}) {
    const e = Object.assign({ k, w, u, h, s: s_, n: G.T[G.me].n, c: G.T[G.me].c }, o);
    G.cq = (G.cq || []).concat([e]).slice(-4); pub(h + (v ? " 🏆 Premiação: " + fmt(v) + "." : ""), k, v, e);
    msg("cmp", "Título: " + u, h + (v ? " Premiação: " + fmt(v) + "." : ""), { k: "tit|" + k + "|" + u, imp: 1, acao: "jor", rot: "Ver o jornal" })
}
// Copa decidida: premiação, manchetes no jornal e histórico
function cupDone(c) {
    const o = G.cmp[c], my = G.T[G.me].n, nm = CUPN[c], f = c == "int" ? { a: o.a, b: o.b } : o.ties[0], champ = o.champ, vice = f.a == champ ? f.b : f.a, P = PREM[c], log = o.log || [];
    G.chm = (G.chm || []).concat([{ yr: G.yr, c, n: champ }]).slice(-40);
    const inT = ts => (ts || []).some(t => t.a == my || t.b == my);
    const lv = (() => {                                                           // até onde o seu clube foi e quanto isso rende
        if (champ == my) return [P.camp, "campeão"]; if (vice == my) return [P.vice, "vice-campeão"];
        if (c == "lib" && o.gr.flat().includes(my)) return inT((log[1] || {}).ties) ? [P.semi, "semifinalista"] : inT((log[0] || {}).ties) ? [P.quartas, "eliminado nas quartas"] : [P.grupos, "eliminado na fase de grupos"];
        if (c == "cdb") for (let k = 3; k >= 0; k--) if (log[k] && inT(log[k].ties)) return [P.r[k], "eliminado " + ["na 1ª fase", "nas oitavas", "nas quartas", "na semifinal"][k]];
        return null
    })();
    const v = lv ? prize(lv[0]) : 0, top = nm.toUpperCase() + " " + G.yr;
    if (champ == my) {
        histCup(nm, 1, c == "lib" ? 22 : c == "int" ? 16 : 14); G.b.t = cl(G.b.t + 12); G.b.d = cl(G.b.d + 8); unlock(c);
        G.msg = (G.msg || "") + " 🏆 CAMPEÃO DA " + nm.toUpperCase() + "! Premiação: " + fmt(v) + ".";
        titulo(c, c == "int" ? "CAMPEÃO DO MUNDO!" : c == "lib" ? "CAMPEÃO DA AMÉRICA!" : "CAMPEÃO DA COPA DO BRASIL!", top, my.toUpperCase() + " É CAMPEÃO DA " + nm.toUpperCase() + " " + G.yr + (vice ? " SOBRE O " + vice.toUpperCase() : "") + "!", "Premiação da competição: " + fmt(v) + ".", v)
    } else {
        if (vice == my) { histCup(nm, 0, c == "int" ? 4 : 6); G.msg = (G.msg || "") + " Vice-campeão da " + nm + ". Premiação: " + fmt(v) + "." }
        else if (lv && c != "int") G.msg = (G.msg || "") + " " + nm + ": " + lv[1] + ". Premiação: " + fmt(v) + "."
        pub(top + ": " + champ.toUpperCase() + " É CAMPEÃO" + (vice ? " E DEIXA O " + vice.toUpperCase() + " COM O VICE" : "") + "." + (lv ? " Seu clube: " + lv[1] + " (premiação " + fmt(v) + ")." : ""), c, v);
        if (lv) msg("cmp", nm + " " + G.yr + ": " + lv[1], "O " + champ + " ficou com o título. Seu clube terminou como " + lv[1] + ". Premiação: " + fmt(v) + ".", { k: "cup|" + c + "|" + G.yr, acao: "jog", rot: "Ver as copas" })
    }
}
// Simula os jogos da rodada sem o seu time e devolve o seu jogo (se houver)
function cupPrep(r) {
    if (!G.cmp) return null; const my = G.T[G.me].n, k = G.yr + "|" + r; let mine = null;
    cupMatches(r).forEach(m => { if (m.h == my || m.a == my) mine = m; else if (G.cdp !== k) { G.nt = m.k == "f" ? 1 : 0; cupRec(m, quickT(byName(m.h), byName(m.a))); G.nt = 0 } });
    G.cdp = k; return mine
}
// Efeito de um jogo de copa do seu time: pesa menos que o campeonato, rende bilheteria em casa e bicho na vitória
function cupAfter(gm, go, m, home) {
    const d = gm > go ? 2 : gm == go ? 1 : 0;
    G.b.t = cl(G.b.t + [-4, 0, 5][d]); G.b.v = cl(G.b.v + [-3, 0, 3][d]); G.b.d = cl(G.b.d + [-3, 0, 3][d]); mor(d);
    if (home && m.k != "f") { const g_ = Math.round(income() * 1.2); G.cash += g_; led("gt", g_) } if (d == 2) { const b_ = Math.round(wages() * .4); G.cash -= b_; led("bn", b_) }   // bilheteria e bicho da copa
    G.msg = CUPN[m.c] + ": " + ["derrota", "empate", "vitória"][d] + " (" + gm + " x " + go + ")."
}
// Joga o seu jogo de copa com tela cheia (prancheta, partida, relatório, imprensa)
function playCup(m) {
    const my = G.T[G.me], home = m.h == my.n, opp = byName(home ? m.a : m.h), key = G.yr + "|" + G.r;
    const t = m.k == "k" ? G.cmp[m.c].ties[m.ti] : null, leg2 = !!t && m.leg == 2, ag = leg2 ? t.l1[1] - t.l1[0] : 0;   // ag = vantagem do mandante da volta no agregado
    G.T.push(opp); const oi = G.T.length - 1, hi = home ? G.me : oi, ai = home ? oi : G.me;                          // o rival entra na lista só durante o jogo
    const fin1 = m.k == "f"; G.nt = fin1 ? 1 : 0; G.noArt = 1; G.pc = { c: m.c, k: m.k, leg: m.leg };                         // a coletiva usa isso para perguntar sobre a copa
    play(hi, ai, g => {
        G.noArt = 0; G.pc = null; G.nt = 0; G.T.pop();
        if (fin1 && g[0] == g[1] && G.pw != null) G.cmp.int.pw = G.pw == 0 ? m.h : m.a;
        if (leg2 && g[0] - g[1] + ag == 0 && G.pw != null) t.pw = G.pw == 0 ? m.h : m.a;                             // pênaltis decidiram a vaga
        cupRec(m, g); const me = home ? 0 : 1;
        cupAfter(g[me], g[1 - me], m, home); matchAch(g, me, hi); h2hRec(opp.n, g[me], g[1 - me]);
        G.cdr = key; cupAdvance(G.r); hub()
    }, leg2 || fin1 ? 1 : 0, ag)
}
// Simulação automática das copas na rodada atual (usada por "Simular rodadas")
function cupAutoRound() {
    if (!G.cmp) return; const k = G.yr + "|" + G.r; if (G.cdr === k) return;
    const m = cupPrep(G.r);
    if (m) { const my = G.T[G.me], home = m.h == my.n, opp = byName(home ? m.a : m.h); G.T.push(opp); const oi = G.T.length - 1; G.noArt = 1; G.nt = m.k == "f" ? 1 : 0; const g = home ? quick(G.me, oi, 1) : quick(oi, G.me, 1); G.noArt = 0; G.nt = 0; G.T.pop(); cupRec(m, g); cupAfter(home ? g[0] : g[1], home ? g[1] : g[0], m, home); h2hRec(opp.n, home ? g[0] : g[1], home ? g[1] : g[0]) }
    G.cdr = k; cupAdvance(G.r)
}
// Retrospecto contra um adversário (vitórias, empates, derrotas)
function h2hRec(n, gm, go) { G.h2h = G.h2h || {}; const r = G.h2h[n] = G.h2h[n] || [0, 0, 0]; r[gm > go ? 0 : gm == go ? 1 : 2]++ }
// Tela das copas: tabelas, confrontos e campeões
function cups() {
    const my = G.T[G.me].n, L = G.cmp && G.cmp.lib, C = G.cmp && G.cmp.cdb, I = G.cmp && G.cmp.int;
    const tie = t => `<div class="row my4 ${t.a == my || t.b == my ? "cp" : ""}"><span>${t.a} <small>${t.l1 ? t.l1[0] + "-" + t.l1[1] : "?"} / ${t.l2 ? t.l2[1] + "-" + t.l2[0] : "?"}</small> ${t.b}</span><span>${t.w ? "➜ " + t.w : ""}</span></div>`;
    const grp = L && L.ks < 0 ? L.gr.map((g, gi) => `<b class="db mt6">Grupo ${"ABCD"[gi]}</b>` + grpRows(L, gi).map((x, i) => `<div class="row ${x.n == my ? "cp" : ""}"><span>${i + 1}. ${x.n}</span><span>${x.P} pts · ${x.J} j · SG ${x.GD}</span></div>`).join("")).join("") : "";
    const logs = c => (c.log || []).map(l => `<b class="db mt6">${l.s}</b>` + l.ties.map(tie).join("")).join("");
    const st = (c, k) => c.champ ? "🏆 Campeão: " + c.champ : (k == "lib" ? (L.ks < 0 ? "Fase de grupos" : STG.lib[L.ks]) : STG.cdb[C.ks]);
    put("jog", `<h2>🌎 Copas</h2>
${L ? `<div class="card"><b>Libertadores ${L.yr}</b><small class="db">${st(L, "lib")} · ${L.gr.flat().includes(my) ? "seu clube participa" : "seu clube não se classificou"}</small>${grp}${L.ks >= 0 && !L.champ ? `<b class="db mt6">${STG.lib[L.ks]}</b>` + L.ties.map(tie).join("") : ""}${logs(L)}</div>` : ""}
${C ? `<div class="card"><b>Copa do Brasil ${C.yr}</b><small class="db">${st(C, "cdb")}</small>${!C.champ ? `<b class="db mt6">${STG.cdb[C.ks]}</b>` + C.ties.map(tie).join("") : ""}${logs(C).slice(-1200)}</div>` : ""}
${!L && !C ? `<div class="card"><p>Nenhuma copa neste ano.</p></div>` : ""}
${I ? `<div class="card"><b>Copa Intercontinental ${I.yr}</b><small class="db">${I.champ ? "🏆 Campeão: " + I.champ : "Decisão na última rodada, em campo neutro"}</small><div class="row my4 ${I.a == my || I.b == my ? "cp" : ""}"><span>${I.a} x ${I.b}</span><span>${I.g ? I.g[0] + " x " + I.g[1] + (I.pw ? " (pên.: " + I.pw + ")" : "") : "?"}</span></div></div>` : ""}
<div class="card"><b>Campeões anteriores</b>${(G.chm || []).slice().reverse().slice(0, 10).map(x => `<div class="row my4"><span>${x.yr} · ${CUPN[x.c]}</span><span>${x.n}</span></div>`).join("") || "<p class=\"my4\">Ainda não há.</p>"}</div>
<button class="w" id="cvb">Voltar ao clube</button>`);
    $("#cvb").onclick = () => ir(G.nav)
}


const achGet = () => { try { return JSON.parse(localStorage.getItem("tbach") || "{}") } catch (e) { return {} } };
// Desbloqueia uma conquista (devolve true se for nova) e avisa no hub
function unlock(id) {
    const a = achGet(); if (a[id]) return false; const x = ACH.find(z => z[0] == id); if (!x) return false;
    a[id] = (G && G.yr) || 1; try { localStorage.setItem("tbach", JSON.stringify(a)) } catch (e) { }
    if (G) G.ac = (G.ac || []).concat(x[1]); return true
}
function achScreen(back) {
    const a = achGet(), n = Object.keys(a).length;
    $("#app").innerHTML = `<h2>🏅 Conquistas</h2><div class="card"><b>${n} de ${ACH.length} desbloqueadas</b></div>${ACH.map(([id, nm, d]) => `<div class="card"><div class="row"><b>${a[id] ? nm : "🔒 " + nm.replace(/^\S+\s/, "")}</b><span>${a[id] ? "✅ " + a[id] : ""}</span></div><small class="db">${d}</small></div>`).join("")}<button class="w" id="ab">Voltar</button>`;
    $("#ab").onclick = back
}
// Conquistas ligadas a um jogo: g = [seus gols, gols do rival], me = seu lado, h = índice do mandante
function matchAch(g, me, h) {
    const gm = g[me], go = g[1 - me], md = G.md || {};
    if (gm - go >= 5) unlock("gole"); if (gm > go && md.mdef >= 2) unlock("vira"); if (md.pens && G.pw != null && ((G.pw == 0) == (h == G.me))) unlock("pen")
}


const chGet = () => { try { return JSON.parse(localStorage.getItem("tbch") || "{}") } catch (e) { return {} } };
// Avalia o desafio no fim de cada temporada (t = foi título, x = { pos, rel, acc } do campeonato)
function chEval(t, x) {
    const c = G.ch; if (!c || c.done || c.fail) return; const d = CH.find(z => z.id == c.id); if (!d) return;
    c.n++; if (t) c.t = (c.t || 0) + 1; if (x.pos != null && G.div == "A" && x.pos < (d.top || 0)) c.ok = (c.ok || 0) + 1;
    let ok = false, lose = false;
    if (d.tipo == "acesso") { ok = !!x.acc; lose = !ok && c.n >= d.prazo }
    else if (d.tipo == "naocair") { lose = !!x.rel; ok = !lose && c.n >= d.prazo }
    else if (d.tipo == "top") { ok = (c.ok || 0) >= d.qtd; lose = !ok && (c.n >= d.prazo || (c.ok || 0) + d.prazo - c.n < d.qtd) }
    else if (d.tipo == "titulo") { ok = (c.t || 0) >= d.qtd; lose = !ok && c.n >= d.prazo }
    if (ok) { c.done = 1; const h = chGet(); h[d.id] = G.yr; try { localStorage.setItem("tbch", JSON.stringify(h)) } catch (e) { } unlock("des1"); if (Object.keys(h).length >= 3) unlock("des3"); G.rep = cl(G.rep + 10); G.b.d = cl(G.b.d + 10) }
    else if (lose) c.fail = 1
}
const chCard = () => {
    const c = G.ch; if (!c) return ""; const d = CH.find(z => z.id == c.id); if (!d) return "";
    return `<div class="card"><b>🎯 Desafio: ${d.n}</b><p class="my4">${d.d}</p><p class="my4">${c.done ? "✅ <b>Desafio cumprido!</b>" : c.fail ? "❌ Desafio não cumprido. A carreira continua!" : "Temporada " + (c.n + 1) + " de " + d.prazo + (d.qtd > 1 ? " · progresso " + (d.tipo == "top" ? c.ok || 0 : c.t || 0) + "/" + d.qtd : "")}</p></div>`
};
function chalScreen() {
    const done = chGet();
    $("#app").innerHTML = `<h2>🎯 Desafios</h2><p>Escolha um desafio: o jogo começa já no clube e na época certos, com meta e prazo.</p>${CH.map((c, i) => `<div class="card"><div class="row"><b>${c.n}</b><span>${done[c.id] ? "✅" : ""}</span></div><small class="db">${c.d}</small><button class="g w mt8" data-c="${i}">Aceitar desafio</button></div>`).join("")}<button class="w" id="cbk">Voltar</button>`;
    document.querySelectorAll("[data-c]").forEach(b => b.onclick = () => {
        const c = CH[+b.dataset.c]; G = null; MD = c.mode; DD = c.dec; DF = 1;
        const T = c.mode == "nac" ? mk(c.div == "B" ? NAB : NAC) : mk(), i = T.findIndex(t => t.n == c.club);
        newGame(NM || "Professor", i, T, c.div); G.ch = { id: c.id, n: 0, ok: 0, t: 0 }; hub()
    });
    $("#cbk").onclick = start
}

// ===== TROFÉUS, PRESTÍGIO E PROPOSTAS DE EMPREGO =====
// Registra a temporada no histórico e ajusta o prestígio do treinador (G.rep, de 0 a 100).
// res = texto do resultado | t = 1 se foi título | dr = quanto o prestígio sobe (ou cai)
function hist(res, t, dr) {
    const x = G.lx || {}, cp0 = G.cp || 60; G.lx = null;                       // x = { pos, rel, acc } guardado no fim do campeonato
    G.hist.push({ yr: G.yr, club: G.T[G.me].n, comp: compName(), res, t: t ? 1 : 0 }); if (G.hist.length > 60) G.hist.shift();
    G.rep = cl((G.rep == null ? 20 : G.rep) + dr); G.cp = Math.max(30, Math.min(99, (G.cp || 60) + dr / 4))   // resultados mexem no poder do clube
    const nt = G.hist.filter(h => h.t).length;                                  // conquistas
    if (t) { unlock("t1"); if (nt >= 3) unlock("t3"); if (nt >= 5) unlock("t5"); if (cp0 < 70) unlock("peq"); if (/Série B/.test(res)) unlock("b") }
    if (x.acc) unlock("sob"); if (G.lsc == G.yr && G.b.d > 0) unlock("esc");
    chEval(t, x)                                                                // desafio
}
// ===== COPA DO MUNDO NARRADA =====
// Nos anos de Copa (WCY, em dados.js) a rádio GS Bebel transmite os jogos do Brasil. Você só ouve: a seleção é formada pelos melhores
// jogadores do campeonato (inclusive os seus!), que ficam fora do clube durante a Copa. Dá para pular a transmissão.
function wcDue() { return G.st == "liga" && !!WCY[G.yr] && G.wcy !== G.yr && G.r >= Math.floor(G.F.length * .45) }   // a Copa começa um pouco antes do meio da temporada
// Seleção brasileira: 22 convocados (os melhores por posição entre todos os clubes brasileiros)
const wcReal = y => (WCR[y] || "").split(";").filter(Boolean).map(x => { const [n, q, r] = x.split(","); return [n.trim(), q.trim(), +r] });   // núcleo real da Copa do ano
// Seleção brasileira: 22 convocados. Primeiro o NÚCLEO REAL da época (WCR); depois, por DESEMPENHO, os melhores do campeonato (nota + gols na temporada).
function wcBrazil() {
    const mine = G.T[G.me], all = G.T.concat(MD == "nac" ? (G.O || []) : []).flatMap(t => t.p.map(p => ({ p, t }))), take = [], used = new Set(), need = { G: 3, D: 7, M: 6, A: 6 }, cap = { G: 2, D: 5, M: 4, A: 4 };   // cap: máximo de craques da época por posição (o resto das vagas é por desempenho)
    const goals = x => (G.art || {})[x.t.n + "|" + x.p.k] || 0;
    wcReal(G.yr).sort((a, b) => b[2] - a[2]).slice(0, 12).forEach(([n, q, r]) => {       // núcleo: os 12 maiores craques da época; as demais vagas vão por desempenho
        if (need[q] == null || need[q] <= 0 || cap[q] <= 0) return; cap[q]--;
        const f = all.find(x => x.p.n == n), x = f ? (f.p.inj ? null : f) : { p: np(n, nk(n), q, r, 27), t: null };     // existe no jogo: usa o do jogo (machucado fica de fora) | não existe: entra como jogador real sem clube
        if (!x) return; x.core = true; take.push(x); need[q]--; used.add(x.p)
    });
    ["G", "D", "M", "A"].forEach(q => all.filter(x => x.p.q == q && !x.p.inj && !used.has(x.p)).sort((a, b) => (b.p.r + 1.5 * goals(b)) - (a.p.r + 1.5 * goals(a))).slice(0, need[q]).forEach(x => { x.merit = true; take.push(x); used.add(x.p) }));   // convocados por desempenho
    const cp = x => Object.assign({}, x.p, { e: 100, y: 0, inj: 0, rd: 0, out: 0, mo: 80, o: x.p, own: x.t == mine });   // cópia: a Copa não gasta a energia do clube
    const by = q => take.filter(x => x.p.q == q).sort((a, b) => (b.p.r + (b.core ? 12 : 0)) - (a.p.r + (a.core ? 12 : 0))).map(cp), g_ = by("G"), d_ = by("D"), m_ = by("M"), a_ = by("A");
    const p = [g_[0], ...d_.slice(0, 4), ...m_.slice(0, 3), ...a_.slice(0, 3), g_[1], d_[4], d_[5], m_[3], m_[4], a_[3], a_[4]].filter(Boolean);   // 11 titulares em 4-3-3 + banco
    return { t: { n: "Brasil", c: "#C9A227", g: "S", p, nat: "BRA", str: p.slice(0, 11).reduce((a, x) => a + x.r, 0) / 11 }, all: take, core: take.filter(x => x.core), merit: take.filter(x => x.merit) }
}
// Seleção adversária com elenco gerado (f = força)
function wcOpp(n, c, f) {
    const u = new Set(), p = [];
    for (let i = 0; i < 16; i++) { let k, nm; do { nm = pk(FN); k = pk(NK) } while (u.has(k)); u.add(k); p.push(np(nm + " " + k, k, PS[i], f + 2 + R(13) - 6 - (i > 10 ? 5 : 0) + (i == 9 ? 8 : 0))) }
    return { n, c, g: "S", p, nat: n, str: p.slice(0, 11).reduce((s, x) => s + x.r, 0) / 11 }
}
// Jogo rápido do mata-mata (sem narração): w = 0 mandante avança, 1 visitante avança
function wcQuick(H, A) { const g = quickT(H, A); if (g[0] != g[1]) return { sc: g, w: g[0] > g[1] ? 0 : 1 }; return { sc: g, w: Math.random() < H.str / (H.str + A.str) ? 0 : 1, pens: true } }
// Sorteia uma disputa de pênaltis (5 para cada lado, depois alternados)
function shootSim(H, A) {
    const ord = [H, A].map(T => T.p.slice(0, 11).map((p, i) => i).filter(i => FF(T).r[i] != "G").sort((x, y) => T.p[y].r - T.p[x].r));
    const ks = [], gl = [0, 0], tk = [0, 0]; let s = R(2);
    for (let n = 0; n < 60; n++) {
        const T = s ? A : H, O = s ? H : A, p = T.p[ord[s][tk[s] % ord[s].length]], g = O.p[0];
        const pr = Math.max(.55, Math.min(.92, .75 + (p.r - 75) / 250 - (g.r - 75) / 500 + (dv(p, "fri") + dv(p, "fin") * .5) / 700 - (dv(g, "fri") * .5 + dv(g, "ref")) / 900)), r0 = Math.random(), r = r0 < pr ? "g" : r0 < pr + (1 - pr) * .6 ? "d" : "f";
        if (r == "g") gl[s]++; tk[s]++; ks.push({ s, k: p.k, gk: g.k, r, a: gl[0], b: gl[1], t: T.n });
        const rem = x => Math.max(0, 5 - tk[x]);
        if (tk[0] < 5 || tk[1] < 5) { if (gl[0] > gl[1] + rem(1) || gl[1] > gl[0] + rem(0)) break } else if (tk[0] == tk[1] && gl[0] != gl[1]) break;
        s = 1 - s
    }
    return { ks, gl, wn: gl[0] > gl[1] ? 0 : gl[1] > gl[0] ? 1 : R(2) }
}
// Transmissão de um jogo do Brasil: narração da rádio + campinho animado. ko = mata-mata (prorrogação e pênaltis).
// cb({ sc, w, pens }): w = 0/1 (quem venceu) ou -1 (empate na fase de grupos)
function wcMatch(H, A, stage, ko, W, cb) {
    G.wxi = R(5); G.nt = Math.random() < .35; G.cl = nat_(H) != nat_(A);        // clima e noite sorteados
    const sc = [0, 0], gs = [[], []], isB = x => x.n == "Brasil";
    let rh = "", tm, an, fast = 0, ff = 0, sp = 1, sk = {}, ten = [0, 0], pend = null, cur = null, fin_ = 0;
    const line = (t, c) => { const h = `<p class="${c || ""}">${t}</p>`; rh += h; const o = $("#rd"); if (o) { o.insertAdjacentHTML("beforeend", h); o.scrollTop = 1e5 } };
    const gl = () => [0, 1].forEach(s => { const o = $("#g" + s); if (o) o.innerHTML = gs[s].map(x => "⚽ " + x).join("<br>") });
    const mnTxt = m => { const o = $("#mn"); if (o) o.textContent = stage + " · " + m + " minutos" };
    $("#app").innerHTML = `<h2>🌍 Copa do Mundo ${G.yr}</h2>
<div class="card"><div class="ais row"><div class="f1"><b>${H.n}</b><small class="db" id="g0"></small></div><div class="score" id="sc">0 x 0</div><div class="f1 tr"><b>${A.n}</b><small class="db" id="g1"></small></div></div><div class="tc" id="mn">${stage}</div></div>
<div class="live pitch" id="pt"><canvas id="cv"></canvas></div>
<div class="mt10 radio" id="rd" aria-live="polite"></div>
<button class="w mt10" id="sk">Pular a transmissão</button><button class="w mt8" id="sp">Velocidade: 1x</button>`;
    an = pitchAnim($("#cv"), H, A, () => sp, { wx: G.wxi, nt: G.nt, enter: 1 }); an.setSay(t => line(t));
    $("#sp").onclick = () => { sp = sp == 1 ? 2 : sp == 2 ? 4 : 1; $("#sp").textContent = "Velocidade: " + sp + "x" };
    const goalFx = e => { if (fast) return; const p = $("#pt"); if (!p) return; p.classList.add("sh"); p.insertAdjacentHTML("beforeend", `<div class="gool"><b>GOOOL!</b><span>${e.k} · ${(e.s ? A : H).n}</span></div>`); setTimeout(() => { p.classList.remove("sh"); const o = p.querySelector(".gool"); if (o) o.remove() }, 2300) };
    const show = e => {                                                         // 1 lance: anima, narra e conta o gol
        const g = e.x == "g", tn = (e.s ? A : H).n; let dn = 0;
        const fin = () => {
            if (dn) return; dn = 1;
            if (!fast) SFX.play(g ? "gol" : e.x == "d" ? "defesa" : e.x == "t" ? "trave" : e.t.startsWith("Falta") ? "falta" : "fora");
            if (g) { sc[e.s]++; gs[e.s].push(e.k + " " + e.m + "’"); const T = e.s ? A : H, pl = T.p[e.ai]; if (isB(T)) W.sc.push({ k: e.k, own: !!(pl && pl.own) }); gl(); goalFx(e) }
            const o = $("#sc"); if (o) o.textContent = sc[0] + " x " + sc[1]; mnTxt(e.m); line(e.m + "’ " + narr(e, sc, tn, sk, ten), g ? "gol" : "")
        };
        if (fast) return fin();
        line(e.m + "’ " + pre(e, tn)); mnTxt(e.m);
        pend = { f: fin, t: setTimeout(() => { if (pend && pend.f === fin) pend = null; fin() }, 2600 / sp) };
        an.attack(e, () => { if (pend && pend.f === fin) { clearTimeout(pend.t); pend = null } fin() }, t => line(e.m + "’ " + t))
    };
    const run = (ms, then, delay) => {                                          // toca os lances (ou tudo de uma vez se o usuário pulou)
        cur = { ms, i: 0, then };
        if (ff) { fast = 1; while (cur.i < ms.length) show(simOne(H, A, 0, 0, ms[cur.i++])); fast = 0; return then() }
        const st = () => { if (cur.i >= ms.length) return then(); show(simOne(H, A, 0, 0, ms[cur.i++])); tm = setTimeout(st, 3600 / sp) };
        tm = setTimeout(st, (delay || 3000) / sp)
    };
    const finish = w => {                                                       // fim do jogo
        if (fin_) return; fin_ = 1; an.exit();
        const br = isB(H) || isB(A), bw = br && ((isB(H) && w == 0) || (isB(A) && w == 1));
        line(br ? pk(bw ? WCT.ganha : WCT.perde) : "Fim de jogo.", "gol");
        $("#sk").textContent = "Continuar"; $("#sk").onclick = () => cb({ sc: sc.slice(), w, pens: pensTxt })
    };
    let pensTxt = "";
    const pens = () => {                                                        // pênaltis narrados
        line(pk(WCT.penaltis), "gol"); const r = shootSim(H, A);
        const out = k => { line("Pênalti de " + k.k + " (" + k.t + "): " + (k.r == "g" ? "GOOOL! Bola no canto!" : k.r == "d" ? k.gk + " defendeu!" : "pra fora!") + " Pênaltis: " + k.a + " x " + k.b + ".", k.r == "g" ? "gol" : ""); if (!fast && !ff) SFX.play(k.r == "g" ? "gol" : k.r == "d" ? "defesa" : "fora"); const o = $("#mn"); if (o) o.textContent = "Pênaltis: " + k.a + " x " + k.b };
        const end = () => { pensTxt = "pênaltis " + Math.max(r.gl[0], r.gl[1]) + " x " + Math.min(r.gl[0], r.gl[1]); line("Pênaltis! " + (r.wn ? A : H).n + " vence por " + Math.max(r.gl[0], r.gl[1]) + " x " + Math.min(r.gl[0], r.gl[1]) + ".", "gol"); finish(r.wn) };
        let i = 0; const nx = () => { if (i >= r.ks.length) return end(); out(r.ks[i++]); if (ff) return nx(); tm = setTimeout(nx, 1400 / sp) };
        if (ff) nx(); else tm = setTimeout(nx, 1500 / sp)
    };
    const after90 = () => {
        line("Apita o árbitro! Fim dos 90 minutos: " + H.n + " " + sc[0] + " x " + sc[1] + " " + A.n + ".", "gol");
        if (!ko || sc[0] != sc[1]) return finish(sc[0] > sc[1] ? 0 : sc[1] > sc[0] ? 1 : -1);
        line(pk(WCT.prorroga), "gol"); run([96 + R(8), 108 + R(10)], () => sc[0] != sc[1] ? finish(sc[0] > sc[1] ? 0 : 1) : pens(), 1800)
    };
    $("#sk").onclick = () => {                                                  // pular a transmissão
        ff = 1; clearTimeout(tm); if (pend) { clearTimeout(pend.t); pend.f(); pend = null } an.clear();
        fast = 1; while (cur && cur.i < cur.ms.length) show(simOne(H, A, 0, 0, cur.ms[cur.i++])); fast = 0; const t = cur && cur.then; if (t) t()
    };
    line(pk(WCT.abre).replace("{y}", G.yr).replace("{h}", W.host)); line(stage + ": " + H.n + " x " + A.n + ". " + (G.nt ? "Jogo noturno, sob os refletores! " : "") + "Clima: " + WX[G.wxi] + "."); line(lineups(H, A));
    const mins = []; for (let i = 0; i < 9; i++) mins.push(3 + R(86)); mins.sort((a, b) => a - b);
    run(mins, after90, 3000)
}
// A Copa do Mundo inteira: fase de grupos (4 grupos de 4) e mata-mata (quartas, semi e final). Só os jogos do Brasil são narrados.
function worldCup(cb) {
    G.wcy = G.yr; const y = G.yr, host = WCY[y], dec = Math.max(0, Math.min(4, Math.floor((y - 1950) / 10)));
    const br = wcBrazil(), mine = G.T[G.me], own = br.all.filter(x => x.t == mine), B = br.t;
    const opp = SEL.slice().sort(() => Math.random() - .5).slice(0, 15).map(([n, c, f]) => wcOpp(n, c, f[dec]));
    const W = { y, host, sc: [], log: [], br: "", hurt: null };
    br.all.forEach(x => { x.p.inj = Math.max(x.p.inj || 0, 3); x.p.cv = 1 });  // convocados ficam fora do clube durante a Copa
    const gr = [[B, opp[0], opp[1], opp[2]], [opp[3], opp[4], opp[5], opp[6]], [opp[7], opp[8], opp[9], opp[10]], [opp[11], opp[12], opp[13], opp[14]]], res = [[], [], [], []];
    const step = (html, label, next) => { $("#app").innerHTML = `<h2>🌍 Copa do Mundo ${y}</h2><div class="card">${html}</div><button class="g w" id="wn">${label}</button>`; $("#wn").onclick = next };
    const rows = gi => gr[gi].map(t => { let P = 0, GF = 0, GA = 0; res[gi].forEach(m => { if (m.a == t || m.b == t) { const f = m.a == t ? m.gh : m.ga, c = m.a == t ? m.ga : m.gh; GF += f; GA += c; P += f > c ? 3 : f == c ? 1 : 0 } }); return { t, P, GD: GF - GA, GF } }).sort((a, b) => b.P - a.P || b.GD - a.GD || b.GF - a.GF);
    const tbl = gi => `<b class="db mt6">Grupo ${"ABCD"[gi]}</b>` + rows(gi).map((x, i) => `<div class="row my4 ${x.t == B ? "cp" : ""}"><span>${i + 1}. ${x.t.n}</span><span>${x.P} pts · SG ${x.GD}</span></div>`).join("");
    for (let gi = 1; gi < 4; gi++) rr([0, 1, 2, 3]).slice(0, 3).forEach(rd => rd.forEach(([x, z]) => { const r = quickT(gr[gi][x], gr[gi][z]); res[gi].push({ a: gr[gi][x], b: gr[gi][z], gh: r[0], ga: r[1] }) }));   // outros grupos: jogos rápidos
    const names = ["Quartas de final", "Semifinal", "Final"];
    const end = (champ, runner) => {                                            // fim da Copa: efeitos no seu clube e resumo
        if (champ == B) W.br = "Campeão do mundo!";
        const n = own.length, camp = champ == B, mo = camp ? 20 : W.br == "Vice-campeão" ? 8 : /grupos/.test(W.br) ? -6 : 2;
        own.forEach(x => { const p = x.p; p.mo = cl(p.mo + mo); if (camp) { p.r = Math.min(99, p.r + 1); p.wc = G.yr } if (Math.random() < .12) { p.inj = 5; W.hurt = (W.hurt || []).concat(p.k) } });
        G.b.t = cl(G.b.t + Math.min(10, n * 2) + (camp ? 6 : 0)); G.rep = cl(G.rep + (n >= 3 ? 3 : 0) + (camp && n ? 4 : 0));
        if (n >= 3) unlock("wc1"); if (camp && n >= 1) unlock("wc2");
        G.wch = (G.wch || []).concat([{ yr: y, champ: champ.n, br: W.br }]).slice(-14);
        const cota = n ? prize(PREM.wc.cota * n + (camp ? PREM.wc.bonus : 0)) : 0, wl = "COPA DO MUNDO " + y + ": " + champ.n.toUpperCase() + " LEVA A TAÇA. BRASIL: " + W.br.toUpperCase().replace(/!$/, "") + "." + (cota ? " Cota da FIFA ao " + G.T[G.me].n + ": " + fmt(cota) + "." : "");
        if (camp) { const e = { k: "wc", w: "BRASIL CAMPEÃO DO MUNDO!", u: "COPA DO MUNDO " + y, h: "O BRASIL É CAMPEÃO DO MUNDO EM " + y + "!", s: n ? "Seus convocados: " + own.map(x => x.p.k).join(", ") + "." : "", n: "Brasil", c: "#F2C500", sh: "#1E4DA1" }; G.cq = (G.cq || []).concat([e]).slice(-4); pub(wl, "wc", cota, e) } else pub(wl, "wc", cota);
        msg("cmp", "Copa do Mundo " + y, wl, { k: "wc|" + y, imp: camp ? 1 : 0, acao: "jor", rot: "Ver o jornal" });
        const goals = {}; W.sc.filter(x => x.own).forEach(x => goals[x.k] = (goals[x.k] || 0) + 1);
        step(`<p class="my4">🏆 Campeão: <b>${champ.n}</b> · Vice: ${runner.n}</p><p class="my4">🇧🇷 Brasil: <b>${W.br}</b></p>${n ? `<p class="my4">Seus convocados: ${own.map(x => x.p.k).join(", ")}.</p>` : ""}${Object.keys(goals).length ? `<p class="my4">⚽ Gols de jogadores seus: ${Object.entries(goals).map(([k, c]) => k + " (" + c + ")").join(", ")}.</p>` : ""}${W.hurt ? `<p class="cb my4">Voltaram machucados: ${W.hurt.join(", ")}.</p>` : ""}<p class="my4">${camp && n ? "O título mundial valorizou os seus jogadores e encheu o clube de orgulho!" : n >= 3 ? "O clube é celeiro de craques: o seu prestígio subiu!" : ""}</p>${cota ? `<p class="my4">💰 Cota da FIFA pela cessão dos jogadores: <b>${fmt(cota)}</b>.</p>` : ""}<b class="db mt6">Mata-mata</b>${W.log.map(l => `<small class="db">${l}</small>`).join("")}`,
            "Voltar ao clube", () => { G.msg = "Copa do Mundo " + y + ": " + champ.n + " campeão. Brasil: " + W.br.replace(/!$/, "") + "."; cb() })
    };
    const runKO = (si, pairs) => {
        const win = [], lines = [], bi = pairs.findIndex(([x, z]) => x == B || z == B);
        pairs.forEach(([x, z], i) => { if (i == bi) return; const r = wcQuick(x, z); win[i] = r.w ? z : x; lines.push(`${x.n} ${r.sc[0]} x ${r.sc[1]} ${z.n}${r.pens ? " (pên.)" : ""}`) });
        const next = () => {
            W.log.push(names[si] + ": " + lines.join(" · "));
            if (si == 2) { const f = pairs[0], ch = win[0]; return end(ch, f[0] == ch ? f[1] : f[0]) }
            const nx = []; for (let i = 0; i < win.length; i += 2) nx.push([win[i], win[i + 1]]); runKO(si + 1, nx)
        };
        if (bi < 0) return next();                                              // Brasil já eliminado: o resto é simulado
        const [x, z] = pairs[bi];
        wcMatch(x, z, names[si], true, W, r => {
            win[bi] = r.w ? z : x; const bw = win[bi] == B, txt = `${x.n} ${r.sc[0]} x ${r.sc[1]} ${z.n}${r.pens ? " (" + r.pens + ")" : ""}`; lines.unshift(txt);
            if (!bw) W.br = si == 0 ? "Eliminado nas quartas de final" : si == 1 ? "Eliminado na semifinal" : "Vice-campeão";
            step(`<p class="my4"><b>${txt}</b></p>${lines.slice(1).map(l => `<small class="db">${l}</small>`).join("")}`, bw ? (si == 2 ? "Ver a taça" : "Próxima fase") : "Ver o resumo da Copa", next)
        })
    };
    const knock = () => {
        const q = [0, 1, 2, 3].map(rows); if (!q[0].slice(0, 2).some(x => x.t == B)) W.br = "Eliminado na fase de grupos";
        runKO(0, [[q[0][0].t, q[1][1].t], [q[1][0].t, q[0][1].t], [q[2][0].t, q[3][1].t], [q[3][0].t, q[2][1].t]])
    };
    const md = i => {                                                           // rodada i do grupo do Brasil
        if (i == 3) { const q0 = rows(0); return step(`<p class="my4">Fim da fase de grupos.</p>${tbl(0)}<p class="my4">${q0.slice(0, 2).some(x => x.t == B) ? "O Brasil está nas quartas de final!" : "O Brasil não passou da fase de grupos."}</p>`, q0.slice(0, 2).some(x => x.t == B) ? "Começar o mata-mata" : "Ver o resto da Copa", knock) }
        const rd = rr([0, 1, 2, 3])[i], mi = rd.find(([x, z]) => x == 0 || z == 0), ot = rd.find(([x, z]) => x != 0 && z != 0), ro = quickT(gr[0][ot[0]], gr[0][ot[1]]);
        res[0].push({ a: gr[0][ot[0]], b: gr[0][ot[1]], gh: ro[0], ga: ro[1] });
        const H = gr[0][mi[0]], A = gr[0][mi[1]];
        wcMatch(H, A, "Grupo A · rodada " + (i + 1), false, W, r => { res[0].push({ a: H, b: A, gh: r.sc[0], ga: r.sc[1] }); step(`<p class="my4"><b>${H.n} ${r.sc[0]} x ${r.sc[1]} ${A.n}</b></p><small class="db">Outro jogo do grupo: ${gr[0][ot[0]].n} ${ro[0]} x ${ro[1]} ${gr[0][ot[1]].n}</small>${tbl(0)}`, i < 2 ? "Próximo jogo do Brasil" : "Fechar a fase de grupos", () => md(i + 1)) })
    };
    step(`<p class="my4">Sede: <b>${host}</b>. A rádio GS Bebel transmite os jogos do Brasil!</p><p class="my4">⭐ <b>Craques da época:</b> ${br.core.slice().sort((a, b) => b.p.r - a.p.r).slice(0, 7).map(x => x.p.k).join(", ")}.</p>${br.merit.length ? `<p class="my4">📈 <b>Convocados por desempenho:</b> ${br.merit.slice().sort((a, b) => b.p.r - a.p.r).slice(0, 6).map(x => x.p.k + (x.t == mine ? " (seu)" : "")).join(", ")}.</p>` : ""}<p class="my4">Força da seleção: ${Math.round(B.str)}.</p><p class="my4">🇧🇷 Convocados do <b>${mine.n}</b>: ${own.length ? own.map(x => x.p.k).join(", ") : "nenhum"}.</p><p class="my4">Os convocados ficam fora do clube durante a Copa.</p>`, "Começar a transmissão", () => md(0))
}
// Cartão da sala de troféus: histórico das Copas do Mundo
const wcCard = () => (G.wch || []).length ? `<div class="card"><b>🌍 Copas do Mundo</b>${G.wch.slice().reverse().map(x => `<div class="row my4"><span>${x.yr} · ${x.champ}</span><span>Brasil: ${x.br}</span></div>`).join("")}</div>` : "";
// Retrospecto contra o rival clássico e os adversários mais enfrentados
const h2hCard = () => {
    const my = G.T[G.me].n, rv = (CL.find(p => p.includes(my)) || []).find(n => n != my), H = G.h2h || {};
    const rows = Object.entries(H).filter(([n]) => n != rv).sort((a, b) => b[1][0] + b[1][1] + b[1][2] - a[1][0] - a[1][1] - a[1][2]).slice(0, 4);
    const f = ([n, r], c) => `<div class="row my4"><span>${c ? "⚔️ " : ""}${n}</span><span>${r[0]}V ${r[1]}E ${r[2]}D</span></div>`;
    return `<div class="card"><b>Retrospecto contra rivais</b>${rv && H[rv] ? f([rv, H[rv]], 1) : ""}${rows.map(x => f(x, 0)).join("") || (rv && H[rv] ? "" : "<p class=\"my4\">Ainda sem jogos registrados.</p>")}</div>`
};
// SALA DE TROFÉUS: prestígio, títulos e campanhas de cada temporada
function trophies() {
    const tr = G.hist.filter(h => h.t);
    put("clb", `<h2>Sala de troféus</h2>
<div class="card">${bar("Prestígio de " + G.coach, G.rep, "#C9A227")}<small>Com prestígio alto, clubes maiores fazem propostas no fim da temporada.</small></div>
<div class="card"><b>Títulos: ${tr.length}</b>${tr.length ? `<div class="tgrid">${tr.map(h => `<div class="tro"><b>🏆</b>${h.comp}<br>${h.yr} · ${h.club}</div>`).join("")}</div>` : "<p>Nenhum título ainda. Seja campeão para encher a estante.</p>"}</div>
<div class="card"><b>Campanhas</b>${G.hist.slice().reverse().map(h => `<div class="row"><span>${h.yr} · ${h.club}</span><span>${h.res}</span></div>`).join("") || "<p>Nenhuma temporada concluída.</p>"}</div>
${wcCard()}${h2hCard()}<button class="w mt8" id="ac2">🏅 Conquistas</button>
<button class="w mt8" id="tb">Voltar ao clube</button>`);
    $("#ac2").onclick = () => achScreen(trophies); $("#tb").onclick = () => ir(G.nav)
}
// PROPOSTAS DE EMPREGO no fim da temporada: quanto mais prestígio e títulos, maior a chance. cb = o que fazer depois.
function offers(cb) {
    const my = G.T[G.me], last = G.hist[G.hist.length - 1], tro = last && last.yr == G.yr - 1 && last.t;   // ganhou título agora?
    const p = Math.min(.9, Math.max(0, (G.rep - 25) / 100) + (tro ? .3 : 0));                              // chance de aparecer proposta
    const pool = G.T.concat(G.O || []).filter(t => t.n != my.n && t.str >= my.str + 3).sort(() => Math.random() - .5).slice(0, 2); // só clubes mais fortes
    if (!pool.length || Math.random() >= p) return cb();
    $("#app").innerHTML = `<h2>Propostas de emprego</h2><div class="card"><p>${tro ? "O título colocou o seu nome na boca do povo." : "O seu trabalho chamou a atenção."} Clubes maiores batem à porta de ${G.coach}:</p>${pool.map((t, i) => `<button class="tm w my4" data-i="${i}"><b>${t.n}</b><small>Força ${Math.round(t.str)} · craque ${t.s || "sem craque"}</small></button>`).join("")}<button class="g w mt8" id="st">Ficar no ${my.n}</button></div>`;
    document.querySelectorAll("[data-i]").forEach(b => b.onclick = () => takeJob(pool[+b.dataset.i], cb));
    $("#st").onclick = () => { G.b.d = cl(G.b.d + 4); G.b.t = cl(G.b.t + 3); cb() }                          // ficar agrada a diretoria e a torcida
}
// Aceita o novo clube (se ele for da outra divisão, as divisões trocam de lado)
function takeJob(t, cb) {
    const old_ = G.T[G.me];
    if (G.O && G.O.includes(t)) { const x = G.T; G.T = G.O; G.O = x; G.div = G.div == "A" ? "B" : "A" }
    G.me = G.T.indexOf(t); G.tab = t.g; G.b = { t: 55, d: 65, v: 60 }; G.cash = 3e6 * infl(); G.of = null;   // começa com crédito moderado e o caixa do clube novo
    G.rep = cl(G.rep + 3); G.jm = "Você assumiu o " + t.n + "."; G.cp = clubForce(t.n); G.fac = facFor(G.cp); swapCoach(old_, t); cb()
}
// Fim do Brasileirão/Taça Brasil: campeão, rebaixamento (4 últimos da A caem) e acesso (4 primeiros da B sobem)
// Fecha o campeonato nacional no jornal: campeões das duas divisões, premiação do seu clube e comemoração do título
function nacDone(pos, B, aT, bT, oa, ob) {
    const my = G.T[G.me], nome = G.yr < 1971 ? "TAÇA BRASIL" : "BRASILEIRÃO", cA = aT[oa[0]].n, vA = aT[oa[1]].n, cB = bT[ob[0]].n;
    const mi = (B ? PREM.nacB : PREM.nac)[pos] || 0, v = mi ? prize(mi) : 0, ln = " Seu clube: " + (pos + 1) + "º lugar" + (v ? ", premiação " + fmt(v) : "") + ".";
    msg("dir", "Avaliação da temporada " + G.yr, (G.msg || "").slice(0, 700) + " Posição final: " + (pos + 1) + "º. " + (v ? "Premiação: " + fmt(v) + "." : ""), { k: "aval|" + G.yr, imp: 1, acao: "ini", rot: "Ir ao Início" });
    if (!B && pos == 0) titulo("lg", "CAMPEÃO BRASILEIRO!", nome + " " + G.yr, my.n.toUpperCase() + " É CAMPEÃO " + (G.yr < 1971 ? "DA TAÇA BRASIL" : "BRASILEIRO") + " " + G.yr + "!", "Premiação da competição: " + fmt(v) + ".", v);
    else pub(nome + " " + G.yr + ": " + cA.toUpperCase() + " É CAMPEÃO E O " + vA.toUpperCase() + " É VICE." + (B ? "" : ln), "lg", B ? 0 : v);
    if (B && pos == 0) titulo("lg", "CAMPEÃO DA SÉRIE B!", "SÉRIE B " + G.yr, my.n.toUpperCase() + " É CAMPEÃO DA SÉRIE B " + G.yr + " E VOLTA À ELITE!", "Premiação da competição: " + fmt(v) + ".", v);
    else pub("SÉRIE B " + G.yr + ": " + cB.toUpperCase() + " É CAMPEÃO E SOBE PARA A SÉRIE A." + (B ? ln : ""), "lg", B ? v : 0);
    return v ? " 💰 Premiação: " + fmt(v) + "." : ""
}
// Fim do Carioca: lv = 0 campeão, 1 vice, 2 semifinalista, 3 só a fase de grupos
function estDone(lv) {
    const my = G.T[G.me], ch = G.T[G.champ], v = prize(PREM.est[lv]), top = "CARIOCA " + G.yr;
    msg("dir", "Avaliação da temporada " + G.yr, (G.msg || "").slice(0, 700) + " " + ["Campeão carioca!", "Vice-campeão.", "Eliminado na semifinal.", "Eliminado na fase de grupos."][lv] + " Premiação: " + fmt(v) + ".", { k: "aval|" + G.yr, imp: 1, acao: "ini", rot: "Ir ao Início" });
    if (lv == 0) titulo("lg", "CAMPEÃO CARIOCA!", top, my.n.toUpperCase() + " É CAMPEÃO CARIOCA " + G.yr + "!", "Premiação da competição: " + fmt(v) + ".", v);
    else pub(top + ": " + ch.n.toUpperCase() + " É CAMPEÃO. Seu clube: " + ["", "vice-campeão", "eliminado na semifinal", "fora do mata-mata"][lv] + ", premiação " + fmt(v) + ".", "lg", v);
    return " 💰 Premiação: " + fmt(v) + "."
}
function endNac() {
    G.T.forEach(t => t.p.forEach(p => p.y = 0));
    const ar = tp()[0]; if (ar && ar[0].startsWith(G.T[G.me].n + "|")) { G.b.t = cl(G.b.t + 6); G.b.v = cl(G.b.v + 4) }
    const t = tab("A"), pos = t.findIndex(x => x.i == G.me), B = G.div == "B";
    const o = lite(G.O), aT = B ? G.O : G.T, bT = B ? G.T : G.O;                // aT = times da Série A, bT = da Série B
    const oa = B ? o : t.map(x => x.i), ob = B ? t.map(x => x.i) : o;           // ordem final de cada divisão
    G.res = { A: oa.slice(0, 16).map(i => aT[i].n).concat(ob.slice(0, 4).map(i => bT[i].n)), B: oa.slice(16).map(i => aT[i].n).concat(ob.slice(4).map(i => bT[i].n)) }; // quem fica em cada divisão no ano seguinte
    coachSeason([oa.map(i => aT[i]), ob.map(i => bT[i])]);
    G.champ = t[0].i; G.st = "fim"; G.lx = { pos, rel: !B && pos >= t.length - 4, acc: B && pos < 4 }; G.lq = oa.slice(0, 4).map(i => aT[i].n);   // lq = classificados à Libertadores do ano seguinte
    const sobem = ob.slice(0, 4).map(i => bT[i].n).join(", "), caem = oa.slice(16).map(i => aT[i].n).join(", ");
    if (!B) {
        if (pos == 0) { G.b.t = cl(G.b.t + 20); G.b.d = cl(G.b.d + 20); G.msg = "CAMPEÃO! O país parou. 🏆 Troféu na sala de troféus."; hist("Campeão", 1, 20) }
        else if (pos >= 16) { G.b.d = cl(G.b.d - 25); G.b.t = cl(G.b.t - 12); G.msg = "REBAIXADO para a Série B! A diretoria não perdoa."; hist("Rebaixado (" + (pos + 1) + "º)", 0, -12) }
        else if (pos < gn()) { G.b.d = cl(G.b.d + 6); G.msg = "Meta cumprida: " + (pos + 1) + "º lugar. Campeão: " + G.T[G.champ].n + "."; hist((pos + 1) + "º lugar", 0, 3) }
        else { G.b.d = cl(G.b.d - 12); G.msg = "Abaixo da meta: " + (pos + 1) + "º lugar. Campeão: " + G.T[G.champ].n + "."; hist((pos + 1) + "º lugar", 0, -3) }
        G.msg += " Rebaixados: " + caem + ". Sobem da B: " + sobem + "."
    } else {
        if (pos < 4) { G.b.d = cl(G.b.d + 15 + (pos == 0 ? 5 : 0)); G.b.t = cl(G.b.t + 15); G.msg = (pos == 0 ? "CAMPEÃO DA SÉRIE B! 🏆 " : "") + "ACESSO CONQUISTADO! Em " + (G.yr + 1) + " o clube volta à Série A."; hist(pos == 0 ? "Campeão da Série B (acesso)" : "Acesso (" + (pos + 1) + "º)", pos == 0 ? 1 : 0, pos == 0 ? 10 : 6) }
        else if (pos < gn()) { G.b.d = cl(G.b.d + 4); G.msg = "Meta cumprida: " + (pos + 1) + "º lugar na Série B, mas faltou o acesso."; hist((pos + 1) + "º na Série B", 0, 1) }
        else { G.b.d = cl(G.b.d - 12); G.msg = "Abaixo da meta: " + (pos + 1) + "º lugar na Série B."; hist((pos + 1) + "º na Série B", 0, -3) }
        G.msg += " Sobem à Série A: " + sobem + "."
    }
    G.msg += nacDone(pos, B, aT, bT, oa, ob);
    return G.b.d <= 0 ? fired() : hub()
}
// DEMISSÃO: escolhe um dos 3 clubes mais fracos para recomeçar
// DEMISSÃO: a temporada CONTINUA (mesma tabela e mesmo calendário). Você escolhe outro clube do campeonato para assumir.
function fired() {
    const my = G.T[G.me];
    let pool = (G.st == "semi" || G.st == "final") ? [...new Set(G.K.flat())] : G.T.map((t, i) => i);        // no mata-mata só os clubes que ainda estão vivos
    pool = pool.filter(i => i != G.me); if (!pool.length) pool = G.T.map((t, i) => i).filter(i => i != G.me);
    pool.sort((a, b) => G.T[a].str - G.T[b].str);
    const k = (G.rep || 0) >= 40 ? Math.floor(pool.length / 3) : 0, o = pool.slice(k, k + 3);               // prestígio baixo: só clubes fracos; prestígio alto: clubes do meio da tabela
    const pos = i => { if (G.st == "fim" && !G.m.length) return ""; const r = tab(G.T[i].g), p = r.findIndex(x => x.i == i); return p >= 0 && G.m.length ? p + 1 + "º na tabela" : "" };
    $("#app").innerHTML = `<h1>Demitido!</h1><div class="card"><p>A diretoria do ${my.n} dispensou o treinador ${G.coach}${G.st == "fim" ? "" : " no meio da temporada"}. A temporada continua e você está sem clube. ${o.length > 1 ? "Estes clubes aceitam" : "Este clube aceita"} o seu currículo:</p>${o.map(i => `<button class="w my4 tm" data-i="${i}"><b>${G.T[i].n}</b><small>Força ${Math.round(G.T[i].str)}${pos(i) ? " · " + pos(i) : ""}</small></button>`).join("")}</div>`;
    document.querySelectorAll(".tm").forEach(b => b.onclick = () => assumeClub(+b.dataset.i))
}
// Assume outro clube sem reiniciar nada: o campeonato, a tabela, o calendário, os troféus e o histórico continuam
function assumeClub(i) {
    const t = G.T[i], old = G.T[G.me];
    G.me = i; G.tab = t.g; G.b = { t: 50, d: 60, v: 55 };                                                  // clube novo: crédito moderado com torcida, diretoria e vestiário
    G.rep = cl((G.rep || 0) - 8);                                                                          // demissão custa prestígio, mas não apaga os troféus
    G.cp = clubForce(t.n); G.fac = facFor(G.cp); G.cash = 2e6 * infl();                                    // poder, instalações e caixa do clube novo
    G.cs = G.cash; G.ld = { inc: 0, wg: 0, mt: 0, bn: 0, gt: 0 }; G.lr = null; G.pzs = 0;
    G.of = null; G.ev = null; G.sc = null; G.wk = null; G.wkd = null; G.rvn = null; G.rvm = null; G.goal = 0; G.tac = 0; G.mk = mkm();
    if (G.ch && !G.ch.done) G.ch.fail = 1;                                                                  // o desafio em andamento é perdido
    swapCoach(old, t); best(t); G.msg = "Demitido do " + old.n + ", você assumiu o " + t.n + ". A temporada continua!";
    msg("dir", "Novo emprego: " + t.n, "Depois da demissão do " + old.n + ", você assumiu o " + t.n + ". A diretoria espera: " + goalTxt() + ".", { imp: 1, acao: "ini", rot: "Ir ao Início" });
    pub("TÉCNICO " + G.coach.toUpperCase() + " DEIXA O " + old.n.toUpperCase() + " E ASSUME O " + t.n.toUpperCase());
    if (G.st == "liga" && G.r >= G.F.length) return endSeason();                                           // demitido na última rodada: fecha a temporada com o clube novo
    hub()
}

/* ===== 9. PRANCHETA, PARTIDA, VESTIÁRIO, IMPRENSA ======================== */
// Escolhe o melhor time possível (ignora lesionados/suspensos, considera energia e formação)
function best(my) { const left = my.p.slice(), ok = p => !p.inj && !p.rd, sc = p => p.r * (1 - (100 - p.e) / 300), pick = r => { let c = left.filter(p => ok(p) && p.q == r); if (!c.length) c = left.filter(ok); if (!c.length) c = left; const b = c.reduce((x, y) => sc(y) > sc(x) ? y : x); left.splice(left.indexOf(b), 1); return b }; const st = FF(my).r.split("").map(pick); my.p = st.concat(left) }
// Desenha o campinho da prancheta
const pitchHTML = (my, s) => `<div class="fm pitch">${my.p.slice(0, 11).map((p, i) => `<div class="pl${i == s ? " hot" : ""}" role="button" tabindex="0" aria-label="${p.n}" data-i="${i}" style="left:${FF(my).p[i][0]}%;top:${(FF(my).p[i][1] - 48) * 2.05}%;cursor:pointer"><b style="background:${PC[FF(my).r[i]]};${p.inj ? "opacity:.5" : ""}">${FF(my).r[i]}</b><i>${p.k}${p.rd ? "🟥" : p.inj ? (p.cv ? "🇧🇷" : "🩹") : p.y ? "🟨" : ""}</i></div>`).join("")}</div><div class="fs12 mb6 row"><span>🟡 Goleiro</span><span>🔵 Defesa</span><span>🟢 Meio</span><span>🔴 Ataque</span></div>`;
// PRANCHETA: ti=título, lb=texto do botão, lim=máx. de trocas (0 = sem limite, antes do jogo), done=o que fazer ao confirmar
function board(ti, lb, lim, done, ex) {                                        // ex = preleção do auxiliar (só antes do jogo)
    const my = G.T[G.me]; let s = -1, n = 0;                                   // s = jogador selecionado, n = trocas feitas
    const draw = () => {
        $("#app").innerHTML = `<h2>${ti}</h2>
${ex ? `<details class="card"><summary>🧑‍🏫 <b>Preleção do auxiliar</b> · como o adversário joga</summary>${ex.html}${G.tac != ex.tac || JSON.stringify(G.ti) != JSON.stringify(ex.ti) ? `<button class="w mt8" id="sgt">Aplicar a tática sugerida</button>` : `<p class="my4">✅ Você já está na tática sugerida.</p>`}</details>` : ""}
<div class="card">
<div class="tg">${[[1, "Ataque"], [0, "Equilíbrio"], [-1, "Retranca"]].map(([v, l]) => `<button data-t="${v}" class="${G.tac == v ? "on" : ""}">${l}</button>`).join("")}</div>
<div class="mt6 fw tg">${Object.keys(FM).map(f => `<button data-f="${f}" class="fs13 ${(G.fm || "4-3-3") == f ? "on" : ""}">${f}</button>`).join("")}${lim ? "" : `<button class="fs13" id="bt">Melhor time</button>`}</div>
<div class="card mt8"><b>🎛️ Instruções táticas</b>
<p class="my4 fs13">Pressão</p><div class="tg">${TAC.press.map((x, i) => `<button data-p="${i}" class="fs13 ${G.ti.pr == i ? "on" : ""}">${x[0].replace("Pressão ", "")}</button>`).join("")}</div>
<p class="my4 fs13">Estilo de jogo</p><div class="tg fw">${TAC.estilo.map((x, i) => `<button data-s="${i}" class="fs13 ${G.ti.es == i ? "on" : ""}">${x[0]}</button>`).join("")}</div>
<p class="my4 fs13">Marcação</p><div class="tg">${TAC.marc.map((x, i) => `<button data-m="${i}" class="fs13 ${G.ti.mc == i ? "on" : ""}">${x[0].replace("Marcação ", "")}</button>`).join("")}</div>
<small class="db mt6">${TAC.press[G.ti.pr][1]} · ${TAC.estilo[G.ti.es][1]} · ${TAC.marc[G.ti.mc][1]}. Cada estilo ganha de um e perde de outro: veja a preleção do auxiliar.</small></div>
<p class="my8">Toque num titular e depois num reserva para trocar.${lim ? ` Trocas: ${n}/${lim}.` : ""} Barra: energia. 🟨 amarelo, 🩹 lesão, 😀😐😠 moral. 🎤 midiático, 💥 indisciplinado, 🎖️ líder, 🍀 pé-quente.</p>${pitchHTML(my, s)}${my.p.map((p, i) => `${i == 0 ? "<b>Titulares</b>" : i == 11 ? "<b>Banco</b>" : ""}<button class="pr${i == s ? " on" : ""}${p.e < 55 ? " low" : ""}" data-i="${i}"><span>${i + 1}. ${p.n} <small>${p.ag}a ${pj(p)}</small></span>
<span>${p.q} ${Math.round(p.r)}</span>
<span>${p.rd ? "🟥" : p.inj ? (p.cv ? "🇧🇷" : "🩹") : ""}${p.y ? "🟨" : ""}${mj(p)}</span>
<i style="width:${p.e}%"></i></button>`).join("")}</div>
<p class="cb my4" id="er"></p>
<button class="w g" id="ok">${lb}</button>`;
        document.querySelectorAll("[data-t]").forEach(x => x.onclick = () => { G.tac = +x.dataset.t; draw() });
        document.querySelectorAll("[data-f]").forEach(x => x.onclick = () => { G.fm = x.dataset.f; if (!lim) best(my); draw() });
        document.querySelectorAll("[data-p]").forEach(x => x.onclick = () => { G.ti.pr = +x.dataset.p; draw() });
        document.querySelectorAll("[data-s]").forEach(x => x.onclick = () => { G.ti.es = +x.dataset.s; draw() });
        document.querySelectorAll("[data-m]").forEach(x => x.onclick = () => { G.ti.mc = +x.dataset.m; draw() });
        if (ex && $("#sgt")) $("#sgt").onclick = () => { G.tac = ex.tac; G.ti = Object.assign({}, ex.ti); draw() };
        if ($("#bt")) $("#bt").onclick = () => { best(my); draw() };
        document.querySelectorAll(".pr,.pl").forEach(x => x.onclick = () => {   // troca titular <-> reserva
            const i = +x.dataset.i; if (my.p[i].out) return;
            if (s < 0) s = i;
            else if ((s < 11) != (i < 11)) { if (lim && n >= lim) { s = -1; return draw() } [my.p[s], my.p[i]] = [my.p[i], my.p[s]]; n++; s = -1 }
            else s = i;
            draw()
        });
        $("#ok").onclick = () => { if (!lim && my.p.slice(0, 11).some(p => p.inj || p.rd)) $("#er").textContent = "Há lesionado ou suspenso entre os titulares. Troque-o ou use Melhor time."; else done(n) }
    };
    draw()
}
// Prepara a partida: sorteia o clima, limpa expulsões e abre a prancheta
function play(h, a, cb, pn, ag) { G.cl = isCl(h, a); if (G.cl) { const on = G.T[h == G.me ? a : h].n; G.rvl = G.rvl || {}; G.rvl[on] = Math.min(100, (G.rvl[on] || 0) + 8) } if (G.rvn && (G.T[h].n == G.rvn || G.T[a].n == G.rvn)) { G.rvm = G.rvn; G.rvn = null }   // a provocação vale só para este jogo
    G.pn = pn == null ? (G.st != "liga" ? 1 : 0) : pn; G.ag = ag || 0;   // pn = 1: empate decide nos pênaltis | ag = vantagem do mandante no agregado
    G.wxi = R(5); G.nt = Math.random() < .35;   // 35% dos jogos são à noite
    G.tb = 0; G.T.forEach(t => t.p.forEach(p => p.out = 0)); board("Prancheta: " + G.T[h].n + " x " + G.T[a].n + " (" + WX[G.wxi] + (G.nt ? ", noite" : "") + ")", "Entrar em campo", 0, () => match(h, a, cb), scoutOf(h, a)) }


function talk(d, next) {
    SFX.crowd(0);
    const my = G.T[G.me];
    $("#app").innerHTML = `<h2>Conversa de vestiário</h2><div class="card"><p>${d == 2 ? "Seu time vence o jogo. O que o professor diz?" : d == 1 ? "O jogo está empatado. O que o professor diz?" : "Seu time está perdendo. O que o professor diz?"}</p>${VT.map((x, i) => `<button class="w my4" data-i="${i}">${x[0]}</button>`).join("")}</div>`;
    document.querySelectorAll("[data-i]").forEach(b => b.onclick = () => {
        const x = VT[+b.dataset.i], e = x[2](d);
        G.tb = e.tb; G.b.v = cl(G.b.v + e.v); if (e.tac != null) G.tac = e.tac;  // aplica efeitos
        my.p.slice(0, 11).forEach(p => p.mo = cl(p.mo + e.m));
        $("#app").innerHTML = `<h2>Conversa de vestiário</h2><div class="card"><p>${x[1]}</p>${e.fx ? `<p>${e.fx}</p>` : ""}<p>Vestiário ${sg(e.v)} · Moral dos titulares ${sg(e.m)} · Ânimo no 2º tempo ${sg(e.tb)}</p><button class="w g" id="c">Seguir para as substituições</button></div>`;
        $("#c").onclick = next
    })
}

/* ===== ANIMAÇÃO DA PARTIDA (estilo "visão 2D" do Football Manager) ======== */
// Desenha o campo num <canvas>, move os 22 jogadores conforme a bola e faz a bola circular em passes.
// cv = canvas | H, A = times | spd = função que devolve a velocidade (1, 2 ou 4)
// Métodos devolvidos: attack(lance, aoChutar, falar) | clear() | tick(ms) (usado nos testes)
function pitchAnim(cv, H, A, spd, opt = {}) {   // opt = { wx: clima, nt: é noite?, enter: jogadores entram andando }
    const ctx = cv.getContext("2d"), dpr = window.devicePixelRatio || 1;
    const rs = () => { cv.width = Math.max(1, Math.round(cv.clientWidth * dpr)); cv.height = Math.max(1, Math.round(cv.clientHeight * dpr)) }; // ajusta a resolução ao tamanho da tela
    rs();
    // Frases de rádio durante os passes (x = quem passa, y = quem recebe) e durante a troca de passes calma
    const PAS = ["{x} toca para {y}...", "{x} acha {y} livre pelo meio!", "{y} recebe de {x} e levanta a cabeça...", "{x} lança {y} em velocidade!", "Troca de passes: {x} para {y}."];
    const IDL = ["{x} segura a bola e o {tn} troca passes.", "O {tn} circula a bola, {x} procura espaço.", "Jogo truncado no meio-campo, {x} toca de lado.", "Bola rolando, o {tn} tenta pensar o jogo."];
    const P = [], B = { x: 50, y: 50 }, Q = [];                              // P = 22 jogadores | B = bola | Q = fila de movimentos da bola
    [H, A].forEach((T, s) => { const f = FF(T); T.p.slice(0, 11).forEach((p, i) => { const hx = s ? 100 - f.p[i][0] : f.p[i][0], hy = s ? 100 - f.p[i][1] : f.p[i][1]; P.push({ s, i, k: p.k, c: T.c, q: f.r[i], hx, hy, x: hx, y: hy, tx: hx, ty: hy, off: p.out, w: 0 }) }) });
    const TUN = { x: 108, y: 108 };                                          // túnel do vestiário: canto inferior direito (fora do campo)
    let pn = 0, walk = 0, gone = 0, bv = 1;   // pn = disputa de pênaltis em andamento |                                          // walk = jogadores caminhando (entrada/saída) | gone = foram ao vestiário | bv = bola visível
    const order = p => (p.i * 2 + p.s) * 45;                                 // atraso para entrarem/saírem em fila (ms)
    if (opt.enter) { walk = 1; bv = 0; P.forEach(p => { p.x = TUN.x; p.y = TUN.y; p.w = order(p) }) }   // entrada em campo
    const drops = Array.from({ length: opt.wx == 3 ? 170 : opt.wx == 1 ? 70 : 0 }, () => ({ x: R(100), y: R(100), v: .8 + Math.random() * .8 })); // gotas de chuva // hx,hy = posição base | tx,ty = para onde ele corre agora
    let cur = null, hold = null, att = 0, idle = 1, ic = 0, last = 0, say = () => { };  // cur = movimento atual | hold = quem está com a bola | att = time com a bola | idle = circulação livre
    const fw = s => s ? 1 : -1;                                              // o time da casa ataca para cima (y diminui), o visitante para baixo
    const PUSH = { G: 0, D: 5, M: 9, A: 13 };                                // quanto cada posição avança quando o time tem a bola
    const cap = v => Math.max(3, Math.min(97, v)), dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), fill = (s, p, q) => s.replace(/\{x\}/g, p).replace(/\{y\}/g, q || "").replace(/\{tn\}/g, (att ? A : H).n);
    // Reposiciona o time inteiro em volta da bola: quem ataca sobe, quem defende fecha
    const shape = () => pn ? 0 : P.forEach(p => {
        if (p.q == "G") { p.tx = p.hx + (B.x - p.hx) * .12; p.ty = p.hy; return }
        const own = p.s == att, pull = own ? .10 : .16;
        p.tx = cap(p.hx + (B.x - p.hx) * pull); p.ty = cap(p.hy + fw(p.s) * PUSH[p.q] * (own ? 1 : -.4) + (B.y - p.hy) * pull)
    });
    const home = () => P.forEach(p => { p.tx = p.hx; p.ty = p.hy });         // todos voltam à posição base
    // Um movimento da bola: to = jogador ou ponto {x,y} (null = fica parada), d = duração em ms, fn = ao terminar, s0 = ao começar
    const step = (to, d, fn, s0) => ({ to, d, fn, s0 });
    const pass = (r, d, fn) => step(r, d, () => { hold = r; att = r.s; shape(); fn && fn() });   // passe: o receptor passa a ter a bola
    const wait = (d, fn) => step(null, d, fn);                               // pausa (comemoração, bola parada)
    // Circulação de bola quando não há lance: passa para um dos 4 companheiros mais próximos
    const nextIdle = () => {
        const m = P.filter(p => p.s == att && !p.off && p != hold && (p.q != "G" || (hold && hold.q == "D"))).sort((a, b) => dist(a, B) - dist(b, B));
        if (!m.length) return step(null, 500);
        const r = pk(m.slice(0, 4)); if (++ic == 2) say(fill(pk(IDL), hold ? hold.k : r.k));  // 1 frase de rádio por intervalo
        return pass(r, 520)
    };
    // Roda 'ms' milissegundos de animação (a velocidade 1x/2x/4x multiplica o tempo)
    const tick = dt => {
        drops.forEach(d => { d.y += d.v * dt * .06; d.x -= d.v * dt * .012; if (d.y > 100) { d.y = -5; d.x = R(100) + 8 } if (d.x < -5) d.x = 100 });   // chuva cai na diagonal
        if (walk) {                                                          // ENTRADA/SAÍDA: cada jogador anda em linha reta até o destino, um atrás do outro
            let all = 1;
            P.forEach(p => {
                if (p.w > 0) { p.w -= dt * spd(); all = 0; return }
                const tx = gone ? TUN.x : p.hx, ty = gone ? TUN.y : p.hy, dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy), v = .08 * dt * spd();   // .08 = velocidade da caminhada
                if (d > v) { p.x += dx / d * v; p.y += dy / d * v; all = 0 } else { p.x = tx; p.y = ty; p.tx = p.hx; p.ty = p.hy }
            });
            if (all && !gone) { walk = 0; bv = 1; B.x = 50; B.y = 50; hold = null; idle = 1 }   // todos em campo: a bola rola
            return
        }
        const a = 1 - Math.exp(-dt * spd() / 380);                           // suavização do movimento dos jogadores
        P.forEach(p => { p.x += (p.tx - p.x) * a; p.y += (p.ty - p.y) * a });
        if (!cur) {                                                          // pega o próximo movimento da bola
            if (Q.length) cur = Q.shift(); else if (idle) cur = nextIdle();
            if (cur) { cur.t = 0; cur.fx = B.x; cur.fy = B.y; shape(); if (hold && cur.to && cur.to.s != null) hold.ty = cap(hold.ty + fw(hold.s) * 3); if (cur.s0) cur.s0() } // quem passou corre para a frente
        }
        if (cur) {
            cur.t += dt * spd(); const u = Math.min(1, cur.t / cur.d), e = 1 - (1 - u) * (1 - u), to = cur.to || { x: cur.fx, y: cur.fy };
            B.x = cur.fx + (to.x - cur.fx) * e; B.y = cur.fy + (to.y - cur.fy) * e;   // a bola segue o receptor, mesmo ele se mexendo
            if (u >= 1) { const c = cur; cur = null; c.fn && c.fn() }
        }
    };
    // Monta o lance e (e) = evento da simulação: constrói passes até o atacante e termina conforme o tipo (gol, defesa, trave, fora, falta)
    // ao = função chamada no momento do chute/resultado (aqui a rádio narra) | sy = função que escreve frases de rádio
    const attack = (e, ao, sy) => {
        if (walk) { if (gone) return; P.forEach(p => { p.x = p.hx; p.y = p.hy; p.w = 0 }); walk = 0; bv = 1 }   // lance chegou antes do fim da entrada
        say = sy; ic = 0; Q.length = 0; cur = null; idle = 0; att = e.s;
        const T = P.filter(p => p.s == e.s && !p.off), O = P.filter(p => p.s != e.s && !p.off);
        const sh = T.find(p => p.i == e.ai) || pk(T), gk = O.find(p => p.q == "G") || O[0] || sh, f = fw(e.s), gy = e.s ? 100 : 0, s2 = 1 - e.s;
        const D = T.filter(p => p.q == "D"), M = T.filter(p => p.q == "M"), ch = [pk(D.length ? D : T), pk(M.length ? M : T)];
        if (Math.random() < .5) ch.push(pk(T));
        const c = ch.filter((p, i, a) => p != sh && a.indexOf(p) == i).concat(sh);   // cadeia de passes terminando no atacante
        hold = c[0]; B.x = hold.x; B.y = hold.y; shape();
        c.slice(1).forEach((p, i) => Q.push(pass(p, 380, () => { SFX.play("passe"); if (i == 0) say(fill(pk(PAS), c[0].k, p.k)) })));
        const back = () => { idle = 1; ic = 0; shape() };                    // volta à circulação livre
        if (e.x == "f" && e.t.startsWith("Falta")) {                          // FALTA: o zagueiro chega junto e a bola para
            const dd = O.find(p => p.k == e.df) || pk(O);
            Q.push(wait(450, () => { dd.tx = sh.x; dd.ty = sh.y + f * 2 })); Q.push(wait(500, ao)); Q.push(wait(700, back))
        } else if (e.x == "g") {                                              // GOL: bola na rede, time corre para comemorar, reinício no meio
            Q.push(step({ x: 50 + R(17) - 8, y: gy }, 330, () => { ao(); hold = null; T.forEach(p => { if (p != sh) { p.tx = cap(sh.x + R(15) - 7); p.ty = cap(sh.y + R(15) - 7) } }) }, () => { SFX.play("chute"); gk.tx = 50 + R(30) - 15 }));
            Q.push(wait(1100, () => { home(); B.x = 50; B.y = 50; att = s2; const k = O.find(p => p.q == "A") || O[0]; Q.push(pass(k, 300, back)) }))
        } else if (e.x == "d") {                                              // DEFESA: o goleiro voa e fica com a bola
            Q.push(step(gk, 320, () => { ao(); hold = gk; att = gk.s }, () => { SFX.play("chute"); gk.tx = 50 + R(26) - 13 }));
            Q.push(wait(500, () => { const r = pk(O.filter(p => p.q == "D")); if (r) Q.push(pass(r, 420, back)); else back() }))
        } else if (e.x == "t") {                                              // TRAVE: a bola bate e volta
            const px = pk([38, 62]);
            Q.push(step({ x: px, y: gy }, 320, () => { ao(); hold = null }, () => SFX.play("chute")));
            Q.push(step({ x: px + (px < 50 ? -8 : 8), y: gy - f * 14 }, 350, () => { att = s2; back() }))
        } else {                                                              // CHUTE PARA FORA: tiro de meta
            Q.push(step({ x: 50 + (R(2) ? 1 : -1) * (16 + R(10)), y: gy + f * 3 }, 330, () => { ao(); hold = null }, () => SFX.play("chute")));
            Q.push(pass(gk, 650, back))
        }
    };
    // Noite e clima por cima do campo: noite escurece as bordas (refletores iluminam o centro), chuva e nublado escurecem, calor deixa alaranjado
    const weather = (W, Hh, X, Y) => {
        const wx = opt.wx;
        if (opt.nt) { const g = ctx.createRadialGradient(W / 2, Hh / 2, W * .12, W / 2, Hh / 2, Hh * .78); g.addColorStop(0, "rgba(5,10,35,.15)"); g.addColorStop(1, "rgba(5,10,35,.6)"); ctx.fillStyle = g; ctx.fillRect(0, 0, W, Hh) } // NOITE (.6 = quão escuro nas bordas)
        const dk = wx == 3 ? .22 : wx == 1 ? .1 : wx == 2 ? .07 : 0;         // quanto escurece: chuva forte, garoa, nublado
        if (dk) { ctx.fillStyle = "rgba(20,30,45," + dk + ")"; ctx.fillRect(0, 0, W, Hh) }
        if (wx == 4) { ctx.fillStyle = "rgba(255,190,60,.07)"; ctx.fillRect(0, 0, W, Hh) }
        if (drops.length) { ctx.strokeStyle = "rgba(200,220,255,.5)"; ctx.lineWidth = Math.max(1, W * (wx == 3 ? .004 : .0025)); ctx.beginPath(); drops.forEach(d => { ctx.moveTo(X(d.x), Y(d.y)); ctx.lineTo(X(d.x - 1), Y(d.y + (wx == 3 ? 4 : 2.5))) }); ctx.stroke() } // chuva
        ctx.textAlign = "left"; ctx.font = "bold " + Math.round(Math.max(W * .028, 10 * dpr)) + "px sans-serif"; ctx.lineWidth = 3; ctx.strokeStyle = "rgba(0,0,0,.6)";
        const tg = (opt.nt ? "🌙 Noite" : "☀️ Dia") + " · " + (WX[wx] || ""); ctx.strokeText(tg, W * .03, Hh * .03); ctx.fillStyle = "#fff"; ctx.fillText(tg, W * .03, Hh * .03)  // etiqueta no canto
    };
    // Desenha o campo, os jogadores e a bola
    const draw = T => {
        const W = cv.width, Hh = cv.height, X = v => v / 100 * W, Y = v => v / 100 * Hh, r = Math.max(W * .03, 9 * dpr);   // r = raio dos jogadores (cresce com a tela, mínimo legível)
        for (let i = 0; i < 10; i++) { ctx.fillStyle = i % 2 ? "#4f7a3c" : "#4a7338"; ctx.fillRect(0, Y(i * 10), W, Y(10) + 1) }   // gramado em faixas
        ctx.strokeStyle = "rgba(232,220,192,.75)"; ctx.lineWidth = Math.max(1, W * .004);
        const rect = (x1, y1, x2, y2) => ctx.strokeRect(X(x1), Y(y1), X(x2 - x1), Y(y2 - y1));
        rect(2, 2, 98, 98); rect(22, 2, 78, 18); rect(22, 82, 78, 98); rect(38, 2, 62, 8); rect(38, 92, 62, 98); rect(44, 0, 56, 2); rect(44, 98, 56, 100); // linhas, áreas e gols
        ctx.beginPath(); ctx.moveTo(X(2), Y(50)); ctx.lineTo(X(98), Y(50)); ctx.stroke(); ctx.beginPath(); ctx.arc(X(50), Y(50), W * .1, 0, 7); ctx.stroke(); // meio-campo
        if (cur && cur.to) { ctx.strokeStyle = "rgba(255,255,255,.3)"; ctx.beginPath(); ctx.moveTo(X(cur.fx), Y(cur.fy)); ctx.lineTo(X(cur.to.x), Y(cur.to.y)); ctx.stroke() } // rastro do passe
        ctx.textAlign = "center"; ctx.textBaseline = "middle";
        P.forEach(p => {
            if (p.off) return;
            const x = X(p.x + Math.sin(T / 900 + p.i * 2.1 + p.s) * .5), y = Y(p.y + Math.cos(T / 1100 + p.i * 1.7) * .5);   // leve balanço
            ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fillStyle = p.q == "G" ? "#C9A227" : p.c; ctx.fill();
            ctx.lineWidth = r * .28; ctx.strokeStyle = p == hold ? "#C9A227" : p.s ? "#fff" : "#111"; ctx.stroke();                // visitante = borda branca | com a bola = dourada
            ctx.fillStyle = p.q == "G" ? "#111" : "#fff"; ctx.font = "bold " + Math.round(r * 1.05) + "px sans-serif"; ctx.fillText(p.i + 1, x, y)
        });
        if (hold) { const x = X(hold.x), y = Y(hold.y) - r * 2; ctx.font = "bold " + Math.round(Math.max(r * 1.1, 10 * dpr)) + "px sans-serif"; ctx.lineWidth = 3; ctx.strokeStyle = "rgba(0,0,0,.7)"; ctx.strokeText(hold.k, x, y); ctx.fillStyle = "#fff"; ctx.fillText(hold.k, x, y) } // nome de quem está com a bola
        if (bv) {                                                            // a bola some quando os times vão ao vestiário
        ctx.beginPath(); ctx.arc(X(B.x) + 1, Y(B.y) + 2, r * .5, 0, 7); ctx.fillStyle = "rgba(0,0,0,.3)"; ctx.fill();          // sombra da bola
        ctx.beginPath(); ctx.arc(X(B.x), Y(B.y), r * .5, 0, 7); ctx.fillStyle = "#fff"; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = "#111"; ctx.stroke() }
        weather(W, Hh, X, Y)
    };
    // Laço de animação: para sozinho quando o canvas sai da tela
    const loop = T => { if (!cv.isConnected) return; const w = Math.round(cv.clientWidth * dpr); const h2 = Math.round(cv.clientHeight * dpr); if (w && (cv.width != w || cv.height != h2)) rs(); const dt = Math.min(64, T - (last || T)); last = T; tick(dt); draw(T); requestAnimationFrame(loop) };
    requestAnimationFrame(loop);
    // Fim de tempo: todos caminham em fila até o canto (túnel) e saem da tela; a bola some
    const exit = () => { Q.length = 0; cur = null; idle = 0; hold = null; bv = 0; gone = 1; walk = 1; P.forEach(p => p.w = order(p)) };
    // PÊNALTIS: os times vão para o círculo central e um batedor por vez cobra contra o goleiro rival
    const penStart = () => {
        pn = 1; Q.length = 0; cur = null; idle = 0; hold = null; walk = 0; bv = 1; B.x = 50; B.y = 50;
        P.forEach(p => { if (p.q != "G" && !p.off) { p.tx = (p.s ? 54 : 28) + R(18); p.ty = 42 + R(14) } })
    };
    // k = { s: time que bate, ai: batedor, r: "g" gol | "d" defesa | "f" fora } | ao = quando a bola chega | fim = quando a cobrança termina
    const pen = (k, ao, fim) => {
        const O = P.find(p => p.s != k.s && p.q == "G"), K = P.find(p => p.s == k.s && p.i == k.ai) || pk(P.filter(p => p.s == k.s && p.q != "G"));
        const gl = k.s ? 100 : 0, sy = k.s ? 88 : 12, dir = R(2) ? 1 : -1;      // gl = linha do gol | sy = marca do pênalti
        Q.length = 0; cur = null; hold = null; B.x = 50; B.y = sy;
        if (O) { O.tx = 50; O.ty = k.s ? 96 : 4 }
        K.tx = 50; K.ty = k.s ? sy - 5 : sy + 5;
        Q.push(wait(900, null));
        Q.push(step(k.r == "d" && O ? O : { x: 50 + dir * (k.r == "f" ? 24 + R(8) : 14 + R(6)), y: k.r == "f" ? gl + (k.s ? 3 : -3) : gl }, 320, ao, () => { SFX.play("chute"); if (O) O.tx = 50 + (k.r == "d" ? dir : -dir) * 12 }));
        Q.push(wait(1000, () => { K.tx = (K.s ? 54 : 28) + R(18); K.ty = 42 + R(14); if (O) { O.tx = O.hx; O.ty = O.hy } fim() }))
    };
    return { attack, clear: () => { Q.length = 0; cur = null }, tick, setSay: f => { say = f }, exit, penStart, pen, refresh: () => P.forEach(p => { const pl = (p.s ? A : H).p[p.i]; p.k = pl.k; p.off = pl.out }) }
}

// A PARTIDA ao vivo (2 tempos, rádio, campinho animado)
function match(h, a, cb) {
    const H = G.T[h], A = G.T[a], mt = h == G.me, sc = [0, 0];                  // mt = você joga em casa?
    const my = G.T[G.me], mi = mt ? 0 : 1;                                      // my = seu time | mi = seu lado no placar (0 casa, 1 fora)
    const tt = s => s == mi ? G.tac : 0;                                        // tática de cada lado
    let rh = "", mn = "Apito inicial", tm, cur, an, lm = 0, fast = 0, gs = [[], []], cm = 0, ck, sp = 1, sk = {}, ten = [0, 0], pend = null; // estado da partida
    let used = 0, sel = -1, open = 0, tipo = null, mdef = 0;                    // used = trocas feitas (máx. 3) | sel = jogador selecionado | open = painel de trocas aberto | tipo = dica do auxiliar | mdef = maior desvantagem sua
    // ESTATÍSTICAS do jogo (para o relatório do auxiliar): att = ataques | sh = finalizações | on = no alvo | sv = defesas do goleiro | po = traves | ft = faltas | yc/rc = amarelos/vermelhos | inj = lesões
    const MS = { att: [0, 0], sh: [0, 0], on: [0, 0], sv: [0, 0], po: [0, 0], ft: [0, 0], yc: [0, 0], rc: [0, 0], inj: [0, 0], injN: ["", ""], gs: [], red: ["", ""], used: 0 };
    // RETRATO DO TIME antes do jogo: cansados, fora de posição, desmotivados e força dos dois times
    const KK = { low: my.p.slice(0, 11).filter(p => p.e < 60).map(p => p.k), oop: my.p.slice(0, 11).filter((p, i) => p.q != FF(my).r[i]).map(p => p.k), sad: my.p.slice(0, 11).filter(p => p.mo < 40).map(p => p.k), ts: [S(my), S(mt ? A : H)] };
    // RELÓGIO CONTÍNUO: corre de forma suave até o minuto "to" ao longo de "ms" milissegundos (ms = 0 pula direto)
    const clk = (to, ms) => {
        clearInterval(ck);
        const upd = () => { mn = Math.floor(cm) + " minutos"; const o = $("#mn"); if (o) o.textContent = mn };
        if (!ms) { cm = to; upd(); return }
        const n = Math.max(1, Math.round(ms / 100)), d = (to - cm) / n; let i = 0;      // atualiza a cada 100 ms
        ck = setInterval(() => { cm += d; if (++i >= n) { cm = to; clearInterval(ck) } upd() }, 100)
    };
    const line = (t, c) => { const h = `<p class="${c || ""}">${t}</p>`; rh += h; $("#rd").insertAdjacentHTML("beforeend", h); $("#rd").scrollTop = 1e5 }; // escreve na rádio
    const pit = en => {                                                         // cria o canvas e liga a animação
        $("#pt").innerHTML = `<canvas id="cv"></canvas>`;
        an = pitchAnim($("#cv"), H, A, () => sp, { wx: G.wxi, nt: G.nt, enter: en === 0 ? 0 : 1 }); an.setSay(t => line(lm + "’ " + t))   // as frases de passe vão para a rádio
    };
    // ----- TROCAS A QUALQUER MOMENTO (o jogo continua rolando) e DICAS DO AUXILIAR -----
    const drawTr = () => { const b = $("#tr"); if (b) b.textContent = "🔄 Trocas (restam " + (3 - used) + ")" + (tipo ? " 💡" : "") };
    const doSub = (u, v) => {                                                   // troca o titular u pelo reserva v
        const o = my.p[u], n = my.p[v]; if (used >= 3 || n.inj || n.rd || o.out) return;
        [my.p[u], my.p[v]] = [n, o]; used++; MS.used = used; if (an) an.refresh();
        line(Math.floor(cm) + "’ 🔄 Substituição no " + my.n + ": sai " + o.k + ", entra " + n.k + ".");
        sel = -1; drawSub(); updTip()
    };
    const drawSub = () => {                                                     // painel de trocas (lista de titulares e banco)
        const o = $("#sb"); if (!o) return;
        if (!open) { o.innerHTML = ""; return }
        o.innerHTML = `<div class="card"><b>Substituições (restam ${3 - used})</b><p class="m0 fs13">Toque num titular e depois num reserva. O jogo continua!</p>${my.p.map((p, i) => `${i == 0 ? '<b class="db">Titulares</b>' : i == 11 ? '<b class="db">Banco</b>' : ""}<button class="pr sb${i == sel ? " on" : ""}${p.e < 55 ? " low" : ""}" data-j="${i}"><span>${i + 1}. ${p.n} <small>${p.ag}a ${pj(p)}</small></span><span>${p.q} ${Math.round(p.r)}</span><span>${p.out ? "🟥" : p.inj ? (p.cv ? "🇧🇷" : "🩹") : ""}${p.y ? "🟨" : ""}${mj(p)}</span><i style="width:${p.e}%"></i></button>`).join("")}</div>`;
        document.querySelectorAll(".sb").forEach(x => x.onclick = () => {
            const i = +x.dataset.j; if (my.p[i].out) return;
            if (sel < 0) sel = i;
            else if ((sel < 11) != (i < 11)) { if (used >= 3) { sel = -1; return drawSub() } doSub(sel < 11 ? sel : i, sel < 11 ? i : sel); return }
            else sel = i;
            drawSub()
        })
    };
    const tipNow = () => {                                                      // o que o auxiliar sugere agora (ou null)
        if (used >= 3 || fast) return null;
        const mins = Math.floor(cm), st = my.p.slice(0, 11), bn = my.p.slice(11);
        const cand = q => bn.map((p, j) => [p, j + 11]).filter(([p]) => !p.inj && !p.rd && !p.out && p.e > 60 && (!q || p.q == q)).sort((x, y) => y[0].r * y[0].e - x[0].r * x[0].e)[0];   // melhor reserva descansado
        const ij = st.findIndex(p => p.inj > 0 && !p.out);
        if (ij >= 0) { const b = cand(st[ij].q) || cand(); if (b) return { u: ij, v: b[1], t: st[ij].k + " se machucou. Sugiro colocar " + b[0].k + "." } }
        const tr = st.map((p, i) => [p, i]).filter(([p, i]) => i > 0 && !p.out && p.e < 45).sort((x, y) => x[0].e - y[0].e)[0];
        if (tr) { const b = cand(tr[0].q) || cand(); if (b) return { u: tr[1], v: b[1], t: tr[0].k + " está esgotado (energia " + Math.round(tr[0].e) + "%). Sugiro " + b[0].k + "." } }
        if (mins >= 60 && sc[mi] < sc[1 - mi]) { const b = cand("A"), w = st.map((p, i) => [p, i]).filter(([p, i]) => i > 0 && !p.out && p.q != "A").sort((x, y) => x[0].e - y[0].e)[0]; if (b && w) return { u: w[1], v: b[1], t: "Estamos atrás no placar. Sugiro um atacante fresco: " + b[0].k + " no lugar de " + w[0].k + "." } }
        if (mins >= 75 && sc[mi] > sc[1 - mi]) { const b = cand("D"), w = st.map((p, i) => [p, i]).filter(([p, i]) => i > 0 && !p.out && p.q == "A").sort((x, y) => x[0].e - y[0].e)[0]; if (b && w) return { u: w[1], v: b[1], t: "Vencendo no fim: que tal fechar a defesa com " + b[0].k + " no lugar de " + w[0].k + "?" } }
        return null
    };
    const updTip = () => {
        tipo = tipNow(); const o = $("#tip");
        if (o) { o.hidden = !tipo; o.innerHTML = tipo ? `<p class="m0">💡 <b>Auxiliar:</b> ${tipo.t}</p><button class="w mt8" id="tpa">Aplicar sugestão</button>` : ""; if (tipo) $("#tpa").onclick = () => doSub(tipo.u, tipo.v) }
        drawTr()
    };
    const ui = en => {                                                          // monta a tela da partida (en = 0: não repete a entrada dos jogadores)
        $("#app").innerHTML = `<div class="card">
<div class="ais row"><div class="f1"><b>${H.n}</b><small class="db" id="g0"></small></div><div class="score" id="sc"></div><div class="f1 tr"><b>${A.n}</b><small class="db" id="g1"></small></div></div>
<div class="tc" id="mn"></div></div>
<div class="live pitch" id="pt"></div>
<div class="mt10 radio" id="rd" aria-live="polite"></div>
<div class="card mt8" id="tip" hidden></div>
<button class="w mt8" id="tr"></button><div id="sb"></div>
<button class="w mt10" id="sk">Pular para o fim do tempo</button>
<button class="w mt8" id="sp">Velocidade: ${sp}x</button>
<button class="w mt8" id="sn">Som: ${SFX.on() ? "ligado" : "desligado"}</button>`;
        pit(en); $("#rd").innerHTML = rh; $("#rd").scrollTop = 1e5; $("#sc").textContent = sc[0] + " x " + sc[1]; $("#mn").textContent = mn; gl(); drawSub(); updTip();
        $("#tr").onclick = () => { open = !open; sel = -1; drawSub() };
        $("#sp").onclick = () => { sp = sp == 1 ? 2 : sp == 2 ? 4 : 1; $("#sp").textContent = "Velocidade: " + sp + "x" }; $("#sk").onclick = skip;
        $("#sn").onclick = () => { const o = SFX.toggle(); $("#sn").textContent = "Som: " + (o ? "ligado" : "desligado"); if (o) SFX.crowd(1, RN[G.wxi]) }
    };
    const show = e => {                                                         // mostra 1 lance: anima o ataque e narra no chute
        const g = e.x == "g", tn = (e.s ? A : H).n; let dn = 0;
        const fin = () => {                                                     // resultado do lance (só roda 1 vez)
            if (dn) return; dn = 1;
            if (!fast) SFX.play(g ? "gol" : e.x == "d" ? "defesa" : e.x == "t" ? "trave" : e.t.startsWith("Falta") ? "falta" : "fora");   // som do resultado
            const foul = e.x == "f" && e.t.startsWith("Falta"), dd = 1 - e.s; MS.att[e.s]++;                                           // estatísticas
            if (foul) { MS.ft[dd]++; if (e.t.includes("amarelo")) MS.yc[dd]++; if (e.t.includes("expulso")) { MS.rc[dd]++; MS.red[dd] = e.df } if (e.t.includes("contusão")) { MS.inj[e.s]++; MS.injN[e.s] = e.k } }
            else { MS.sh[e.s]++; if (g || e.x == "d") MS.on[e.s]++; if (e.x == "d") MS.sv[dd]++; if (e.x == "t") MS.po[e.s]++ }
            if (g) { sc[e.s]++; MS.gs.push({ k: e.k, s: e.s }); mdef = Math.max(mdef, sc[1 - mi] - sc[mi]); gs[e.s].push(e.k + " " + e.m + "’"); art(e.s ? a : h, e.k); goal(e) }
            $("#sc").textContent = sc[0] + " x " + sc[1]; line(e.m + "’ " + narr(e, sc, tn, sk, ten), g ? "gol" : "");
            updTip()                                                            // o auxiliar reavalia o jogo
        };
        lm = e.m; cm = e.m; const nm = cur.ms[cur.i];                           // cur.i já aponta para o próximo lance
        if (fast) { clk(e.m, 0); return fin() }                                 // "pular": relógio direto
        clk(nm != null ? nm : cur.end, 3600 / sp);                              // o relógio segue correndo até o próximo lance (ou até o fim do tempo)
        line(e.m + "’ " + pre(e, tn));
        pend = { f: fin, t: setTimeout(() => { if (pend && pend.f === fin) pend = null; fin() }, 2600 / sp) };   // reserva: se a animação travar (aba em segundo plano), a rádio segue
        an.attack(e, () => { if (pend && pend.f === fin) { clearTimeout(pend.t); pend = null } fin() }, t => line(e.m + "’ " + t))
    };
    const gl = () => [0, 1].forEach(s => { const o = $("#g" + s); if (o) o.innerHTML = gs[s].map(x => "⚽ " + x).join("<br>") }); // lista de goleadores
    const goal = e => { gl(); if (fast) return; const p = $("#pt"); p.classList.add("sh"); p.insertAdjacentHTML("beforeend", `<div class="gool"><b>GOOOL!</b><span>${e.k} · ${(e.s ? A : H).n}</span>${Array.from({ length: 18 }, () => `<u style="left:${R(100)}%;background:${pk(["#C9A227", "#5B3A6B", "#E8DCC0", "#4A5D3A"])};animation-delay:${R(500)}ms"></u>`).join("")}</div>`); setTimeout(() => { p.classList.remove("sh"); const o = p.querySelector(".gool"); if (o) o.remove() }, 2300) }; // animação de gol
    const mins_ = (n, lo, sp_) => { const x = []; for (let i = 0; i < n; i++) x.push(lo + R(sp_)); return x.sort((p, q) => p - q) };   // sorteia os minutos dos lances
    const gen = m => simOne(H, A, tt(0), tt(1), m);                             // o lance é sorteado na hora (considera trocas, cansaço e táticas atuais)
    const run = (ms, done, end) => {                                            // toca os lances um a um | end = minuto final do tempo (45 ou 90)
        cur = { ms, i: 0, done, end }; clk(ms.length ? ms[0] : end, 3200 / sp);
        const st = () => { if (cur.i >= ms.length) return done(); show(gen(ms[cur.i++])); tm = setTimeout(st, 3600 / sp) };
        tm = setTimeout(st, 3200 / sp)                                          // espera os times entrarem em campo
    };
    function skip() { clearTimeout(tm); an.clear(); if (pend) { clearTimeout(pend.t); pend.f(); pend = null } fast = 1; while (cur.i < cur.ms.length) show(gen(cur.ms[cur.i++])); fast = 0; cur.done() } // pula o tempo
    const fim = () => {                                                         // FIM DE JOGO
        tire(H); tire(A); clk(90, 0); G.tb = 0; G.wk = null; G.rvm = null; SFX.play("fim"); SFX.crowd(0);
        line(`Apita o árbitro depois de 90 minutos mais ${2 + R(4)} de acréscimo! Fim de jogo: ${H.n} ${sc[0]} x ${sc[1]} ${A.n}.`, "gol");
        if (mt && sc[0] < sc[1] && G.b.t < 45) line("Chuva de vaias no estádio!");
        G.pw = null; { const eo = endOthers(); if (eo) line(eo) }
        const end = () => { G.md = { mdef, pens: G.pw != null }; $("#sk").textContent = "Ver relatório do auxiliar"; $("#sk").onclick = () => assist(h, a, sc, MS, KK, () => press(h, a, sc, cb, 0, { ms: MS, kk: KK })) };
        if (G.pn && sc[0] - sc[1] + (G.ag || 0) == 0) { line("Empate no agregado! A decisão vai para os pênaltis.", "gol"); SFX.crowd(1, RN[G.wxi]); shootout(end) }   // mata-mata empatado: pênaltis
        else { an.exit(); end() }
    };
    // PÊNALTIS ANIMADOS: sorteia as cobranças (5 para cada lado, depois alternadas até desempatar) e anima uma a uma
    const shootout = after => {
        const ord = [H, A].map(T => T.p.slice(0, 11).map((p, i) => i).filter(i => FF(T).r[i] != "G").sort((x, y) => T.p[y].r - T.p[x].r));   // batedores: os melhores primeiro
        const ks = [], gl = [0, 0], tk = [0, 0]; let s = R(2), ki = 0, pf = 0;   // s = quem bate agora | ki = cobranças já narradas | pf = pulando
        for (let n = 0; n < 60; n++) {
            const T = s ? A : H, O = s ? H : A, ai = ord[s][tk[s] % ord[s].length], p = T.p[ai], g = O.p[0];
            const pr = Math.max(.55, Math.min(.92, .75 + (p.r - 75) / 250 - (g.r - 75) / 500 + (dv(p, "fri") + dv(p, "fin") * .5) / 700 - (dv(g, "fri") * .5 + dv(g, "ref")) / 900)), r0 = Math.random();   // chance de converter (batedor x goleiro)
            const r = r0 < pr ? "g" : r0 < pr + (1 - pr) * .6 ? "d" : "f";                                              // gol, defesa ou fora
            if (r == "g") gl[s]++; tk[s]++; ks.push({ s, ai, r, a: gl[0], b: gl[1] });
            const rem = x => Math.max(0, 5 - tk[x]);
            if (tk[0] < 5 || tk[1] < 5) { if (gl[0] > gl[1] + rem(1) || gl[1] > gl[0] + rem(0)) break }                // decidido antes das 5 cobranças
            else if (tk[0] == tk[1] && gl[0] != gl[1]) break;                                                           // morte súbita
            s = 1 - s
        }
        const wn = gl[0] > gl[1] ? 0 : gl[1] > gl[0] ? 1 : R(2); G.pw = wn;                                              // G.pw: 0 = mandante vence, 1 = visitante vence
        const rep = k => {                                                                                              // narra e conta uma cobrança
            const T = k.s ? A : H, p = T.p[k.ai], g = (k.s ? H : A).p[0];
            if (!pf) SFX.play(k.r == "g" ? "gol" : k.r == "d" ? "defesa" : "fora");
            line("Pênalti de " + p.k + " (" + T.n + "): " + (k.r == "g" ? "GOOOL! Bola no canto!" : k.r == "d" ? g.k + " defendeu!" : "pra fora!") + " Pênaltis: " + k.a + " x " + k.b + ".", k.r == "g" ? "gol" : "");
            $("#mn").textContent = "Pênaltis: " + k.a + " x " + k.b; ki++
        };
        const fin = () => { line(`Pênaltis! ${(wn ? A : H).n} vence por ${Math.max(gl[0], gl[1])} x ${Math.min(gl[0], gl[1])}.`, "gol"); an.exit(); after() };
        const nxt = () => { if (ki >= ks.length) return fin(); const k = ks[ki]; if (pf) { rep(k); return nxt() } an.pen(k, () => rep(k), () => { tm = setTimeout(nxt, 300 / sp) }) };
        an.penStart(); $("#sk").textContent = "Pular pênaltis"; $("#sk").onclick = () => { clearTimeout(tm); an.clear(); pf = 1; nxt() };
        tm = setTimeout(nxt, 1800 / sp)                                                                                 // os times se posicionam e a disputa começa
    };
    const h2 = () => {                                                          // INTERVALO
        tire(H); tire(A); clk(45, 0); SFX.play("apito"); an.exit();             // times vão ao vestiário
        line(`Fim do primeiro tempo! 45 minutos mais ${1 + R(4)} de acréscimo. Os times vão para o vestiário.`, "gol");
        half1(H, A, sc).forEach(x => line(x));
        const d = sc[mi] > sc[1 - mi] ? 2 : sc[mi] == sc[1 - mi] ? 1 : 0;       // d = sua situação no placar
        $("#sk").textContent = "Ir ao intervalo";
        $("#sk").onclick = () => talk(d, () => {
            const go = n => { used += n || 0; MS.used = used; cm = 45; mn = "45 minutos"; open = 0; sel = -1; ui(); SFX.play("apito"); SFX.crowd(1, RN[G.wxi]); line("Bola rolando para a etapa final!"); run(mins_(5, 47, 43), fim, 90) };
            const left = 3 - used; left > 0 ? board("Intervalo: substituições", "Voltar para o 2º tempo", left, go) : go(0)   // trocas do intervalo (as que sobraram)
        })
    };
    ui(); SFX.play("apito"); SFX.crowd(1, RN[G.wxi]);                           // apito inicial, torcida e chuva
    line(`📻 Rádio GS Bebel no ar! Direto do estádio ${G.cl ? "do Maracanã" : ST[H.n] || "municipal"}. Clima: ${WX[G.wxi]}. ${G.nt ? "Jogo noturno, sob os refletores! " : ""}Arbitragem de ${pk(RF)}. Público: ${(mt ? Math.min(CAPS[nvl("est") - 1], Math.round(G.b.t * 600)) : 33000).toLocaleString("pt-BR")} pagantes. ${G.cl ? (nat_(H) != nat_(A) ? "É CLÁSSICO SUL-AMERICANO! " : "É CLÁSSICO! ") : ""}Hoje: ${H.n} x ${A.n}.`);
    line(lineups(H, A));
    run(mins_(5, 2, 42), h2, 45)                                                // 1º tempo
}
// RELATÓRIO DO AUXILIAR TÉCNICO: estatísticas do jogo e explicação do resultado
function assist(h, a, sc, ms, kk, cb) {
    const mi = h == G.me ? 0 : 1, op = G.T[mi ? h : a], gm = sc[mi], go = sc[1 - mi], d = gm > go ? 2 : gm == go ? 1 : 0;
    const poss = Math.max(30, Math.min(70, Math.round(50 + (ms.att[mi] - ms.att[1 - mi]) * 4)));   // posse estimada pelo volume de ataques
    const rs = [], ok = [];                                                      // rs = motivos (derrota/empate) | ok = pontos positivos (vitória)
    if (ms.rc[mi] > 0) rs.push(`Ficar com um a menos pesou: ${ms.red[mi]} foi expulso. Cuidado com as faltas.`);
    if (kk.low.length >= 3) rs.push(`${kk.low.length} titulares entraram cansados (${kk.low.slice(0, 3).join(", ")}). Poupe-os e use o banco.`);
    if (kk.oop.length >= 2) rs.push(`Jogadores fora de posição (${kk.oop.slice(0, 3).join(", ")}) rendem menos. Use "Melhor time" ou ajuste a formação.`);
    if (kk.sad.length >= 2) rs.push(`Moral baixa em ${kk.sad.slice(0, 3).join(", ")}. Converse no intervalo e dê oportunidades.`);
    if (kk.ts[0] < kk.ts[1] - 2) rs.push(`O ${op.n} é mais forte no papel (força ${Math.round(kk.ts[1])} contra ${Math.round(kk.ts[0])}). O resultado era esperado: compense com tática e reforços.`);
    if (ms.sh[mi] >= 6 && gm <= 1 && ms.sv[1 - mi] >= 3) rs.push(`Criamos chances (${ms.sh[mi]} finalizações), mas o goleiro rival fez ${ms.sv[1 - mi]} defesas. Faltou pontaria.`);
    else if (ms.sh[mi] <= 3) rs.push(`Pouca criação: só ${ms.sh[mi]} finalizações. Tente a tática Ataque ou reforce o meio-campo.`);
    if (G.ti.pr == 2 && d <= 1 && kk.low.length >= 1) rs.push("A pressão alta gasta muita energia: parte do time chegou cansada e rendeu menos.");
    if (G.ti.pr == 0 && go >= 2) rs.push("Com pressão baixa, o rival teve espaço para jogar. Tente pressão média.");
    if (op.ti && TM[G.ti.es][op.ti.es] <= -.008 && d <= 1) rs.push("O seu estilo (" + TAC.estilo[G.ti.es][0].toLowerCase() + ") sofre contra o estilo do rival (" + TAC.estilo[op.ti.es][0].toLowerCase() + "). Veja a preleção do auxiliar.");
    if (G.tac == 1 && go >= 3) rs.push("Atacar demais deixou a defesa exposta.");
    if (G.tac == -1 && gm == 0) rs.push("A retranca sufocou o nosso ataque.");
    if (G.wxi == 3) rs.push("O gramado pesado atrapalhou o jogo de toque."); else if (G.wxi == 4) rs.push("O calor castigou o elenco.");
    if (ms.inj[mi] > 0) rs.push("Perdemos jogador por lesão durante o jogo. Um departamento médico melhor ajuda a reduzir isso.");
    if (ms.used == 0 && kk.low.length > 0) rs.push("Nenhuma substituição feita, apesar do cansaço.");
    if (gm - go >= 3) ok.push("Atuação dominante: o time controlou o jogo do começo ao fim.");
    if (ms.sh[mi] >= 7) ok.push(`O time criou bastante (${ms.sh[mi]} finalizações).`);
    if (ms.used > 0) ok.push("As substituições ajudaram a manter o ritmo.");
    if (kk.low.length == 0) ok.push("O elenco bem descansado fez diferença.");
    if (ms.sv[mi] >= 3) ok.push(`O goleiro fez ${ms.sv[mi]} defesas importantes.`);
    const side = d == 0 ? 1 - mi : mi, T = side ? G.T[a] : G.T[h], cnt = {};                                   // DESTAQUE do jogo: artilheiro, goleiro ou o mais regular
    ms.gs.filter(x => x.s == side).forEach(x => cnt[x.k] = (cnt[x.k] || 0) + 1);
    const top = Object.entries(cnt).sort((x, y) => y[1] - x[1])[0];
    const mvp = top ? `${top[0]} (${top[1]} gol${top[1] > 1 ? "s" : ""})` : ms.sv[1 - side] >= 3 ? `${T.p[0].k}, goleiro (${ms.sv[1 - side]} defesas)` : `${T.p.slice(0, 11).reduce((x, y) => y.r > x.r ? y : x).k}, o mais regular`;
    const row = (l, x, y) => `<div class="row my4"><span>${x}</span><span class="tc">${l}</span><span>${y}</span></div>`, pr = (x, y) => [x[0], y[0]];
    $("#app").innerHTML = `<h2>Relatório do auxiliar técnico</h2>
<div class="card"><div class="row"><b>${G.T[h].n}</b><b class="score">${sc[0]} x ${sc[1]}</b><b>${G.T[a].n}</b></div>
${row("Finalizações", ms.sh[0], ms.sh[1])}${row("No alvo", ms.on[0], ms.on[1])}${row("Defesas do goleiro", ms.sv[0], ms.sv[1])}${row("Posse (estimada)", (mi ? 100 - poss : poss) + "%", (mi ? poss : 100 - poss) + "%")}${row("Faltas", ms.ft[0], ms.ft[1])}${row("Amarelos", ms.yc[0], ms.yc[1])}${row("Vermelhos", ms.rc[0], ms.rc[1])}
<p class="my6">⭐ Destaque: <b>${mvp}</b></p></div>
<div class="card"><b>🧑‍🏫 Auxiliar técnico</b><p class="my6">${d == 2 ? "Boa, professor! O que funcionou:" : d == 1 ? "Um ponto no bolso. O que pesou:" : "Derrota dolorida. Meu relatório:"}</p>${(d == 2 ? ok : rs).slice(0, 3).map(x => `<p class="my4">• ${x}</p>`).join("") || `<p class="my4">• ${d == 2 ? "Vitória sem sustos." : "Foi um jogo equilibrado, decidido nos detalhes."}</p>`}</div>
<button class="g w" id="c">Ir à sala de imprensa</button>`;
    $("#c").onclick = cb
}



// ===== COLETIVA DE IMPRENSA INTELIGENTE =====
// As perguntas dependem do que aconteceu (derrota em casa ou fora, goleada, clássico, expulsão, pênaltis, copa...) e cada pergunta
// só oferece respostas que combinam com ela. Os textos ficam em PQ (perguntas) e RP (respostas), no dados.js.
function pScen(h, a, sc, cx) {
    const mi = h == G.me ? 0 : 1, home = mi == 0, gm = sc[mi], go = sc[1 - mi], dif = gm - go, d = gm > go ? 2 : gm == go ? 1 : 0;
    const my = G.T[G.me], op = G.T[mi ? h : a].n, ms = cx.ms, kk = cx.kk, md = G.md || {}, pens = !!md.pens, wonP = pens && ((G.pw == 0) == home);
    const pc = G.pc, ko = !pc && (G.st == "semi" || G.st == "final"), won = d == 2 || wonP;                    // won = ganhou o jogo ou os pênaltis
    const agg = pc && pc.k == "k" && pc.leg == 2 ? (home ? 1 : -1) * (sc[0] - sc[1] + (G.ag || 0)) : null, advanced = agg != null && (agg > 0 || (agg == 0 && wonP));   // passou de fase na copa?
    const cnt = {}; ms.gs.filter(x => x.s == mi).forEach(x => cnt[x.k] = (cnt[x.k] || 0) + 1); const top = Object.entries(cnt).sort((x, y) => y[1] - x[1])[0];   // artilheiro do jogo
    const P = [];                                                                // cenários do jogo, do mais importante para o menos
    if (ko) P.push(G.st == "final" ? (won ? "final_w" : "final_l") : (won ? "semi_w" : "semi_l"));
    if (pc && pc.k == "k") P.push(pc.leg == 2 ? (advanced ? "cup_adv" : "cup_out") : d == 2 ? "cup_l1_w" : d == 1 ? "cup_l1_d" : "cup_l1_l");
    if (pens) P.push(wonP ? "pens_w" : "pens_l");
    if (ms.rc[mi] > 0 && d != 2) P.push("red");
    if (dif <= -3) P.push("goleada_l"); if (dif >= 3) P.push("goleada_w");
    if (d == 2 && md.mdef >= 2) P.push("virada");
    if (G.cl) P.push(d == 2 ? "classic_w" : d == 1 ? "classic_d" : "classic_l");
    if (top && top[1] >= 2) P.push("star2");
    if (d == 0 && ms.sh[mi] >= 6 && ms.sv[1 - mi] >= 3) P.push("pontaria_l"); if (d == 1 && ms.sh[mi] >= 7 && ms.sv[1 - mi] >= 3) P.push("pontaria_d");
    if (kk.low.length >= 3 && d <= 1) P.push("cansaco");
    P.push(d == 0 ? (home ? "loss_home" : "loss_away") : d == 1 ? (gm == 0 ? "draw_0" : home ? "draw_home" : "draw_away") : (home ? (dif == 1 ? "win_narrow" : "win_home") : "win_away"));   // vitória magra só em casa; fora de casa vale a pergunta do mando
    const form = (G.form || []).slice(-3), rows = G.st == "liga" && !pc ? tab(my.g) : [], pos = rows.findIndex(x => x.i == G.me), S2 = [];   // segunda pergunta: contexto da campanha
    if (form.length == 3 && form.every(x => x < 2) && d != 2) S2.push("seq_ruim");
    if (G.b.d < 35) S2.push("diretoria");
    if (MD == "nac" && rows.length && pos >= rows.length - 3 && G.r >= 6) S2.push("rebaixa");
    if (MD == "nac" && rows.length && pos >= 0 && pos < 2 && G.r >= Math.floor(G.F.length / 2)) S2.push("titulo");
    if (form.length == 3 && form.every(x => x == 2) && d == 2) S2.push("seq_boa");
    if (ms.inj[mi] > 0) S2.push("lesao");
    if (ms.used == 0 && d != 2) S2.push("semtroca");
    if (G.b.t < 40) S2.push("torcida");
    const st = my.p.find(x => x.n == my.s); if (G.of || (st && st.mo < 40)) S2.push("mercado");
    const GEN = ["loss_home", "loss_away", "draw_home", "draw_away", "draw_0", "win_home", "win_away", "win_narrow"];   // perguntas só sobre o resultado
    const k1 = P[0], k2 = S2.find(k => k != k1) || P.find(k => k != k1 && !GEN.includes(k) && !k.startsWith("goleada")) || "proximo";   // a 2ª pergunta traz contexto novo (nunca repete o resultado)
    return {
        k: [k1, k2], v: { t: my.n, o: op, s: gm + " x " + go, n: Math.abs(dif), c: pc ? CUPN[pc.c] : "campeonato", p: "o jogador" },
        vk: { red: { p: ms.red[mi] || "o jogador" }, star2: { p: top ? top[0] : "o craque", n: top ? top[1] : 2 }, lesao: { p: ms.injN[mi] || "o jogador" }, goleada_l: { n: go }, goleada_w: { n: gm } }
    }
}
function press(h, a, sc, cb, n = 0, cx) {
    cx = cx || { ms: { gs: [], rc: [0, 0], sh: [0, 0], sv: [0, 0], inj: [0, 0], injN: ["", ""], red: ["", ""] }, kk: { low: [] } };
    if (!cx.sc) cx.sc = pScen(h, a, sc, cx);                                    // monta as duas perguntas uma vez só
    const key = cx.sc.k[n], q = PQ[key], v = Object.assign({}, cx.sc.v, cx.sc.vk[key] || {});
    const fill = t => t.replace(/\{(\w)\}/g, (m, c) => v[c] != null ? v[c] : m);   // troca {t} {o} {p} {s} {n} {c}
    cx.rep = cx.rep || pk(REP);
    const O = q.a.slice().sort(() => Math.random() - .5).slice(0, 3).map(id => RP[id]);      // 3 respostas dentre as que combinam com a pergunta
    $("#app").innerHTML = `<h2>Sala de imprensa</h2>
<div class="card"><p><b>${cx.rep}:</b> ${fill(pk(q.q))}</p>
${O.map((x, i) => `<button class="w my4" data-i="${i}">${fill(x[0])}</button>`).join("")}</div>`;
    document.querySelectorAll("[data-i]").forEach(b => b.onclick = () => {
        const x = O[+b.dataset.i], e = x[1].map(z => Math.round(z * (n ? .6 : 1)) + R(3) - 1);   // a 2ª pergunta pesa menos
        G.b.t = cl(G.b.t + e[0]); G.b.d = cl(G.b.d + e[1]); G.b.v = cl(G.b.v + e[2]); pub(fill(x[2]));                                  // a manchete vai para o Jornal da Semana
        $("#app").innerHTML = `<h2>Manchete de amanhã</h2><div class="card"><p>${fill(x[2])}.</p><p>Torcida ${sg(e[0])} · Diretoria ${sg(e[1])} · Vestiário ${sg(e[2])}</p><p class="my4"><small>📰 A manchete vai para o Jornal da Semana.</small></p><button class="g w" id="c">${n < 1 ? "Próxima pergunta" : "Voltar ao clube"}</button></div>`;
        $("#c").onclick = () => n < 1 ? press(h, a, sc, cb, 1, cx) : cb(sc)
    })
}

/* ===== 10. MERCADO, JANELA, CONTRATOS, NOVA TEMPORADA ==================== */
// Lista de jogadores livres no mercado: jogadores reais da década (sem clube) + 2 fictícios
function mkm() {
    const have = n => G.T.some(t => t.p.some(p => p.n == n));                   // já está em algum clube?
    const rp = (REAL[DD] || []).filter(r => !have(r[0])).sort(() => Math.random() - .5).slice(0, 4).map(([n, q, r]) => np(n, nk(n), q, r, 27 + R(8)));
    const g = Array.from({ length: 2 }, () => { const f = pk(FN), k = pk(NK); return np(f + " " + k, k, pk(["G", "D", "M", "A"]), Math.round((G.cp || 60) - 10) + R(18)) });
    return rp.concat(g)
}
// ===== GESTÃO DO ELENCO: moral, conversas, promessas, pedidos e contratos (CVT, RGP e CLT, em dados.js) =====
let CV = null;                                                                    // conversa em andamento { n, msg } (não vai para o save)
let NR = null;                                                                    // negociação de renovação em andamento (não vai para o save)
const ttr = () => G.yr * 100 + G.r;
const meuJ = n => G.T[G.me].p.find(p => p.n == n);
const motivoLi = m => `<small class="db">${m[1] > 0 ? "▲" : m[1] < 0 ? "▼" : "•"} ${m[0]}</small>`;
// Por que o jogador está como está: lista de [texto, + ou -]
function motivos(p) {
    const my = G.T[G.me], st = my.p.indexOf(p) < 11, L = [], avg = my.p.slice(0, 11).reduce((a, x) => a + x.r, 0) / 11, f = G.form || [];
    if (!st && (p.bn || 0) >= 3 && p.r >= avg - 6) L.push(["Joga pouco: está há " + p.bn + " rodadas fora do time", -1]);
    else if (st && (p.jg || 0) >= 4) L.push(["É titular absoluto", 1]);
    if (p.ct <= 1) L.push(["Contrato acabando", -1]);
    if (p.pm) L.push(["Você prometeu quatro jogos como titular até a rodada " + (p.pm.ate % 100) + " (" + p.pm.c + " até agora)", 0]);
    if (p.tl) L.push(["Está na lista de transferência", -1]);
    const w = f.filter(x => x == 2).length, l = f.filter(x => x == 0).length; if (f.length >= 3) { if (l >= 3) L.push(["O time vem de derrotas", -1]); else if (w >= 3) L.push(["O time vem de vitórias", 1]) }
    if (G.b.v < 40) L.push(["Clima ruim no vestiário", -1]); else if (G.b.v > 75) L.push(["Vestiário unido", 1]);
    if (p.mo < 40 && !L.some(x => x[1] < 0)) L.push(["Está desmotivado sem um motivo claro", -1]);
    return L
}
// ---- conversas ----
const FRS = { pos: ["Saiu da sala mais confiante.", "Agradeceu e prometeu retribuir em campo.", "Sorriu: precisava ouvir isso."], neu: ["Ouviu, assentiu e não mudou de expressão.", "Achou que era conversa de praxe."], neg: ["Não gostou nada do tom e saiu irritado.", "Respondeu de cara fechada: sentiu-se desrespeitado."] };
function conversar(n, tom) {
    const my = G.T[G.me], p = meuJ(n), tt = ttr(); if (!p) return "";
    if (G.cvr !== tt) { G.cvr = tt; G.cvn = 0 }
    if (G.cvn >= 3) return "Você já conversou com três jogadores nesta rodada. Deixe o resto para a próxima.";
    if (p.cv2 != null && tt - p.cv2 < 4) return p.k + " pede um tempo: vocês conversaram há pouco.";
    if (tom == "pro" && p.pm) return p.k + ": “Você já me prometeu isso, professor.”";
    const st = my.p.indexOf(p) < 11, pe = p.pe, bn = p.bn || 0, mo = p.mo; let d;
    if (tom == "elo") d = 5 + (mo >= 80 ? -2 : 0) + (!st && bn >= 4 ? 1 : 0) + (pe == "mid" ? 4 : pe == "ind" ? -3 : 0);
    else if (tom == "cob") d = (st && mo >= 55 ? 3 : -6) + (pe == "lid" ? 3 : pe == "ind" ? -5 : pe == "pq" ? 1 : pe == "mid" ? -2 : 0);
    else if (tom == "inc") d = (mo < 50 ? 7 : 4) + (pe == "ind" ? -3 : pe == "lid" ? -1 : 0);
    else { d = bn >= 3 || mo < 55 ? 12 : 6; p.pm = { ate: tt + 6, n: 4, c: 0 } }
    d += R(5) - 2; p.mo = cl(p.mo + d); p.cv2 = tt; G.cvn++;
    if (d >= 8) G.b.v = cl(G.b.v + 1); else if (d <= -6 && pe == "ind") G.b.v = cl(G.b.v - 1);
    return p.k + ": " + pk(d >= 3 ? FRS.pos : d >= -2 ? FRS.neu : FRS.neg) + (tom == "pro" ? " Você prometeu quatro jogos como titular nas próximas seis rodadas." : "") + " (moral " + (d >= 0 ? "+" : "") + d + ")"
}
// Reunião com o grupo (uma a cada 6 rodadas)
function reuniao(tom) {
    const tt = ttr(), my = G.T[G.me], f = G.form || [], w = f.filter(x => x == 2).length, l = f.filter(x => x == 0).length;
    if (G.rgt != null && tt - G.rgt < 6) return "Você já falou com o grupo há pouco: espere algumas rodadas.";
    let ds, dr, v, t;
    if (tom == "elo") { ds = w >= 2 ? 3 : l >= 3 ? -2 : 2; dr = 1; v = w >= 2 ? 2 : 0; t = w >= 2 ? "O grupo recebeu bem o reconhecimento." : l >= 3 ? "Elogiar depois de tantas derrotas soou como ironia." : "O elenco gostou, mas sem euforia." }
    else if (tom == "cob") { ds = l >= 2 ? 3 : w >= 3 ? -3 : 1; dr = 0; v = l >= 2 ? 1 : -2; t = l >= 2 ? "A cobrança caiu bem: o grupo sabe que precisa reagir." : w >= 3 ? "Cobrar quem está ganhando incomodou o grupo." : "O elenco entendeu o recado." }
    else { ds = 1; dr = 2; v = 4; t = "O discurso de união aproximou titulares e reservas." }
    my.p.forEach((p, i) => p.mo = cl(p.mo + (i < 11 ? ds : dr) + (p.pe == "ind" && tom == "cob" ? -2 : 0)));
    G.b.v = cl(G.b.v + v); G.rgt = tt; return t + " (titulares " + (ds >= 0 ? "+" : "") + ds + ", reservas " + (dr >= 0 ? "+" : "") + dr + ", vestiário " + (v >= 0 ? "+" : "") + v + ")"
}
// ---- pedidos, reclamações e promessas (rodar uma vez por rodada, depois do jogo) ----
const cool = (p, k, d) => { p.rq = p.rq || {}; const u = p.rq[k], tt = ttr(); if (u != null && tt - u < d) return false; p.rq[k] = tt; return true };
function pedir(p, tipo, ass, txt, acao, rot) {
    G.pdn = (G.pdn || 0) + 1; G.pd = (G.pd || []).concat([{ id: G.pdn, k: p.n, tipo, ate: ttr() + 5 }]);
    msg("jog", ass, txt, { k: "pd|" + tipo + "|" + p.n + "|" + ttr(), imp: tipo == "sai" ? 1 : 0, acao, ext: p.n, rot })
}
function pedidos() {
    const my = G.T[G.me], tt = ttr(), avg = my.p.slice(0, 11).reduce((a, x) => a + x.r, 0) / 11;
    G.cvr = tt; G.cvn = 0;
    G.pd = (G.pd || []).filter(x => { const p = meuJ(x.k); if (!p) return false; if (x.ate < tt) { p.mo = cl(p.mo - 4); msg("jog", p.k + " se sentiu ignorado", p.n + " pediu para conversar e você não deu atenção: o moral caiu.", { k: "ign|" + p.n + "|" + tt }); return false } return true });
    my.p.forEach(p => { p.lm = p.mo < 30 ? (p.lm || 0) + 1 : 0;
        if (p.pm) {
            if (tt >= p.pm.ate) { if (p.pm.c >= p.pm.n) { p.mo = cl(p.mo + 6); msg("jog", p.k + ": promessa cumprida", "Você cumpriu o que prometeu a " + p.n + " e ele reconhece: moral em alta.", { k: "pmo|" + p.n + "|" + tt }) } else { p.mo = cl(p.mo - 12); G.b.v = cl(G.b.v - 2); msg("jog", p.k + " está furioso", p.n + " reclama que você prometeu quatro jogos como titular e só deu " + p.pm.c + ". O moral despencou e o vestiário sentiu.", { k: "pmq|" + p.n + "|" + tt, imp: 1, acao: "conversa", ext: p.n, rot: "Conversar com ele" }) } delete p.pm }
            else if (tt == p.pm.ate - 2 && p.pm.c < p.pm.n) msg("jog", "Promessa a " + p.k + " está em risco", "Faltam 2 rodadas para o prazo e " + p.n + " só começou " + p.pm.c + " de 4 jogos prometidos como titular.", { k: "pma|" + p.n + "|" + tt, acao: "elc", rot: "Ver o elenco" })
        } });
    if ((G.pd || []).length >= 2) return;
    for (const p of my.p) {
        if ((G.pd || []).length >= 2) break; if (G.pd.some(x => x.k == p.n)) continue; const i = my.p.indexOf(p);
        if (i >= 11 && (p.bn || 0) >= 5 && p.r >= avg - 6 && p.mo < 55 && !p.pm && !p.tl && cool(p, "min", 10)) pedir(p, "min", p.k + " reclama de falta de chance", p.n + " está há " + p.bn + " rodadas fora do time e acha que merece jogar. Quer conversar.", "conversa", "Conversar com ele");
        else if ((p.lm || 0) >= 3 && p.r >= avg - 8 && !p.tl && cool(p, "sai", 12)) pedir(p, "sai", p.k + " quer sair do clube", p.n + " está muito infeliz há semanas e pede para ser negociado.", "conversa", "Conversar com ele");
        else if (p.ct <= 1 && G.st == "liga" && G.r >= Math.floor(G.F.length * .45) && p.r >= avg - 6 && !p.tl && cool(p, "ren", 60)) pedir(p, "ren", p.k + " quer renovar o contrato", p.n + " tem contrato só até o fim do ano e quer saber se você conta com ele. Sem renovação, ele sai de graça.", "contrato", "Abrir o contrato")
    }
}
function pedidoHtml(p, rq) {
    const bt = (op, t, s) => `<button class="w mt6" data-rq="${op}"><b>${t}</b><small class="db">${s}</small></button>`;
    if (rq.tipo == "min") return `<div class="card"><b>${p.k} quer mais chances</b><p class="my4">Ele está há ${p.bn || 0} rodadas fora do time.</p>${bt("min-pro", "Prometer quatro jogos como titular", "Moral sobe bastante, mas você precisa cumprir.")}${bt("min-exp", "Explicar que ele precisa evoluir", "Moral cai pouco; ele entende.")}${bt("min-rec", "Dizer que quem manda é você", "Moral cai bastante.")}</div>`;
    if (rq.tipo == "sai") return `<div class="card"><b>${p.k} pede para sair</b><p class="my4">Moral ${Math.round(p.mo)}. ${p.pe == "lid" ? "É um líder: costuma ouvir." : p.pe == "ind" ? "É indisciplinado: dificilmente muda de ideia." : ""}</p>${bt("sai-ficar", "Tentar convencê-lo a ficar", "Pode dar certo; se falhar, ele vai para a lista de transferência.")}${bt("sai-listar", "Colocar na lista de transferência", "Os clubes passam a fazer mais propostas por ele.")}${bt("sai-rec", "Mandar ficar", "Ele fica, mas muito irritado.")}</div>`;
    return `<div class="card"><b>${p.k} quer renovar</b><p class="my4">Contrato até ${p.ct} ${p.ct == 1 ? "ano" : "anos"}.</p>${bt("ren-abrir", "Negociar a renovação", "Escolha salário, anos e multa rescisória.")}</div>`
}
function respPedido(n, op) {
    const p = meuJ(n), rq = (G.pd || []).find(x => x.k == n), tt = ttr(); if (!p || !rq) return "";
    G.pd = G.pd.filter(x => x !== rq); let t = "";
    if (op == "min-pro") { if (p.pm) t = p.k + " lembrou que você já tinha prometido."; else { p.pm = { ate: tt + 6, n: 4, c: 0 }; p.mo = cl(p.mo + 12); t = p.k + " voltou animado: você prometeu quatro jogos como titular nas próximas seis rodadas." } }
    else if (op == "min-exp") { p.mo = cl(p.mo - 1); t = p.k + " entendeu que precisa evoluir para ganhar a vaga." }
    else if (op == "min-rec") { p.mo = cl(p.mo - 6); t = p.k + " saiu da sala sem disfarçar a irritação." }
    else if (op == "sai-ficar") { const pr = .4 + (p.pe == "lid" ? .1 : 0) - (p.pe == "ind" ? .15 : 0) + (G.b.v - 50) / 300; if (Math.random() < pr) { p.mo = cl(p.mo + 18); t = "Você o convenceu a ficar: " + p.k + " recuperou a motivação." } else { p.mo = cl(p.mo - 6); p.tl = true; t = "Não adiantou: " + p.k + " continua querendo sair e foi para a lista de transferência." } }
    else if (op == "sai-listar") { p.tl = true; t = p.k + " foi colocado na lista de transferência." }
    else if (op == "sai-rec") { p.mo = cl(p.mo - 10); G.b.v = cl(G.b.v - 1); t = p.k + " saiu furioso, mas vai ficar." }
    return t
}
// ---- multas rescisórias (clubes pagam a multa de jogadores seus com janela aberta) ----
const multaVal = p => Math.round(val(p) * CLT[p.cl == null ? 1 : p.cl][1] / 1000) * 1000;
function clausulas() {
    const my = G.T[G.me]; if (!janela() || my.p.length <= 14) return;
    for (const p of my.p.slice()) {
        if (p.cl == null) continue; const ch = CLT[p.cl][3] * (p.r >= 78 ? 1.5 : 1); if (Math.random() >= ch) continue;
        const c = pk(allT().filter(t => t != my && t.str >= p.r - 10)); if (!c) continue; const v = multaVal(p), tx = venderPara(c.n, p.n, v, "venda"), m = G.cx[G.cx.length - 1];
        if (m && /^Venda:/.test(m.ass)) { m.ass = "Multa paga: " + p.k; m.imp = 1; m.txt = "O " + c.n + " pagou a multa rescisória de " + fmt(v) + " e levou " + p.n + "." }
        pub("MULTA PAGA: " + c.n.toUpperCase() + " LEVA " + p.n.toUpperCase() + " DO " + my.n.toUpperCase(), "n", 0); break
    }
}
// ---- renovação de contrato com negociação ----
const demR = p => {                                                               // salário que o jogador pede para renovar
    const my = G.T[G.me], i = my.p.indexOf(p), base = Math.max(wg(p), Math.round(val(p) * .004 / 500) * 500);
    return Math.round(base * (1.06 + (i < 11 ? .06 : 0) + (p.n == my.s ? .12 : 0) + (p.mo < 50 ? .1 : p.mo < 65 ? .04 : 0) + (p.pe == "mid" ? .1 : 0) + (p.ag <= 22 ? .04 : 0)) / 500) * 500
};
const luvasR = (sal, anos) => Math.round(sal * 2 * anos / 1000) * 1000;           // luvas = 2 rodadas de salário por ano de contrato (3 anos = 6 rodadas, como antes)
function novaNeg(p) { const d = demR(p); return { n: p.n, dem: d, dem0: d, sal: d, anos: 3, cl: 1, rd: 0, msg: "", fim: "" } }
const adjNeg = (g, p) => 1 + CLT[g.cl][2] + (g.anos >= 4 && p.ag >= 31 ? .06 : 0) + (g.anos == 1 && p.ag <= 25 ? .05 : 0);   // multa alta custa mais salário; veterano não quer contrato longo; jovem quer segurança
function negResp(p, extra = 0) {
    const g = NR; if (!g) return "";
    if (p.tl) { g.fim = p.k + " quer sair do clube e não renova enquanto estiver na lista de transferência."; return "" }
    if (p.mo < 35) { g.fim = p.k + " está insatisfeito e recusa falar de contrato agora. Converse com ele antes."; return "" }
    const luvas = luvasR(g.sal, g.anos); if (G.cash < luvas) { g.msg = "Caixa insuficiente para as luvas (" + fmt(luvas) + ")."; return "" }
    const adj = adjNeg(g, p);
    if (g.sal >= g.dem * adj * .97) {
        G.cash -= luvas; p.ct = g.anos + extra; p.sw = g.sal; p.cl = g.cl; p.mo = cl(p.mo + 6);
        msg("mer", "Renovação: " + p.k, p.n + " renovou por " + g.anos + (g.anos == 1 ? " ano" : " anos") + " com salário de " + fmt(g.sal) + "/rodada, multa " + CLT[g.cl][0].toLowerCase() + " (" + fmt(multaVal(p)) + ") e luvas de " + fmt(luvas) + ".", { acao: "elc", rot: "Ver o elenco" }); return "ok"
    }
    g.rd++; if (g.rd >= 3) { g.fim = p.k + " recusou a proposta e encerrou a conversa."; return "" }
    const need = g.dem * adj; g.dem = Math.max(g.dem0 * .9, (need - (need - g.sal) * .5) / adj); g.msg = p.k + " quer mais: pede " + fmt(Math.round(g.dem * adj / 500) * 500) + "/rodada nessas condições."; return ""
}
function negHtml(p) {
    const g = NR, adj = adjNeg(g, p), need = Math.round(g.dem * adj / 500) * 500, mv = Math.round(val(p) * CLT[g.cl][1] / 1000) * 1000;
    if (g.fim) return `<div class="card"><b>Negociação encerrada</b><p class="my6">${g.fim}</p><button class="w mt6" id="rpx">Fechar</button></div>`;
    return `<div class="card"><b>Renovação de ${p.k}</b><p class="my6">${g.msg || p.k + " aceita conversar sobre um novo contrato."}</p><div class="row"><span>O jogador pede (nessas condições)</span><b>${fmt(need)}/rodada</b></div><div class="row"><span>Sua oferta</span><b>${fmt(g.sal)}/rodada</b></div><div class="tg mt6"><button data-rs="-.1">−10%</button><button data-rs="-.03">−3%</button><button data-rs=".03">+3%</button><button data-rs=".1">+10%</button></div><div class="tg mt6">${[1, 2, 3, 4, 5].map(a => `<button data-ry="${a}" class="${g.anos == a ? "on" : ""}">${a} ${a == 1 ? "ano" : "anos"}</button>`).join("")}</div><b class="db mt6">Multa rescisória</b><div class="tg fw">${CLT.map((c, i) => `<button data-rc="${i}" class="${g.cl == i ? "on" : ""}">${c[0]}</button>`).join("")}</div><small class="db mt6">Multa de ${fmt(mv)}: se algum clube pagar, o jogador vai embora. Multa alta protege, mas o jogador pede mais salário. Luvas agora: ${fmt(luvasR(g.sal, g.anos))}.</small><button class="w g mt6" id="rps">Propor contrato</button><button class="w mt6" id="rpx">Cancelar</button></div>`
}
function negBind(redraw, aceito, extra = 0) {
    const p = NR && meuJ(NR.n), on = (s, f) => document.querySelectorAll(s).forEach(b => b.onclick = () => f(b)); if (!p) return;
    on("[data-rs]", b => { NR.sal = Math.max(500, Math.round(NR.sal * (1 + +b.dataset.rs) / 500) * 500); redraw() });
    on("[data-ry]", b => { NR.anos = +b.dataset.ry; redraw() });
    on("[data-rc]", b => { NR.cl = +b.dataset.rc; redraw() });
    if ($("#rps")) $("#rps").onclick = () => { if (negResp(p, extra) == "ok") { NR = null; aceito(p) } else redraw() };
    if ($("#rpx")) $("#rpx").onclick = () => { NR = null; redraw() }
}
// Fim de temporada: contratos acabando (renovação padrão ou negociação)
function renew(list, cb) {
    if (!list.length) return cb([]);
    const my = G.T[G.me]; let m = ""; NR = null;
    const draw = () => {
        const sel = NR && list.find(p => p.n == NR.n);
        $("#app").innerHTML = `<h2>Renovações de contrato</h2><div class="card"><b>Caixa: ${fmt(G.cash)}</b>${m ? `<p class="cp">${m}</p>` : ""}
<p>Contratos acabando. Renove nas condições do jogador ou negocie (jogador insatisfeito 😠 pode recusar). Quem sobrar deixa o clube.</p>
${list.map((p, i) => `<div class="card"><div class="row"><span>${p.n} <small>${p.ag}a · ${p.q} ${Math.round(p.r)} ${mj(p)}</small></span><b>${fmt(demR(p))}/rod</b></div><div class="tg mt6"><button data-n="${i}">Renovar por 3 anos (luvas ${fmt(luvasR(demR(p), 3))})</button><button data-ng="${i}">Negociar</button></div></div>`).join("") || "<p>Todos renovados.</p>"}</div>${sel ? negHtml(sel) : ""}
<button class="w g" id="rk">Concluir</button>`;
        document.querySelectorAll("[data-n]").forEach(x => x.onclick = () => {
            const i = +x.dataset.n, p = list[i], d = demR(p), c = luvasR(d, 3);
            if (p.tl) m = p.k + " está na lista de transferência e não quer renovar."; else if (p.mo < 40) m = p.k + " recusou: está insatisfeito no clube."; else if (G.cash < c) m = "Caixa insuficiente para as luvas.";
            else { G.cash -= c; p.ct = 3; p.sw = d; p.cl = 1; p.mo = cl(p.mo + 6); list.splice(i, 1); m = p.k + " renovou por 3 anos!" }
            NR = null; draw()
        });
        document.querySelectorAll("[data-ng]").forEach(x => x.onclick = () => { NR = novaNeg(list[+x.dataset.ng]); m = ""; draw() });
        negBind(draw, p => { list.splice(list.indexOf(p), 1); m = p.k + " renovou!"; draw() });
        $("#rk").onclick = () => { NR = null; const gone = list.map(p => p.n); my.p = my.p.filter(p => !list.includes(p)); cb(gone) }
    };
    draw()
}
// ---- telas: conversa e contrato ----
function conversaHtml(n) {
    const p = meuJ(n); if (!p) return `<p class="my6">Jogador não encontrado.</p>`; const rq = (G.pd || []).find(x => x.k == n), my = G.T[G.me];
    return `<button class="sm" id="cvb">‹ Voltar</button><div class="card"><h3>${p.n}</h3><small class="db">${p.q} ${Math.round(p.r)} · ${p.ag} anos · ${p.pe ? PEN[p.pe] : "temperamento normal"} · ${my.p.indexOf(p) < 11 ? "titular" : "reserva"}</small><div class="row my6"><span>Moral</span><b>${mj(p)} ${Math.round(p.mo)}</b></div>${motivos(p).map(motivoLi).join("")}</div>${CV && CV.n == n && CV.msg ? `<div class="card"><p>${CV.msg}</p></div>` : ""}${rq ? pedidoHtml(p, rq) : ""}<div class="card"><b>Conversar</b>${Object.keys(CVT).map(k => `<button class="w mt6" data-cvt="${k}"><b>${CVT[k][0]}</b><small class="db">${CVT[k][1]}</small></button>`).join("")}<small class="db mt6">Cada conversa muda o moral na hora e o efeito vai sumindo com o tempo. São até 3 conversas por rodada e o mesmo jogador só conversa de novo depois de 4 rodadas.</small></div>`
}
function conversa(n) { G.elo = n; put("elc", conversaHtml(n)); conversaBind(n) }
function conversaBind(n) {
    const on = (s, f) => document.querySelectorAll(s).forEach(b => b.onclick = () => f(b));
    if ($("#cvb")) $("#cvb").onclick = () => ir("elc");
    on("[data-cvt]", b => { CV = { n, msg: conversar(n, b.dataset.cvt) }; conversa(n) });
    on("[data-rq]", b => { const op = b.dataset.rq; if (op == "ren-abrir") { (G.pd = (G.pd || []).filter(x => x.k != n)); contrato(n, true); return } CV = { n, msg: respPedido(n, op) }; conversa(n) })
}
function contratoHtml(n) {
    const p = meuJ(n); if (!p) return `<p class="my6">Jogador não encontrado.</p>`; const my = G.T[G.me];
    return `<button class="sm" id="ctv">‹ Voltar</button><div class="card"><h3>${p.n}</h3><small class="db">${p.q} ${Math.round(p.r)} · ${p.ag} anos · moral ${mj(p)} ${Math.round(p.mo)}</small><div class="row my6"><span>Salário</span><b>${fmt(wg(p))}/rodada</b></div><div class="row"><span>Contrato até</span><b>${p.ct} ${p.ct == 1 ? "ano" : "anos"}${p.ct <= 1 ? " ⚠️" : ""}</b></div><div class="row"><span>Multa rescisória</span><b>${p.cl != null ? CLT[p.cl][0] + " (" + fmt(multaVal(p)) + ")" : "nenhuma"}</b></div><div class="row"><span>Valor de mercado</span><b>${fmt(val(p))}</b></div>${p.tl ? `<p class="my4">📤 Na lista de transferência.</p>` : ""}${motivos(p).map(motivoLi).join("")}<div class="tg mt6"><button data-ac2="neg">Negociar renovação</button><button data-ac2="cv">💬 Conversar</button><button data-ac2="tl">${p.tl ? "Tirar da lista" : "Listar para venda"}</button></div></div>${NR && NR.n == n ? negHtml(p) : ""}`
}
function contrato(n, abrir) { if (abrir || !NR || NR.n != n) NR = abrir ? novaNeg(meuJ(n)) : null; put("clb", contratoHtml(n)); contratoBind(n) }
function contratoBind(n) {
    const p = meuJ(n); if (!p) return;
    if ($("#ctv")) $("#ctv").onclick = () => { NR = null; contratos() };
    document.querySelectorAll("[data-ac2]").forEach(b => b.onclick = () => { const a = b.dataset.ac2; if (a == "neg") { NR = novaNeg(p); contrato(n) } else if (a == "cv") { NR = null; conversa(n) } else { p.tl = !p.tl; contrato(n) } });
    negBind(() => contrato(n), () => contrato(n))
}
function contratosHtml() {
    const my = G.T[G.me], L = my.p.slice().sort((a, b) => a.ct - b.ct || b.r - a.r);
    return `<h2>Contratos</h2><div class="card"><div class="row"><span>Folha salarial</span><b>${fmt(wages())}/rodada</b></div><div class="row"><span>Contratos acabando</span><b>${L.filter(p => p.ct <= 1).length}</b></div><small class="db">⚠️ último ano · 📤 na lista de venda · 🤝 promessa em andamento</small></div>${L.map(p => `<button class="pr mr" data-ct="${p.n}"><span><b>${p.k}</b> ${p.ag}a${p.tl ? " 📤" : ""}${p.pm ? " 🤝" : ""}<small class="db">${p.q} ${Math.round(p.r)} · ${fmt(wg(p))}/rod · multa ${p.cl != null ? CLT[p.cl][0].toLowerCase() : "nenhuma"}</small></span><span>${p.ct}a${p.ct <= 1 ? " ⚠️" : ""}</span><span>${mj(p)}</span></button>`).join("")}<button class="w mt8" id="ctb">Voltar ao clube</button>`
}
function contratos() { NR = null; put("clb", contratosHtml()); document.querySelectorAll("[data-ct]").forEach(b => b.onclick = () => contrato(b.dataset.ct)); $("#ctb").onclick = () => ir("clb") }
// ---- pré-contratos assinados (executados na virada da temporada) ----
function preContratos() {
    const my = G.T[G.me], L = G.pcn || []; G.pcn = []; if (!L.length) return;
    L.forEach(c => {
        const o = allT().find(t => t.n == c.de), i = o ? o.p.findIndex(x => x.n == c.n) : -1;
        if (G.yr % 10 == 0 || i < 0 || my.p.length >= 22) { G.cash += c.lv; msg("mer", "Pré-contrato desfeito: " + c.n, "O pré-contrato com " + c.n + " não pôde ser cumprido (" + (G.yr % 10 == 0 ? "os elencos foram renovados" : i < 0 ? "ele não está mais no clube" : "elenco cheio") + "). As luvas foram devolvidas.", { acao: "mercado", ext: "his", rot: "Ver o histórico" }); return }
        const p = o.p[i]; repor(o, i, p); p.mo = 80; p.ct = c.anos + 1; p.sw = c.sal; p.cl = c.cl; delete p.ln; delete p.tl; my.p.push(p); hist_("compra", p, c.de, 0);
        msg("mer", "Pré-contrato: " + p.k + " chegou", p.n + " deixou o " + c.de + " de graça e se apresentou ao " + my.n + " com contrato de " + c.anos + (c.anos == 1 ? " ano" : " anos") + ".", { acao: "elc", rot: "Ver o elenco" })
    })
}
// ---- Elenco: reunião com o grupo e insatisfeitos; Clube: contratos ----
function gestaoTopo() {
    const my = G.T[G.me], ins = my.p.slice().filter(p => p.mo < 45).sort((a, b) => a.mo - b.mo).slice(0, 4), tt = ttr(), esp = G.rgt != null && tt - G.rgt < 6;
    return `<div class="card"><b>Reunião com o grupo</b><div class="tg fw mt6">${Object.keys(RGP).map(k => `<button data-rg="${k}"${esp ? " disabled" : ""}>${RGP[k][0]}</button>`).join("")}</div><small class="db mt6">${esp ? "Você falou com o grupo há pouco." : "Uma reunião a cada 6 rodadas. Escolha conforme a fase do time."}</small>${ins.length ? `<b class="db mt6">Insatisfeitos</b>${ins.map(p => `<div class="row my4"><span>${mj(p)} ${p.k} <small>moral ${Math.round(p.mo)}</small></span><button class="sm" data-cv="${p.n}">💬 Conversar</button></div>`).join("")}` : ""}</div>`
}
function gestBind() {
    const on = (s, f) => document.querySelectorAll(s).forEach(b => b.onclick = () => f(b));
    on("[data-cv]", b => { CV = null; conversa(b.dataset.cv) });
    on("[data-ct]", b => contrato(b.dataset.ct));
    on("[data-rg]", b => { ELM = reuniao(b.dataset.rg); hub(1) });
    if ($("#cts")) $("#cts").onclick = contratos
}
// ===== TRANSFERÊNCIAS: busca de jogadores, negociação, empréstimos, propostas e olheiros (listas e filtros em dados.js) =====
let MM = "";                                                                       // aviso rápido na tela do mercado (não vai para o save)
let EMO = null;                                                                    // clubes interessados num empréstimo seu (não vai para o save)
const allT = () => G.T.concat(G.O || []);
const pkey = (t, p) => (t ? t.n : "LIVRE") + "|" + p.n;
function achar(key) {                                                              // jogador pela chave "clube|nome" (ou "LIVRE|nome")
    const k = String(key || "").split("|"), c = k[0], n = k.slice(1).join("|");
    if (c == "LIVRE") { const p = (G.mk || []).find(x => x.n == n); return p ? { t: null, i: -1, p } : null }
    const t = allT().find(x => x.n == c); if (!t) return null; const i = t.p.findIndex(x => x.n == n); return i >= 0 ? { t, i, p: t.p[i] } : null
}
// O que o clube pede: craques e titulares custam mais; contrato no fim e veteranos, menos; clássico e rival cobram mais. Livre: só as luvas.
const askFee = r => {
    if (!r.t) return val(r.p);
    const p = r.p, riv = G.T.includes(r.t) && isCl(G.me, G.T.indexOf(r.t));
    return Math.round(val(p) * (p.n == r.t.s ? 1.6 : r.i < 11 ? 1.2 : .95) * (p.ct <= 1 ? .65 : 1) * (p.ag >= 32 ? .8 : 1) * (riv ? 1.25 : 1) / 1000) * 1000
};
const askLoan = r => Math.max(1000, Math.round(val(r.p) * .12 / 1000) * 1000);
const demSal = r => Math.round(wg(r.p) * (1.1 + (r.p.pe == "mid" ? .15 : 0) + (r.t && r.t.str > G.T[G.me].str ? .1 : 0) + (r.p.ag >= 33 ? .05 : 0)) / 500) * 500;   // salário que o jogador pede
// Quanto você conhece do jogador: 0 = quase nada (só uma nota aproximada) | 1 = observado (perfil e atributos aproximados) | 2 = avaliado pelo olheiro (tudo)
function nivel(r) {
    if (!r.t || r.t == G.T[G.me]) return 2; const k = (G.kn || {})[pkey(r.t, r.p)]; if (k) return k;
    return G.T.includes(r.t) || r.p.r >= 92 || r.p.n == r.t.s ? 1 : 0                 // mesma divisão você acompanha; craques famosos todo mundo conhece; o resto só com olheiro
}
const nota = (r, nv) => nv == 0 ? "~" + Math.round(r.p.r / 5) * 5 : String(Math.round(r.p.r));
const avalCusto = () => Math.round(15000 * infl());
// Quando um jogador sai de um clube da IA, chega um substituto mais fraco na mesma vaga
function repor(t, i, old) { const k = pk(NK); t.p[i] = np(pk(FN) + " " + k, k, old.q, Math.max(50, Math.round(old.r - 12)), 19 + R(6)); fixStar(t); t.str = S(t) }
function hist_(tipo, p, clube, v) { G.ht = (G.ht || []).concat([{ y: G.yr, r: G.r, tipo, n: p.n, c: clube, v: v || 0 }]).slice(-40) }
// ---- busca ----
function buscaLista() {
    const my = G.T[G.me], f = G.mf = G.mf || { q: "*", i: "*", p: "*", o: "*", s: "r" }; let L = [];
    allT().forEach(t => { if (t != my) t.p.forEach((p, i) => L.push({ t, i, p })) }); (G.mk || []).forEach(p => L.push({ t: null, i: -1, p }));
    L = L.filter(r => (f.q == "*" || r.p.q == f.q) && (f.i == "*" || (f.i == "23" ? r.p.ag <= 23 : f.i == "29" ? r.p.ag >= 24 && r.p.ag <= 29 : r.p.ag >= 30)) && (f.p == "*" || askFee(r) <= G.cash) && (f.o == "*" || (f.o == "liv" ? !r.t : f.o == "div" ? !!r.t && G.T.includes(r.t) : !!r.t && !G.T.includes(r.t))));
    L.sort(f.s == "p" ? (a, b) => askFee(a) - askFee(b) : f.s == "i" ? (a, b) => a.p.ag - b.p.ag : (a, b) => b.p.r - a.p.r);
    return L
}
const linhaJ = r => { const nv = nivel(r), p = r.p, k = pkey(r.t, p); return `<button class="pr mr" data-mv="${k}"><span><b>${p.k}</b> ${p.ag}a${(G.wl || []).includes(k) ? " ⭐" : ""}<small class="db">${r.t ? r.t.n : "Livre"} · ${nv ? perfil(p) : "sem avaliação"} · contrato ${p.ct}a</small></span><span>${p.q} ${nota(r, nv)}</span><span>${fmt(askFee(r))}</span></button>` };
const chipsF = (nome, campo, lista) => `<div class="mfl"><small>${nome}</small><div class="chips">${lista.map(([v, l]) => `<button data-mf="${campo}|${v}" class="${(G.mf || {})[campo] == v ? "on" : ""}">${l}</button>`).join("")}</div></div>`;
function buscaHtml() {
    const L = buscaLista(); G.mf = G.mf || { q: "*", i: "*", p: "*", o: "*", s: "r" };
    return `<div class="card">${chipsF("Posição", "q", MFQ)}${chipsF("Idade", "i", MFI)}${chipsF("Preço", "p", MFP)}${chipsF("Origem", "o", MFO)}${chipsF("Ordenar por", "s", MFS)}</div><small class="db my4">${L.length} jogador${L.length == 1 ? "" : "es"}${L.length > 30 ? " (mostrando os 30 primeiros)" : ""}. Toque para ver a ficha e negociar. Jogadores de outra divisão só têm atributos com olheiro.</small>${L.slice(0, 30).map(linhaJ).join("") || `<p class="my6">Nenhum jogador com esses filtros.</p>`}`
}
function desejosHtml() {
    G.wl = (G.wl || []).filter(k => achar(k)); const L = G.wl.map(achar);
    return `<small class="db my4">Seus jogadores favoritos. Toque na estrela na ficha do jogador para adicionar ou tirar.</small>${L.map(linhaJ).join("") || `<p class="my6">Nenhum jogador na lista ainda.</p>`}`
}
// ---- ficha e negociação ----
function jogHtml(key) {
    const r = achar(key); if (!r) { G.mpv = ""; G.ng = null; return `<p class="my6">Jogador indisponível.</p>` }
    const p = r.p, nv = nivel(r), wl = (G.wl || []).includes(key), g = G.ng && G.ng.key == key ? G.ng : null, ask = askFee(r), aval = (G.sq || []).find(x => x.key == key);
    const topo = `<button class="sm" id="mvb">‹ Voltar à lista</button><div class="card"><h3>${p.n}</h3><small class="db">${r.t ? r.t.n : "Jogador livre"} · ${p.q} · ${p.ag} anos · contrato até ${p.ct} ${p.ct == 1 ? "ano" : "anos"}</small><div class="row my6"><span>Nota</span><b>${nota(r, nv)}</b></div><div class="row"><span>Valor de mercado</span><b>${fmt(val(p))}</b></div><div class="row"><span>${r.t ? "O clube pede" : "Luvas"}</span><b>${fmt(ask)}</b></div><div class="row"><span>Salário estimado</span><b>${fmt(demSal(r))}/rodada</b></div>${nv ? `<p class="my4"><b>${perfil(p)}</b></p>` : ""}</div>`;
    const ficha = nv == 0 ? `<div class="card"><p>Sem avaliação do olheiro: perfil e atributos deste jogador são desconhecidos.</p></div>` : `<div class="card">${fichaAt(p, nv)}${nv == 1 ? `<small class="db">Valores aproximados (observação). Uma avaliação do olheiro mostra os números exatos.</small>` : ""}</div>`;
    const acoes = g ? ngHtml(r, g) : `<div class="card"><button class="w g" data-ac="comprar">${r.t ? "Fazer proposta de compra" : "Negociar o contrato"}</button>${r.t ? `<button class="w mt6" data-ac="emp">Pedir emprestado (taxa ${fmt(askLoan(r))})</button>` : ""}${r.t && p.ct <= 1 && G.r >= Math.floor(G.F.length * .6) ? `<button class="w mt6" data-ac="pre">✍️ Assinar pré-contrato (de graça, chega no fim da temporada)</button>` : ""}<button class="w mt6" data-ac="des">${wl ? "Tirar da lista de desejos" : "⭐ Adicionar à lista de desejos"}</button>${nv < 2 && r.t ? (aval ? `<p class="my6">🔎 Avaliação do olheiro em andamento.</p>` : `<button class="w mt6" data-ac="aval">🔎 Pedir avaliação do olheiro (${fmt(avalCusto())}, 2 rodadas)</button>`) : ""}</div>`;
    return topo + acoes + ficha
}
function ngHtml(r, g) {
    const nome = r.t ? r.t.n : "o jogador", p = r.p, sal = f => fmt(f) + "/rodada";
    if (g.fim) return `<div class="card"><b>Negociação encerrada</b><p class="my6">${g.fim}</p><button class="w mt6" id="ngf">Fechar</button></div>`;
    if (g.st == "fee") return `<div class="card"><b>${g.tipo == "emp" ? "Empréstimo: proposta ao " + nome : "Proposta ao " + nome}</b><p class="my6">${g.msg || "Quanto você quer oferecer?"}</p><div class="row"><span>${g.tipo == "emp" ? "Taxa pedida" : "O clube pede"}</span><b>${fmt(g.ask)}</b></div><div class="row"><span>Sua oferta</span><b>${fmt(g.v)}</b></div><div class="tg mt6"><button data-ngv="-.1">−10%</button><button data-ngv="-.03">−3%</button><button data-ngv=".03">+3%</button><button data-ngv=".1">+10%</button></div><button class="w g mt6" id="ngs">Enviar proposta</button><button class="w mt6" id="ngx">Desistir</button></div>`;
    if (g.st == "conf") return `<div class="card"><b>Empréstimo combinado</b><p class="my6">O ${nome} aceitou emprestar ${p.k} até o fim da temporada por ${fmt(g.v)}. Você paga o salário (${sal(wg(p))}) e ele volta no fim do ano.</p><button class="w g mt6" id="ngc">Confirmar empréstimo</button><button class="w mt6" id="ngx">Desistir</button></div>`;
    return `<div class="card"><b>Contrato com ${p.k}</b><p class="my6">${g.msg || (r.t ? "O " + nome + " aceitou " + fmt(g.v) + ". Agora falta o jogador aceitar o contrato." : "Jogador livre: defina o contrato.")}</p><div class="row"><span>O jogador pede</span><b>${sal(Math.round(g.dem * (1 + CLT[g.cl == null ? 1 : g.cl][2]) / 500) * 500)}</b></div><div class="row"><span>Sua oferta</span><b>${sal(g.sal)}</b></div><div class="tg mt6"><button data-nsv="-.1">−10%</button><button data-nsv="-.03">−3%</button><button data-nsv=".03">+3%</button><button data-nsv=".1">+10%</button></div><div class="tg mt6">${[1, 2, 3, 4, 5].map(a => `<button data-nga="${a}" class="${g.anos == a ? "on" : ""}">${a} ${a == 1 ? "ano" : "anos"}</button>`).join("")}</div><b class="db mt6">Multa rescisória</b><div class="tg fw">${CLT.map((c, i) => `<button data-ncl="${i}" class="${(g.cl == null ? 1 : g.cl) == i ? "on" : ""}">${c[0]}</button>`).join("")}</div><small class="db mt6">${g.tipo == "pre" ? "Luvas do pré-contrato: " + fmt(luvasR(g.sal, g.anos)) + " (pagas agora; o jogador chega no fim da temporada)" : r.t ? "Custo da transferência: " + fmt(g.v) : "Luvas: " + fmt(askFee(r))}. Multa de ${fmt(Math.round(val(p) * CLT[g.cl == null ? 1 : g.cl][1] / 1000) * 1000)}. Elenco ${G.T[G.me].p.length}/22.</small><button class="w g mt6" id="ngs2">Propor contrato</button><button class="w mt6" id="ngx">Desistir</button></div>`
}
function ngIniciar(key, tipo) {
    const r = achar(key), my = G.T[G.me]; if (!r) return;
    if (tipo == "pre") {                                                           // pré-contrato: jogador com contrato no fim do ano, depois de 60% da temporada, chega de graça na virada
        if (!r.t || r.p.ct > 1 || G.r < Math.floor(G.F.length * .6)) { MM = "Pré-contrato só vale para jogador com contrato no último ano, depois de 60% da temporada."; return }
        if ((G.pcn || []).length >= 3) { MM = "Você já assinou 3 pré-contratos."; return }
        if (my.p.length + (G.pcn || []).length >= 22) { MM = "Elenco cheio considerando os pré-contratos."; return }
        const s0 = demSal(r), amb = r.p.r > G.cp + 18, sal = amb ? Math.round(s0 * 1.5 / 500) * 500 : s0;
        G.ng = { key, tipo, st: "cont", ask: 0, v: 0, rd: 0, dem: sal, dem0: s0, amb, sal, anos: 3, cl: 1, rd2: 0, msg: amb ? r.p.n + " joga num nível acima do seu clube: só aceita um salário bem acima do normal." : "", fim: "" }; return
    }
    if (!janela()) { MM = "Janela fechada. Só dá para negociar quando ela abrir."; return }
    if (my.p.length >= 22) { MM = "Elenco cheio (máximo de 22 jogadores)."; return }
    const tt = G.yr * 100 + G.r, nc = (G.nc || {})[r.t ? r.t.n : ""]; if (r.t && nc != null && tt - nc < 3) { MM = "O " + r.t.n + " não quer conversar agora. Tente de novo em algumas rodadas."; return }
    if (tipo == "emp") {
        if ((my.p.filter(p => p.ln && p.ln.para == my.n).length) >= 3) { MM = "Você já tem 3 jogadores emprestados."; return }
        if (r.p.n == r.t.s || (r.i < 8 && r.p.r >= r.t.str - 2)) { MM = "O " + r.t.n + " não empresta um titular importante."; return }
    }
    const ask = tipo == "emp" ? askLoan(r) : askFee(r), s0 = demSal(r), amb = r.p.r > G.cp + 18, sal = amb ? Math.round(s0 * 1.5 / 500) * 500 : s0;    // craque que joga bem acima do seu clube só vem por um salário muito acima do normal
    G.ng = { key, tipo, st: r.t ? "fee" : "cont", ask, v: ask, rd: 0, dem: sal, dem0: s0, amb, sal, anos: 3, cl: 1, rd2: 0, msg: amb ? r.p.n + " joga num nível acima do seu clube: só aceita um salário bem acima do normal." : "", fim: "" }
}
function ngFim(g, txt, rejeitou) { g.fim = txt; if (rejeitou) { const r = achar(g.key); if (r && r.t) { G.nc = G.nc || {}; G.nc[r.t.n] = G.yr * 100 + G.r } } }
function ngClube() {                                                              // resposta do clube à sua oferta
    const g = G.ng, r = achar(g.key); if (!g || !r) return; const ask0 = g.tipo == "emp" ? askLoan(r) : askFee(r), floor = Math.round(ask0 * .84 / 1000) * 1000, lim = Math.max(floor, g.ask * (g.rd == 0 ? .98 : .94));
    if (g.v >= lim) { g.msg = ""; g.st = g.tipo == "emp" ? "conf" : "cont"; return }
    if (g.v < ask0 * .6) return ngFim(g, "O " + r.t.n + " considerou a oferta ofensiva e encerrou a conversa.", true);
    g.rd++; if (g.rd >= 3) return ngFim(g, "O " + r.t.n + " e você não chegaram a um acordo.", true);
    g.ask = Math.max(floor, Math.round((g.ask - (g.ask - g.v) * .5) / 1000) * 1000); g.msg = "O " + r.t.n + " recusou " + fmt(g.v) + " e pede " + fmt(g.ask) + "."
}
function ngJogador() {                                                            // resposta do jogador ao contrato
    const g = G.ng, r = achar(g.key); if (!g || !r) return; const p = r.p;
    if (g.sal >= g.dem * (1 + CLT[g.cl == null ? 1 : g.cl][2]) * .97) return ngFechar();
    if (g.amb && g.sal < g.dem0) return ngFim(g, p.n + " não quer jogar num clube do nosso tamanho: só vem com um salário bem acima do normal.", true);
    g.rd2++; if (g.rd2 >= 3) return ngFim(g, p.n + " recusou o contrato e foi embora da conversa.", true);
    g.dem = Math.max(Math.round(g.dem0 * (g.amb ? 1.25 : .92) / 500) * 500, Math.round((g.dem - (g.dem - g.sal) * .5) / 500) * 500); g.msg = p.n + " quer mais: pede " + fmt(g.dem) + "/rodada."
}
function ngFechar() {                                                             // fecha a transferência (compra, livre ou empréstimo)
    const g = G.ng, r = achar(g.key), my = G.T[G.me]; if (!g || !r) return;
    if (g.tipo == "pre") {
        const lv = luvasR(g.sal, g.anos); if (G.cash < lv) return ngFim(g, "Caixa insuficiente para as luvas: faltam " + fmt(lv - G.cash) + ".");
        G.cash -= lv; (G.pcn = G.pcn || []).push({ key: g.key, n: r.p.n, de: r.t.n, sal: g.sal, anos: g.anos, cl: g.cl == null ? 1 : g.cl, lv }); G.ng = null;
        const tx = "Pré-contrato assinado com " + r.p.n + " (" + r.t.n + "): chega de graça no fim da temporada, " + g.anos + (g.anos == 1 ? " ano" : " anos") + " de contrato e " + fmt(g.sal) + "/rodada. Luvas pagas: " + fmt(lv) + ".";
        MM = tx; msg("mer", "Pré-contrato: " + r.p.k, tx, { acao: "mercado", ext: "ven", rot: "Ver meus pré-contratos" }); return
    }
    const fee = g.tipo == "emp" || r.t ? g.v : askFee(r);
    if (!janela()) return ngFim(g, "A janela de transferências fechou.");
    if (my.p.length >= 22) return ngFim(g, "Elenco cheio (máximo de 22 jogadores).");
    if (G.cash < fee) return ngFim(g, "Caixa insuficiente: faltam " + fmt(fee - G.cash) + ".");
    G.cash -= fee; const p = r.p, estrela = r.t && p.n == r.t.s, de = r.t ? r.t.n : "livre";
    if (r.t) repor(r.t, r.i, p); else G.mk.splice(G.mk.indexOf(p), 1);
    p.mo = 80; if (g.tipo == "emp") { p.ct = 1; p.ln = { de, para: my.n, ate: G.yr }; delete p.sw } else { p.ct = g.anos; p.sw = g.sal; p.cl = g.cl == null ? 1 : g.cl; delete p.ln }
    my.p.push(p); if (!my.s) my.s = p.n; if (estrela) G.b.t = cl(G.b.t + 3); else if (p.r >= 85) G.b.t = cl(G.b.t + 1);
    G.wl = (G.wl || []).filter(k => k != g.key); G.ng = null;
    hist_(g.tipo == "emp" ? "emp-in" : "compra", p, de, fee);
    const tx = (g.tipo == "emp" ? "Emprestado: " : "Contratado: ") + p.n + (r.t ? " (" + de + ")" : "") + ". " + (g.tipo == "emp" ? "Taxa de " : "Valor de ") + fmt(fee) + (g.tipo == "emp" ? ", volta no fim da temporada." : ", salário de " + fmt(g.sal) + "/rodada até " + g.anos + (g.anos == 1 ? " ano." : " anos."));
    MM = tx; msg("mer", (g.tipo == "emp" ? "Empréstimo fechado: " : "Contratação: ") + p.k, tx, { acao: "elc", rot: "Ver o elenco" });
    pub((g.tipo == "emp" ? "EMPRESTADO: " : "REFORÇO: ") + p.n.toUpperCase() + " " + (g.tipo == "emp" ? "VESTE A CAMISA DO " : "É DO ") + my.n.toUpperCase() + (r.t ? " (VEM DO " + de.toUpperCase() + ")" : ""), "n", 0)
}
// ---- vender e emprestar jogadores seus; propostas da IA ----
function venderPara(cn, n, fee, tipo) {
    const my = G.T[G.me], i = my.p.findIndex(x => x.n == n), t = allT().find(x => x.n == cn); if (i < 0 || !t) return "Negócio desfeito: jogador ou clube indisponível.";
    if (my.p.length <= 14) return "Elenco curto demais (mínimo de 14 jogadores).";
    const p = my.p[i]; my.p.splice(i, 1); if (my.s == p.n) fixStar(my); delete p.sw; p.mo = 80; p.ct = tipo == "emp" ? 1 : 3;
    const w = t.p.map((x, j) => j).filter(j => j > 10 && t.p[j].n != t.s).reduce((a, b) => a < 0 || t.p[b].r < t.p[a].r ? b : a, -1); if (w >= 0) t.p[w] = p; else t.p.push(p);
    if (tipo == "emp") p.ln = { de: my.n, para: t.n, ate: G.yr }; t.str = S(t);
    G.cash += fee; if (i < 11 && tipo != "emp") G.b.t = cl(G.b.t - (p.n == my.s ? 5 : 2));
    hist_(tipo == "emp" ? "emp-out" : "venda", p, t.n, fee);
    const tx = p.n + (tipo == "emp" ? " foi emprestado ao " : " foi vendido ao ") + t.n + " por " + fmt(fee) + (tipo == "emp" ? " e volta no fim da temporada." : ".");
    msg("mer", (tipo == "emp" ? "Empréstimo: " : "Venda: ") + p.k, tx, { acao: "mercado", ext: "his", rot: "Ver o histórico" }); pub((tipo == "emp" ? "EMPRESTADO: " : "VENDIDO: ") + p.n.toUpperCase() + " VAI PARA O " + t.n.toUpperCase(), "n", 0);
    return tx
}
// Propostas da IA pelos seus jogadores (só com a janela aberta; duram 3 rodadas)
function ofertasIA() {
    const my = G.T[G.me], tt = G.yr * 100 + G.r; G.pr = (G.pr || []).filter(o => janela() && o.ate >= tt && my.p.some(p => p.n == o.n));
    if (!janela() || G.pr.length >= 3 || Math.random() > .3 || my.p.length <= 14) return;
    const L = my.p.map((p, i) => ({ p, i })).filter(x => !G.pr.some(o => o.n == x.p.n)); if (!L.length) return;
    let tot = L.reduce((a, x) => a + val(x.p) * (x.p.tl ? 3 : 1), 0), z = Math.random() * tot, e = L[0]; for (const x of L) { z -= val(x.p) * (x.p.tl ? 3 : 1); if (z <= 0) { e = x; break } }
    const p = e.p, c = pk(allT().filter(t => t != my && t.str >= p.r - 14)); if (!c) return;
    const emp = p.ag <= 23 && e.i > 10 && Math.random() < .4, v = emp ? Math.max(1000, Math.round(val(p) * .08 / 1000) * 1000) : Math.round(val(p) * (p.n == my.s ? 1.2 + R(5) / 10 : .85 + R(5) / 10) / 1000) * 1000;
    G.pro = (G.pro || 0) + 1; G.pr.push({ id: G.pro, c: c.n, n: p.n, tipo: emp ? "emp" : "compra", v, ate: tt + 3 });
    msg("mer", "Proposta por " + p.k, c.n + " quer " + (emp ? "pegar " + p.n + " emprestado até o fim da temporada (taxa de " + fmt(v) + ")" : "contratar " + p.n + " por " + fmt(v)) + ". A oferta vale por 3 rodadas.", { k: "po|" + c.n + "|" + p.n + "|" + G.yr, imp: p.n == my.s ? 1 : 0, acao: "mercado", ext: "pro", rot: "Ver as propostas" })
}
function propostaResp(ac, id) {
    const o = (G.pr || []).find(x => x.id == id); if (!o) return;
    if (ac == "r") { G.pr = G.pr.filter(x => x !== o); MM = "Proposta do " + o.c + " recusada."; return }
    if (ac == "c") { if (Math.random() < .5) { o.v = Math.round(o.v * 1.2 / 1000) * 1000; ac = "a" } else { G.pr = G.pr.filter(x => x !== o); MM = "O " + o.c + " desistiu depois da sua contraproposta."; return } }
    if (ac == "a") { MM = venderPara(o.c, o.n, o.v, o.tipo); G.pr = G.pr.filter(x => x !== o) }
}
function propostasHtml() {
    const L = G.pr || [];
    return `<small class="db my4">Clubes interessados nos seus jogadores (valem por 3 rodadas, só com a janela aberta). Você pode aceitar, recusar ou pedir 20% a mais (o clube pode topar ou desistir).</small>${L.map(o => `<div class="card"><b>${o.c} quer ${o.tipo == "emp" ? "emprestar" : "comprar"} ${o.n}</b><p class="my4">${o.tipo == "emp" ? "Taxa de empréstimo" : "Oferta"}: ${fmt(o.v)}.</p><div class="tg"><button data-po="a|${o.id}">Aceitar</button><button data-po="c|${o.id}">Pedir +20%</button><button data-po="r|${o.id}">Recusar</button></div></div>`).join("") || `<p class="my6">Nenhuma proposta no momento.</p>`}`
}
function elencoVendaHtml() {
    const my = G.T[G.me], fora = allT().flatMap(t => t == my ? [] : t.p.filter(p => p.ln && p.ln.de == my.n).map(p => ({ p, t }))), dentro = my.p.filter(p => p.ln && p.ln.para == my.n);
    const emp = EMO ? `<div class="card"><b>Emprestar ${EMO.n}: escolha o clube</b>${EMO.opts.map(o => `<button class="w mt6" data-eo="${o.c}">${o.c}: taxa de ${fmt(o.v)} (paga o salário)</button>`).join("")}<button class="w mt6" id="eox">Cancelar</button></div>` : "";
    return `${emp}<small class="db my4">Venda rápida: o clube paga 80% do valor na hora. Mínimo de 14 jogadores no elenco.</small>${my.p.map((p, i) => p.ln && p.ln.para == my.n ? "" : `<div class="card"><div class="row"><span><b>${p.n}</b> <small>${p.ag}a · ${p.q} ${Math.round(p.r)}</small></span><span>${fmt(val(p) * .8)}</span></div><div class="tg mt6"><button data-vd="${p.n}">Vender</button>${i > 6 ? `<button data-em="${p.n}">Emprestar</button>` : ""}</div></div>`).join("")}${fora.length ? `<b class="db mt8">Emprestados por você</b>${fora.map(x => `<p class="my4">${x.p.n} está no ${x.t.n} (volta no fim da temporada)</p>`).join("")}` : ""}${dentro.length ? `<b class="db mt8">Emprestados ao seu clube</b>${dentro.map(p => `<p class="my4">${p.n} (do ${p.ln.de}) volta no fim da temporada</p>`).join("")}` : ""}${(G.pcn || []).length ? `<b class="db mt8">Pré-contratos assinados</b>${G.pcn.map(c => `<p class="my4">${c.n} (${c.de}) chega no fim da temporada</p>`).join("")}` : ""}`
}
function emprestarOpcoes(n) {
    const my = G.T[G.me], p = my.p.find(x => x.n == n); if (!p) return null;
    const cs = allT().filter(t => t != my && t.str <= p.r + 18 && t.p.length < 22).sort(() => Math.random() - .5).slice(0, 3);
    return { n, opts: cs.map(t => ({ c: t.n, v: Math.max(1000, Math.round(val(p) * (.06 + Math.random() * .05) / 1000) * 1000) })) }
}
// Na virada da temporada os emprestados voltam para casa (jovens emprestados ganham experiência)
function retornos() {
    const my = G.T[G.me]; let n = 0;
    allT().forEach(t => { for (let i = t.p.length - 1; i >= 0; i--) { const p = t.p[i]; if (!p.ln || p.ln.ate > G.yr) continue;
        if (p.ln.de == my.n && t != my) { t.p.splice(i, 1); while (t.p.length < 16) t.p.push(youth(pk(["G", "D", "M", "A"]))); delete p.ln; if (p.ag <= 23) p.r = Math.min(99, p.r + (Math.random() < .7 ? 1 : 0) + (Math.random() < .3 ? 1 : 0)); p.ct = Math.max(p.ct, 1); my.p.push(p); n++; msg("mer", p.k + " voltou do empréstimo", p.n + " retornou ao " + my.n + " depois de defender o " + t.n + "." + (p.ag <= 23 ? " Ganhou experiência jogando." : ""), { acao: "elc", rot: "Ver o elenco" }) }
        else if (p.ln.para == my.n && t == my) { const o = allT().find(x => x.n == p.ln.de); t.p.splice(i, 1); delete p.ln; if (o) { o.p.push(p); n++ } }
        else delete p.ln } });
    return n
}
// ---- olheiros ----
function scoutar() {
    const sc = G.ol || { n: 0 }, tt = G.yr * 100 + G.r, my = G.T[G.me]; G.kn = G.kn || {};
    G.sq = (G.sq || []).filter(q => { if (q.ate > tt) return true; const r = achar(q.key); if (r) { G.kn[q.key] = 2; msg("mer", "Avaliação concluída: " + r.p.k, "O olheiro terminou de avaliar " + r.p.n + " (" + (r.t ? r.t.n : "livre") + "). Agora você vê os atributos exatos.", { acao: "mercado", ext: q.key, rot: "Ver o jogador" }) } return false });
    const ks = Object.keys(G.kn); if (ks.length > 120) ks.slice(0, 30).forEach(k => delete G.kn[k]);
    if (!sc.n) return; const cost = Math.round(SCT[sc.n][2] * infl()); G.cash -= cost; led("mt", cost);
    G.olt = (G.olt || 0) + 1; if (G.olt < SCT[sc.n][3]) return; G.olt = 0;
    const f = G.scf || { q: "*", t: "*" }, st = my.p.slice(0, 11), media = st.reduce((a, p) => a + p.r, 0) / 11; let L = [];
    allT().forEach(t => { if (t != my) t.p.forEach((p, i) => { const r = { t, i, p }, k = pkey(t, p); if (G.kn[k] == 2) return;
        if (f.q != "*" && p.q != f.q) return; if (p.r < media - 8 || p.r > media + 12) return;
        if (f.t == "jovem" && !(p.ag <= 22 && (p.pk || p.r >= 60))) return; if (f.t == "pronto" && !(p.ag >= 24 && p.ag <= 30)) return; if (f.t == "livre" && p.ct > 1) return; if (f.t == "barato" && askFee(r) > G.cash * .3) return;
        L.push({ r, k, s: p.r + (p.pk ? 4 : 0) + Math.random() * 6 }) }) });
    L.sort((a, b) => b.s - a.s); const e = L[0]; if (!e) return;
    G.kn[e.k] = 2; const p = e.r.p, fw = fortes(p);
    msg("mer", "Olheiro recomenda: " + p.k, p.n + " (" + e.r.t.n + "), " + p.q + ", " + p.ag + " anos, nota " + Math.round(p.r) + ", perfil " + perfil(p).toLowerCase() + ". Pontos fortes: " + fw.f.map(k => ATN[k]).join(", ") + ". O clube pede " + fmt(askFee(e.r)) + ".", { k: "olh|" + e.k + "|" + G.yr, acao: "mercado", ext: e.k, rot: "Ver o jogador" })
}
function olheirosHtml() {
    const sc = G.ol || { n: 0 }, f = G.scf || { q: "*", t: "*" }, kn = Object.keys(G.kn || {}).slice(-8).reverse().filter(k => achar(k));
    return `<div class="card"><b>Rede de olheiros</b>${SCT.map((x, i) => `<button class="w mt6 ${sc.n == i ? "on" : ""}" data-sc="${i}"><b>${x[0]}</b>${x[2] ? " · " + fmt(Math.round(x[2] * infl())) + " por rodada" : ""}<small class="db">${x[1]}</small></button>`).join("")}</div><div class="card"><b>O que procurar</b><div class="mfl"><small>Posição</small><div class="chips">${MFQ.map(([v, l]) => `<button data-scf="q|${v}" class="${f.q == v ? "on" : ""}">${l}</button>`).join("")}</div></div><div class="mfl"><small>Tipo de jogador</small><div class="chips">${SCTP.map(([v, l]) => `<button data-scf="t|${v}" class="${f.t == v ? "on" : ""}">${l}</button>`).join("")}</div></div><small class="db">Os relatórios chegam na Caixa de entrada, com o jogador já avaliado (atributos exatos).</small></div>${(G.sq || []).length ? `<div class="card"><b>Avaliações em andamento</b>${G.sq.map(q => { const r = achar(q.key); return r ? `<p class="my4">🔎 ${r.p.n} (${r.t ? r.t.n : "livre"})</p>` : "" }).join("")}</div>` : ""}${kn.length ? `<b class="db mt8">Jogadores avaliados recentemente</b>${kn.map(k => linhaJ(achar(k))).join("")}` : ""}`
}
function historicoHtml() {
    const L = (G.ht || []).slice().reverse(), nome = { compra: "Contratado", venda: "Vendido", "emp-in": "Emprestado ao clube", "emp-out": "Emprestado a outro clube" };
    return `${L.map(h => `<div class="card"><div class="row"><span><b>${h.n}</b> <small>${nome[h.tipo] || h.tipo}</small></span><span>${fmt(h.v)}</span></div><small class="db">${h.c} · ${h.y}, rodada ${h.r}</small></div>`).join("") || `<p class="my6">Nenhuma transferência ainda.</p>`}`
}
function mkt(sub, key) {
    if (typeof sub == "string") G.mt = sub; if (typeof key == "string") G.mpv = key; G.mt = G.mt || "bus";               // (o clique do botão manda um evento: só vale texto)
    const my = G.T[G.me], np_ = (G.pr || []).length;
    const tabs = [["bus", "Busca"], ["des", "Desejos" + ((G.wl || []).length ? " (" + G.wl.length + ")" : "")], ["pro", "Propostas" + (np_ ? " (" + np_ + ")" : "")], ["ven", "Meu elenco"], ["olh", "Olheiros"], ["his", "Histórico"]];
    const cab = `<h2>Mercado de transferências</h2><div class="card"><div class="row"><span>Caixa</span><b>${fmt(G.cash)}</b></div><div class="row"><span>Elenco</span><b>${my.p.length}/22</b></div><small class="db">${janela() ? "🔓 Janela de transferências ABERTA" : "🔒 Janela fechada" + (G.st == "liga" && nextWin() ? " (abre na rodada " + nextWin() + ")" : "")}</small>${MM ? `<p class="cp my4">${MM}</p>` : ""}</div>`; MM = "";
    const corpo = G.mpv ? jogHtml(G.mpv) : ({ bus: buscaHtml, des: desejosHtml, pro: propostasHtml, ven: elencoVendaHtml, olh: olheirosHtml, his: historicoHtml })[G.mt]();
    put("clb", cab + (G.mpv ? "" : `<div class="chips">${tabs.map(([k, l]) => `<button data-mt="${k}" class="${G.mt == k ? "on" : ""}">${l}</button>`).join("")}</div>`) + corpo + `<button class="w mt8" id="vb">Voltar ao clube</button>`);
    mercadoBind()
}
function mercadoBind() {
    const my = G.T[G.me], on = (s, f) => document.querySelectorAll(s).forEach(b => b.onclick = () => f(b));
    on("[data-mt]", b => { G.mt = b.dataset.mt; G.mpv = ""; G.ng = null; EMO = null; mkt() });
    on("[data-mf]", b => { const [c, v] = b.dataset.mf.split("|"); G.mf[c] = v; mkt() });
    on("[data-mv]", b => { G.mpv = b.dataset.mv; G.ng = null; mkt() });
    if ($("#mvb")) $("#mvb").onclick = () => { G.mpv = ""; G.ng = null; mkt() };
    on("[data-ac]", b => { const k = G.mpv, a = b.dataset.ac;
        if (a == "comprar" || a == "emp" || a == "pre") ngIniciar(k, a == "emp" ? "emp" : a == "pre" ? "pre" : "compra");
        else if (a == "des") { G.wl = G.wl || []; G.wl = G.wl.includes(k) ? G.wl.filter(x => x != k) : G.wl.concat([k]).slice(-30) }
        else if (a == "aval") { if (G.cash < avalCusto()) MM = "Caixa insuficiente para a avaliação."; else { G.cash -= avalCusto(); G.sq = (G.sq || []).concat([{ key: k, ate: G.yr * 100 + G.r + 2 }]); MM = "O olheiro foi observar o jogador: o relatório sai em 2 rodadas." } }
        mkt() });
    on("[data-ngv]", b => { const g = G.ng; g.v = Math.max(1000, Math.round(g.v * (1 + +b.dataset.ngv) / 1000) * 1000); mkt() });
    on("[data-nsv]", b => { const g = G.ng; g.sal = Math.max(500, Math.round(g.sal * (1 + +b.dataset.nsv) / 500) * 500); mkt() });
    on("[data-nga]", b => { G.ng.anos = +b.dataset.nga; mkt() });
    on("[data-ncl]", b => { G.ng.cl = +b.dataset.ncl; mkt() });
    if ($("#ngs")) $("#ngs").onclick = () => { ngClube(); mkt() };
    if ($("#ngs2")) $("#ngs2").onclick = () => { ngJogador(); mkt() };
    if ($("#ngc")) $("#ngc").onclick = () => { ngFechar(); mkt() };
    if ($("#ngx")) $("#ngx").onclick = () => { G.ng = null; mkt() };
    if ($("#ngf")) $("#ngf").onclick = () => { G.ng = null; mkt() };
    on("[data-po]", b => { const [a, id] = b.dataset.po.split("|"); propostaResp(a, +id); mkt() });
    on("[data-vd]", b => { const i = my.p.findIndex(x => x.n == b.dataset.vd), p = my.p[i]; if (!janela()) MM = "Janela fechada. Só dá para negociar quando ela abrir."; else if (my.p.length <= 14) MM = "Elenco curto demais (mínimo de 14 jogadores)."; else { const c = G.T.concat(G.O || []).filter(t => t != my), v = Math.round(val(p) * .8); venderPara(pk(c).n, p.n, v, "venda"); MM = p.n + " vendido por " + fmt(v) + "." } mkt() });
    on("[data-em]", b => { if (!janela()) MM = "Janela fechada. Só dá para negociar quando ela abrir."; else EMO = emprestarOpcoes(b.dataset.em); mkt() });
    on("[data-eo]", b => { const o = EMO.opts.find(x => x.c == b.dataset.eo); MM = venderPara(o.c, EMO.n, o.v, "emp"); EMO = null; mkt() });
    if ($("#eox")) $("#eox").onclick = () => { EMO = null; mkt() };
    on("[data-sc]", b => { G.ol = { n: +b.dataset.sc }; G.olt = 0; mkt() });
    on("[data-scf]", b => { const [c, v] = b.dataset.scf.split("|"); G.scf = G.scf || { q: "*", t: "*" }; G.scf[c] = v; mkt() });
    $("#vb").onclick = () => ir(G.nav)
}
// Proposta pelo craque do seu clube (y=1 vender, y=0 recusar)
function prop(y) {
    const my = G.T[G.me], i = my.p.findIndex(p => p.n == my.s);
    if (y && i >= 0 && my.p.length > 14) { G.cash += G.of.v; my.p.splice(i, 1); my.s = ""; best(my); G.b.v = cl(G.b.v - 12); G.b.t = cl(G.b.t - 10); G.b.d = cl(G.b.d + 5); G.msg = G.of.c + " levou o craque. A torcida protesta!" }
    else { G.b.v = cl(G.b.v + 2); G.b.d = cl(G.b.d - 2); G.msg = "Proposta recusada." }
    G.of = null; if (G.b.d <= 0) return fired(); hub()
}
// RENOVAÇÕES: list = jogadores seus com contrato vencendo. Quem não renovar vai embora. cb(nomesQueSairam)
// Prepara a temporada nova (zera tabela, calendário, artilharia, soma verba e reforça o caixa)
function newSeason(ret, gone) {
    const my = G.T[G.me];
    G.cs = G.cash; G.ld = { inc: 0, wg: 0, mt: 0, bn: 0, gt: 0 }; G.lr = null; G.pzs = 0;   // zera o balanço financeiro da temporada
    G.cp = Math.min(99, (G.cp || 60) + (nvl("est") + nvl("cat") + nvl("ct") + nvl("med") - 4) * .25);   // instalações melhores aumentam o poder do clube todo ano
    while (my.p.length < 14) my.p.push(youth(pk(["G", "D", "M", "A"])));        // elenco curto: sobe garoto da base
    G.T.concat(G.O || [], G.I || []).forEach(t => { fixStar(t); best(t); t.str = S(t) });
    G.m = []; G.r = 0; G.st = "liga"; G.K = []; G.art = {}; G.champ = null; G.tb = 0; G.goal = 0; G.wk = null; G.wkd = null;
    G.cash += 2e6 * infl(); G.b.d = cl(G.b.d + 10 + Math.round((G.rep || 0) / 25));   // prestígio alto = diretoria mais confiante
    G.F = fixt(); G.mk = mkm(); G.of = null; injectProsp();
    G.cmp = MD == "nac" ? { lib: buildLib(), cdb: buildCdb() } : null; G.cdr = null; G.cdp = null;   // copas do ano (Libertadores e Copa do Brasil)
    G.T.concat(G.O || []).forEach(t => { if (t.co) t.ti = aiTi(t) }); for (const k in (G.rvl || {})) G.rvl[k] = Math.round(G.rvl[k] * .7);   // instruções novas por temporada; rivalidades esfriam um pouco
    aiMarket();                                                                  // janela de início de temporada: a IA negocia                      // calendário novo, mercado novo e jovens promessas do ano
    G.msg = (G.jm ? G.jm + " " : "") + "Temporada " + G.yr + ": a diretoria renovou o seu contrato." + (ret.length ? " Aposentados: " + ret.join(", ") + "." : "") + (gone.length ? " Deixaram o clube: " + gone.join(", ") + "." : "") + (G.yn && G.yn.length ? " Da base: " + G.yn.join(", ") + "." : "") + (G.pm && G.pm.length ? " " + G.pm.join(" ") : "") + " A janela de transferências está aberta!"; cxTemp(ret, gone); cxTreino(); G.jm = ""; G.yn = []; G.pm = [];
    try { localStorage.setItem("tb2s", JSON.stringify(G)) } catch (e) { }       // cópia de segurança do início da temporada
    hub()
}
// PRÓXIMA TEMPORADA: idade, evolução, aposentadoria, contratos
function ns() {
    if (G.yr >= 1999) { unlock("fim"); G.msg = "Fim da era de ouro (1999). Hora de pendurar a prancheta!"; return hub() }   // último ano do jogo: mude aqui para estender ou encurtar a carreira
    G.yr++; applyDiv(); offers(ns2)                                              // aplica subidas/descidas e mostra propostas de emprego (se houver)
}
function ns2() {                                                                // continuação da virada de temporada
    retornos();                                                                  // emprestados voltam para casa
    preContratos();                                                              // pré-contratos assinados entram no clube
    if (G.yr % 10 == 0) { DD = G.yr; if (G.O) newEra(); else G.T = mk(); G.mk = mkm(); G.of = null; return newSeason([], []) } // nova década: elencos novos
    const my = G.T[G.me], exp = [], ret = [];
    G.T.concat(G.O || [], G.I || []).forEach(t => {
        t.p = t.p.map(p => {
            evo(p, t == my ? (nvl("ct") - 1) * .1 : 0);                          // +1 ano de idade e variação de força (centro de treinamento ajuda)
            if (retire(p)) { if (t == my) ret.push(p.n); return youth(p.q) }     // aposentou: um garoto da base ocupa a vaga
            return p
        });
        if (t != my) refreshAI(t);                                               // clubes da IA se renovam
        t.p.forEach(p => {
            p.y = 0; p.inj = 0; p.rd = 0; p.cv = 0; p.e = 100; p.ct--;                    // contrato: -1 ano
            if (t != my && p.ct <= 0) p.ct = 2 + R(3);                           // IA renova sozinha
            else if (t == my && p.ct <= 0) exp.push(p)                           // o seu vai para a tela de renovação
        })
    });
    G.yn = youthIntake(my);                                                     // garotos da sua base
    renew(exp, gone => newSeason(ret, gone))
}
// Bola de Prata: melhor jogador da temporada (força + gols)
function bpz() { if (G.st != "fim" || G.bp == G.yr) return; G.bp = G.yr; let w = null, sc = -1; G.T.forEach(t => t.p.slice(0, 11).forEach(p => { const s = p.r + 3 * (G.art[t.n + "|" + p.k] || 0); if (s > sc) { sc = s; w = [t, p] } })); G.bpw = w[1].n + " (" + w[0].n + ")"; if (w[0] == G.T[G.me]) { G.b.d = cl(G.b.d + 4); G.b.t = cl(G.b.t + 3) } }

/* ===== 11. NARRAÇÃO E NOTÍCIAS ============================================ */
// Notícias do Jornal da Semana (3 são sorteadas por rodada)
function news() {
    const my = G.T[G.me], p = pk(my.p.slice(0, 11)), m = G.mk && G.mk.length ? pk(G.mk) : null, b = G.b, o = pk(G.T.filter(t => t != my));
    const un = my.p.filter(x => x.mo < 30), ex = my.p.filter(x => x.ct <= 1);   // un = insatisfeitos, ex = contrato no último ano
    return [b.d < 30 ? `Diretoria do ${my.n} faz reunião secreta sobre o futuro de ${G.coach}.` : b.d > 75 ? `Presidente do ${my.n} elogia o trabalho de ${G.coach}.` : `Presidente do ${my.n} pede calma e confia no treinador.`,
    b.t < 30 ? `Torcida do ${my.n} promete protesto na porta do clube.` : b.t > 75 ? `Torcida do ${my.n} lota a sede e canta o nome do treinador.` : `Torcida do ${my.n} ainda divide opiniões sobre ${G.coach}.`,
    b.v < 30 ? `Vestiário do ${my.n} em clima pesado: ${p.k} teria discutido com a comissão.` : `${p.k} diz à GS Bebel que o grupo está unido.`,
    m ? `Mercado: ${m.n} é visto no ${o.n} e pode chegar por ${fmt(val(m))}.` : "Mercado da bola segue parado no Rio.",
    `Entrevista exclusiva: o técnico do ${o.n} manda recado ao ${my.n}.`, `Pré-jogo na GS Bebel: ${o.n} treina fechado e esconde a escalação.`, `${p.k} é elogiado pela crônica esportiva após o último treino.`,
    un.length ? `${un[0].k} está insatisfeito no ${my.n} e já fala em deixar o clube.` : `Elenco do ${my.n} treina motivado nesta semana.`,
    ex.length ? `${ex[0].k} está no último ano de contrato e a renovação é assunto na diretoria.` : `Diretoria do ${my.n} garante contratos em dia.`]
}



// Frase de "suspense" antes do lance
function pre(e, tn) { if (e.x == "f" && e.t.startsWith("Falta")) return "Dividida forte no meio-campo... o árbitro olha atento."; return pk(PRE).replace(/\{a\}/g, e.k).replace(/\{tn\}/g, tn) }
// Narração final do lance (inclui contexto: placar, sequência de gols, clima, expulsão)
function narr(e, sc, tn, sk, ten) {
    const f = s => s.replace(/\{a\}/g, e.k).replace(/\{gk\}/g, e.gk).replace(/\{df\}/g, e.df).replace(/\{tn\}/g, tn);
    if (e.x == "f" && e.t.startsWith("Falta")) { if (e.t.includes("expulso")) ten[1 - e.s] = 1; return pk(["Atenção!", "Olha o lance!", "Entrada dura!"]) + " " + e.t }
    let s = f(pk(NP[e.x == "f" ? "o" : e.x]));
    if (e.x == "g") {
        const tot = sc[0] + sc[1], dd = sc[e.s] - sc[1 - e.s], kk = e.s + e.k; sk[kk] = (sk[kk] || 0) + 1;
        s += " " + (tot == 1 ? "Abre o placar!" : dd == 0 ? "E o jogo está empatado!" : dd == 1 ? f("Coloca o {tn} na frente!") : dd > 1 ? f("Amplia o {tn}!") : "Diminui, e o jogo continua pegando fogo!");
        if (sk[kk] == 2) s += f(" De novo ele! {a} faz dois!"); if (sk[kk] > 2) s += f(" Hat-trick! Três de {a}!");
        if ((e.m >= 42 && e.m <= 45) || e.m >= 86) s += " E no apagar das luzes!"; else if (e.m < 8) s += " Gol cedo, minha gente!";
        if (G.cl && Math.random() < .4) s += " É clássico, e clássico é clássico!"
    }
    else { const r = Math.random(); if (r < .22 && G.wxi == 3) s += " O gramado pesado complica o jogo."; else if (r < .22 && G.wxi == 4) s += " O calor castiga os jogadores."; else if (r < .35 && (ten[0] || ten[1])) s += ten[e.s] ? " Com um a menos, o time luta!" : " Contra dez, o time pressiona!"; else if (r < .45) s += " " + pk(BD) }
    return s
}
const lineups = (H, A) => "Escalações. " + H.n + ": " + H.p.slice(0, 11).map(p => p.k).join(", ") + ". " + A.n + ": " + A.p.slice(0, 11).map(p => p.k).join(", ") + ".";
const others = () => G.st == "liga" ? G.m.filter(m => m.l && m.r == G.r && m.h != G.me && m.a != G.me) : []; // outros jogos da rodada
function endOthers() { const o = others(); return o.length ? "Nos outros campos, resultados finais: " + o.map(m => G.T[m.h].n + " " + m.gh + " x " + m.ga + " " + G.T[m.a].n).join("; ") + "." : "" }
// Boletim do intervalo: parciais dos outros jogos + repórter de campo + comentarista
function half1(H, A, sc) {
    const my = G.T[G.me], mi = H == my ? 0 : 1, d = sc[mi] - sc[1 - mi], tr = my.p.slice(0, 11).reduce((a, p) => p.e < a.e ? p : a), o = others(), r = [];
    if (o.length) r.push("Boletim da GS Bebel, parciais: " + o.map(m => G.T[m.h].n + " " + R(m.gh + 1) + " x " + R(m.ga + 1) + " " + G.T[m.a].n).join("; ") + ".");
    r.push(tr.e < 65 ? ` Cara de Xuxu - Repórter de campo: no vestiário do ${my.n}, ${tr.k} aparece cansado e pode ser substituído.` : G.b.v < 35 ? ` Cara de xuxu - Repórter de campo: o clima está pesado no vestiário do ${my.n}.` : ` Cara de xuxu - Repórter de campo: calma no vestiário do ${my.n}; o técnico ${G.coach} conversa com o grupo.`);
    r.push(d > 0 ? ` Nice canetada - Comentarista: o ${my.n} controla, mas o segundo tempo é outra história.` : d < 0 ? ` Cerginho Pexeiro - Comentarista: o ${my.n} precisa mudar algo, talvez uma substituição.` : `Luan mão leve - Comentarista: jogo equilibrado; quem errar menos leva.`);
    r.push(pk(BD)); return r
}

/* ===== 12. INÍCIO ========================================================= */
// Acessibilidade: Enter/Espaço funcionam como clique nos jogadores da prancheta
document.addEventListener("keydown", e => { if ((e.key == "Enter" || e.key == " ") && e.target.classList && e.target.classList.contains("pl")) { e.preventDefault(); e.target.click() } });
start();
