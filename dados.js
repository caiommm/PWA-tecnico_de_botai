/* ============================================================================
   TÉCNICO DE BOTÃO — dados.js
   ----------------------------------------------------------------------------
   Aqui ficam SÓ os DADOS do jogo (listas, tabelas e textos). A lógica está no app.js.
   O arquivo precisa ser carregado ANTES do app.js, no index.html:
       <script src="dados.js"></script>
       <script src="app.js"></script>
   Como adicionar conteúdo (sem mexer na lógica):
     - novo clube .............. CLUBS (Carioca), NAC (Série A), NAB (Série B) e um estádio em ST
     - novo craque ............. STARS[década][clube] = [nome, vaga]   |  jogador livre: REAL
     - jovem promessa real ..... PROSP     |  personalidade de um jogador: PERS
     - novo imprevisto ......... EV        |  manchete de escândalo: SC
     - nova pergunta da imprensa PQ + respostas em RP
     - nova seleção da Copa .... SEL       |  novo desafio: CH   |  nova conquista: ACH
     - frases da rádio ......... NP, PRE, BD, WCT
   ÍNDICE: 1 Nomes e textos | 2 Clubes e estádios | 3 Jogadores | 4 Competições | 5 Formações e regras |
           6 Acontecimentos | 7 Economia | 8 Narração da rádio | 9 Coletiva de imprensa | 10 Copa do Mundo | 11 Preleção do auxiliar | 12 Guia e dicas | 13 Táticas | 14 Técnicos | 15 Convocação da Copa | 16 Premiações e Intercontinental | 17 Versão | 18 Atributos | 19 Caixa de entrada | 20 Treinamento | 21 Transferências | 22 Gestão do elenco
   ========================================================================== */


/* ===== 1. NOMES, TEXTOS E CENÁRIO ============================================ */
// Nomes e apelidos usados para gerar jogadores fictícios. Basta acrescentar novos itens nas listas.
const FN = ["Silvo", "Osmar", "Nilton", "Zeca", "Dino", "Mauro", "Waldir", "Jair", "Alcides", "Nelson", "Orlando", "Amaro", "Dedé", "Ivo", "Heleno", "Odair", "Tião", "Zito", "Beto", "Lauro", "Ary", "Cido", "Bento", "Nair", "Binho", "Gessica", "Pamella", "Marques", "Pericles", "Jessica", "Luis", "Lewis", "Jake Harenrral", "Tico", "João", "Jorge", "Cintia", "Tiquinho", "Gabi sem gol", "Liana", "Cabeludo", "Cailla", "Jhonny", "Ryan", "Leozinho", "Filipe", "Juninho", "PH"];
const NK = ["Bigode", "Cabeção", "Pavão", "Gato", "Mineiro", "Baiano", "Careca", "Tatu", "Russo", "Sapo", "Neném", "Pardal", "Touro", "Fumaça", "Canhoto", "Mosca", "Tigre", "Peixe", "Pelado", "Gaúcho", "Carioca", "Sargento", "Doutor", "Cabecinha", "Amilton", "Hamilton", "Bebel", "Urso", "Junior", "Paulista", "Estrela", "Dorme sujo", "Vendedor", "Soares", "Shampoo", "Mago", "Gol", "Style", "Caça rato"];
// Árbitros sorteados para a narração
const RF = ["Wilton Pereira Sampaio", "Sr.Furingo", "Alexandre de..", "Joaquom Cartão", "Daronco", "Gerente Wallison", "Caio SRN"];
const WX = ["sol forte", "garoa fina", "céu nublado", "chuva forte e gramado pesado", "calor de rachar"];
// Clima possível nas partidas (o índice 3 = chuva forte, 4 = calor; têm efeitos no jogo)
const RN = [0, 1, 0, 2, 0];                                                 // chuva de cada clima: garoa fina = 1, chuva forte = 2 (usado no som e na animação)


/* ===== 2. CLUBES E ESTÁDIOS ================================================== */
// CAMPEONATO CARIOCA: [nome, cor, grupo ("A" ou "B"), força]. Sempre 10 clubes (5 por grupo).
const CLUBS = [["Flamengo", "#A32A1F", "A", 92], ["Botafogo", "#2B2118", "A", 90], ["Bangu", "#8C6B2F", "A", 74], ["Madureira", "#3F7F9A", "A", 70], ["Olaria", "#6B7F3A", "A", 81], ["Fluminense", "#7A2E3A", "B", 90], ["Vasco", "#3B4A6B", "B", 80], ["America", "#B04A4A", "B", 65], ["Bonsucesso", "#4A6B6B", "B", 60], ["São Cristóvão", "#9A6B3A", "B", 60]];
// BRASILEIRÃO / TAÇA BRASIL: 20 clubes, mesmo formato. Todos no grupo "A" (pontos corridos, tabela única).
// Para trocar/adicionar clubes, mantenha SEMPRE 20 (o calendário é montado para 20).
const NAC = [["Flamengo", "#A32A1F", "A", 92], ["Fluminense", "#7A2E3A", "A", 90], ["Botafogo", "#2B2118", "A", 92], ["Vasco", "#3B4A6B", "A", 86], ["Santos", "#8A8A7A", "A", 96], ["Palmeiras", "#2F6B3A", "A", 88], ["Corinthians", "#555", "A", 87], ["São Paulo", "#7D4E2D", "A", 85], ["Cruzeiro", "#2D5BA8", "A", 91], ["Atlético-MG", "#222", "A", 86], ["Internacional", "#C4462B", "A", 89], ["Grêmio", "#4A7FB0", "A", 84], ["Bahia", "#3F6FB0", "A", 76], ["Coritiba", "#2F7F5A", "A", 74], ["Guarani", "#4F8A3A", "A", 75], ["Portuguesa", "#A04040", "A", 72], ["Ponte Preta", "#444", "A", 70], ["Sport", "#B03030", "A", 71], ["América-MG", "#3A7A3A", "A", 68], ["Goiás", "#2E8B57", "A", 66]];
// SÉRIE B: 20 clubes (mesmo formato). Todos no grupo "A" (pontos corridos). Mantenha SEMPRE 20.
const NAB = [["Bangu", "#8C6B2F", "A", 66], ["America", "#B04A4A", "A", 64], ["Olaria", "#6B7F3A", "A", 62], ["Madureira", "#3F7F9A", "A", 60], ["Bonsucesso", "#4A6B6B", "A", 58], ["São Cristóvão", "#9A6B3A", "A", 56], ["Náutico", "#B03A3A", "A", 68], ["Santa Cruz", "#7A2E5A", "A", 66], ["Vitória", "#A02A2A", "A", 70], ["Ceará", "#333", "A", 64], ["Remo", "#2A4A8A", "A", 60], ["Paysandu", "#3A6BA8", "A", 62], ["Avaí", "#3A7FB0", "A", 63], ["Figueirense", "#444", "A", 61], ["Londrina", "#5A8A3A", "A", 58], ["Criciúma", "#C9A227", "A", 60], ["Atlético-PR", "#A32A1F", "A", 69], ["Vila Nova", "#B04A2A", "A", 57], ["CSA", "#2A5A9A", "A", 56], ["ABC", "#222", "A", 58]];
// CLUBES INTERNACIONAIS (só participam da Libertadores; não dá para assumir como técnico): [nome, cor, "I", força, país]
const INT = [["Boca Juniors", "#1E4DA1", "I", 92, "ARG"], ["River Plate", "#B31B1B", "I", 93, "ARG"], ["Independiente", "#B2232A", "I", 90, "ARG"], ["Racing", "#7DB7E0", "I", 88, "ARG"], ["Estudiantes", "#C1121F", "I", 86, "ARG"], ["Peñarol", "#E6B800", "I", 89, "URU"], ["Nacional (URU)", "#0B3D91", "I", 88, "URU"], ["Colo-Colo", "#DDDDDD", "I", 84, "CHI"], ["Olimpia", "#EEEEEE", "I", 82, "PAR"], ["Atlético Nacional", "#2E7D32", "I", 83, "COL"], ["Universitario", "#8B0000", "I", 80, "PER"], ["Barcelona (EQU)", "#F2C500", "I", 78, "ECU"]];
// ESTÁDIOS: ST[clube] = nome do estádio (o jogo diz "Direto do estádio ..."). Clube novo = linha nova aqui.
const ST = { Botafogo: "General Severiano", Flamengo: "Maracanã", Corinthians: "Parque São Jorge", Cruzeiro: "Barro Preto", Internacional: "dos Eucaliptos", Fluminense: "das Laranjeiras", Vasco: "São Januário", Santos: "Vila Belmiro", Palmeiras: "Palestra Itália", "São Paulo": "do Pacaembu", Madureira: "Conselheiro Galvão", Bangu: "Moça Bonita", Olaria: "da Rua Bariri", Bonsucesso: "Teixeirão", America: "da Rua Campos Sales", "São Cristóvão": "Figueira de Melo", "Atlético-MG": "Mineirão", Grêmio: "Olímpico", Bahia: "da Fonte Nova", Coritiba: "Couto Pereira", Guarani: "Brinco de Ouro", Portuguesa: "do Canindé", "Ponte Preta": "Moisés Lucarelli", Sport: "da Ilha do Retiro", "América-MG": "Independência", Goiás: "Serra Dourada", Náutico: "dos Aflitos", "Santa Cruz": "do Arruda", Vitória: "Barradão", Ceará: "Presidente Vargas", Remo: "Evandro Almeida", Paysandu: "da Curuzu", Avaí: "da Ressacada", Figueirense: "Orlando Scarpelli", Londrina: "do Café", Criciúma: "Heriberto Hülse", "Atlético-PR": "Joaquim Américo", "Vila Nova": "Onésio Brasileiro", CSA: "Rei Pelé", ABC: "Frasqueirão" };
// CLÁSSICOS: pares de clubes (jogo vale mais pressão e a rádio grita "É CLÁSSICO!")
Object.assign(ST, { "Boca Juniors": "La Bombonera", "River Plate": "Monumental de Núñez", Independiente: "Libertadores de América", Racing: "El Cilindro", Estudiantes: "Jorge Luis Hirschi", "Peñarol": "Centenario", "Nacional (URU)": "Gran Parque Central", "Colo-Colo": "Monumental", Olimpia: "Defensores del Chaco", "Atlético Nacional": "Atanasio Girardot", Universitario: "Monumental de Lima", "Barcelona (EQU)": "Monumental de Guayaquil" });
const CL = [["Flamengo", "Fluminense"], ["Corinthians", "Palmeiras"], ["Santos", "São Paulo"], ["Botafogo", "Vasco"], ["Flamengo", "Vasco"], ["Fluminense", "Botafogo"], ["America", "Bangu"], ["Atlético-MG", "Cruzeiro"], ["Grêmio", "Internacional"], ["Náutico", "Santa Cruz"], ["Remo", "Paysandu"], ["Bahia", "Vitória"], ["Avaí", "Figueirense"], ["Coritiba", "Atlético-PR"]];


