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
const wg = p => Math.max(1000, Math.round(val(p) * .004 / 500) * 500);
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
    $("#app").innerHTML = `<h2>Restaurar save</h2><div class="card"><p>O jogo guarda cópias automáticas do seu save. Escolha uma para restaurar:</p>${lst.map((x, i) => `<button class="w my4" data-r="${i}"${x.z ? "" : " disabled"}>${x.n}${x.z ? " · " + x.z.T[x.z.me].n + ", " + x.z.yr + ", rodada " + x.z.r : " · indisponível"}</button>`).join("")}<button class="w my4" id="rd1">Baixar o save atual (mesmo com problema)</button></div><button class="w" id="rb">Voltar</button>`;
    document.querySelectorAll("[data-r]").forEach(b => b.onclick = () => { const x = lst[+b.dataset.r]; if (!x || !x.z) return; G = x.z; hub() });
    $("#rd1").onclick = () => baixar(rawSave("tb2") || JSON.stringify(G || {}), "tecnico-de-botao-save-atual.json");
    $("#rb").onclick = () => G ? hub() : start()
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
    const fix = p => { p.n = cln(p.n); p.k = cln(p.k); if (!"GDMA".includes(p.q)) p.q = "M"; if (!["mid", "ind", "lid", "pq"].includes(p.pe)) p.pe = ""; fp(p) };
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
    o.ch = o.ch && typeof o.ch == "object" ? dc(o.ch) : null; o.lq = Array.isArray(o.lq) ? o.lq.map(cln).slice(0, 4) : null; o.wch = Array.isArray(o.wch) ? dc(o.wch).slice(-14) : []; o.wcy = +o.wcy || 0; o.form = Array.isArray(o.form) ? o.form.map(x => +x || 0).slice(-5) : []; o.pc = null; o.rx = Array.isArray(o.rx) ? dc(o.rx).slice(-8) : []; const hx = x => /^#[0-9a-f]{6}$/i.test(x) ? x : null, sce = x => x && typeof x == "object" ? { k: cln(x.k), w: cln(x.w), u: cln(x.u), h: cln(x.h), s: cln(x.s), n: cln(x.n), c: hx(x.c) || "#2E7D32", sh: hx(x.sh) || undefined } : null; o.cq = Array.isArray(o.cq) ? o.cq.map(sce).filter(Boolean).slice(-4) : []; o.jn = Array.isArray(o.jn) ? o.jn.slice(-160).map(x => x && typeof x == "object" ? Object.assign({ y: +x.y || 0, k: cln(x.k) || "n", h: cln(x.h), v: +x.v || 0 }, sce(x.cel) ? { cel: sce(x.cel) } : {}) : null).filter(Boolean) : []; o.pzs = +o.pzs || 0; o.tp = Array.isArray(o.tp) ? dc(o.tp).slice(-12).filter(c => PERF[c.pf]) : []; o.mn = Array.isArray(o.mn) ? dc(o.mn).slice(-14) : []; o.rvl = o.rvl && typeof o.rvl == "object" ? dc(o.rvl) : {}; o.tut = Number.isInteger(o.tut) ? o.tut : -1; o.dd = o.dd && typeof o.dd == "object" ? o.dd : {}; o.hi = ""; o.evl = Array.isArray(o.evl) ? o.evl.map(x => +x || 0).slice(-12) : []; o.evc = cln(o.evc); o.rvm = null; const nn = x => +x || 0; o.ld = o.ld && typeof o.ld == "object" ? { inc: nn(o.ld.inc), wg: nn(o.ld.wg), mt: nn(o.ld.mt), bn: nn(o.ld.bn), gt: nn(o.ld.gt) } : null; o.lr = o.lr && typeof o.lr == "object" ? { inc: nn(o.lr.inc), wg: nn(o.lr.wg), mt: nn(o.lr.mt), bn: nn(o.lr.bn), gt: nn(o.lr.gt) } : null; o.cs = nn(o.cs); o.rbn = nn(o.rbn); o.rgt = nn(o.rgt); o.ac = []; o.lx = null; o.md = null; o.noArt = 0; o.cdr = cln(o.cdr) || null; o.cdp = cln(o.cdp) || null;
    o.cp = Math.max(30, Math.min(99, +o.cp || clubForce(o.T[o.me] ? o.T[o.me].n : ""))); const fl = x => Math.max(1, Math.min(5, Math.round(+x) || 1));
    o.fac = o.fac ? { est: fl(o.fac.est), cat: fl(o.fac.cat), ct: fl(o.fac.ct), med: fl(o.fac.med) } : facFor(o.cp);   // instalações
    o.ev = Number.isInteger(o.ev) && o.ev >= 0 && o.ev < EV.length ? o.ev : null; o.sc = Number.isInteger(o.sc) && o.sc >= 0 && o.sc < SC.length ? o.sc : null; o.evr = cln(o.evr); o.evp = cln(o.evp); o.rvn = cln(o.rvn); o.lsc = +o.lsc || 0; o.goal = +o.goal || 0; o.wk = null; o.wkd = null; o.jm = cln(o.jm); o.pm = []; o.yn = [];                                              // prestígio do treinador
    o.res = o.res && Array.isArray(o.res.A) && Array.isArray(o.res.B) ? { A: o.res.A.map(cln), B: o.res.B.map(cln) } : null;
    (o.mk || []).forEach(fix); o.v = SAVE_V; return o
}
// Tela de backup (copiar/colar o save)
function bk() {
    const js = G ? JSON.stringify(G).replace(/&/g, "&amp;").replace(/</g, "&lt;") : "", st = "width:100%;background:var(--card);color:var(--ink);border:2px solid var(--ink);border-radius:6px";
    $("#app").innerHTML = `<h2>Backup do save</h2><div class="card"><p>Copie este código e guarde num lugar seguro:</p><textarea class="ta" id="ex" rows="4" readonly>${js}</textarea><p>Para restaurar, cole o código aqui:</p><textarea class="ta" id="im" rows="4"></textarea><p class="cb" id="er"></p><button class="w g" id="ld">Carregar backup</button></div><button class="w" id="bv">Voltar</button>`;
    $("#ex").onclick = e => e.target.select();
    $("#ld").onclick = () => { try { const z = san(JSON.parse($("#im").value)); if (!z) throw 0; if (G && !$("#ld").dataset.c) { $("#ld").dataset.c = 1; $("#ld").textContent = "Substituir o save atual? Toque de novo"; return } G = z; hub() } catch (e) { $("#er").textContent = "Código inválido." } };
    $("#bv").onclick = () => G ? hub() : start()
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
    $("#app").innerHTML = `<h2>📋 Técnicos e bastidores</h2>
<div class="card"><b>Técnicos dos clubes</b>${rows.filter(t => t != my && t.co).map(t => `<div class="my6"><b>${t.n}</b> · ${t.co.full}<small class="db">${PERF[t.co.pf].n}: ${PERF[t.co.pf].d}. ${sit(t)}${(G.rvl || {})[t.n] ? " · rivalidade " + rvLbl(t.n) : ""}</small></div>`).join("")}</div>
<div class="card"><b>Técnicos desempregados</b>${(G.tp || []).length ? (G.tp || []).map(c => `<div class="my4">${c.full} <small>(${PERF[c.pf] ? PERF[c.pf].n : ""}, ex-${c.from})</small></div>`).join("") : "<p class=\"my4\">Nenhum no momento.</p>"}</div>
<div class="card"><b>Últimas notícias dos bastidores</b>${(G.mn || []).slice(-8).reverse().map(x => `<p class="my4">• ${x.t}</p>`).join("") || "<p class=\"my4\">Ainda nada.</p>"}</div>
<button class="w" id="bb">Voltar ao clube</button>`;
    $("#bb").onclick = hub
}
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
    const st = [S(H) + (G.nt ? (H == me ? tb : 0) : (H == me ? G.b.t / 17 + tb : 3)) + (opp === H ? rb : 0) + mH.atk, S(A) + (A == me ? tb : 0) + (opp === A ? rb : 0) + mA.atk];   // força (com fator casa/torcida)
    const s = Math.random() < st[0] / (st[0] + st[1]) ? 0 : 1;                  // quem ataca neste lance
    const T = s ? A : H, D = s ? H : A, ta = s ? tA : tH, td = s ? tH : tA;
    const ai = pk(al(T, sl(T, "A").concat(sl(T, "A"), sl(T, "M")))), a = T.p[ai]; // atacante
    const k = D.p[0], d = D.p[pk(al(D, sl(D, "D")))];                            // goleiro e zagueiro
    const pg = (.23 + (ef(a, T, ai) - ef(k, D, 0)) / 160 + .03 * ta - .02 * td + (T == me ? FV()[0] : 0) - (D == me ? FV()[1] : 0) + (D == me ? AD() : T == me ? -AD() : 0) + (s || G.nt ? 0 : .02) + (a.pe == "pq" ? .02 : 0) + (rb && T === opp ? .03 : 0) + (T === H ? mH.pg - mA.pd : mA.pg - mH.pd) + TM[tiOf(T).es][tiOf(D).es] - (tiOf(D).mc == 1 && a.r >= 88 ? .02 : 0)) * (G.wxi == 3 ? .85 : 1), r = Math.random(); // pg = chance de gol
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
const tire = T => T.p.slice(0, 11).forEach(p => p.e = Math.max(15, p.e - 10 - R(8) - (G.wxi == 4 ? 5 : 0) - tmod(T).fat)); // cansaço pós-jogo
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
    $("#app").innerHTML = `<h2>🔧 Diagnóstico do app</h2><div class="card"><p>Verificando…</p></div>`;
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
    $("#app").innerHTML = `<h2>🔧 Diagnóstico do app</h2><div class="card">${L.map(x => `<p class="my6">${x.ok ? "✅" : "❌"} <b>${x.t}</b>${x.dica ? `<small class="db">${x.dica}</small>` : ""}</p>`).join("")}<p class="my6">ℹ️ <small>${info}</small></p><p class="my6"><b>${dicaFinal}</b></p></div><button class="w" id="dgc">Copiar relatório</button><button class="w mt8" id="dgb">Voltar</button>`;
    $("#dgc").onclick = () => { try { navigator.clipboard.writeText(txt) } catch (e) { prompt("Copie o relatório:", txt) } };
    $("#dgb").onclick = () => G ? hub() : start();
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
    G = { coach, me, T, mode: MD, div: div || "A", O: null, res: null, hist: [], rep: 20, cp: clubForce(T[me].n), fac: facFor(clubForce(T[me].n)), ev: null, chm: [], h2h: {}, ac: [], ch: null, lq: null, wch: [], form: [], rx: [], cq: [], jn: [], pzs: 0, ti: { pr: 1, es: 1, mc: 0 }, tut: tutDone() ? -1 : 0, dd: {}, v: SAVE_V, yr: DD, dif: DF, r: 0, st: "liga", m: [], tac: 0, tb: 0, b: { t: 60, d: 60, v: 60 }, K: [], msg: "", tab: T[me].g };
    // b = barras (t torcida, d diretoria, v vestiário) | K = jogos do mata-mata | tac = tática | tb = ânimo do intervalo
    if (MD == "nac") { G.O = mk(G.div == "B" ? NAC : NAB); G.I = mk(INT); G.cmp = { lib: buildLib(), cdb: buildCdb() } }   // outra divisão, clubes internacionais e copas
    G.F = fixt(); injectProsp(); G.msg = (G.pm || []).join(" "); G.pm = []; hub()
}
// Barra de pressão (torcida/diretoria/vestiário)
function bar(l, v, c) { return `<div class="bar"><div class="bare row"><span>${l}</span><span>${v}</span></div><div><i style="width:${v}%;background:${c}"></i></div></div>` }
// MENU PRINCIPAL da carreira
function hub() {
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
    $("#app").innerHTML = `${tutCard()}${hintCard()}<div class="card">
<div class="row"><div><h2>${me.n}</h2>Téc. ${G.coach}</div><small>${G.mode == "nac" ? compName() : "Grupo " + me.g} · ${G.yr}</small></div>
${bar("Torcida", b.t, "#C9A227")}${bar("Diretoria", b.d, "#5B3A6B")}${bar("Vestiário", b.v, "#4A5D3A")}${bar("Poder do clube", Math.round(G.cp), "#2D5BA8")}${warn || SV === 0 ? `<p class="cb">${warn || "Não foi possível salvar neste navegador. Faça o backup do save."}</p>` : ""}
<p class="my6">Meta da diretoria: ${goalTxt()}.</p></div>
<div class="card"><b>${nx}</b>${G.msg ? `<p>${G.msg}</p>` : ""}
${G.st != "fim" ? `<p class="lb">Tática:</p><div class="tg">${[[1, "Ataque"], [0, "Equilíbrio"], [-1, "Retranca"]].map(([v, l]) => `<button data-t="${v}" class="${G.tac == v ? "on" : ""}">${l}</button>`).join("")}</div>
<button class="w mt10 g" id="pl">${wcDue() ? "🌍 Ouvir a Copa do Mundo" : G.st == "liga" && !G.F[G.r].some(([h, a]) => h == G.me || a == G.me) ? "Passar a rodada" : "Abrir prancheta"}</button>
${G.st == "liga" ? `<div class="mt8 tg"><button id="s5">Simular 5 rodadas</button><button id="sa">Simular até o fim</button></div>` : ""}` : `<button class="w g" id="ns">Próxima temporada</button><button class="w mt8" id="nv">Nova carreira</button>`}</div>
${acH}${chCard()}${wkCard()}${evCard()}${advCard()}${extra()}${rnd()}<div class="card">${G.mode == "nac" ? "" : `<div class="mb8 tg">${["A", "B"].map(g => `<button data-g="${g}" class="${G.tab == g ? "on" : ""}">Grupo ${g}</button>`).join("")}</div>`}${table(G.mode == "nac" ? "A" : G.tab)}
<small>${G.mode == "nac" ? G.div == "B" ? "Verde: G-4, acesso à Série A." : "Verde: G-4. Vermelho: rebaixamento para a Série B." : "Barra verde: classificados ao mata-mata."}</small></div>`;
    // ligações dos botões
    document.querySelectorAll("[data-t]").forEach(x => x.onclick = () => { G.tac = +x.dataset.t; hub() });
    document.querySelectorAll("[data-g]").forEach(x => x.onclick = () => { G.tab = x.dataset.g; hub() });
    document.querySelectorAll("[data-d]").forEach(x => x.onclick = () => { G.dif = +x.dataset.d; hub() });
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
    if ($("#snd")) $("#snd").onclick = () => { SFX.toggle(); hub() };
    if ($("#of1")) $("#of1").onclick = () => prop(1);
    if ($("#of0")) $("#of0").onclick = () => prop(0);
    if ($("#nv")) $("#nv").onclick = () => { const b = $("#nv"); if (!b.dataset.c) { b.dataset.c = 1; b.textContent = "Apagar a carreira? Toque de novo para confirmar"; return } try { localStorage.removeItem("tb2") } catch (e) { } G = null; start() }
}
// Cartões do hub: notícias, caixa, folha salarial, janela, proposta, Bola de Prata, artilharia
function extra() {
    return `<div class="card"><b>📰 Jornal da Semana</b>${hlHtml()}${rxHtml()}${mnHtml()}${(G.nw || []).map(x => `<p class="my4">• ${x}</p>`).join("")}
<div class="row mt8"><span>Caixa: ${fmt(G.cash)}</span><button class="g" id="mk">Mercado</button></div>
<small>Folha salarial: ${fmt(wages())}/rodada · ${janela() ? "🔓 janela de transferências ABERTA" : "🔒 janela fechada" + (G.st == "liga" && nextWin() ? " (abre na rodada " + nextWin() + ")" : "")}</small>
<div class="tg mt8"><button id="cb2">🏟️ Clube</button>${G.cmp && (G.cmp.lib || G.cmp.cdb) ? `<button id="cp2">🌎 Copas</button>` : ""}<button id="tp">🏆 Troféus (${G.hist.filter(h => h.t).length})</button></div><button class="w mt6" id="jn1">📰 Arquivo do jornal${(G.jn || []).length ? " (" + G.jn.length + ")" : ""}</button></div>${G.of ? `<div class="card"><b>Proposta pelo craque ${G.T[G.me].s}</b><p class="my4">${G.of.c} oferece ${fmt(G.of.v)}.</p><div class="tg"><button id="of1">Vender</button><button id="of0">Recusar</button></div></div>` : ""}${G.st == "fim" && G.bpw ? `<div class="card"><b>Bola de Prata ${G.yr}</b><p class="my4">${G.bpw}</p></div>` : ""}<details class="card"><summary><b>⚙️ Mais opções</b> · som, backup e dificuldade</summary><button class="w mt8" id="snd">Som: ${SFX.on() ? "ligado" : "desligado"}</button><button class="w mt8" id="sv">Backup do save</button><button class="w mt8" id="rcv2">Restaurar backup automático</button><button class="w mt8" id="tu3">Rever o guia do técnico</button><button class="w mt8" id="bsb">📋 Técnicos e bastidores</button>${!instalado() && (DEFINST || ehIOS()) ? `<button class="w mt8" id="pwa3">📲 Instalar no celular</button>` : ""}<button class="w mt8" id="dg2">🔧 Diagnóstico do app (instalar e offline)</button><small class="db mt6">Versão ${ver()}${instalado() ? " · instalado como app" : ""}</small><p class="lb6">Dificuldade da IA:</p><div class="tg">${["Fácil", "Normal", "Difícil"].map((l, i) => `<button data-d="${i}" class="${(G.dif == null ? 1 : G.dif) == i ? "on" : ""}">${l}</button>`).join("")}</div></details><details class="card"><summary><b>Artilharia</b></summary>${tp().map(([k, n]) => `<div class="row"><span>${k.replace("|", " · ")}</span><span>${n}</span></div>`).join("") || "<br>Nenhum gol ainda."}</details>`
}
// Resultados da última rodada e jogos da próxima
function rnd() { if (G.st != "liga") return ""; const nm = i => G.T[i].n, last = G.m.filter(m => m.l && m.r == G.r - 1).map(m => `${nm(m.h)} ${m.gh} x ${m.ga} ${nm(m.a)}`), nx = G.F[G.r] ? G.F[G.r].map(([h, a]) => `${nm(h)} x ${nm(a)}`) : []; return `<details class="card"><summary><b>Resultados da rodada</b></summary>${last.map(x => `<div>${x}</div>`).join("") || "<div>—</div>"}${nx.length ? `<b class="db mt6">Próxima rodada</b>${nx.map(x => `<div>${x}</div>`).join("")}` : ""}</details>` }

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
        if (i < 11) p.mo = cl(p.mo + [-4, 1, 4][d]);
        else p.mo = cl(p.mo - (p.r >= avg - 4 ? 3 : 1))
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
        $("#app").innerHTML = `<h2>Clube e instalações</h2>
<div class="card">${bar("Poder do clube", Math.round(G.cp), "#2D5BA8")}<small class="db">${cpTxt()} O poder cresce com resultados e obras, e define a qualidade dos jogadores que aceitam vir.</small>
<div class="row mt8"><span>Caixa: ${fmt(G.cash)}</span><span>Manutenção: ${fmt(maint())}/rod</span></div>${m ? `<p class="cp my4">${m}</p>` : ""}</div>
${FAC.map(([k, n, d, tx]) => `<div class="card"><div class="row"><b>${n}</b><span>${"▰".repeat(f[k])}${"▱".repeat(5 - f[k])}</span></div><small class="db">${d}</small><small class="db">Agora: ${tx(f[k] - 1)}${f[k] < 5 ? " · Próximo: " + tx(f[k]) : ""}</small>${f[k] < 5 ? `<button class="w mt8" data-u="${k}">Melhorar por ${fmt(UPC[f[k] - 1] * infl())}</button>` : `<p class="my4">Nível máximo.</p>`}</div>`).join("")}
<button class="w" id="cv2">Voltar ao clube</button>`;
        document.querySelectorAll("[data-u]").forEach(b => b.onclick = () => {
            const k = b.dataset.u; if (!(k in f) || f[k] >= 5) return;
            const c = UPC[f[k] - 1] * infl();
            if (G.cash < c) m = "Caixa insuficiente."; else { G.cash -= c; f[k]++; G.cp = Math.min(99, G.cp + 1); m = "Obra concluída!" }
            draw()
        });
        $("#cv2").onclick = hub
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
// RENOVAÇÃO dos clubes da IA: veteranos saem, chegam reforços e garotos (mantém o nível do campeonato ao longo dos anos)
function refreshAI(t) {
    const avg = t.p.slice(0, 11).reduce((a, p) => a + p.r, 0) / 11;
    t.p.map((p, i) => ({ p, i })).filter(x => x.p.ag >= 31 && x.p.n != t.s).sort((a, b) => b.p.ag - a.p.ag).slice(0, 2).forEach(({ p, i }) => {   // os 2 mais velhos saem
        const k = pk(NK); t.p[i] = np(pk(FN) + " " + k, k, p.q, Math.round(avg * .93) + R(7) - 3, 21 + R(6))                                    // reforço na mesma posição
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
    $("#app").innerHTML = `<h2>📰 Arquivo do jornal</h2>${l.length ? "" : `<div class="card"><p>Ainda não saiu nada. As manchetes dos campeonatos, das copas e das suas decisões ficam guardadas aqui.</p></div>`}${l.map(x => { const h = x.y != ano ? `<b class="db mt8">${ano = x.y}</b>` : ""; return h + `<div class="card jn"><p class="my4">${JI[x.k] || "📰"} ${x.h}</p>${x.v ? `<small class="cp">💰 ${fy(x.v, x.y)}</small>` : ""}${x.cel ? `<button class="mt6" data-j="${x.i}">🎬 Rever a comemoração</button>` : ""}</div>` }).join("")}<button class="w mt8" id="jb">Voltar ao clube</button>`;
    document.querySelectorAll("[data-j]").forEach(b => b.onclick = () => celebra(G.jn[+b.dataset.j].cel, jornal));
    $("#jb").onclick = hub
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
    G.cq = (G.cq || []).concat([e]).slice(-4); pub(h + (v ? " 🏆 Premiação: " + fmt(v) + "." : ""), k, v, e)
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
        pub(top + ": " + champ.toUpperCase() + " É CAMPEÃO" + (vice ? " E DEIXA O " + vice.toUpperCase() + " COM O VICE" : "") + "." + (lv ? " Seu clube: " + lv[1] + " (premiação " + fmt(v) + ")." : ""), c, v)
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
    $("#app").innerHTML = `<h2>🌎 Copas</h2>
${L ? `<div class="card"><b>Libertadores ${L.yr}</b><small class="db">${st(L, "lib")} · ${L.gr.flat().includes(my) ? "seu clube participa" : "seu clube não se classificou"}</small>${grp}${L.ks >= 0 && !L.champ ? `<b class="db mt6">${STG.lib[L.ks]}</b>` + L.ties.map(tie).join("") : ""}${logs(L)}</div>` : ""}
${C ? `<div class="card"><b>Copa do Brasil ${C.yr}</b><small class="db">${st(C, "cdb")}</small>${!C.champ ? `<b class="db mt6">${STG.cdb[C.ks]}</b>` + C.ties.map(tie).join("") : ""}${logs(C).slice(-1200)}</div>` : ""}
${!L && !C ? `<div class="card"><p>Nenhuma copa neste ano.</p></div>` : ""}
${I ? `<div class="card"><b>Copa Intercontinental ${I.yr}</b><small class="db">${I.champ ? "🏆 Campeão: " + I.champ : "Decisão na última rodada, em campo neutro"}</small><div class="row my4 ${I.a == my || I.b == my ? "cp" : ""}"><span>${I.a} x ${I.b}</span><span>${I.g ? I.g[0] + " x " + I.g[1] + (I.pw ? " (pên.: " + I.pw + ")" : "") : "?"}</span></div></div>` : ""}
<div class="card"><b>Campeões anteriores</b>${(G.chm || []).slice().reverse().slice(0, 10).map(x => `<div class="row my4"><span>${x.yr} · ${CUPN[x.c]}</span><span>${x.n}</span></div>`).join("") || "<p class=\"my4\">Ainda não há.</p>"}</div>
<button class="w" id="cvb">Voltar ao clube</button>`;
    $("#cvb").onclick = hub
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
        const pr = Math.max(.55, Math.min(.92, .75 + (p.r - 75) / 250 - (g.r - 75) / 500)), r0 = Math.random(), r = r0 < pr ? "g" : r0 < pr + (1 - pr) * .6 ? "d" : "f";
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
    $("#app").innerHTML = `<h2>Sala de troféus</h2>
<div class="card">${bar("Prestígio de " + G.coach, G.rep, "#C9A227")}<small>Com prestígio alto, clubes maiores fazem propostas no fim da temporada.</small></div>
<div class="card"><b>Títulos: ${tr.length}</b>${tr.length ? `<div class="tgrid">${tr.map(h => `<div class="tro"><b>🏆</b>${h.comp}<br>${h.yr} · ${h.club}</div>`).join("")}</div>` : "<p>Nenhum título ainda. Seja campeão para encher a estante.</p>"}</div>
<div class="card"><b>Campanhas</b>${G.hist.slice().reverse().map(h => `<div class="row"><span>${h.yr} · ${h.club}</span><span>${h.res}</span></div>`).join("") || "<p>Nenhuma temporada concluída.</p>"}</div>
${wcCard()}${h2hCard()}<button class="w mt8" id="ac2">🏅 Conquistas</button>
<button class="w mt8" id="tb">Voltar ao clube</button>`;
    $("#ac2").onclick = () => achScreen(trophies); $("#tb").onclick = hub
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
    if (!B && pos == 0) titulo("lg", "CAMPEÃO BRASILEIRO!", nome + " " + G.yr, my.n.toUpperCase() + " É CAMPEÃO " + (G.yr < 1971 ? "DA TAÇA BRASIL" : "BRASILEIRO") + " " + G.yr + "!", "Premiação da competição: " + fmt(v) + ".", v);
    else pub(nome + " " + G.yr + ": " + cA.toUpperCase() + " É CAMPEÃO E O " + vA.toUpperCase() + " É VICE." + (B ? "" : ln), "lg", B ? 0 : v);
    if (B && pos == 0) titulo("lg", "CAMPEÃO DA SÉRIE B!", "SÉRIE B " + G.yr, my.n.toUpperCase() + " É CAMPEÃO DA SÉRIE B " + G.yr + " E VOLTA À ELITE!", "Premiação da competição: " + fmt(v) + ".", v);
    else pub("SÉRIE B " + G.yr + ": " + cB.toUpperCase() + " É CAMPEÃO E SOBE PARA A SÉRIE A." + (B ? ln : ""), "lg", B ? v : 0);
    return v ? " 💰 Premiação: " + fmt(v) + "." : ""
}
// Fim do Carioca: lv = 0 campeão, 1 vice, 2 semifinalista, 3 só a fase de grupos
function estDone(lv) {
    const my = G.T[G.me], ch = G.T[G.champ], v = prize(PREM.est[lv]), top = "CARIOCA " + G.yr;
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
            const pr = Math.max(.55, Math.min(.92, .75 + (p.r - 75) / 250 - (g.r - 75) / 500)), r0 = Math.random();   // chance de converter (batedor x goleiro)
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
// MERCADO (só funciona com a janela aberta). Compra jogadores livres e craques de outros clubes (+60% no preço).
function mkt() {
    const my = G.T[G.me]; let m = "";
    const sp = p => Math.round(val(p) * 1.6 / 1000) * 1000;                     // preço de craque de outro clube
    const stars = () => G.T.filter(t => t != my).map(t => ({ t, i: t.p.findIndex(p => p.n == t.s) })).filter(x => x.i >= 0).map(x => ({ ...x, p: x.t.p[x.i] })).sort((x, y) => y.p.r - x.p.r).slice(0, 8); // 8 maiores craques rivais
    const closed = "Janela fechada. Só dá para negociar quando ela abrir.";
    const draw = () => {
        const ss = stars();
        $("#app").innerHTML = `<h2>Mercado de transferências</h2>
<div class="card"><b>Caixa: ${fmt(G.cash)}</b> · Elenco: ${my.p.length}/22
<p style="margin:4px 0;color:var(${janela() ? "--purp" : "--bad"})">${janela() ? "🔓 Janela aberta" : "🔒 " + closed}</p>${m ? `<p class="cp">${m}</p>` : ""}
<p class="my6">Livres no mercado (vão para o banco, contrato de 3 anos):</p>
${G.mk.map((p, i) => `<button class="pr" data-b="${i}"><span>${p.n} ${pj(p)} <small>${p.ag}a · ${fmt(wg(p))}/rod</small></span><span>${p.q} ${p.r}</span><span>${fmt(val(p))}</span></button>`).join("") || "Ninguém à venda."}
<p class="sec">Craques de outros clubes (preço +60%):</p>
${ss.map((x, i) => `<button class="pr" data-c="${i}"><span>${x.p.n}${x.p.r > G.cp + 20 ? " 🔒" : ""} <small>${x.t.n} · ${x.p.ag}a</small></span><span>${x.p.q} ${Math.round(x.p.r)}</span><span>${fmt(sp(x.p))}</span></button>`).join("") || "Nenhum."}
<p class="sec">Vender (só reservas; mínimo 14 no elenco):</p>
${my.p.map((p, i) => i > 10 ? `<button class="pr" data-s="${i}"><span>${p.n} <small>${p.ag}a</small></span><span>${p.q} ${Math.round(p.r)}</span><span>${fmt(val(p) * .8)}</span></button>` : "").join("")}</div><button class="w" id="vb">Voltar ao clube</button>`;
        // comprar jogador livre
        document.querySelectorAll("[data-b]").forEach(x => x.onclick = () => {
            const p = G.mk[+x.dataset.b], c = val(p);
            if (!janela()) m = closed; else if (my.p.length >= 22) m = "Elenco cheio (máx. 22)."; else if (G.cash < c) m = "Caixa insuficiente.";
            else { G.cash -= c; p.ct = 3; p.mo = 80; my.p.push(p); G.mk.splice(+x.dataset.b, 1); m = "Contratado: " + p.n + "!" }
            draw()
        });
        // comprar craque de outro clube: o rival recebe um substituto mais fraco na mesma vaga
        document.querySelectorAll("[data-c]").forEach(x => x.onclick = () => {
            const y = ss[+x.dataset.c], c = sp(y.p);
            if (!janela()) m = closed; else if (y.p.r > G.cp + 20) m = "Um craque desses não aceita um clube do nosso tamanho. Aumente o poder do clube.";
            else if (my.p.length >= 22) m = "Elenco cheio (máx. 22)."; else if (G.cash < c) m = "Caixa insuficiente.";
            else {
                G.cash -= c; const old = y.p, k = pk(NK);
                y.t.p[y.i] = np(pk(FN) + " " + k, k, old.q, Math.max(55, old.r - 15)); y.t.s = ""; y.t.str = S(y.t); // rival repõe a vaga
                old.ct = 3; old.mo = 85; my.p.push(old); if (!my.s) my.s = old.n;
                G.b.t = cl(G.b.t + 3); m = "Contratação de peso: " + old.n + ", do " + y.t.n + "!"
            }
            draw()
        });
        // vender reserva
        document.querySelectorAll("[data-s]").forEach(x => x.onclick = () => {
            const i = +x.dataset.s, p = my.p[i];
            if (!janela()) m = closed; else if (my.p.length <= 14) m = "Elenco curto demais.";
            else { G.cash += Math.round(val(p) * .8); my.p.splice(i, 1); m = p.n + " vendido." }
            draw()
        });
        $("#vb").onclick = hub
    };
    draw()
}
// Proposta pelo craque do seu clube (y=1 vender, y=0 recusar)
function prop(y) {
    const my = G.T[G.me], i = my.p.findIndex(p => p.n == my.s);
    if (y && i >= 0 && my.p.length > 14) { G.cash += G.of.v; my.p.splice(i, 1); my.s = ""; best(my); G.b.v = cl(G.b.v - 12); G.b.t = cl(G.b.t - 10); G.b.d = cl(G.b.d + 5); G.msg = G.of.c + " levou o craque. A torcida protesta!" }
    else { G.b.v = cl(G.b.v + 2); G.b.d = cl(G.b.d - 2); G.msg = "Proposta recusada." }
    G.of = null; if (G.b.d <= 0) return fired(); hub()
}
// RENOVAÇÕES: list = jogadores seus com contrato vencendo. Quem não renovar vai embora. cb(nomesQueSairam)
function renew(list, cb) {
    if (!list.length) return cb([]);
    const my = G.T[G.me]; let m = "";
    const fee = p => wg(p) * 6;                                                 // luvas = 6 rodadas de salário
    const draw = () => {
        $("#app").innerHTML = `<h2>Renovações de contrato</h2><div class="card"><b>Caixa: ${fmt(G.cash)}</b>${m ? `<p class="cp">${m}</p>` : ""}
<p>Toque para renovar por 3 anos (jogador insatisfeito 😠 pode recusar). Quem sobrar deixa o clube.</p>
${list.map((p, i) => `<button class="pr" data-n="${i}"><span>${p.n} <small>${p.ag}a</small></span><span>${p.q} ${Math.round(p.r)} ${mj(p)}</span><span>${fmt(fee(p))}</span></button>`).join("") || "<p>Todos renovados.</p>"}</div>
<button class="w g" id="rk">Concluir</button>`;
        document.querySelectorAll("[data-n]").forEach(x => x.onclick = () => {
            const i = +x.dataset.n, p = list[i], c = fee(p);
            if (p.mo < 40) m = p.k + " recusou: está insatisfeito no clube.";
            else if (G.cash < c) m = "Caixa insuficiente para as luvas.";
            else { G.cash -= c; p.ct = 3; list.splice(i, 1); m = p.k + " renovou por 3 anos!" }
            draw()
        });
        $("#rk").onclick = () => { const gone = list.map(p => p.n); my.p = my.p.filter(p => !list.includes(p)); cb(gone) }
    };
    draw()
}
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
    G.msg = (G.jm ? G.jm + " " : "") + "Temporada " + G.yr + ": a diretoria renovou o seu contrato." + (ret.length ? " Aposentados: " + ret.join(", ") + "." : "") + (gone.length ? " Deixaram o clube: " + gone.join(", ") + "." : "") + (G.yn && G.yn.length ? " Da base: " + G.yn.join(", ") + "." : "") + (G.pm && G.pm.length ? " " + G.pm.join(" ") : "") + " A janela de transferências está aberta!"; G.jm = ""; G.yn = []; G.pm = [];
    try { localStorage.setItem("tb2s", JSON.stringify(G)) } catch (e) { }       // cópia de segurança do início da temporada
    hub()
}
// PRÓXIMA TEMPORADA: idade, evolução, aposentadoria, contratos
function ns() {
    if (G.yr >= 1999) { unlock("fim"); G.msg = "Fim da era de ouro (1999). Hora de pendurar a prancheta!"; return hub() }   // último ano do jogo: mude aqui para estender ou encurtar a carreira
    G.yr++; applyDiv(); offers(ns2)                                              // aplica subidas/descidas e mostra propostas de emprego (se houver)
}
function ns2() {                                                                // continuação da virada de temporada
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