/* ===== 3. JOGADORES (craques, jovens promessas, personalidades) ============== */
// CRAQUES: STARS[década][clube] = [nome do craque, posição dele no elenco].
// Posições (índices da lista PS abaixo): 0 goleiro | 1-4 defesa | 5-7 meio | 8-10 ataque | 11 goleiro reserva | 12 zagueiro reserva | 13 meia reserva | 14-15 atacantes reservas.
// Clube sem craque listado ganha automaticamente um craque fictício (todo clube sempre tem pelo menos um).
const STARS = {
    1950: { Flamengo: ["Dida", 9], Fluminense: ["Didi", 6], Botafogo: ["Garrincha", 7], Vasco: ["Ademir", 9], Bangu: ["Zózimo", 2], Santos: ["Pelé", 10], Corinthians: ["Luizinho", 9], Palmeiras: ["Julinho", 10], "São Paulo": ["Canhoteiro", 10], Internacional: ["Larry", 9] },
    1960: { Flamengo: ["Gérson", 6], Fluminense: ["Castilho", 0], Botafogo: ["Jairzinho", 10], Vasco: ["Bellini", 2], America: ["Edu", 10], Santos: ["Pelé", 10], Palmeiras: ["Ademir da Guia", 6], Corinthians: ["Rivelino", 6], Cruzeiro: ["Tostão", 8], Grêmio: ["Alcindo", 9], Bahia: ["Marito", 9], Portuguesa: ["Enéas", 9] },
    1970: { Flamengo: ["Zico", 6], Fluminense: ["Rivelino", 6], Botafogo: ["Jairzinho", 10], Vasco: ["Roberto Dinamite", 9], Santos: ["Pelé", 10], Palmeiras: ["Leivinha", 8], "São Paulo": ["Pedro Rocha", 8], Cruzeiro: ["Dirceu Lopes", 6], "Atlético-MG": ["Dadá Maravilha", 9], Internacional: ["Falcão", 5], Grêmio: ["Tarciso", 10], Guarani: ["Careca", 9], Portuguesa: ["Enéas", 9] },
    1980: { Flamengo: ["Zico", 6], Fluminense: ["Romerito", 8], Vasco: ["Roberto Dinamite", 9], Bangu: ["Marinho", 10], Santos: ["Serginho Chulapa", 9], Corinthians: ["Sócrates", 6], "São Paulo": ["Careca", 9], "Atlético-MG": ["Reinaldo", 9], Grêmio: ["Tarciso", 10], Bahia: ["Bobô", 9], Guarani: ["Zenon", 6], "Ponte Preta": ["Dicá", 9] },
    1990: { Flamengo: ["Sávio", 8], Fluminense: ["Renato Gaúcho", 9], Botafogo: ["Túlio Maravilha", 9], Vasco: ["Edmundo", 9], Santos: ["Giovanni", 7], Corinthians: ["Marcelinho Carioca", 6], Palmeiras: ["Evair", 9], "São Paulo": ["Raí", 6], Grêmio: ["Paulo Nunes", 9], Portuguesa: ["Zé Roberto", 6], Guarani: ["Amoroso", 9] }
};
STARS[1960]["Peñarol"] = ["Spencer", 9]; STARS[1970]["Independiente"] = ["Bochini", 6]; STARS[1980]["Boca Juniors"] = ["Maradona", 9]; STARS[1990]["Boca Juniors"] = ["Maradona", 9]; STARS[1990]["River Plate"] = ["Francescoli", 9];   // craques de clubes internacionais
// JOGADORES REAIS DISPONÍVEIS NO MERCADO (sem clube): REAL[década] = [[nome, posição G/D/M/A, força], ...]
const REAL = {
    1950: [["Zizinho", "M", 86], ["Jair da Rosa Pinto", "M", 84], ["Danilo", "M", 82], ["Barbosa", "G", 84], ["Nilton Santos", "D", 90], ["Castilho", "G", 82], ["Zagallo", "A", 97]],
    1960: [["Zagallo", "A", 95], ["Nilton Santos", "D", 90], ["Amarildo", "A", 85], ["Quarentinha", "A", 84], ["Manga", "G", 88], ["Didi", "M", 88], ["Garrincha", "A", 90], ["Gérson", "M", 88]],
    1970: [["Paulo César Caju", "M", 88], ["Carlos Alberto Torres", "D", 89], ["Marinho Chagas", "D", 82], ["Gérson", "M", 86], ["Doval", "A", 89], ["Edinho", "D", 86], ["Dirceu", "M", 84], ["Jairzinho", "A", 91]],
    1980: [["Júnior", "D", 91], ["Leandro", "D", 90], ["Adílio", "M", 92], ["Nunes", "A", 96], ["Andrade", "M", 89], ["Tita", "A", 82], ["Assis", "A", 88], ["Washington", "A", 82], ["Branco", "D", 94], ["Ricardo Gomes", "D", 82], ["Sócrates", "A", 90], ["Geovani", "M", 84], ["Mauricio", "A", 80]],
    1990: [["Zinho", "M", 85], ["Müller", "A", 87], ["Taffarel", "G", 90], ["Mauro Silva", "M", 85], ["Leonardo", "D", 89], ["Aldair", "D", 88], ["Branco", "D", 86], ["Mazinho", "M", 84], ["Dunga", "M", 86], ["Romário", "A", 96], ["Bebeto", "A", 93], ["Careca", "A", 88], ["Júnior Baiano", "D", 84], ["Paulo Sérgio", "A", 85]]
};
// JOVENS PROMESSAS REAIS: [ano em que surge, nome, posição, clube, força inicial, idade, força máxima]
// Surgem no clube certo (se ele estiver na competição) ou ficam à venda no mercado. Os anos são aproximados: ajuste à vontade!
const PROSP = [[1952, "Zito", "M", "Santos", 66, 19, 88], [1954, "Pepe", "A", "Santos", 64, 19, 87], [1966, "Clodoaldo", "M", "Santos", 66, 16, 88], [1973, "Reinaldo", "A", "Atlético-MG", 68, 18, 92], [1974, "Cerezo", "M", "Atlético-MG", 66, 19, 91], [1982, "Renato Gaúcho", "A", "Grêmio", 68, 20, 93], [1983, "Bebeto", "A", "Vitória", 66, 19, 93], [1984, "Aldair", "D", "Flamengo", 66, 19, 90], [1985, "Romário", "A", "Vasco", 70, 19, 98], [1986, "Taffarel", "G", "Internacional", 66, 20, 92], [1987, "Leonardo", "D", "Flamengo", 66, 18, 90], [1990, "Cafu", "D", "São Paulo", 68, 20, 91], [1993, "Ronaldo", "A", "Cruzeiro", 72, 17, 99], [1993, "Rogério Ceni", "G", "São Paulo", 64, 20, 90], [1993, "Rivaldo", "A", "Palmeiras", 70, 21, 96], [1993, "Juninho Paulista", "M", "São Paulo", 66, 18, 92], [1998, "Ronaldinho Gaúcho", "A", "Grêmio", 70, 18, 98]];
// Cria um jogador. n=nome, k=apelido, q=posição, r=força, ag=idade
// Campos: e=energia, y=amarelos, inj=lesão/suspensão, ag=idade, mo=moral(0-100), ct=anos de contrato restantes
// PERSONALIDADE (campo "pe"): mid = midiático (valoriza e rende torcida, mas gera polêmica), ind = indisciplinado (mais cartões, desvaloriza),
// lid = líder (ajuda o vestiário), pq = pé-quente (mais chance de gol). Jogadores reais famosos têm personalidade fixa aqui; os outros sorteiam.
const PERS = { "Romário": "mid", "Renato Gaúcho": "mid", "Edmundo": "ind", "Túlio Maravilha": "mid", "Garrincha": "ind", "Maradona": "mid", "Sócrates": "mid", "Rivelino": "mid", "Dadá Maravilha": "mid", "Marcelinho Carioca": "mid", "Zico": "lid", "Pelé": "lid", "Dunga": "lid", "Roberto Dinamite": "lid", "Falcão": "lid", "Zagallo": "lid", "Didi": "lid", "Raí": "lid", "Bellini": "lid", "Carlos Alberto Torres": "lid", "Tostão": "lid", "Bebeto": "pq", "Careca": "pq", "Evair": "pq", "Reinaldo": "ind", "Ronaldo": "pq" };
const PEL = { mid: "🎤", ind: "💥", lid: "🎖️", pq: "🍀" };                      // ícone de cada personalidade
// Posição de cada vaga do elenco (16 jogadores). G=goleiro D=defesa M=meio A=ataque
const PS = ["G", "D", "D", "D", "D", "M", "M", "M", "A", "A", "A", "G", "D", "M", "A", "A"];


/* ===== 4. COMPETIÇÕES (calendário das copas) ================================= */
// CALENDÁRIO DAS COPAS: números = rodada do Brasileirão ANTES da qual o jogo acontece (a "quarta-feira")
const LIBG = [2, 6, 10, 14, 18, 22];                                            // Libertadores: 6 rodadas da fase de grupos
const LIBK = [[26, 28], [30, 32], [34, 36]];                                    // Libertadores: quartas, semi e final ([ida, volta])
const CDBK = [[1, 3], [5, 9], [13, 17], [21, 25], [29, 33]];                    // Copa do Brasil: 1ª fase, oitavas, quartas, semi e final
const CUPN = { lib: "Libertadores", cdb: "Copa do Brasil", int: "Copa Intercontinental" };
const STG = { lib: ["Quartas de final", "Semifinais", "Final"], cdb: ["1ª fase", "Oitavas de final", "Quartas de final", "Semifinais", "Final"] };


/* ===== 5. FORMAÇÕES E REGRAS DE JOGO ========================================= */
// Formações: r = posição de cada um dos 11 titulares, p = posição [x%,y%] no campo
const FM = {
    "4-3-3": { r: "GDDDDMMMAAA", p: [[50, 93], [14, 80], [38, 82], [62, 82], [86, 80], [24, 68], [50, 66], [76, 68], [22, 56], [50, 54], [78, 56]] },
    "4-4-2": { r: "GDDDDMMMMAA", p: [[50, 93], [14, 80], [38, 82], [62, 82], [86, 80], [14, 68], [38, 66], [62, 66], [86, 68], [36, 55], [64, 55]] },
    "3-5-2": { r: "GDDDMMMMMAA", p: [[50, 93], [22, 81], [50, 83], [78, 81], [10, 68], [32, 66], [50, 70], [68, 66], [90, 68], [36, 55], [64, 55]] },
    "5-3-2": { r: "GDDDDDMMMAA", p: [[50, 93], [8, 76], [28, 81], [50, 83], [72, 81], [92, 76], [26, 66], [50, 64], [74, 66], [36, 55], [64, 55]] },
    "WM": { r: "GDDDMMMMAAA", p: [[50, 93], [22, 82], [50, 84], [78, 82], [34, 72], [66, 72], [30, 62], [70, 62], [16, 54], [50, 52], [84, 54]] }
};
// Bônus [ataque, defesa] de cada formação na chance de gol
const FMV = { "4-3-3": [.02, -.01], "4-4-2": [0, 0], "3-5-2": [.01, .01], "5-3-2": [-.02, .03], "WM": [.01, 0] };
const PC = { G: "#C9A227", D: "#2D5BA8", M: "#5C8A3F", A: "#A32A1F" }; // cor de cada posição na prancheta
// CONVERSA DE VESTIÁRIO (intervalo). Cada opção: [botão, texto, função(situação) -> efeitos]
// situação d: 0 = perdendo, 1 = empatando, 2 = vencendo | efeitos: tb = ânimo no 2º tempo, v = vestiário, m = moral dos titulares, tac = muda tática
const VT = [
    ["Pedir calma e manter o plano", "Você pede serenidade e confiança no que foi treinado.", d => ({ tb: d == 2 ? 2 : 1, v: 2, m: 1 })],
    ["Dar uma bronca", "Você bate na prancheta e cobra o grupo.", d => { const ok = Math.random() < (G.b.v > 50 ? .65 : .4); return { tb: ok ? (d == 0 ? 4 : 2) : -3, v: ok ? -2 : -6, m: ok ? 1 : -4, fx: ok ? "O grupo reage com raça!" : "A bronca azedou o vestiário." } }],
    ["Elogiar o primeiro tempo", "Você elogia a entrega do time.", d => ({ tb: d == 0 ? -1 : 2, v: 3, m: 3 })],
    ["Pedir pressão total (Ataque)", "Você manda o time para cima.", d => ({ tb: d == 0 ? 2 : 0, v: 0, m: 0, tac: 1, fx: "Tática alterada para Ataque." })],
    ["Fechar a casa (Retranca)", "Você pede cautela e bola segura.", d => ({ tb: d == 2 ? 3 : 0, v: 0, m: 0, tac: -1, fx: "Tática alterada para Retranca." })]
];


/* ===== 6. ACONTECIMENTOS (imprevistos, escândalos, conquistas, desafios) ===== */
// IMPREVISTOS: [texto, [opção A, efeitos, reação, manchete], [opção B, efeitos, reação, manchete], tipo opcional]
// efeitos: t torcida, d diretoria, v vestiário, c caixa (em milhões x inflação), m moral de todos, e energia de todos, y ganha um garoto, sm moral do craque, rv rival vira clássico
const EV = [
    ["Os jogadores cobram o bicho atrasado e ameaçam parar de treinar.", ["Pagar tudo agora", { c: -1.2, v: 8, d: 2 }, "Os jogadores receberam o bicho, aplaudiram o técnico e voltaram a treinar com vontade.", "BICHO EM DIA: ELENCO DO {t} VOLTA A TREINAR E O CLIMA MELHORA"], ["Pedir paciência", { v: -10, d: -3, m: -6 }, "Os jogadores ficaram furiosos, bateram boca no vestiário e um grupo ameaçou fazer greve.", "ELENCO DO {t} AMEAÇA GREVE POR CAUSA DO BICHO ATRASADO"]],
    ["Um volante chega bêbado ao treino da manhã.", ["Multar e punir", { v: -2, d: 3, m: -4 }, "O jogador baixou a cabeça e aceitou a multa, mas o vestiário achou a punição pesada. A diretoria aprovou o rigor.", "TÉCNICO DO {t} MULTA JOGADOR QUE CHEGOU BÊBADO AO TREINO"], ["Perdoar", { v: 4, d: -4, m: 2 }, "O jogador agradeceu e prometeu se emendar, mas os cartolas torceram o nariz e anotaram o nome do técnico.", "TÉCNICO PERDOA JOGADOR QUE CHEGOU BÊBADO AO TREINO E A DIRETORIA REPROVA"]],
    ["Uma fábrica de bolas da região oferece patrocínio.", ["Aceitar o dinheiro", { c: 1.5, t: -3 }, "O cheque caiu na conta, mas parte da torcida vaiou a marca no estádio.", "FÁBRICA DE BOLAS INJETA DINHEIRO NO {t}, MAS A TORCIDA FRANZE O NARIZ"], ["Recusar", { t: 3, d: -2 }, "A torcida aplaudiu a recusa, mas a diretoria lamentou o dinheiro perdido.", "{t} RECUSA PATROCÍNIO E A TORCIDA APLAUDE A POSTURA DO TÉCNICO"]],
    ["A torcida organizada pede uma reunião no clube.", ["Receber a torcida", { t: 6, d: -2 }, "A torcida organizada saiu da reunião cantando o nome do professor, e o presidente reclamou de ter sido atropelado.", "TÉCNICO RECEBE TORCIDA ORGANIZADA E A ARQUIBANCADA CANTA O SEU NOME"], ["Ignorar o pedido", { t: -6, d: 2 }, "A torcida organizada jurou vingança nas faixas do estádio, mas a diretoria gostou da firmeza.", "TORCIDA ORGANIZADA É IGNORADA E PROMETE FAIXAS CONTRA O TÉCNICO DO {t}"]],
    ["Um empresário oferece um garoto promissor para jogar de graça por um ano.", ["Aceitar o garoto", { y: 1 }, "O garoto chegou ao clube com a mala e muita vontade, e o empresário já fala em renovação.", "{t} RECEBE JOVEM PROMESSA SEM CUSTO: APOSTA OU ARMADILHA?"], ["Recusar", {}, "O empresário foi bater em outra porta e o garoto vai treinar num rival.", "EMPRESÁRIO LEVA PROMESSA PARA OUTRA PORTA DEPOIS DE UM NÃO DO {t}"]],
    ["Convite para uma excursão de amistosos pelo interior, com cachê gordo.", ["Aceitar a excursão", { c: 2.5, e: -15, v: -2 }, "O caixa engordou com o cachê, mas o elenco voltou moído e reclamou da maratona.", "{t} FATURA ALTO EM EXCURSÃO PELO INTERIOR, MAS O ELENCO VOLTA MOÍDO"], ["Recusar", { v: 2, d: -1 }, "O elenco agradeceu o descanso e o presidente reclamou do dinheiro perdido.", "TÉCNICO DO {t} RECUSA EXCURSÃO E POUPA O ELENCO"]],
    ["Um ídolo do clube critica o técnico na rádio.", ["Responder à imprensa", { t: 3, d: -4, v: -2 }, "A resposta rendeu manchete, o ídolo rebateu na rádio e a diretoria pediu moderação.", "TÉCNICO RESPONDE ÍDOLO E A POLÊMICA TOMA CONTA DO {t}"], ["Engolir em silêncio", { t: -3, d: 3 }, "O silêncio foi lido pela torcida como fraqueza, mas a diretoria elogiou a classe.", "TÉCNICO DO {t} CALA DIANTE DE CRÍTICA DE ÍDOLO E É CRITICADO POR FRAQUEZA"]],
    ["O gramado alaga e o treino é cancelado.", ["Pagar o reparo", { c: -.8, v: 2 }, "O gramado ficou novo em folha e o elenco voltou a treinar normalmente.", "{t} GASTA PARA RECUPERAR GRAMADO ALAGADO E OS TREINOS VOLTAM"], ["Treinar na praia", { v: 3, e: -10, d: -2 }, "O elenco se divertiu na areia, mas voltou cansado e a diretoria reprovou a brincadeira.", "TÉCNICO LEVA O ELENCO PARA A PRAIA APÓS ALAGAMENTO E A DIRETORIA REPROVA"]],
    ["O craque pede aumento e ameaça procurar outro clube.", ["Dar o aumento (luvas)", { c: -1, sm: 20 }, "O craque agradeceu o aumento, abraçou o técnico e prometeu entregar em campo.", "CRAQUE DO {t} GANHA AUMENTO E RENOVA O SORRISO"], ["Recusar", { sm: -25, v: -3 }, "O craque ficou emburrado, treinou sem vontade e a rádio já fala em saída.", "CRAQUE DO {t} FICA EMBURRADO APÓS NEGATIVA DO TÉCNICO"]],
    // 4º item do evento = tipo: "riv" = provocação de outro clube ({r}), "mid" / "ind" = jogador midiático / indisciplinado ({p}).
    // Cada opção: [botão, efeitos, REAÇÃO (aparece na tela de repercussão), MANCHETE (vai para o Jornal da Semana)]. {t} = seu clube.
    // Efeito rv: o próximo jogo contra o {r} vira clássico e o rival chega motivado.
    ["O {c}, técnico do {r}, provoca você na imprensa: \"Esse time não me assusta\".", ["Responder à altura", { t: 7, d: -6, v: 3, rv: 1 }, "O {c} rebateu no dia seguinte: \"Quero ver no campo\". O presidente do {t} não gostou de ver o nome do clube numa briga.", "{t} E {r} TROCAM FARPAS: TÉCNICO RESPONDE PROVOCAÇÃO E ESQUENTA O DUELO"], ["Ignorar a provocação", { t: -3, d: 4 }, "O {c} se sentiu vitorioso na imprensa, mas a diretoria elogiou a postura e a classe do professor.", "TÉCNICO DO {t} IGNORA PROVOCAÇÃO DO {r} E GANHA ELOGIO DA DIRETORIA"], "riv"],
    ["O presidente do {r} diz que o seu time é freguês deles.", ["Rebater no jornal", { t: 6, d: -5, rv: 1 }, "A torcida adorou a rebatida, o presidente do {r} respondeu irritado e os cartolas pediram que o técnico fale menos.", "{t} E {r} TROCAM FARPAS: PRESIDENTE DO RIVAL RESPONDE AO TÉCNICO"], ["Deixar o campo responder", { v: 3, d: 3 }, "O elenco guardou a raiva para o campo e a diretoria aprovou a serenidade.", "{t} DEIXA A BOLA FALAR CONTRA O {r}"], "riv"],
    ["O {r} faz sondagem pelo seu craque, e a notícia vaza na rádio.", ["Blindar o craque", { sm: 10, d: -2, t: 2 }, "O craque gostou do carinho do técnico, mas o presidente do {r} acusou o {t} de arrogância.", "{t} BLINDA CRAQUE E MANDA RECADO AO {r}: NÃO SAI"], ["Deixar rolar", { sm: -10, t: -2 }, "O craque ficou com a cabeça em outro lugar e a torcida começou a desconfiar.", "{r} SONDA CRAQUE DO {t} E A NOVELA COMEÇA"], "riv"],
    ["O {c}, técnico do {r}, diz que vai espionar o seu treino.", ["Fechar os treinos", { c: -.3, v: 1 }, "Os portões ficaram fechados, a imprensa reclamou e o {c} fez piada.", "TÉCNICO DO {t} FECHA TREINOS E A IMPRENSA RECLAMA"], ["Debochar e deixar aberto", { t: 4, v: 2, d: -1, rv: 1 }, "A provocação rendeu risadas e o {c} prometeu uma resposta em campo.", "TÉCNICO DO {t} DEBOCHA DE ESPIÃO DO {r} E ABRE OS PORTÕES"], "riv"],
    ["{p} dá uma entrevista explosiva criticando a diretoria.", ["Apoiar o jogador", { t: 5, d: -4, v: 2 }, "A torcida aplaudiu o jogador e o vestiário gostou, mas os cartolas ficaram furiosos.", "{p} CRITICA A DIRETORIA E O TÉCNICO O APOIA: CLIMA PESADO NO {t}"], ["Chamar para uma conversa dura", { d: 2, v: -1, m: -2 }, "O jogador baixou a cabeça, mas saiu da conversa ressentido.", "{p} É CHAMADO À CONVERSA DEPOIS DE CRITICAR A DIRETORIA DO {t}"], "mid"],
    ["{p} aparece em todos os jornais por causa de uma campanha publicitária.", ["Aproveitar a fama do jogador", { c: 1, t: 4, v: -2 }, "O clube lucrou com a imagem do craque, e o resto do elenco reclamou de ciúme.", "{p} ESTRELA CAMPANHA E RENDE DINHEIRO AO {t}"], ["Pedir foco nos treinos", { v: 2, t: -2 }, "O foco voltou aos treinos, mas a torcida queria mais festa.", "TÉCNICO DO {t} PEDE FOCO A {p} APÓS ONDA DE PROPAGANDAS"], "mid"],
    ["{p} é visto numa festa na véspera do treino.", ["Multar e afastar", { d: 3, v: -2, m: -2 }, "A diretoria aprovou o rigor, mas o jogador ficou revoltado e o grupo se dividiu.", "{p} É MULTADO E AFASTADO APÓS FESTA NA VÉSPERA DO TREINO"], ["Fazer vista grossa", { v: 3, d: -3 }, "O elenco gostou da tolerância, mas a diretoria anotou o seu nome.", "TÉCNICO DO {t} FAZ VISTA GROSSA PARA FESTA DE {p} E A DIRETORIA ANOTA"], "ind"],
    ["{p} bate boca com o auxiliar no meio do treino.", ["Dar bronca pública", { d: 2, v: -3 }, "A bronca restabeleceu a ordem, mas o clima ficou tenso entre os dois.", "{p} BATE BOCA COM O AUXILIAR E LEVA BRONCA PÚBLICA NO {t}"], ["Resolver na conversa", { v: 2, d: -1 }, "Os dois se abraçaram e o vestiário respirou, mas a diretoria achou o técnico mole.", "{p} E O AUXILIAR SE ABRAÇAM DEPOIS DE DISCUSSÃO NO TREINO DO {t}"], "ind"],
    // ----- mais imprevistos (dinheiro e negócios) -----
    ["Um banco local oferece um empréstimo para aliviar as contas do clube.", ["Aceitar o empréstimo", { c: 3, d: -3, t: -1 }, "O caixa respirou, mas os juros incomodaram os cartolas.", "{t} FECHA EMPRÉSTIMO COM BANCO LOCAL E O CAIXA RESPIRA"], ["Recusar", { d: 3, v: 1 }, "A diretoria elogiou a prudência, mas o caixa continua apertado.", "{t} RECUSA EMPRÉSTIMO E APOSTA NA DISCIPLINA FINANCEIRA"]],
    ["Um empresário quer comprar os direitos de imagem do elenco.", ["Vender os direitos", { c: 2, v: -4, m: -3 }, "O dinheiro entrou, mas o elenco achou que foi vendido barato.", "{t} NEGOCIA DIREITOS DE IMAGEM E O ELENCO RECLAMA"], ["Recusar", { v: 3, d: -2 }, "O elenco gostou da defesa dos seus interesses, mas a diretoria queria o dinheiro.", "ELENCO DO {t} COMEMORA: DIREITOS DE IMAGEM FICAM COM OS JOGADORES"]],
    ["A prefeitura oferece ajuda para reformar as arquibancadas, se o clube pagar uma parte.", ["Topar a obra", { c: -1.5, t: 5, d: 2 }, "A obra animou a torcida e a prefeitura agradeceu a parceria.", "ARQUIBANCADA DO {t} GANHA REFORMA E A TORCIDA COMEMORA"], ["Deixar para depois", { t: -2, d: 1 }, "A torcida reclamou das cadeiras quebradas, mas o caixa foi poupado.", "REFORMA DO ESTÁDIO DO {t} FICA PARA O ANO QUE VEM"]],
    ["Uma cervejaria quer dar o nome dela ao estádio.", ["Aceitar", { c: 2.5, t: -5, d: 3 }, "O dinheiro caiu bem, mas a torcida detestou ver o nome do estádio mudar.", "ESTÁDIO DO {t} GANHA NOME DE CERVEJARIA E A TORCIDA SE REVOLTA"], ["Recusar", { t: 4, d: -2 }, "A torcida aplaudiu a tradição preservada, e o presidente lamentou o cheque perdido.", "{t} RECUSA VENDER O NOME DO ESTÁDIO E A TORCIDA APLAUDE"]],
    ["Um clube do exterior convida o seu time para um torneio de verão.", ["Participar", { c: 2, t: 4, e: -12, v: -1 }, "O torneio rendeu dinheiro e simpatia, mas o elenco voltou cansado da viagem.", "{t} VIAJA PARA TORNEIO NO EXTERIOR E FATURA ALTO"], ["Declinar", { v: 2, d: -1 }, "O elenco aproveitou o descanso, e a diretoria resmungou do cachê perdido.", "{t} DECLINA CONVITE PARA TORNEIO NO EXTERIOR"]],
    ["Um cartola pede ao técnico que escale um afilhado dele por um tempo.", ["Atender o cartola", { d: 4, v: -6, m: -3 }, "O cartola ficou agradecido, mas o elenco achou o apadrinhamento um desrespeito.", "TÉCNICO DO {t} ESCALA AFILHADO DE CARTOLA E O VESTIÁRIO REAGE"], ["Recusar", { d: -5, v: 3 }, "O elenco aplaudiu a firmeza, mas o cartola anotou o nome do técnico.", "TÉCNICO DO {t} NEGA PEDIDO DE CARTOLA E BATE O PÉ NA ESCALAÇÃO"]],
    // ----- torcida -----
    ["Torcedores bloqueiam a saída do ônibus do elenco depois de um resultado ruim.", ["Descer e conversar", { t: 5, d: -1, v: -1 }, "A conversa esfriou os ânimos e a torcida voltou para casa mais calma.", "TÉCNICO DO {t} DESCE DO ÔNIBUS PARA CONVERSAR COM A TORCIDA"], ["Pedir escolta policial", { t: -5, d: 2 }, "A escolta tirou o ônibus dali, mas a torcida se sentiu desprezada.", "ÔNIBUS DO {t} SAI COM ESCOLTA E A TORCIDA SE SENTE DESPREZADA"]],
    ["Uma faixa cruel contra o técnico aparece no estádio.", ["Responder com bom humor", { t: 5, d: 1 }, "A resposta bem-humorada virou assunto e desarmou a arquibancada.", "TÉCNICO DO {t} RESPONDE FAIXA COM BOM HUMOR E DESARMA A TORCIDA"], ["Pedir que a diretoria retire as faixas", { t: -3, d: 3 }, "A diretoria mandou retirar as faixas, e a torcida chamou o técnico de sensível.", "DIRETORIA DO {t} MANDA RETIRAR FAIXAS CONTRA O TÉCNICO"]],
    ["A torcida quer montar uma bateria e pede permissão para ensaiar no estádio.", ["Liberar o ensaio", { t: 5, c: -.2 }, "A bateria ensaiou, a vizinhança reclamou do barulho e a arquibancada ganhou ritmo.", "TORCIDA DO {t} GANHA BATERIA E A ARQUIBANCADA GANHA RITMO"], ["Negar", { t: -4 }, "A torcida ficou ressentida e prometeu fazer barulho de outro jeito.", "{t} NEGA ENSAIO DE BATERIA E A TORCIDA FICA ZANGADA"]],
    ["O fã-clube pede que o craque visite um hospital infantil.", ["Mandar o craque", { t: 6, v: 1, sm: 5 }, "A visita comoveu a cidade e o craque saiu feliz da experiência.", "CRAQUE DO {t} VISITA HOSPITAL INFANTIL E COMOVE A CIDADE"], ["Poupar o craque", { t: -2, sm: 3 }, "O craque descansou, mas o fã-clube lamentou a ausência.", "FÃ-CLUBE DO {t} LAMENTA AUSÊNCIA DO CRAQUE EM VISITA"]],
    // ----- diretoria -----
    ["O presidente quer lançar uma camisa nova no fim do ano.", ["Apoiar a ideia", { t: 3, d: 3, c: .8 }, "A camisa vendeu bem e o presidente agradeceu o apoio.", "{t} LANÇA CAMISA NOVA E A VENDA ANIMA O CAIXA"], ["Reclamar do gasto", { t: -1, d: -4, v: 3 }, "O elenco concordou, mas o presidente se sentiu desautorizado.", "TÉCNICO DO {t} CRITICA NOVA CAMISA E IRRITA O PRESIDENTE"]],
    ["O vice-presidente pede que você explique o planejamento da temporada.", ["Apresentar um plano detalhado", { d: 6, v: -1 }, "A diretoria saiu da reunião impressionada com a organização do técnico.", "TÉCNICO DO {t} APRESENTA PLANEJAMENTO E IMPRESSIONA A DIRETORIA"], ["Dizer que o futebol é feito de improviso", { d: -6, v: 2 }, "A frase irritou os cartolas, e o elenco achou graça.", "TÉCNICO DO {t} DIZ QUE FUTEBOL É IMPROVISO E IRRITA CARTOLAS"]],
    ["A diretoria sugere cortar o vale-refeição do elenco para economizar.", ["Aceitar o corte", { c: .8, d: 3, v: -6, m: -4 }, "A diretoria economizou, mas o elenco ficou furioso com a medida.", "{t} CORTA VALE-REFEIÇÃO E O ELENCO FICA FURIOSO"], ["Bater o pé", { d: -5, v: 5 }, "O elenco comemorou, e o presidente fechou a cara.", "TÉCNICO DO {t} BATE O PÉ PELO VALE-REFEIÇÃO E ELENCO APLAUDE"]],
    ["Uma eleição interna se aproxima e dois grupos políticos disputam o apoio do técnico.", ["Apoiar o presidente", { d: 5, t: -2 }, "O presidente ficou grato e a oposição passou a falar mal do técnico.", "TÉCNICO DO {t} APOIA O PRESIDENTE NA ELEIÇÃO E ABRE FRENTE DE CRÍTICAS"], ["Ficar neutro", { d: -2, v: 1 }, "A neutralidade evitou brigas, mas nenhum dos lados ficou satisfeito.", "TÉCNICO DO {t} FICA NEUTRO EM ELEIÇÃO E NINGUÉM FICA SATISFEITO"]],
    // ----- vestiário -----
    ["Dois jogadores brigam pela faixa de capitão.", ["Escolher um capitão", { v: -3, d: 2, m: -2 }, "O escolhido sorriu, o outro ficou emburrado e o vestiário se dividiu.", "TÉCNICO DO {t} ESCOLHE CAPITÃO E DEIXA UM JOGADOR EMBURRADO"], ["Fazer rodízio de capitães", { v: 3, d: -1 }, "O rodízio agradou ao elenco, e a diretoria achou a ideia esquisita.", "{t} ADOTA RODÍZIO DE CAPITÃES E O ELENCO APROVA"]],
    ["O elenco pede um churrasco de integração antes de um jogo importante.", ["Liberar", { v: 6, e: 3, d: -1 }, "O churrasco animou o grupo, e a diretoria reclamou do gasto.", "ELENCO DO {t} FAZ CHURRASCO DE INTEGRAÇÃO E A UNIÃO AUMENTA"], ["Negar", { v: -4, d: 2 }, "O elenco ficou contrariado, mas a diretoria elogiou a seriedade.", "TÉCNICO DO {t} NEGA CHURRASCO E O ELENCO RECLAMA"]],
    ["Os jogadores querem trocar o roupeiro porque dizem que ele dá azar.", ["Atender os jogadores", { v: 3, d: -1 }, "O roupeiro foi trocado, e o elenco ficou aliviado.", "{t} TROCA ROUPEIRO APONTADO COMO PÉ-FRIO PELOS JOGADORES"], ["Bater o pé", { v: -2, d: 1 }, "O técnico manteve o roupeiro, e o elenco passou a desconfiar de azar.", "TÉCNICO DO {t} MANTÉM ROUPEIRO E DESAFIA SUPERSTIÇÃO"]],
    ["O vestiário se divide em panelinhas: veteranos de um lado e garotos do outro.", ["Reunir todos e cobrar união", { v: 4, d: 1 }, "A conversa dura aproximou o grupo e baixou a temperatura.", "TÉCNICO DO {t} REÚNE ELENCO E COBRA UNIÃO"], ["Dar força aos veteranos", { v: -3, d: 2, m: -1 }, "Os veteranos gostaram, mas os garotos se sentiram deixados de lado.", "TÉCNICO DO {t} DÁ FORÇA A VETERANOS E GAROTOS SE SENTEM DE FORA"]],
    // ----- comissão técnica -----
    ["O preparador físico pede dois períodos de treino por dia.", ["Liberar", { e: -8, v: -1, d: 2 }, "O elenco treinou pesado e ficou cansado, mas a diretoria gostou da dedicação.", "{t} AUMENTA CARGA DE TREINOS COM DOIS PERÍODOS POR DIA"], ["Manter a rotina", { v: 2 }, "O elenco gostou da rotina leve, e o preparador ficou contrariado.", "TÉCNICO DO {t} MANTÉM ROTINA E O PREPARADOR FÍSICO REAGE"]],
    ["O massagista avisa que os jogadores estão exaustos.", ["Dar dois dias de folga", { e: 12, d: -1, t: -1 }, "O descanso fez bem ao elenco, e a diretoria estranhou a folga.", "ELENCO DO {t} GANHA DOIS DIAS DE FOLGA PARA RECUPERAR O FÔLEGO"], ["Seguir o calendário", { e: -4, d: 2 }, "O elenco treinou cansado, mas a diretoria elogiou o profissionalismo.", "TÉCNICO DO {t} SEGUE O CALENDÁRIO E ELENCO TREINA CANSADO"]],
    // ----- jogadores -----
    ["Um garoto da base pede uma chance entre os titulares.", ["Dar uma chance", { v: 3, t: 1, m: 2 }, "A aposta animou o garoto e mostrou ao elenco que há espaço para quem se esforça.", "GAROTO DA BASE DO {t} GANHA CHANCE ENTRE OS TITULARES"], ["Segurar o garoto", { v: -2 }, "O garoto ficou frustrado, e o elenco comentou a falta de oportunidade.", "TÉCNICO DO {t} SEGURA GAROTO DA BASE E RECEBE CRÍTICAS"]],
    ["O goleiro reclama das falhas da defesa na imprensa.", ["Dar razão ao goleiro", { v: -3, d: 1 }, "A defesa se ofendeu com a crítica pública do técnico.", "TÉCNICO DO {t} DÁ RAZÃO A GOLEIRO E A DEFESA SE OFENDE"], ["Defender a defesa", { v: 2, d: -1 }, "A defesa gostou, e o goleiro ficou calado, mas ressentido.", "TÉCNICO DO {t} DEFENDE A ZAGA E SILENCIA O GOLEIRO"]],
    ["Um veterano anuncia que vai se aposentar no fim do ano.", ["Fazer uma homenagem", { t: 5, v: 3, c: -.3 }, "A homenagem emocionou o estádio e uniu o elenco em torno do veterano.", "{t} HOMENAGEIA VETERANO QUE ANUNCIOU APOSENTADORIA"], ["Pedir que jogue sem alarde", { v: -1, d: 1 }, "O veterano concordou, mas a torcida queria uma despedida à altura.", "VETERANO DO {t} CONFIRMA APOSENTADORIA SEM FESTA"]],
    ["O lateral pede dispensa para casar na véspera de um jogo.", ["Liberar o casamento", { v: 4, d: -2 }, "O lateral voltou feliz, e a diretoria reclamou da liberação.", "LATERAL DO {t} CASA NA VÉSPERA DO JOGO COM O OK DO TÉCNICO"], ["Negar", { v: -4, d: 2 }, "O lateral ficou furioso, e a diretoria elogiou o rigor.", "TÉCNICO DO {t} NEGA FOLGA PARA CASAMENTO DE LATERAL"]],
    ["Um ponta é cobiçado por um clube do exterior.", ["Abrir negociação", { c: 2, t: -4, sm: -10 }, "O dinheiro seduziu a diretoria, mas a torcida e o jogador ficaram abalados.", "{t} ABRE NEGOCIAÇÃO COM EXTERIOR E TORCIDA SE ASSUSTA"], ["Segurar o jogador", { t: 2, sm: 5, d: -2 }, "O jogador gostou de ser valorizado, e a diretoria perdeu uma boa oferta.", "{t} SEGURA PONTA COBIÇADO E REJEITA PROPOSTA DO EXTERIOR"]],
    // ----- imprensa e saúde -----
    ["A rádio GS Bebel convida o técnico para um programa ao vivo.", ["Aceitar a entrevista", { t: 4, d: -1 }, "A entrevista rendeu simpatia, e a diretoria estranhou o tempo de antena.", "TÉCNICO DO {t} DÁ ENTREVISTA À RÁDIO GS BEBEL E CONQUISTA SIMPATIA"], ["Recusar", { t: -2, d: 1 }, "A rádio reclamou da recusa, e a diretoria gostou da discrição.", "TÉCNICO DO {t} RECUSA CONVITE DA RÁDIO E PREFERE O SILÊNCIO"]],
    ["Um jornalista descobre um treino secreto e publica a escalação provável.", ["Reclamar do vazamento", { t: 2, d: -2, v: -1 }, "A reclamação pegou mal na imprensa, mas a torcida ficou do lado do técnico.", "TÉCNICO DO {t} RECLAMA DE VAZAMENTO E BRIGA COM JORNALISTA"], ["Dizer que é blefe", { d: 1, v: 1 }, "O blefe deixou o adversário em dúvida, e o elenco achou esperteza.", "TÉCNICO DO {t} DIZ QUE ESCALAÇÃO VAZADA É BLEFE"]],
    ["O médico alerta que o craque está jogando com dor.", ["Poupar o craque", { sm: 3, v: 1, d: -2 }, "O craque descansou, e a diretoria reclamou de perder o astro no jogo.", "TÉCNICO DO {t} POUPA CRAQUE E ADMITE CUIDADO COM A SAÚDE"], ["Mandar o craque a campo", { sm: -8, v: -2, t: 1 }, "O craque jogou no sacrifício, e o médico ficou irritado com o técnico.", "TÉCNICO DO {t} MANDA CRAQUE A CAMPO COM DOR E O MÉDICO PROTESTA"]],
    ["Uma gripe forte atinge o elenco inteiro.", ["Dar folga", { e: 10, d: -2 }, "O elenco se recuperou, e a diretoria reclamou da perda de treinos.", "GRIPE ATINGE ELENCO DO {t} E TÉCNICO DÁ FOLGA"], ["Treinar normalmente", { e: -6, v: -2 }, "O elenco treinou doente e o clima azedou.", "{t} TREINA COM ELENCO GRIPADO E O CLIMA AZEDA"]],
    ["O treinador da base descobre um talento no interior.", ["Trazer o garoto", { y: 1, c: -.3 }, "O garoto chegou com a mala nas costas e promete dar trabalho.", "{t} TRAZ PROMESSA DO INTERIOR PARA A BASE"], ["Deixar o garoto crescer lá", { d: 1 }, "A decisão foi prudente, mas outro clube pode levar o garoto.", "PROMESSA DO INTERIOR FICA NA CIDADE E {t} ACOMPANHA DE LONGE"]],
    // ----- rivais (o {c} é o técnico rival) -----
    ["O {c}, técnico do {r}, diz que o {t} só ganha com a ajuda da arbitragem.", ["Rebater com ironia", { t: 6, d: -5, rv: 1 }, "A ironia rendeu manchete e o {c} prometeu responder em campo.", "{t} E {r} TROCAM FARPAS: TÉCNICO RESPONDE ACUSAÇÃO COM IRONIA"], ["Pedir respeito pelo jogo", { d: 4, t: -2 }, "A diretoria elogiou a classe, e a torcida achou a resposta branda.", "TÉCNICO DO {t} PEDE RESPEITO PELO JOGO E É ELOGIADO PELA DIRETORIA"], "riv"],
    ["O {c}, técnico do {r}, desafia o seu time para um amistoso beneficente: \"para ver quem manda\".", ["Aceitar o desafio", { t: 5, c: .6, e: -6, rv: 1 }, "O amistoso lotou o estádio, e o {c} jurou que a rivalidade vai continuar valendo.", "{t} E {r} MARCAM AMISTOSO BENEFICENTE E A RIVALIDADE ESQUENTA"], ["Recusar", { t: -2, d: 1 }, "O {c} debochou da recusa, mas a diretoria preferiu poupar o elenco.", "TÉCNICO DO {t} RECUSA DESAFIO DO {c} E É ALVO DE DEBOCHE"], "riv"],
    ["O {c}, técnico do {r}, elogia o seu trabalho e fala em respeito mútuo.", ["Retribuir o elogio", { d: 3, v: 2, t: 1 }, "A troca de gentilezas agradou à diretoria e baixou a temperatura da rivalidade.", "TÉCNICOS DE {t} E {r} TROCAM ELOGIOS E ABAIXAM O TOM"], ["Dizer que é jogo de cena", { t: 3, d: -3 }, "A torcida gostou do ceticismo, e a diretoria achou o gesto deselegante.", "TÉCNICO DO {t} DIZ QUE ELOGIO DO {c} É JOGO DE CENA"], "rive"],
    ["O {r} contrata um ex-jogador seu e o apresenta com festa na imprensa.", ["Desejar sorte", { d: 3, v: 1 }, "O gesto elegante agradou aos cartolas, e o ex-jogador agradeceu pela mensagem.", "TÉCNICO DO {t} DESEJA SORTE A EX-JOGADOR CONTRATADO PELO {r}"], ["Criticar a saída", { t: 3, d: -3, v: -1 }, "A crítica animou a torcida, mas azedou o vestiário e a diretoria.", "TÉCNICO DO {t} CRITICA SAÍDA DE EX-JOGADOR PARA O {r}"], "rive"],
    // ----- personalidades: líder, pé-quente, midiático, indisciplinado -----
    ["{p}, o capitão, pede uma reunião para falar da disciplina do grupo.", ["Dar voz ao capitão", { v: 6, d: 1 }, "A reunião fortaleceu a liderança do capitão e deixou o elenco mais unido.", "CAPITÃO {p} LIDERA REUNIÃO E O ELENCO DO {t} SE UNE"], ["Dizer que quem manda é o técnico", { v: -3, d: 2 }, "O capitão engoliu seco, e o vestiário sentiu a distância.", "TÉCNICO DO {t} DIZ QUE QUEM MANDA É ELE E CALA O CAPITÃO {p}"], "lid"],
    ["{p} jura que só marca gol se usar sempre a mesma chuteira.", ["Respeitar a mania", { v: 3, m: 3, d: -1 }, "O jogador ficou mais confiante, e o roupeiro virou guardião da chuteira.", "{p} PROMETE GOLS COM A CHUTEIRA DA SORTE E O {t} RESPEITA A MANIA"], ["Cortar a superstição", { v: -2, d: 1 }, "O jogador reclamou, e os companheiros acharam melhor não discutir.", "TÉCNICO DO {t} CORTA A SUPERSTIÇÃO DE {p} E CAUSA MAL-ESTAR"], "pq"],
    ["{p} é convidado para posar numa revista de moda.", ["Liberar", { t: 4, c: .8, v: -2 }, "A revista rendeu dinheiro e simpatia, e o resto do elenco ficou com ciúme.", "{p} POSA PARA REVISTA DE MODA E O {t} FATURA COM A IMAGEM"], ["Negar", { v: 1, t: -3 }, "O elenco concordou com a recusa, mas os fãs queriam ver o ídolo na revista.", "TÉCNICO DO {t} PROÍBE {p} DE POSAR PARA REVISTA"], "mid"],
    ["{p} é flagrado dirigindo em alta velocidade.", ["Multar e advertir", { d: 3, v: -2 }, "A multa agradou à diretoria, mas o jogador ficou revoltado com o tom.", "{p} É MULTADO PELO {t} APÓS SER FLAGRADO EM ALTA VELOCIDADE"], ["Abafar o caso", { d: -4, v: 2 }, "O caso foi abafado, mas um jornalista descobriu e a diretoria se irritou.", "TÉCNICO DO {t} ABAFA CASO DE {p} E A DIRETORIA REAGE"], "ind"]
];
// ESCÂNDALOS NO JORNAL: [manchete, subtítulo]. Todos fictícios. A diretoria perde SCD pontos (quase tudo!).
const SC = [
    ["TÉCNICO É FLAGRADO EM FESTA NA MADRUGADA APÓS DERROTA", "Fotos circulam pela cidade e o presidente exige explicações."],
    ["BICHO SUMIU? DIRETORIA ABRE SINDICÂNCIA CONTRA O TÉCNICO", "Cartolas dizem que o dinheiro do elenco não bate com as contas."],
    ["TÉCNICO XINGA O ÁRBITRO NO TÚNEL E É FILMADO", "As imagens passaram no jornal da noite e a federação promete punição."],
    ["REUNIÃO SECRETA COM RIVAL VAZA NA IMPRENSA", "O técnico teria negociado com a concorrência pelas costas do clube."],
    ["ESCALAÇÃO VENDIDA? DENÚNCIA ABALA O CLUBE", "Um ex-diretor diz que o técnico escala quem paga mais. Tudo sem provas."],
    ["TÉCNICO BRIGA COM TORCEDOR NA SAÍDA DO ESTÁDIO", "Vídeo tremido mostra o professor aos gritos. A diretoria está furiosa."]
];
const SCD = 50;                                                                 // quanto o escândalo derruba a diretoria (de 0 a 100)
// ===== CONQUISTAS (ficam salvas no navegador, valem para todas as carreiras) =====
const ACH = [
    ["t1", "🏆 Primeira taça", "Seja campeão pela primeira vez."], ["t3", "🏆 Tricampeão", "Conquiste 3 títulos em uma carreira."], ["t5", "👑 Papa-títulos", "Conquiste 5 títulos em uma carreira."],
    ["peq", "🐜 Davi contra Golias", "Seja campeão com um clube de poder abaixo de 70."], ["sob", "🆙 Elevador", "Conquiste um acesso à Série A."], ["b", "🥇 Rei da Série B", "Seja campeão da Série B."],
    ["p99", "💎 Potência", "Leve o poder do clube a 99."], ["joia", "💠 Joia lapidada", "Tenha um jogador criado na sua base com força 85 ou mais."], ["prom", "🔭 Olheiro de ouro", "Tenha uma promessa real (Romário, Ronaldo...) no elenco."],
    ["gole", "⚽ Goleada", "Vença uma partida por 5 gols de diferença."], ["vira", "🔥 Virada histórica", "Vença depois de estar perdendo por 2 gols ou mais."], ["pen", "🎯 Frio nos pênaltis", "Vença uma decisão por pênaltis."],
    ["esc", "📰 Sobrevivente", "Sobreviva a um escândalo e termine a temporada no cargo."], ["est5", "🏟️ Casa cheia", "Leve o estádio ao nível máximo."], ["int", "🌍 Rei do Mundo", "Seja campeão da Copa Intercontinental contra o campeão europeu."], ["lib", "🌎 Libertador", "Seja campeão da Libertadores."], ["cdb", "🥊 Rei da Copa", "Seja campeão da Copa do Brasil."],
    ["des1", "🎯 Desafiante", "Cumpra um desafio."], ["des3", "🧗 Mestre dos desafios", "Cumpra 3 desafios."], ["fim", "📜 Era de ouro", "Chegue ao último ano do jogo."],
    ["wc1", "🌍 Celeiro de craques", "Tenha 3 jogadores do seu clube convocados na mesma Copa do Mundo."], ["wc2", "🌎 Campeão do mundo", "Veja o Brasil ser campeão do mundo com um jogador seu."]
];
// ===== DESAFIOS: começam num clube e numa época específicos, com meta e prazo =====
// tipo: acesso (subir da Série B) | naocair (não ser rebaixado até o prazo) | top (terminar entre os "top" primeiros em "qtd" temporadas) | titulo (ser campeão "qtd" vezes)
const CH = [
    { id: "fig", n: "Tire o Figueirense da Série B", d: "Comece na Série B em 1980 e conquiste o acesso em até 8 temporadas. Invista em obras e contratações!", mode: "nac", dec: 1980, club: "Figueirense", div: "B", tipo: "acesso", prazo: 8 },
    { id: "ame", n: "America de volta à elite", d: "Comece na Série B em 1970 e suba para a Série A em até 6 temporadas.", mode: "nac", dec: 1970, club: "America", div: "B", tipo: "acesso", prazo: 6 },
    { id: "por", n: "Não deixe a Portuguesa cair", d: "Comece na Série A em 1980 e passe 4 temporadas sem ser rebaixado.", mode: "nac", dec: 1980, club: "Portuguesa", div: "A", tipo: "naocair", prazo: 4 },
    { id: "gua", n: "Guarani entre os 10 primeiros", d: "Termine entre os 10 primeiros do Brasileirão em 3 de 4 temporadas.", mode: "nac", dec: 1980, club: "Guarani", div: "A", tipo: "top", top: 10, qtd: 3, prazo: 4 },
    { id: "gre", n: "Grêmio na Libertadores", d: "Termine entre os 4 primeiros em 2 de 5 temporadas e dispute a Libertadores.", mode: "nac", dec: 1970, club: "Grêmio", div: "A", tipo: "top", top: 4, qtd: 2, prazo: 5 },
    { id: "cor", n: "Corinthians: quebre o jejum", d: "Seja campeão brasileiro em até 8 temporadas, começando em 1960.", mode: "nac", dec: 1960, club: "Corinthians", div: "A", tipo: "titulo", qtd: 1, prazo: 8 },
    { id: "ola", n: "Olaria campeão carioca", d: "Comece em 1950 com um time pequeno e seja campeão carioca em até 8 temporadas.", mode: "est", dec: 1950, club: "Olaria", div: "A", tipo: "titulo", qtd: 1, prazo: 8 },
    { id: "ban", n: "Bangu bicampeão", d: "Seja bicampeão carioca em até 10 temporadas, começando em 1980.", mode: "est", dec: 1980, club: "Bangu", div: "A", tipo: "titulo", qtd: 2, prazo: 10 }
];


/* ===== 7. ECONOMIA (estádio e instalações) =================================== */
const CAPS = [15000, 25000, 40000, 60000, 90000];                               // capacidade do estádio por nível
const CAPM = [.85, 1, 1.2, 1.45, 1.75];                                         // multiplicador da bilheteria por nível
const UPC = [4e6, 9e6, 18e6, 35e6];                                             // custo de subir de nível (x inflação)
// INSTALAÇÕES: [chave, nome, descrição, efeito de cada nível]
const FAC = [
    ["est", "Estádio", "Mais lugares, mais bilheteria.", i => CAPS[i].toLocaleString("pt-BR") + " lugares"],
    ["cat", "Categorias de base", "Garotos melhores chegam ao elenco todo ano.", i => ["1 garoto por ano", "1 garoto por ano, melhor", "2 garotos por ano", "2 garotos e chance de joia", "3 garotos e boa chance de joia"][i]],
    ["ct", "Centro de treinamento", "Jogadores evoluem mais e recuperam mais energia.", i => "evolução +" + i * 10 + "% e energia +" + i * 3],
    ["med", "Departamento médico", "Menos lesões e recuperação mais rápida.", i => ["lesões normais", "-2,5% de chance de lesão", "-5% de lesão e cura mais rápida", "-7,5% de lesão e cura mais rápida", "-10% de lesão e cura mais rápida"][i]]
];


/* ===== 8. NARRAÇÃO DA RÁDIO ================================================== */
const BD = ["Aqui é a GS Bebel, a rádio que vibra com você!", "GS Bebel, onde o futebol não para!", "Você está com a GS Bebel, a voz do esporte!"];
// Frases de narração por tipo de lance: g gol, d defesa, t trave, o chute pra fora. {a}=atacante {gk}=goleiro {df}=zagueiro {tn}=time
const NP = {
    g: ["GOOOL! GOLAÇO AÇO AÇO {a} manda pra rede! É do {tn}!", "Pancada de {a}! O goleiro {gk} só olhou! Vai ter pesadelos!", "É gol, é gol, é gol! {a} não perdoa!", "Que beleza de lance! {a} estufa a rede!", "Balançou o véu da noiva! Gol de {a}, meus amigos!", "{a} passa por {df} e bate firme! Gooool do {tn}!", "Entrou! Lá ele, {a} faz a torcida explodir!", "Que golaço, minha gente! {a} coloca onde {gk} não alcança!"],
    d: ["{a} chuta forte... {gk} Como um gato! Que defesa!", "Pancada de {a}! {gk} se estica todo e salva!", "Defesaça de {gk}! Tirou lá da gaveta!", "Bomba de {a}... mas lá está {gk}, o paredão!", "{a} cabeceia, {gk} voa e desvia pra escanteio!", "{gk} encaixa firme, sem susto!"],
    t: ["Na trave! {a} quase abre o placar, a bola beija o poste!", "Trave! O coração do {tn} parou por um instante!", "Bate {a}... poste! Que azar, minha gente!", "A bola explode no travessão! Sorte de {gk}! Que parece ter se borrado"],
    o: ["{a} finaliza... pra fora, tirando tinta do travessão.", "Chutou mal {a}! A bola vai pra arquibancada. Precisar calibrar a chuteira", "{a} pegou de primeira... foi longe, muito longe! Parece até a Gessica chutando, que desastre.", "A bola sobe demais! {a} desperdiça a chance."]
};
const PRE = ["{a} recebe e parte pra cima da zaga...", "Bola rolando no ataque do {tn}... {a} invade a área!", "Cruzamento na área! {a} está no lugar certo...", "{a} ajeita o corpo e prepara o chute!", "Olha o perigo! {a} arranca pela ponta!", "Lançamento longo... {a} domina na entrada da área!"];


/* ===== 9. COLETIVA DE IMPRENSA, 10. COPA DO MUNDO ============================ */
// ============ COLETIVA DE IMPRENSA ============
// Repórteres que aparecem na sala de imprensa (um é sorteado a cada coletiva).
const REP = ["Taylor A mais mais, do Jornal Esporte Carioca", "Dona Nice, da Rádio GS Bebel", "Seu Roberval, do Diário da Bola", "Tino, da TV Pioneira", "Alex, do Jornal que Alex?"];
// RESPOSTAS: id -> [texto do botão, [efeito na torcida, diretoria, vestiário], manchete].
// Nos textos: {o} = adversário | {t} = seu clube | {p} = jogador citado. Cada pergunta (PQ) escolhe as respostas que combinam com ela.
const RP = {
    assume: ["Assumir a responsabilidade", [-3, 6, 2], "Técnico assume a culpa e conquista a diretoria"],
    paciencia: ["Pedir paciência à torcida", [-4, 3, 2], "Técnico pede calma e a arquibancada responde com vaias"],
    adversario: ["Elogiar o adversário", [-5, 3, 4], "Técnico respeita o {o} e agrada os cartolas"],
    arbitro: ["Culpar o árbitro", [8, -7, 4], "Técnico xinga o apito e a diretoria fecha a cara"],
    reforcos: ["Cobrar reforços", [3, -8, 3], "Técnico cobra reforços e irrita a diretoria"],
    reacao: ["Prometer reação no próximo jogo", [3, 2, -1], "Técnico promete reação e a torcida dá um voto de confiança"],
    sorte: ["Dizer que faltou sorte", [-2, -3, 1], "Técnico culpa a má sorte e a imprensa debocha"],
    goleiro: ["Elogiar o goleiro do {o}", [0, 2, 3], "Técnico reconhece a noite inspirada do goleiro do {o}"],
    chance: ["Dizer que o time criou chances e o gol vem", [2, 1, 3], "Técnico confia no ataque e o elenco agradece"],
    mando: ["Reconhecer a força do {o} jogando em casa", [-1, 3, 1], "Técnico reconhece o caldeirão do {o}"],
    campo: ["Reclamar do gramado e da viagem", [3, -3, 2], "Técnico reclama das condições e o {o} responde"],
    foco: ["Pedir foco no próximo jogo", [1, 3, 2], "Técnico pede foco e vira a página"],
    elogio_elenco: ["Elogiar o elenco", [3, 0, 6], "Técnico blinda o elenco e o vestiário agradece"],
    silencio: ["Nada a dizer", [0, -5, -3], "Técnico fica em silêncio e provoca a diretoria"],
    defende: ["Defender {p}", [0, -2, 7], "Técnico defende {p} com unhas e dentes"],
    critica: ["Criticar a atitude de {p}", [-1, 4, -6], "Técnico detona {p} e o vestiário racha"],
    disciplina: ["Cobrar disciplina do grupo", [0, 4, -2], "Técnico exige disciplina em campo"],
    rodizio: ["Admitir que vai poupar jogadores", [-1, 3, 3], "Técnico admite o rodízio para evitar lesões"],
    calendario: ["Reclamar do calendário", [4, -3, 2], "Técnico reclama do calendário e a federação fecha a cara"],
    fisico: ["Garantir que o físico está em dia", [1, 2, -2], "Técnico garante que o físico não é problema"],
    apoio: ["Dizer que tem total apoio da diretoria", [1, 3, 1], "Técnico diz que tem apoio total e os cartolas ouvem"],
    cobra_dir: ["Cobrar a diretoria publicamente", [4, -9, 2], "Técnico cobra a diretoria em público e o clima azeda"],
    tempo: ["Pedir tempo para trabalhar", [-3, 2, 2], "Técnico pede tempo e a torcida se divide"],
    revanche: ["Prometer revanche", [6, 1, 0], "Técnico promete revanche e a torcida já conta os dias"],
    humildade: ["Pedir humildade e pés no chão", [-1, 4, 3], "Técnico pede os pés no chão e agrada a diretoria"],
    dedica: ["Dedicar o resultado à torcida", [7, 1, 1], "Técnico dedica o resultado à torcida e a arquibancada vai à loucura"],
    prom_titulo: ["Prometer o título", [8, 3, -6], "Técnico promete título e a pressão aumenta, será que consegue?"],
    provoca: ["Provocar o {o}", [9, -4, -5], "Técnico provoca o {o}: Eu sou o melhor, sou pago para isso"],
    respeita: ["Respeitar o {o} e seguir o trabalho", [1, 4, 2], "Técnico respeita o rival e agrada os cartolas"],
    coletivo: ["Elogiar o coletivo", [2, 2, 5], "Técnico diz que o time é mais importante que qualquer craque"],
    craque: ["Elogiar {p}", [3, 0, 3], "Técnico enche {p} de elogios e o craque sorri"],
    protege: ["Pedir que protejam {p} da imprensa", [1, 1, 4], "Técnico blinda {p} e pede respeito"],
    sorteio: ["Dizer que pênalti é loteria", [-1, 0, 2], "Técnico diz que pênalti é loteria e a torcida concorda"],
    treino_pen: ["Revelar que treinaram muito as cobranças", [2, 3, 3], "Técnico revela os treinos de pênalti e ganha pontos"],
    virada_vest: ["Revelar o que disse no vestiário", [3, 2, 3], "Técnico revela a conversa do vestiário que mudou o jogo"],
    carater: ["Elogiar o caráter do grupo", [3, 1, 6], "Técnico elogia o caráter do grupo na virada"],
    acredita: ["Dizer que dá para virar na volta", [3, 2, 2], "Técnico acredita na virada e a torcida embarca"],
    sofrido: ["Dizer que sofrer faz parte do futebol", [1, 1, 2], "Técnico diz que a vitória sofrida vale tanto quanto"],
    planejamento: ["Reconhecer erros de planejamento", [-2, 5, 0], "Técnico reconhece falhas e a diretoria respeita a franqueza"],
    orgulho: ["Dizer que sai de cabeça erguida", [2, 1, 4], "Técnico sai de cabeça erguida e o elenco aplaude"],
    desculpas: ["Pedir desculpas à torcida", [4, 3, 1], "Técnico pede desculpas à torcida e é aplaudido"],
    naovenda: ["Garantir que o craque fica", [4, 2, 2], "Técnico garante: o craque não sai"],
    mercado: ["Dizer que o mercado é com a diretoria", [-1, 3, -2], "Técnico joga a bola para a diretoria no caso do craque"],
    rebaixa_calma: ["Dizer que o time não vai cair", [2, 3, 1], "Técnico garante que o time não cai"],
    um_jogo: ["Dizer que é um jogo de cada vez", [1, 4, 2], "Técnico diz que é um jogo de cada vez e agrada os cartolas"],
    confio: ["Dizer que confia nos titulares", [1, 1, 3], "Técnico confia nos titulares e o banco fica de cara fechada"],
    mexe: ["Admitir que demorou a mexer no time", [-1, 4, 1], "Técnico admite que demorou a mexer no time"],
    apoio_torcida: ["Pedir o apoio da torcida", [4, 0, 1], "Técnico pede apoio e a arquibancada responde"]
};
// PERGUNTAS: cenário -> { q: [textos possíveis], a: [respostas (ids de RP) que combinam com a pergunta] }.
// Nos textos: {t} seu clube | {o} adversário | {p} jogador | {s} placar (seu time primeiro) | {n} gols | {c} competição.
// O código escolhe o cenário certo (derrota em casa, goleada, clássico, expulsão, pênaltis...) e mostra 3 respostas dessa lista.
const PQ = {
    final_w: { q: ["Campeão! O que significa essa conquista para o senhor?", "O {t} é campeão! Qual foi o segredo?"], a: ["elogio_elenco", "dedica", "humildade", "coletivo"] },
    final_l: { q: ["Vice-campeão. Como o senhor explica a derrota na final?", "Perder a final dói demais. O que faltou?"], a: ["assume", "orgulho", "adversario", "arbitro"] },
    semi_w: { q: ["Está na final! O {t} vai até o fim?", "Classificado para a decisão! Qual o recado para o adversário?"], a: ["humildade", "elogio_elenco", "dedica", "prom_titulo"] },
    semi_l: { q: ["Eliminado na semifinal. Foi um erro de planejamento?", "A semifinal escapou. O que o senhor diz à torcida?"], a: ["assume", "planejamento", "arbitro", "adversario"] },
    pens_w: { q: ["Vitória nos pênaltis! Foi sorte ou treino?", "Nos pênaltis o {t} sobreviveu! Como foi viver esse sufoco?"], a: ["treino_pen", "elogio_elenco", "humildade", "sorteio"] },
    pens_l: { q: ["Perder nos pênaltis é cruel. O time treinou as cobranças?", "Eliminado nos pênaltis. O senhor se arrepende de alguma escolha?"], a: ["sorteio", "assume", "elogio_elenco", "orgulho", "silencio"] },
    cup_adv: { q: ["Classificado na {c}! Até onde o time pode ir?", "Passou de fase na {c}. O {t} sonha com o título?"], a: ["humildade", "elogio_elenco", "dedica", "prom_titulo"] },
    cup_out: { q: ["Eliminado da {c}. O que deu errado?", "Adeus à {c}. O calendário pesou?"], a: ["assume", "planejamento", "calendario", "adversario"] },
    cup_l1_w: { q: ["Vitória na ida da {c}. Dá para relaxar na volta?", "Saiu na frente na {c}. O que o senhor espera da volta?"], a: ["humildade", "elogio_elenco", "foco", "coletivo"] },
    cup_l1_l: { q: ["Perdeu a ida da {c}. A classificação ficou complicada?", "Derrota na ida da {c}. Dá para virar?"], a: ["acredita", "assume", "arbitro", "foco"] },
    cup_l1_d: { q: ["Empate na ida da {c}. O que o senhor espera da volta?", "Tudo aberto na {c}. Como o time se prepara para a volta?"], a: ["foco", "acredita", "mando", "humildade"] },
    red: { q: ["A expulsão de {p} mudou o jogo? O que o senhor tem a dizer?", "Com um a menos por causa de {p}, ficou difícil. De quem foi a culpa?"], a: ["defende", "critica", "arbitro", "disciplina"] },
    goleada_l: { q: ["Uma goleada: {s}. O senhor ainda tem condições de seguir no cargo?", "Tomar {n} gols em casa ou fora é demais, professor. Como explicar?"], a: ["assume", "desculpas", "reacao", "reforcos"] },
    goleada_w: { q: ["Goleada! {s} sobre o {o}. É o melhor time do campeonato?", "O {t} fez {n} gols! Já dá para sonhar alto?"], a: ["humildade", "coletivo", "prom_titulo", "provoca"] },
    virada: { q: ["Que virada! O que o senhor disse no vestiário?", "Estava perdendo e virou! De onde veio essa força?"], a: ["virada_vest", "carater", "elogio_elenco", "humildade"] },
    classic_w: { q: ["Venceu o clássico contra o {o}! Algum recado para o rival?", "Clássico ganho! A torcida merece essa alegria?"], a: ["respeita", "provoca", "dedica", "humildade"] },
    classic_l: { q: ["Perder o clássico para o {o} dói mais. Como a torcida deve encarar?", "Derrota no clássico. A rivalidade pesou?"], a: ["revanche", "adversario", "paciencia", "assume"] },
    classic_d: { q: ["Empate no clássico com o {o}. Ficou a sensação de que dava para ganhar?", "Ninguém venceu o clássico. O senhor ficou satisfeito?"], a: ["chance", "respeita", "revanche", "arbitro"] },
    star2: { q: ["{p} marcou {n} gols hoje. É o melhor jogador do campeonato?", "{p} decidiu de novo! Dá para segurar esse craque?"], a: ["craque", "coletivo", "protege", "humildade"] },
    pontaria_l: { q: ["O time criou chances, mas perdeu. Falta um centroavante?", "Tanta finalização e nada de gol. O que está faltando?"], a: ["goleiro", "reforcos", "chance", "sorte"] },
    pontaria_d: { q: ["O time finalizou muito e só empatou. Faltou pontaria?", "Foram muitas chances e um ponto só. O que o senhor achou?"], a: ["goleiro", "chance", "sorte", "foco"] },
    cansaco: { q: ["O elenco parecia cansado. O calendário está pesado?", "Faltou fôlego no fim. O senhor errou na escalação?"], a: ["rodizio", "calendario", "fisico", "elogio_elenco"] },
    loss_home: { q: ["Perder em casa para o {o}, professor... A torcida está revoltada. Como o senhor explica?", "Derrota em casa diante da torcida, {s}. O senhor tem desculpa?"], a: ["assume", "paciencia", "adversario", "arbitro", "reacao", "reforcos"] },
    loss_away: { q: ["Perder fora de casa contra o {o} é ruim, mas acontece. O que faltou?", "Derrota fora de casa por {s}. O time sentiu o peso da viagem?"], a: ["mando", "campo", "assume", "arbitro", "foco", "reforcos"] },
    draw_home: { q: ["Empate em casa com o {o}: dois pontos perdidos ou um ponto ganho?", "Só um ponto em casa contra o {o}. A torcida esperava mais, não?"], a: ["foco", "respeita", "arbitro", "chance"] },
    draw_away: { q: ["Um ponto fora de casa contra o {o}. Está satisfeito?", "Empate na casa do {o}. Foi um bom resultado?"], a: ["respeita", "foco", "chance", "humildade"] },
    draw_0: { q: ["Zero a zero com o {o}. O jogo foi truncado?", "Ninguém balançou a rede hoje. O que faltou?"], a: ["chance", "goleiro", "foco", "respeita"] },
    win_home: { q: ["Grande vitória diante da torcida! O que mudou hoje?", "Vitória em casa por {s}. O elenco merece um prêmio, professor?"], a: ["elogio_elenco", "dedica", "humildade", "prom_titulo"] },
    win_away: { q: ["Vitória fora de casa contra o {o}, que não é fácil. O time amadureceu?", "Ganhou na casa do {o}! Qual foi o segredo?"], a: ["elogio_elenco", "humildade", "coletivo", "respeita"] },
    win_narrow: { q: ["Venceu por {s}. O time sofreu mais do que devia?", "Vitória magra. O senhor ficou preocupado no fim?"], a: ["sofrido", "humildade", "elogio_elenco", "foco"] },
    seq_ruim: { q: ["O time está há três jogos sem vencer e a diretoria já fala em mudança. O senhor está seguro no cargo?", "A fase é ruim, professor. O senhor ainda tem o apoio do grupo?"], a: ["apoio", "tempo", "cobra_dir", "assume"] },
    seq_boa: { q: ["O time vem numa boa sequência. Já dá para sonhar alto?", "Três vitórias seguidas! O senhor está feliz?"], a: ["humildade", "um_jogo", "prom_titulo", "coletivo"] },
    diretoria: { q: ["Há rumores de que a diretoria procura outro técnico. O que o senhor responde?", "A diretoria está insatisfeita com o seu trabalho. O senhor ouviu?"], a: ["apoio", "tempo", "cobra_dir", "assume"] },
    rebaixa: { q: ["O time flerta com o rebaixamento. Dá para escapar?", "A zona de rebaixamento está perto. O senhor está preocupado?"], a: ["rebaixa_calma", "assume", "reforcos", "foco"] },
    titulo: { q: ["O time está brigando lá em cima. Dá para falar em título?", "A liderança está ao alcance. O senhor sonha com a taça?"], a: ["um_jogo", "humildade", "prom_titulo", "coletivo"] },
    lesao: { q: ["Perdeu {p} por lesão durante o jogo. É grave?", "{p} saiu machucado. Isso muda os planos?"], a: ["foco", "rodizio", "reforcos", "elogio_elenco"] },
    mercado: { q: ["Há sondagens pelo seu craque. Ele fica?", "O mercado está agitado e o seu craque é o alvo. O que o senhor diz?"], a: ["naovenda", "mercado", "cobra_dir", "humildade"] },
    semtroca: { q: ["O senhor não fez nenhuma substituição. Por quê?", "Ninguém saiu do time hoje. O banco não serve, professor?"], a: ["confio", "mexe", "elogio_elenco", "foco"] },
    torcida: { q: ["A torcida anda distante do clube. O que o senhor diz aos torcedores?", "As arquibancadas estão vazias. Falta empolgação?"], a: ["desculpas", "paciencia", "reacao", "apoio_torcida"] },
    proximo: { q: ["Qual é a mensagem para o próximo jogo?", "O que o senhor espera do próximo compromisso?"], a: ["foco", "humildade", "reacao", "coletivo"] }
};

// ============ COPA DO MUNDO ============
// Anos de Copa dentro do jogo e países-sede. A rádio GS Bebel transmite os jogos do Brasil (a seleção usa os melhores jogadores do campeonato!).
const WCY = { 1950: "Brasil", 1954: "Suíça", 1958: "Suécia", 1962: "Chile", 1966: "Inglaterra", 1970: "México", 1974: "Alemanha", 1978: "Argentina", 1982: "Espanha", 1986: "México", 1990: "Itália", 1994: "Estados Unidos", 1998: "França" };
// SELEÇÕES adversárias: [nome, cor, [força em 1950, 1960, 1970, 1980, 1990]]. Em cada Copa, 15 são sorteadas. Acrescente seleções à vontade.
const SEL = [
    ["Argentina", "#7DB7E0", [84, 86, 86, 89, 90]], ["Uruguai", "#4A7FB0", [90, 84, 82, 80, 78]], ["Itália", "#2D5BA8", [86, 88, 88, 91, 90]], ["Alemanha", "#DDDDDD", [88, 89, 91, 90, 91]],
    ["Inglaterra", "#F0F0F0", [84, 87, 86, 84, 84]], ["França", "#1E3A8A", [78, 80, 80, 86, 90]], ["Holanda", "#F28C28", [70, 72, 92, 86, 88]], ["Espanha", "#B31B1B", [80, 80, 80, 84, 86]],
    ["Hungria", "#B03A3A", [94, 86, 78, 74, 70]], ["Suécia", "#F2C500", [84, 82, 80, 76, 78]], ["Tchecoslováquia", "#3A6BA8", [82, 86, 78, 78, 76]], ["Iugoslávia", "#2D5BA8", [82, 86, 84, 84, 84]],
    ["Polônia", "#E0E0E0", [66, 70, 86, 84, 80]], ["Escócia", "#0B3D91", [78, 80, 82, 80, 76]], ["Chile", "#B31B1B", [74, 80, 76, 76, 74]], ["México", "#2E7D32", [68, 70, 76, 76, 78]],
    ["Paraguai", "#9B2D20", [72, 72, 72, 74, 78]], ["Peru", "#EEEEEE", [64, 70, 80, 76, 74]], ["Colômbia", "#F2C500", [60, 68, 70, 76, 86]], ["Bélgica", "#B31B1B", [72, 72, 74, 82, 82]],
    ["Dinamarca", "#C1121F", [66, 66, 70, 84, 82]], ["Áustria", "#C1121F", [84, 74, 70, 72, 72]], ["Suíça", "#B31B1B", [76, 74, 72, 70, 72]]
];
// Frases da transmissão. {y} = ano | {h} = sede
const WCT = {
    abre: ["📻 Boa tarde, amigos do esporte! A GS Bebel está no ar, direto da Copa do Mundo de {y}, na {h}!", "📻 É Copa do Mundo, minha gente! {y}, na {h}, e o Brasil vai entrar em campo!", "📻 Atenção, Brasil inteiro! É Copa de {y}, e quem transmite é a rádio que vibra com você!"],
    prorroga: ["Empatado! O árbitro manda o jogo para a prorrogação!", "Vai ter prorrogação, amigos! Haja coração!"],
    penaltis: ["Ninguém desempata! A vaga vai ser decidida nos pênaltis!", "É nos pênaltis que o destino será decidido!"],
    ganha: ["É do Brasil! A torcida explode no rádio e nas ruas!", "Vitória brasileira! Que festa, meus amigos!"],
    perde: ["Que tristeza, amigos... o Brasil não conseguiu hoje.", "Fim de jogo, e o silêncio toma conta das rádios do país."]
};

// ============ PRELEÇÃO DO AUXILIAR (observação do adversário) ============
// Frases da preleção. {o} = adversário | {p} = craque do adversário. O código escolhe pelo estilo do rival e pelo mando de campo.
const PRL = {
    ofensivo: ["O {o} joga no ataque e {p} é a grande arma. Dá para sufocar, mas cuidado com os contra-ataques.", "O {o} gosta de atacar e deixa espaços atrás. {p} é o perigo: marcação forte nele."],
    defensivo: ["O {o} se fecha e joga no contra-ataque. Paciência e bola pelos lados: {p} é a saída deles.", "O {o} joga fechadinho. Vai ser jogo de paciência, e {p} merece atenção."],
    equilibrado: ["O {o} é um time equilibrado, sem pontos fracos claros. {p} costuma decidir os jogos deles.", "Jogo de detalhes contra o {o}. Quem errar menos vence, e {p} merece atenção."],
    forte: ["O {o} é mais forte no papel. Respeito, concentração e aproveitar as chances que surgirem.", "Vai ser duro: o {o} tem elenco superior. Sem inventar demais."],
    fraco: ["O {o} é mais fraco, mas jogo de favorito pede cuidado. Não dá para relaxar.", "Somos favoritos contra o {o}. Faça o gol cedo e o jogo se resolve."],
    casa: ["Jogamos em casa: a torcida empurra, use isso.", "Em casa o time cresce. Vamos impor o ritmo."],
    fora: ["Fora de casa, o time precisa de cabeça fria e boa marcação.", "Jogo fora de casa: sem pressa e sem se expor no começo."]
};

// ============ GUIA DO TÉCNICO E DICAS ============
// GUIA da primeira carreira: [título, texto]. Aparece no topo da tela inicial, um passo por vez ("Entendi" avança, "Pular guia" encerra).
const TUT = [
    ["Bem-vindo, professor!", "O seu emprego depende de 3 barras: Torcida, Diretoria e Vestiário. Se a Diretoria chegar a zero, você é demitido. Logo abaixo das barras está a meta que a diretoria exige nesta temporada."],
    ["O menu", "Use os botões do menu (embaixo no celular, à esquerda em telas grandes): Início, Caixa, Elenco, Jogos, Clube, Jornal e Mais. Uma bolinha vermelha avisa quando há novidade, como um imprevisto ou a janela de transferências aberta."],
    ["A caixa de entrada", "A Caixa reúne os recados da diretoria, do auxiliar técnico, do departamento médico e do mercado, além dos resultados e das premiações das competições. O número vermelho no menu mostra quantas mensagens você ainda não leu. Toque numa mensagem para ler e usar o botão de ação."],
    ["Treinamento", "Em Clube > Treinamento (ou pelo botão Mudar na tela Início) você escolhe o foco e a intensidade da semana. Em Elenco, abra a ficha de um jogador e escolha o atributo que ele vai treinar. Treino pesado evolui mais, mas cansa e machuca; recuperação descansa o time. O preparador manda relatórios para a Caixa."],
    ["Moral e contratos", "Em Elenco, abra a ficha de um jogador para ver o moral e os motivos dele, conversar (elogiar, cobrar, incentivar ou prometer chances) e negociar o contrato. Jogadores reclamam de falta de chance, pedem para sair ou querem renovar: os recados chegam na Caixa. Em Clube > Contratos você vê todos os vínculos e as multas rescisórias."],
    ["Próximo jogo e tática", "No cartão do próximo jogo você escolhe a tática (Ataque, Equilíbrio ou Retranca) e abre a prancheta. Para jogar a rodada sem assistir, use Simular 5 rodadas ou Simular até o fim."],
    ["A prancheta", "Toque num titular e depois num reserva para trocar. Cuide da energia (barra embaixo de cada jogador), de lesões e da moral (😀😐😠). O botão Melhor time escolhe os 11 mais fortes e descansados. Em Instruções táticas você ajusta pressão, estilo de jogo e marcação: cada estilo ganha de um e perde de outro."],
    ["Durante o jogo", "O jogo acontece em tempo real, com a rádio narrando. O botão Trocas abre o banco a qualquer momento (máximo de 3 trocas), e o auxiliar técnico dá dicas quando alguém se machuca ou se cansa."],
    ["O auxiliar técnico", "O cartão recolhido do auxiliar mostra a preleção do próximo jogo (como o adversário joga e que tática usar), o balanço financeiro e onde vale investir. Abra sempre que tiver dúvida."],
    ["Mercado e contratos", "O mercado só abre nas janelas de transferências (o aviso aparece no Jornal). Contratos acabam no fim da temporada: quem não for renovado sai de graça. Em Clube > Mercado você busca jogadores, negocia o valor com o clube e o salário com o jogador, pede empréstimos e usa os olheiros para conhecer quem joga em outra divisão. Só dá para negociar com a janela aberta."],
    ["Clube e instalações", "Em Clube você vê o caixa, abre o mercado e melhora estádio, base, centro de treinamento e departamento médico. Cada obra custa caro e gera manutenção, mas faz o clube crescer ano a ano."],
    ["Imprevistos e imprensa", "Depois dos jogos há coletivas de imprensa, e durante a temporada acontecem imprevistos. Cada resposta mexe nas barras e vira manchete no Jornal da Semana: pense antes de falar! Tudo o que sai nos jornais (campeonatos, copas e prêmios) fica no Arquivo do jornal, com a animação dos seus títulos."],
    ["Pronto para começar", "Em Mais opções você encontra som, backup do save, troféus e dificuldade. Boa sorte, professor! (Você pode rever este guia em Mais opções.)"]
];
// DICAS soltas: aparecem uma vez, quando a situação acontece pela primeira vez.
const DICAS = {
    janela: "A janela de transferências abriu: é a hora de comprar e vender. Fora da janela o mercado fica fechado.",
    lesao: "Você tem jogadores machucados (🩹). Eles não podem começar o jogo. Um departamento médico melhor reduz lesões e acelera a volta.",
    cansaco: "Os titulares estão cansados. Jogar cansado rende menos: use o banco, faça rodízio ou melhore o centro de treinamento.",
    contrato: "Há jogadores importantes com contrato no último ano. No fim da temporada aparece a tela de renovação, e renovar custa luvas.",
    evento: "Imprevistos pedem uma decisão: cada resposta muda as barras e sai nos jornais. Leia o texto com calma antes de escolher.",
    copa: "Os jogos de copa acontecem antes de certas rodadas e cansam o elenco. Vale fazer rodízio para não pagar o preço no campeonato."
};

// ============ INSTRUÇÕES TÁTICAS ============
// Além da mentalidade (Ataque/Equilíbrio/Retranca), o técnico escolhe pressão, estilo de jogo e marcação. Cada opção: [nome, descrição, { efeitos }].
// atk: ajuste na chance de ATACAR | pg: chance de gol quando ataca | pd: reduz a chance de gol do rival (positivo = defende melhor)
// fat: cansaço extra por jogo | card: chance extra de cartão. Os clubes da IA também usam instruções (veja aiTi no app.js).
const TAC = {
    press: [["Pressão baixa", "Recua e espera o rival", { atk: -1.5, pg: -.004, pd: .006, fat: -3, card: -.04 }], ["Pressão média", "Equilíbrio entre marcar e poupar fôlego", {}], ["Pressão alta", "Sufoca o adversário na saída de bola", { atk: 2, pg: .007, pd: -.006, fat: 5, card: .08 }]],
    estilo: [["Posse de bola", "Toque curto e paciência", { atk: 1.5, pd: -.002 }], ["Equilibrado", "Sem estilo definido", {}], ["Contra-ataque", "Espera e acelera", { atk: -1, pg: .003, pd: .002 }], ["Bola longa", "Ligação direta ao ataque", { pg: .004, pd: -.002 }], ["Pelas pontas", "Alas e cruzamentos", { atk: .5, pg: .004, pd: -.003 }]],
    marc: [["Marcação por zona", "Cada um cuida de um espaço", { pd: .002 }], ["Marcação individual", "Anula craques (88+), mas gasta fôlego e dá cartões", { pd: .002, card: .06, fat: 2 }]]
};
// CONFRONTO DE ESTILOS (pedra-papel-tesoura): TM[meu estilo][estilo do rival] = bônus na minha chance de gol.
// Colunas e linhas: 0 posse, 1 equilibrado, 2 contra-ataque, 3 bola longa, 4 pelas pontas.
const TM = [
    [0, .004, -.012, .008, 0],
    [0, 0, 0, 0, 0],
    [.012, 0, 0, -.004, .004],
    [-.008, 0, .004, 0, -.004],
    [.004, 0, -.004, .004, 0]
];

// ============ TÉCNICOS (rivais com nome e perfil) ============
// Cada clube da IA tem um técnico com nome, apelido e PERFIL. O perfil define como o time joga (instruções táticas), o tom das provocações
// e quanta paciência a diretoria tem com ele. Técnicos podem ser demitidos e contratados por outros clubes durante a carreira.
const TFN = ["Osvaldo", "Aymoré", "Roudinaldo", "Rouzilene", "Valdemar", "Miguel", "Barão", "Jairo", "Ilma", "Jairo", "Joaquim", "Nélson", "Gato a Jato", "Frozen", "Zózimo", "Telmo", "Morgana", "Marcelo", "Fabiana", "Dorival", "Euclides", "Floriano", "Geraldo", "Hélio"];
const TSN = ["Ramos", "Siqueira", "Moura", "Carvalho", "Monteito", "Bastos", "Malheiros", "Cunha", "dos Santos", "Louzada", "Esteves", "Frota", "Gouveia", "Nogueira", "Pacheco", "Albuquerque", "Barreto", "Camargo", "Drummond", "Falcão", "Guedes", "Lacerda", "Menezes", "Teixeira"];
const TAP = ["Gaita", "Pardal", "Professor", "Raposa", "Tigre", "Sargento", "Mágico", "Fumaça", "Gavião", "Coronel", "Dr.", "Seu", "Zorro", "Bigode"];
// PERFIS: ti = instruções táticas padrão [pressão, estilo, marcação] (índices de TAC) | pac = paciência da diretoria (maior = demora mais para ser demitido)
const PERF = {
    provocador: { n: "Provocador", d: "adora uma polêmica na imprensa e joga com muita pressão", ti: [2, 3, 1], pac: 45, tr: ["fis", 1] },
    cavalheiro: { n: "Cavalheiro", d: "elogia os rivais e prefere o toque de bola", ti: [1, 0, 0], pac: 60, tr: ["tec", 1] },
    estrategista: { n: "Estrategista", d: "estuda o adversário e joga no contra-ataque", ti: [1, 2, 0], pac: 70, tr: ["men", 1] },
    retranqueiro: { n: "Retranqueiro", d: "fecha a casa e espera o erro do rival", ti: [0, 2, 0], pac: 55, tr: ["fis", 0] },
    romantico: { n: "Romântico", d: "ataque total, pelas pontas e pouca defesa", ti: [2, 4, 0], pac: 50, tr: ["tec", 2] },
    linha_dura: { n: "Linha-dura", d: "exige disciplina e marca individualmente", ti: [2, 3, 1], pac: 65, tr: ["eq", 2] }
};

// ============ CONVOCAÇÃO DA COPA: NÚCLEO REAL DE CADA ÉPOCA ============
// Craques que o Brasil levou a cada Copa (formato: Nome,Posição,Nota; separados por ponto e vírgula). Se o jogador existir no jogo, é o jogador do jogo;
// se não, entra como jogador real sem clube. O resto dos 22 é convocado por DESEMPENHO (nota e gols na temporada). Ajuste os nomes e notas à vontade.
const WCR = {
    1950: "Barbosa,G,88;Castilho,G,84;Augusto,D,84;Juvenal,D,82;Bigode,D,82;Nilton Santos,D,86;Bauer,M,86;Danilo,M,86;Zizinho,M,94;Jair,A,90;Ademir,A,95;Chico,A,86;Friaça,A,86;Maneca,A,82",
    1954: "Castilho,G,86;Djalma Santos,D,88;Nilton Santos,D,90;Pinheiro,D,84;Brandãozinho,D,82;Didi,M,93;Rodrigues,M,80;Julinho,A,90;Baltazar,A,86;Humberto,A,82;Maurinho,A,82;Pinga,A,86;Índio,A,80",
    1958: "Gilmar,G,92;Djalma Santos,D,91;Bellini,D,90;Orlando,D,88;Nilton Santos,D,93;De Sordi,D,86;Zito,M,90;Didi,M,95;Dino Sani,M,86;Garrincha,A,97;Vavá,A,92;Pelé,A,99;Zagallo,A,93;Joel,A,86;Mazzola,A,88",
    1962: "Gilmar,G,92;Djalma Santos,D,91;Mauro Ramos,D,90;Zózimo,D,86;Nilton Santos,D,91;Zito,M,90;Didi,M,93;Mengálvio,M,86;Garrincha,A,98;Vavá,A,92;Amarildo,A,92;Zagallo,A,92;Pelé,A,99;Coutinho,A,88",
    1966: "Gilmar,G,88;Manga,G,86;Djalma Santos,D,86;Bellini,D,84;Altair,D,86;Paulo Henrique,D,84;Denílson,M,84;Lima,M,88;Gérson,M,93;Garrincha,A,90;Pelé,A,98;Jairzinho,A,92;Tostão,A,92;Edu,A,90;Alcindo,A,88",
    1970: "Félix,G,84;Carlos Alberto Torres,D,93;Brito,D,88;Piazza,D,86;Everaldo,D,88;Clodoaldo,M,92;Gérson,M,95;Rivelino,M,95;Jairzinho,A,95;Tostão,A,94;Pelé,A,99;Paulo César Caju,A,90;Roberto Miranda,A,86;Dario,A,88;Edu,A,88",
    1974: "Leão,G,90;Zé Maria,D,88;Luís Pereira,D,90;Marinho Peres,D,86;Marinho Chagas,D,90;Rivelino,M,94;Paulo César Carpegiani,M,86;Dirceu,M,88;Ademir da Guia,M,86;Leivinha,A,88;Jairzinho,A,92;Valdomiro,A,88;Paulo César Lima,A,92;Edu,A,88",
    1978: "Leão,G,88;Nelinho,D,90;Oscar,D,90;Amaral,D,86;Rodrigues Neto,D,88;Edinho,D,86;Batista,M,86;Cerezo,M,90;Dirceu,M,90;Rivelino,M,90;Chicão,M,86;Zico,A,96;Reinaldo,A,92;Roberto Dinamite,A,92;Gil,A,88;Jorge Mendonça,A,86",
    1982: "Waldir Peres,G,86;Carlos,G,84;Leandro,D,92;Oscar,D,90;Luizinho,D,90;Júnior,D,94;Edinho,D,86;Cerezo,M,94;Falcão,M,96;Sócrates,M,96;Dirceu,M,86;Zico,A,98;Serginho Chulapa,A,88;Éder,A,92;Paulo Isidoro,A,88;Renato,A,86",
    1986: "Carlos,G,86;Edson,D,86;Júlio César,D,88;Branco,D,90;Josimar,D,88;Mauro Galvão,D,88;Edinho,D,88;Alemão,M,90;Falcão,M,88;Elzo,M,88;Sócrates,M,94;Júnior,M,90;Silas,M,86;Casagrande,A,88;Careca,A,94;Müller,A,88;Zico,A,92",
    1990: "Taffarel,G,90;Jorginho,D,88;Mauro Galvão,D,88;Ricardo Gomes,D,88;Branco,D,88;Ricardo Rocha,D,86;Mozer,D,86;Dunga,M,89;Alemão,M,89;Valdo,M,90;Mazinho,M,86;Careca,A,93;Müller,A,92;Romário,A,95;Bebeto,A,92;Renato Gaúcho,A,90",
    1994: "Taffarel,G,92;Jorginho,D,88;Aldair,D,92;Márcio Santos,D,90;Branco,D,88;Cafu,D,90;Leonardo,D,90;Mauro Silva,M,90;Dunga,M,90;Mazinho,M,88;Zinho,M,90;Raí,M,92;Romário,A,98;Bebeto,A,95;Müller,A,90;Viola,A,84;Paulo Sérgio,A,88",
    1998: "Taffarel,G,93;Cafu,D,93;Aldair,D,90;Júnior Baiano,D,88;Roberto Carlos,D,94;Dunga,M,89;César Sampaio,M,90;Leonardo,M,92;Zé Roberto,M,90;Giovanni,M,88;Rivaldo,A,96;Bebeto,A,92;Ronaldo,A,99;Denílson,A,90;Edmundo,A,92"
};

// ============ PREMIAÇÕES E COPA INTERCONTINENTAL ============
// PREMIAÇÃO em MILHÕES (corrigida pela inflação da época, infl(), e paga ao seu clube no fim de cada competição). Edite à vontade!
const PREM = {
    nac: [6, 3.5, 2.2, 1.5, .8, .8, .8, .8],                    // Brasileirão/Taça Brasil, Série A: 1º, 2º, 3º, 4º e 5º–8º colocados
    nacB: [2, 1.2, .6, .6],                                       // Série B: 1º ao 4º colocado (os 4 que sobem)
    est: [2.5, 1.2, .5, .15],                                     // Carioca: campeão, vice, semifinalista e cota de participação
    lib: { camp: 9, vice: 4.5, semi: 2.5, quartas: 1.2, grupos: .6 },
    cdb: { camp: 4.5, vice: 2.2, r: [.15, .3, .6, 1.2] },       // Copa do Brasil: r = eliminado na 1ª fase, oitavas, quartas e semifinal
    int: { camp: 5, vice: 2 },
    wc: { cota: .25, bonus: 1.5 }                                 // Copa do Mundo: cota da FIFA por jogador cedido + bônus se o Brasil for campeão
};
// Rodada em que se joga a Copa Intercontinental: logo depois da final da Libertadores, na última rodada do campeonato
const INTR = 37;
// CAMPEÕES EUROPEUS de 1960 a 1999 (índice = ano - 1960): [clube, cor, força]. O campeão da Libertadores enfrenta o campeão europeu do mesmo ano.
const EUC = [
    ["Real Madrid", "#EEEEEE", 95], ["Benfica", "#D32F2F", 90], ["Benfica", "#D32F2F", 92], ["Milan", "#C8102E", 91], ["Inter de Milão", "#1B3F8B", 93],
    ["Inter de Milão", "#1B3F8B", 94], ["Real Madrid", "#EEEEEE", 92], ["Celtic", "#1B8A3C", 89], ["Manchester United", "#DA291C", 91], ["Milan", "#C8102E", 93],
    ["Feyenoord", "#D62828", 88], ["Ajax", "#D2122E", 92], ["Ajax", "#D2122E", 94], ["Ajax", "#D2122E", 94], ["Bayern de Munique", "#DC052D", 94],
    ["Bayern de Munique", "#DC052D", 94], ["Bayern de Munique", "#DC052D", 93], ["Liverpool", "#C8102E", 94], ["Liverpool", "#C8102E", 94], ["Nottingham Forest", "#DD0000", 90],
    ["Nottingham Forest", "#DD0000", 90], ["Liverpool", "#C8102E", 94], ["Aston Villa", "#7B003C", 89], ["Hamburgo", "#1F4E9C", 91], ["Liverpool", "#C8102E", 93],
    ["Juventus", "#222222", 94], ["Steaua Bucareste", "#1A3C8C", 88], ["Porto", "#1E56A0", 90], ["PSV", "#E10600", 90], ["Milan", "#C8102E", 95],
    ["Milan", "#C8102E", 95], ["Estrela Vermelha", "#C8102E", 90], ["Barcelona", "#A50044", 94], ["Olympique de Marselha", "#1CA9E1", 91], ["Milan", "#C8102E", 95],
    ["Ajax", "#D2122E", 93], ["Juventus", "#222222", 94], ["Borussia Dortmund", "#FDE100", 92], ["Real Madrid", "#EEEEEE", 95], ["Manchester United", "#DA291C", 95]
];

// ============ VERSÃO ============
// Aparece na tela inicial, em Mais opções e no relatório de erro: os testadores informam a versão ao relatar um problema. Mude a cada publicação.
const VERSAO = "2026.12.20";

// ============ ATRIBUTOS DOS JOGADORES ============
// Cada jogador tem atributos de 15 a 99, calculados a partir da nota geral (p.r), da posição, da idade e do nome (o mesmo jogador sempre tem a mesma "cara").
// Os atributos não são gravados no save: são derivados (veja at() em app.js). Para dar um estilo a um craque real, use PRF.
const ATK = { out: ["pas", "fin", "dri", "des", "vel", "res", "for", "vis", "fri"], gk: ["ref", "pgk", "aer", "rep", "fri", "res"] };
const ATN = { pas: "Passe", fin: "Finalização", dri: "Drible", des: "Desarme", vel: "Velocidade", res: "Resistência", for: "Força", vis: "Visão de jogo", fri: "Frieza", ref: "Reflexos", pgk: "Posicionamento", aer: "Jogo aéreo", rep: "Reposição" };
const ATG = { out: [["Técnicos", ["pas", "fin", "dri", "des"]], ["Físicos", ["vel", "res", "for"]], ["Mentais", ["vis", "fri"]]], gk: [["Técnicos", ["ref", "pgk", "aer", "rep"]], ["Físicos", ["res"]], ["Mentais", ["fri"]]] };
// ARQUÉTIPO por posição: off = quanto cada atributo costuma ficar acima ou abaixo da nota geral | w = peso do atributo na nota geral (soma 1) | sp = variação individual
const ARQ = {
    D: { off: { pas: -2, fin: -18, dri: -10, des: 10, vel: -1, res: 2, for: 8, vis: 0, fri: 2 }, w: { pas: .08, fin: .02, dri: .05, des: .25, vel: .12, res: .13, for: .15, vis: .1, fri: .1 }, sp: 6 },
    M: { off: { pas: 9, fin: -6, dri: 2, des: 0, vel: -3, res: 6, for: -6, vis: 8, fri: 2 }, w: { pas: .2, fin: .06, dri: .1, des: .1, vel: .08, res: .14, for: .04, vis: .18, fri: .1 }, sp: 6 },
    A: { off: { pas: -2, fin: 12, dri: 9, des: -20, vel: 6, res: -4, for: -2, vis: 0, fri: 3 }, w: { pas: .06, fin: .25, dri: .15, des: .02, vel: .14, res: .08, for: .08, vis: .08, fri: .14 }, sp: 6 },
    G: { off: { ref: 4, pgk: 3, aer: 1, rep: -6, fri: 2, res: -10 }, w: { ref: .3, pgk: .25, aer: .15, rep: .1, fri: .12, res: .08 }, sp: 6 }
};
// PERFIL (nome do estilo de jogo): o atributo em que o jogador mais se destaca para a posição dele
const PERFN = {
    A: { fin: "Matador", dri: "Driblador", vel: "Velocista", pas: "Armador", for: "Pivô", vis: "Meia-atacante", fri: "Frio na área", res: "Incansável", des: "Atacante marcador" },
    M: { pas: "Armador", vis: "Cérebro do meio", dri: "Meia driblador", fin: "Meia goleador", des: "Volante marcador", res: "Motorzinho", for: "Meia de força", vel: "Meia veloz", fri: "Meia frio" },
    D: { des: "Marcador", for: "Xerife", vel: "Lateral veloz", pas: "Zagueiro construtor", dri: "Lateral driblador", vis: "Zagueiro cerebral", res: "Incansável", fin: "Zagueiro artilheiro", fri: "Líder da defesa" },
    G: { ref: "Paredão", pgk: "Goleiro seguro", aer: "Dono da área", rep: "Goleiro-líbero", fri: "Frio nos pênaltis", res: "Goleiro de fôlego" }
};
// PRF: estilo de craques reais (somado aos atributos; a nota geral não muda, só o jeito de jogar)
const PRF = {
    "Garrincha": { dri: 16, vel: 8, des: -8 }, "Pelé": { fin: 6, dri: 5, vis: 6, fri: 6 }, "Didi": { pas: 10, vis: 10, fri: 6, vel: -6, dri: 3 }, "Ademir": { fin: 10, vel: 4 }, "Zózimo": { des: 8, for: 4 },
    "Julinho": { dri: 12, vel: 10 }, "Canhoteiro": { dri: 14, vel: 6 }, "Larry": { fin: 6 }, "Gérson": { pas: 14, vis: 14, fin: 4, vel: -8, res: -3 }, "Castilho": { ref: 6 },
    "Jairzinho": { vel: 12, fin: 8, res: 4 }, "Bellini": { des: 6, for: 8, fri: 4 }, "Edu": { dri: 10, vel: 8 }, "Ademir da Guia": { pas: 10, vis: 12, vel: -6, fri: 4 },
    "Rivelino": { pas: 8, fin: 10, dri: 6, res: -4 }, "Tostão": { vis: 10, pas: 6, fin: 4, vel: -4, fri: 4 }, "Alcindo": { fin: 10 }, "Marito": { fin: 6 }, "Enéas": { fin: 5 },
    "Spencer": { fin: 8, vel: 6 }, "Zico": { pas: 8, fin: 8, vis: 10, dri: 6, fri: 10, vel: -2 }, "Roberto Dinamite": { fin: 12, for: 6, fri: 6, dri: -4 }, "Leivinha": { fin: 6 },
    "Pedro Rocha": { pas: 6, dri: 4 }, "Dirceu Lopes": { pas: 8, dri: 8, vis: 6 }, "Dadá Maravilha": { fin: 10, for: 10, dri: -8, vel: -6 }, "Falcão": { pas: 8, vis: 10, des: 4, res: 4, fin: -2 },
    "Tarciso": { vel: 14, dri: 10 }, "Careca": { fin: 10, vel: 4 }, "Bochini": { pas: 12, vis: 14, vel: -8, dri: 4 }, "Romerito": { dri: 8, vis: 4 }, "Marinho": { dri: 8, vel: 8 },
    "Serginho Chulapa": { fin: 8, for: 10, vel: -8, dri: -6, fri: -4 }, "Sócrates": { pas: 10, vis: 12, fin: 4, vel: -8, res: -6, for: 2 }, "Reinaldo": { fin: 10, vel: 6 }, "Bobô": { fin: 6, dri: 4 },
    "Zenon": { pas: 8, vis: 6 }, "Dicá": { fin: 4, dri: 6 }, "Maradona": { dri: 16, vis: 8, pas: 6, fin: 4, fri: 4, for: -6 }, "Sávio": { dri: 8, vel: 10 }, "Renato Gaúcho": { vel: 8, dri: 6, fin: 4 },
    "Túlio Maravilha": { fin: 14, fri: 6, for: 2 }, "Edmundo": { dri: 8, fin: 8, fri: -10 }, "Giovanni": { fin: 6, pas: 4, dri: 4 }, "Marcelinho Carioca": { pas: 8, fin: 8, vis: 4, fri: 6 },
    "Evair": { fin: 12, fri: 10 }, "Raí": { pas: 8, vis: 8, fin: 4, fri: 4 }, "Paulo Nunes": { fin: 6, vel: 4 }, "Zé Roberto": { vel: 6, res: 8, pas: 4 }, "Amoroso": { fin: 10 }, "Francescoli": { pas: 6, vis: 8, fin: 4, vel: -4 },
    "Zito": { des: 8, res: 6, for: 4 }, "Pepe": { fin: 10, vel: 4 }, "Clodoaldo": { des: 10, res: 8, vis: 2 },
    "Nilton Santos": { vel: 4, pas: 6, vis: 4 }, "Djalma Santos": { des: 4, vel: 4 }, "Carlos Alberto Torres": { vis: 4, fri: 6, des: 2 }, "Cafu": { vel: 10, res: 10 }, "Roberto Carlos": { vel: 8, fin: 6, res: 4 },
    "Taffarel": { ref: 6, fri: 6 }, "Gilmar": { pgk: 6, fri: 4 }, "Leão": { aer: 4, ref: 4 }, "Zagallo": { res: 10, vel: 2, des: 2 }, "Vavá": { fin: 10 }, "Amarildo": { dri: 8 },
    "Romário": { fin: 14, vel: 4, fri: 8, res: -10 }, "Bebeto": { fin: 10, vel: 4 }, "Ronaldo": { vel: 12, dri: 12, fin: 10 }, "Rivaldo": { fin: 8, pas: 6, dri: 8 }, "Dunga": { des: 10, res: 10, fri: 8 },
    "Mauro Silva": { des: 10, res: 4 }, "Jorginho": { vel: 6, res: 4 }, "Leandro": { pas: 6, des: 4 }, "Júnior": { pas: 8, vis: 6, dri: 4 }, "Cerezo": { des: 6, pas: 6, res: 6 }, "Nelinho": { fin: 8 }, "Dirceu": { res: 6 }
};

// ============ CAIXA DE ENTRADA ============
// Tipos de mensagem: [ícone, remetente]. As mensagens são criadas por msg() e cxScan() no app.js.
const CXT = { dir: ["🏛️", "Diretoria"], aux: ["🧑‍🏫", "Auxiliar técnico"], med: ["🩺", "Departamento médico"], mer: ["💼", "Mercado"], cmp: ["🏆", "Competições"], trn: ["🏋️", "Treinamento"], jog: ["👤", "Jogador"], fin: ["💰", "Finanças"], tor: ["📣", "Torcida"] };

// ============ TREINAMENTO SEMANAL ============
// TFO: foco da semana [nome, descrição, atributos treinados (null = todos)] | TPAR: en = energia extra por semana, ri = multiplicador do risco de lesão
const TFO = {
    eq: ["Equilíbrio", "Todos os atributos evoluem por igual.", null],
    fis: ["Físico", "Velocidade, resistência e força. Cansa mais e machuca um pouco mais.", ["vel", "res", "for"]],
    tec: ["Técnico", "Passe, finalização, drible e desarme (goleiros: reflexos, posicionamento, jogo aéreo e reposição).", ["pas", "fin", "dri", "des", "ref", "pgk", "aer", "rep"]],
    men: ["Mental e tático", "Visão de jogo e frieza. Poupa o físico.", ["vis", "fri"]],
    rec: ["Recuperação", "Ninguém evolui: o elenco descansa, recupera energia e quase não se machuca.", []]
};
const TPAR = { eq: { en: 0, ri: 1 }, fis: { en: -3, ri: 1.4 }, tec: { en: 0, ri: .9 }, men: { en: 2, ri: .6 }, rec: { en: 10, ri: .2 } };
// TINT: intensidade [nome, descrição, { b: velocidade de evolução, en: energia por semana, ri: risco de lesão }]
const TINT = [["Leve", "Pouca evolução, o time chega descansado.", { b: .4, en: 3, ri: .4 }], ["Normal", "O padrão da maioria dos clubes.", { b: 1, en: 0, ri: 1 }], ["Pesada", "Evolui bem mais, mas cansa e machuca.", { b: 1.8, en: -7, ri: 2.4 }]];

// ============ TRANSFERÊNCIAS ============
// OLHEIROS: nível da rede [nome, descrição, custo por rodada (antes da inflação), rodadas entre relatórios]
const SCT = [["Sem olheiros", "Você só conhece bem os jogadores da sua divisão.", 0, 0], ["Básico", "Um relatório a cada 6 rodadas.", 2000, 6], ["Bom", "Um relatório a cada 4 rodadas.", 5000, 4], ["Excelente", "Um relatório a cada 2 rodadas.", 11000, 2]];
// Filtros da busca de jogadores: [valor, rótulo]
const MFQ = [["*", "Todas"], ["G", "Goleiros"], ["D", "Defesa"], ["M", "Meio"], ["A", "Ataque"]];
const MFI = [["*", "Todas"], ["23", "Até 23"], ["29", "24 a 29"], ["30", "30+"]];
const MFP = [["*", "Qualquer preço"], ["caixa", "Cabe no caixa"]];
const MFO = [["*", "Todos"], ["div", "Minha divisão"], ["out", "Outra divisão"], ["liv", "Livres"]];
const MFS = [["r", "Nota"], ["p", "Preço"], ["i", "Idade"]];
const SCTP = [["*", "Qualquer"], ["jovem", "Jovens talentos"], ["pronto", "Jogadores prontos"], ["livre", "Contrato acabando"], ["barato", "Baratos"]];

// ============ GESTÃO DO ELENCO: conversas, moral e contratos ============
// CVT: conversa individual [nome, descrição]
const CVT = {
    elo: ["Elogiar", "Reconhece o trabalho do jogador."],
    cob: ["Cobrar", "Exige mais empenho. Funciona com líderes e titulares em fase boa."],
    inc: ["Incentivar", "Dá confiança a quem está para baixo."],
    pro: ["Prometer chances", "Garante quatro jogos como titular nas próximas seis rodadas. Se você não cumprir, o estrago é grande."]
};
// RGP: reunião com o grupo [nome, descrição]
const RGP = { elo: ["Elogiar o grupo", "Bom depois de vitórias."], cob: ["Cobrar o grupo", "Funciona depois de derrotas."], uni: ["Pedir união", "Melhora o vestiário e anima os reservas."] };
// CLT: multa rescisória [nome, múltiplo do valor do jogador, ajuste do salário que ele pede, chance por rodada (com a janela aberta) de um clube pagar a multa]
const CLT = [["Baixa", 1.2, -.04, .04], ["Média", 2, 0, .02], ["Alta", 3, .04, .008], ["Altíssima", 5, .08, .002]];
