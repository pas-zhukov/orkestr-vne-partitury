const STORE = "ingenium-party-live";
const HALL = new URLSearchParams(location.search).get("view") === "hall";

const DEFAULTS = {
  people: 35,
  teams: 6,
  spare: 2,
  cardsPerTeam: 7,
  teamNames: ["Фермата", "Стаккато", "Аллегро", "Легато", "Сфорцандо", "Пиццикато", "Глиссандо", "Тремоло", "Да капо", "Кода"],
  teamLogos: [
    { type: "preset", id: "fermata" },
    { type: "preset", id: "staccato" },
    { type: "preset", id: "allegro" },
    { type: "preset", id: "legato" },
    { type: "preset", id: "sfz" },
    { type: "preset", id: "pizz" },
    { type: "preset", id: "gliss" },
    { type: "preset", id: "tremolo" },
    { type: "preset", id: "dc" },
    { type: "preset", id: "coda" },
  ],
  roles: [
    "Командир отряда",
    "Переговорщик",
    "Мастер на все руки",
    "Разведчик",
    "Хранитель плана",
    "Человек-оркестр",
    "Снабженец",
    "Голос здравого смысла",
  ],
  crises: [
    "Инопланетяне отпускают оркестр, только если человеческая музыка лучше их музыки.",
    "Дирижёр исчез, до концерта 15 минут, зал уже полный.",
    "Оркестр случайно возглавил страну и за сутки должен принять три закона.",
    "За ночь нужен музыкальный продукт на миллиард, бюджет 500 рублей.",
    "Через час конец света, нужен последний концерт человечества.",
    "Реалити-шоу требует скандалов, нужно придумать стратегию победы.",
    "Все инструменты пропали, через час выход на сцену.",
    "Оркестр застрял в лифте филармонии, связь только через одну розетку.",
  ],
  conditions: ["Драма: как финал трагедии.", "Корпоратив: синергия, оптимизация, дорожная карта.", "Реклама: продать план как уникальный продукт.", "Абсурд: одно бесполезное обязательное действие в плане.", "Новости: подать план как срочный выпуск.", "Шёпот: весь план рассказать почти шёпотом.", "", ""],
  checklist: {
    envelopes: false,
    pens: false,
    prize: false,
    cards: false,
    projector: false,
    music: false,
  },
};

const CHECKS = [
  ["envelopes", "Конверты для катастроф и условий"],
  ["pens", "Бумага и ручки командам"],
  ["prize", "Маленький приз победителю"],
  ["cards", "Входные карточки разрезаны"],
  ["projector", "Большой экран открыт"],
  ["music", "Музыка в игровом зале выключена"],
];

const STEPS = [
  ["deal", "Карточки на вход"],
  ["names", "Имена, 1 минута"],
  ["roles", "Спецотряд, 5 минут"],
  ["plan", "План, 6 минут"],
  ["show", "Выступления"],
  ["final", "Финал"],
];

function clone(v) { return JSON.parse(JSON.stringify(v)); }
function kitCount(s) { return Math.max(0, num(s.teams) + num(s.spare)); }
function num(v) { return Math.max(0, parseInt(v, 10) || 0); }
function filled(list) { return list.map((x) => String(x || "").trim()).filter(Boolean); }
function hint(people) {
  const n = num(people);
  return { full: Math.floor(n / 6), rest: n % 6, suggest: Math.max(1, Math.ceil(n / 6) || 1) };
}
function shuffle(list) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
function blankKit() { return { crisis: "", condition: "", locked: false }; }
function ensureAssignment(state) {
  const kits = kitCount(state);
  const next = (state.assignment || []).slice(0, kits).map((a) => ({
    crisis: a.crisis || "",
    condition: a.condition || "",
    locked: !!a.locked,
  }));
  while (next.length < kits) next.push(blankKit());
  return next;
}
function assign(state) {
  const kits = ensureAssignment(state);
  const lockedCrises = new Set(kits.filter((a) => a.locked && a.crisis).map((a) => a.crisis));
  const crises = shuffle(filled(state.crises).filter((c) => !lockedCrises.has(c)));
  const conditions = shuffle(filled(state.conditions));
  const need = kits.filter((a) => !(a.locked && a.crisis)).length;
  if (crises.length < need) throw new Error("Свободных катастроф меньше, чем незафиксированных комплектов.");
  let ci = 0;
  let di = 0;
  return kits.map((a) => {
    if (a.locked && a.crisis) return a;
    return {
      crisis: crises[ci++],
      condition: a.locked && a.condition ? a.condition : (conditions.length ? conditions[di++ % conditions.length] : ""),
      locked: false,
    };
  });
}
function teamMeta(state, i) {
  const name = state.teamNames[i] || ("Команда " + (i + 1));
  return { name, index: i, spare: i >= num(state.teams) };
}
function fmt(sec) {
  const s = Math.max(0, sec | 0);
  return String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0");
}
const PRESETS = {
  fermata: { label: "Фермата", svg: '<path d="M6 20c4-12 16-12 20 0" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="16" cy="20" r="2" fill="currentColor"/>' },
  staccato: { label: "Стаккато", svg: '<circle cx="8" cy="16" r="2.2" fill="currentColor"/><circle cx="16" cy="16" r="2.2" fill="currentColor"/><circle cx="24" cy="16" r="2.2" fill="currentColor"/>' },
  legato: { label: "Легато", svg: '<path d="M6 18c6-8 14-8 20 0" fill="none" stroke="currentColor" stroke-width="2"/>' },
  gliss: { label: "Глиссандо", svg: '<path d="M6 22 L26 10" fill="none" stroke="currentColor" stroke-width="2"/>' },
  tremolo: { label: "Тремоло", svg: '<path d="M8 12h16M8 16h16M8 20h16" fill="none" stroke="currentColor" stroke-width="2"/>' },
  dc: { label: "D.C.", word: "D.C." },
  coda: { label: "Кода", svg: '<circle cx="16" cy="16" r="8" fill="none" stroke="currentColor" stroke-width="2"/><path d="M16 8v16M8 16h16" stroke="currentColor" stroke-width="2"/>' },
  allegro: { label: "Allegro", word: "Allegro" },
  pizz: { label: "pizz.", word: "pizz." },
  sfz: { label: "sfz", word: "sfz" },
};
const DEFAULT_PRESET_IDS = ["fermata", "staccato", "allegro", "legato", "sfz", "pizz", "gliss", "tremolo", "dc", "coda"];
function defaultLogo(i) { return { type: "preset", id: DEFAULT_PRESET_IDS[i % DEFAULT_PRESET_IDS.length] }; }
function ensureLogos(state) {
  const logos = Array.isArray(state.teamLogos) ? state.teamLogos.slice() : [];
  while (logos.length < state.teamNames.length) logos.push(defaultLogo(logos.length));
  state.teamLogos = logos.slice(0, Math.max(state.teamNames.length, logos.length));
  return state.teamLogos;
}
function presetSvg(id) {
  const p = PRESETS[id] || PRESETS.fermata;
  if (p.word) return `<span class="team-word">${p.word}</span>`;
  return `<svg viewBox="0 0 32 32" aria-hidden="true">${p.svg}</svg>`;
}
function logoHtml(state, i) {
  const logo = ensureLogos(state)[i] || defaultLogo(i);
  if (logo.type === "image" && logo.src) return `<img class="team-logo" src="${escapeAttr(logo.src)}" alt="">`;
  return presetSvg(logo.id);
}
function shrinkImage(file, done) {
  const img = new Image();
  const url = URL.createObjectURL(file);
  img.onload = () => {
    const scale = Math.min(1, 256 / Math.max(img.width, img.height));
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(img.width * scale));
    c.height = Math.max(1, Math.round(img.height * scale));
    c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
    URL.revokeObjectURL(url);
    done(c.toDataURL("image/png"));
  };
  img.onerror = () => { URL.revokeObjectURL(url); alert("Картинка не открылась."); };
  img.src = url;
}

function fresh() {
  return {
    ...clone(DEFAULTS),
    assignment: [],
    live: { step: "deal", left: 0, running: false, team: 0, showTimer: false, conditionOpen: false },
  };
}

function loadLive() {
  try { return JSON.parse(localStorage.getItem(STORE) || "null"); } catch { return null; }
}
function saveLive(state) {
  try { localStorage.setItem(STORE, JSON.stringify(state)); }
  catch { alert("Не удалось сохранить: картинки слишком тяжёлые."); }
}

const OLD_ROLES = ["Мозг операции", "Переговорщик", "Главный по выживанию", "Человек-катастрофа", "Тайный босс", "Душа компании", "Лицо проекта", "Специалист по импровизации"];
function migrateRoles(s) {
  if (Array.isArray(s.roles) && s.roles.join("|") === OLD_ROLES.join("|")) s.roles = clone(DEFAULTS.roles);
}
let state = loadLive() || fresh();
migrateRoles(state);
state.assignment = ensureAssignment(state);
if (!HALL) saveLive(state);
ensureLogos(state);
let tick = null;

function persist() { saveLive(state); if (!HALL) render(); }

function setState(patch) {
  state = { ...state, ...patch };
  persist();
}

function startTimer(seconds) {
  state.live.left = seconds;
  state.live.running = true;
  persist();
  arm();
}
function arm() {
  clearInterval(tick);
  if (!state.live.running) return;
  tick = setInterval(() => {
    if (!state.live.running) return;
    state.live.left = Math.max(0, state.live.left - 1);
    if (state.live.step === "plan" && state.live.left === 180) state.live.conditionOpen = true;
    if (state.live.left === 0) state.live.running = false;
    saveLive(state);
    if (HALL) renderHall(); else render();
    if (!state.live.running) clearInterval(tick);
  }, 1000);
}

function download(name, text, type) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name;
  a.click();
  URL.revokeObjectURL(a.href);
}

function printPack() {
  if (!ensureAssignment(state).some((a) => a.crisis)) generate();
  const root = document.getElementById("print-root");
  root.innerHTML = buildPrint(state);
  const done = () => {
    root.innerHTML = "";
    window.removeEventListener("afterprint", done);
  };
  window.addEventListener("afterprint", done);
  window.print();
}

function buildPrint(s) {
  const kits = kitCount(s);
  const cards = [];
  for (let i = 0; i < kits; i++) {
    const t = teamMeta(s, i);
    for (let c = 0; c < num(s.cardsPerTeam); c++) {
      cards.push(`<div class="entry-card pat-${i % 10}"><div class="team-head">${logoHtml(s, i)}<b>${t.name}</b></div><div class="muted">${t.spare ? "запас" : "вход"}</div></div>`);
    }
  }
  const cardPages = [];
  for (let i = 0; i < cards.length; i += 24) {
    const head = i === 0
      ? `<h1>Входные карточки</h1><p>Разрезать и выдавать на входе. Меняться нельзя.</p>`
      : `<p class="muted">Входные карточки · разрезать</p>`;
    cardPages.push(`<section class="print-page entry-page">${head}<div class="entry-grid">${cards.slice(i, i + 24).join("")}</div></section>`);
  }
  const kitsHtml = Array.from({ length: kits }, (_, i) => {
    const t = teamMeta(s, i);
    const a = s.assignment[i] || { crisis: "", condition: "" };
    const examples = s.roles.filter(Boolean).map((r) => `<li>${r}</li>`).join("");
    const rows = Array.from({ length: num(s.cardsPerTeam) }, () => "<tr><td></td><td></td><td></td></tr>").join("");
    const memberCards = Array.from({ length: num(s.cardsPerTeam) }, () => `
      <div class="member-card pat-${i % 10}">
        <div class="team-head">${logoHtml(s, i)}<b>${t.name}</b></div>
        <p>Имя _______________</p>
        <p>Персонаж _______________</p>
        <p>Сила _______________</p>
        <p>Командир: да / нет</p>
      </div>`).join("");
    return `
      <section class="print-page role-sheet pat-${i % 10}">
        <div class="team-head">${logoHtml(s, i)}<h1>${t.name}</h1></div>
        <p>${t.spare ? "Запасной комплект" : "Спецотряд оркестра"} · соберите команду, которая справится с любой задачей</p>
        <p>Примеры персонажей, брать не обязательно:</p>
        <ul>${examples}</ul>
        <table class="roster"><thead><tr><th>Имя</th><th>Персонаж</th><th>Сила</th></tr></thead><tbody>${rows}</tbody></table>
        <p>Навык можно назвать вслух как подсказку. В карточку пишут имя, персонажа и силу. После сборки карточки сдают ведущему.</p>
      </section>
      <section class="print-page"><h1>${t.name}: карточки отряда</h1><p>Заполнить и сдать ведущему. Потом роли менять нельзя.</p><div class="cut-grid">${memberCards}</div></section>
      <section class="print-page">
        <div class="secret-card pat-${i % 10}">
          <div class="team-head">${logoHtml(s, i)}<b>${t.name}</b></div>
          <h2>Катастрофа</h2>
          <p>${a.crisis}</p>
          <p class="muted">Не открывать до второго раунда. Сложить текстом внутрь или убрать в конверт.</p>
        </div>
      </section>
      <section class="print-page">
        <div class="secret-card pat-${i % 10}">
          <div class="team-head">${logoHtml(s, i)}<b>${t.name}</b></div>
          <h2>Условие подачи</h2>
          <p>${a.condition || "Условие не задано"}</p>
          <p class="muted">Открыть на 3-й минуте плана.</p>
        </div>
      </section>`;
  }).join("");
  const checks = CHECKS.map(([k, label]) => `<li>${s.checklist[k] ? "☑" : "☐"} ${label}</li>`).join("");
  return `${cardPages.join("")}${kitsHtml}<section class="print-page"><h1>Чеклист ведущего</h1><ul>${checks}</ul></section>`;
}

function generate() {
  try {
    state.assignment = assign(state);
    persist();
  } catch (err) {
    alert(err.message);
  }
}
function nav(active) {
  return `<div class="row nav">
    <button class="btn ${active === "rules" ? "" : "ghost"}" id="to-rules">Правила</button>
    <button class="btn ${active === "prep" ? "" : "ghost"}" id="to-prep">Подготовка</button>
    <button class="btn ${active === "host" ? "" : "ghost"}" id="to-host">Ведущий</button>
  </div>`;
}
function renderRules() {
  document.getElementById("app").innerHTML = `
    <div class="wrap rules">
      <div class="top">
        <div class="brand"><img src="logo.svg" alt=""><div><h1>Правила</h1><small>Оркестр вне партитуры</small></div></div>
      </div>
      ${nav("rules")}
      <section class="card">
        <h2>Зачем эта игра</h2>
        <p>Это разогрев вечеринки оркестра. Люди уже немного знакомы, но держатся своими компаниями. Задача игры — перемешать зал, дать людям новые поводы заговорить и закончить короткими смешными выступлениями. Очков нет. Все в зале равны, включая дирижёров.</p>
      </section>
      <section class="card">
        <h2>Где и кто</h2>
        <p>Игра идёт в одном зале лофта. Второй зал остаётся для бара и тех, кто не играет. В игровом зале музыку выключают. Играют только те, кто сам пришёл. Ведёт отдельный человек: он не сидит в команде.</p>
        <div class="scheme">
          <div><b>Зал игры</b>команды, ведущий, экран</div>
          <div><b>Второй зал</b>бар, еда, кто пропускает</div>
          <div><b>Ведущий</b>таймер, конверты, финал</div>
        </div>
      </section>
      <section class="card">
        <h2>Ход вечера</h2>
        <div class="scheme">
          <div><b>1. Вход</b>тянут карточку с символом</div>
          <div><b>2. Имена</b>1 минута внутри команды</div>
          <div><b>3. Спецотряд</b>5 минут, персонажи свои</div>
          <div><b>4. План</b>6 минут, условие на 3-й</div>
          <div><b>5. Сцена</b>90 секунд и вопросы</div>
          <div><b>6. Финал</b>хлопки, приз, номинации</div>
        </div>
        <p>Команда обычно 5–6 человек. Крайняя может быть 4 или 7. Опоздавший садится в меньшую команду. Состав до конца не меняется.</p>
      </section>
      <section class="card">
        <h2>Комплект команды</h2>
        <div class="scheme">
          <div><b>Карточка входа</b>символ и имя: Фермата, Стаккато…</div>
          <div><b>Лист отряда</b>примеры и пустые строки</div>
          <div><b>Карточки бойцов</b>имя, персонаж, сила</div>
          <div><b>Конверт 1</b>катастрофа, открыть во втором раунде</div>
          <div><b>Конверт 2</b>условие подачи, открыть на 3-й минуте плана</div>
        </div>
        <p>На входе меняться карточками нельзя. Если секция всё же встала вместе, ведущий меняет двоих местами до начала.</p>
      </section>
      <section class="card">
        <h2>Спецотряд и план</h2>
        <p>Сначала каждый называет имя и инструмент. Можно добавить реальный навык: это подсказка для персонажа, не обязанность. Потом команда собирает спецотряд оркестра, который должен уметь решить любую задачу. Названия персонажей любые, список на листе только для примера. Команда назначает командира.</p>
        <p>На каждого заполняют карточку: имя, персонаж, сила. Карточки сдают ведущему. После этого роли менять нельзя.</p>
        <p>Во втором раунде команда открывает свою катастрофу. У каждой команды она своя. Шесть минут на план силами заявленного отряда, каждый должен внести вклад. На третьей минуте ведущий говорит открыть условие подачи. Условие обязательно на выступлении.</p>
        <div class="scheme">
          <div><b>0:00</b>открыть катастрофу</div>
          <div><b>3:00</b>открыть условие</div>
          <div><b>6:00</b>план готов</div>
        </div>
      </section>
      <section class="card">
        <h2>Выступления и финал</h2>
        <p>К залу выходят все команды. План представляет командир отряда и называет, кто какую силу применил. На выход 90 секунд. Потом любой из зала может задать вопрос. Общего лимита нет, но ведущий снимает повтор, пьяный базар и оскорбления. Подкалывать можно всех.</p>
        <p>После всех выступлений ведущий называет команды по очереди, зал хлопает. Победителю — маленький приз, который ведущий выбирает на месте. Затем четыре номинации: кризисный менеджер, подозрительный план, нельзя давать микрофон, кандидат на сольную карьеру.</p>
      </section>
    </div>`;
}

function teamEditor() {
  ensureLogos(state);
  const presetOpts = Object.entries(PRESETS).map(([id, p]) => `<option value="${id}">${p.label}</option>`).join("");
  const rows = state.teamNames.map((name, i) => {
    const logo = state.teamLogos[i] || defaultLogo(i);
    const selected = logo.type === "preset" ? logo.id : "";
    return `<div class="team-edit">
      <div class="team-preview">${logoHtml(state, i)}</div>
      <input data-list="teamNames" data-i="${i}" value="${escapeAttr(name)}">
      <select data-logo-preset="${i}">
        <option value="">готовые</option>
        ${presetOpts.replace(`value="${selected}"`, `value="${selected}" selected`)}
      </select>
      <input data-logo-url="${i}" placeholder="ссылка на картинку" value="${logo.type === "image" && !String(logo.src).startsWith("data:") ? escapeAttr(logo.src) : ""}">
      <label class="btn ghost">файл<input type="file" data-logo-file="${i}" accept="image/*" hidden></label>
      <button class="btn ghost" data-del="teamNames" data-i="${i}">Удалить</button>
    </div>`;
  }).join("");
  return `<section class="card"><h2>Команды и логотипы</h2><p class="hint">Можно взять готовый знак, вставить ссылку или загрузить файл.</p><div class="list">${rows}</div><p><button class="btn ghost" data-add="teamNames">Добавить</button></p></section>`;
}
function fieldList(key, title) {
  const rows = state[key].map((val, i) => `
    <div class="item">
      <input data-list="${key}" data-i="${i}" value="${escapeAttr(val)}">
      <button class="btn ghost" data-del="${key}" data-i="${i}">Удалить</button>
    </div>`).join("");
  return `<section class="card"><h2>${title}</h2><div class="list">${rows}</div><p><button class="btn ghost" data-add="${key}">Добавить</button></p></section>`;
}
function escapeAttr(s) {
  return String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
}

function renderPrep() {
  const h = hint(state.people);
  const kits = kitCount(state);
  const crisisN = filled(state.crises).length;
  const condN = filled(state.conditions).length;
  document.getElementById("app").innerHTML = `
    <div class="wrap">
      <div class="top">
        <div class="brand"><img src="logo.svg" alt=""><div><h1>Оркестр вне партитуры</h1><small>INGENIUM · подготовка вечеринки</small></div></div>
      </div>
      ${nav("prep")}
      <section class="card grid">
        <div><label>Людей примерно</label><input type="number" id="people" min="1" value="${state.people}"></div>
        <div><label>Команд</label><input type="number" id="teams" min="1" value="${state.teams}"></div>
        <div><label>Запасных комплектов</label><input type="number" id="spare" min="0" value="${state.spare}"></div>
        <div><label>Входных карточек на команду</label><input type="number" id="cardsPerTeam" min="1" value="${state.cardsPerTeam}"></div>
      </section>
      <p class="hint">Целых команд по 6: ${h.full}, остаток ${h.rest}. Обычно команд: ${h.suggest}. Сейчас комплектов: ${kits}.</p>
      <p class="${crisisN < kits ? "warn" : "ok"}">Катастроф: ${crisisN}. Условий заполнено: ${condN}. Пустые условия на печать не идут.</p>
      ${teamEditor()}
      ${fieldList("roles", "Примеры персонажей")}
      ${fieldList("crises", "Катастрофы")}
      ${fieldList("conditions", "Условия подачи")}
      <section class="card">
        <h2>Чеклист</h2>
        ${CHECKS.map(([k, label]) => `<label><input type="checkbox" data-check="${k}" ${state.checklist[k] ? "checked" : ""}> ${label}</label>`).join("")}
      </section>
      <section class="card">
        <h2>Сборка</h2>
        <div class="row">
          <button class="btn" id="gen">Собрать комплекты</button>
          <button class="btn ghost" id="reshuffle">Перетасовать</button>
          <button class="btn" id="print">Скачать PDF</button>
          <button class="btn ghost" id="save">Сохранить вечер</button>
          <label class="btn ghost">Открыть вечер<input type="file" id="load" accept="application/json" hidden></label>
        </div>
        <div class="list" style="margin-top:12px">${renderAssign()}</div>
      </section>
    </div>`;
}

function options(list, current) {
  return `<option value=""></option>` + filled(list).map((x) => `<option value="${escapeAttr(x)}" ${x === current ? "selected" : ""}>${x}</option>`).join("");
}
function renderAssign() {
  state.assignment = ensureAssignment(state);
  return `<p class="hint">Катастрофу и условие можно выбрать руками и зафиксировать. Перетасовка такие пары не трогает.</p>` + state.assignment.map((a, i) => {
    const t = teamMeta(state, i);
    return `<div class="kit-row">
      <b>${t.name}${t.spare ? " · запас" : ""}</b>
      <select data-kit-crisis="${i}">${options(state.crises, a.crisis)}</select>
      <select data-kit-cond="${i}">${options(state.conditions, a.condition)}</select>
      <label><input type="checkbox" data-kit-lock="${i}" ${a.locked ? "checked" : ""}> зафиксировать</label>
    </div>`;
  }).join("");
}

function renderHost() {
  const step = state.live.step;
  const team = teamMeta(state, state.live.team);
  const a = state.assignment[state.live.team] || {};
  document.getElementById("app").innerHTML = `
    <div class="wrap">
      <div class="top">
        <div class="brand"><img src="logo.svg" alt=""><div><h1>Ведущий</h1><small>зал видит только общее</small></div></div>
        <div class="row">
          <button class="btn" id="open-hall">Экран зала</button>
        </div>
      </div>
      ${nav("host")}
      <div class="host-layout">
        <div class="steps">${STEPS.map(([id, label]) => `<button class="btn ${step === id ? "cur" : "ghost"}" data-step="${id}">${label}</button>`).join("")}</div>
        <div>
          <section class="card">
            <div class="timer">${fmt(state.live.left)}</div>
            <div class="row">
              <button class="btn" id="t-names">1 мин</button>
              <button class="btn" id="t-roles">5 мин</button>
              <button class="btn" id="t-plan">6 мин</button>
              <button class="btn" id="t-show">90 сек</button>
              <button class="btn ghost" id="t-stop">Стоп</button>
            </div>
            ${state.live.conditionOpen ? "<p class='warn'>Пора открыть конверт с условием.</p>" : ""}
          </section>
          <section class="card script">${hostScript(step, team, a)}</section>
          ${step === "show" ? `<section class="card"><div class="row">${state.assignment.map((_, i) => `<button class="btn ${state.live.team === i ? "" : "ghost"}" data-team="${i}">${teamMeta(state, i).name}</button>`).join("")}</div><p><button class="btn" id="questions">Вопросы</button></p></section>` : ""}
        </div>
      </div>
    </div>`;
}

function hostScript(step, team, a) {
  const scripts = {
    deal: "Раздайте входные карточки. Меняться нельзя. Свои компании разведите. Музыку в этом зале выключите.",
    names: "Команды сели. Одна минута: имя и инструмент. Навык можно назвать как подсказку. К залу никто не представляется.",
    roles: "Пять минут на спецотряд. Персонажей придумывают сами, примеры только подсказка. Назначьте командира. Заполните карточки и сдайте их мне.",
    plan: "Карточки уже у меня, роли менять нельзя. Откройте катастрофу. Шесть минут на план силами отряда. На третьей минуте откройте условие.",
    show: `Сейчас выступает ${team.name}.\nКатастрофа: ${a.crisis || "комплект не собран"}\nУсловие: ${a.condition || "нет"}\nГоворит командир и называет силы отряда. 90 секунд. Потом вопросы из зала. Повтор и оскорбления снимайте.`,
    final: "Круг аплодисментов по именам команд. Приз победителю. Номинации: кризисный менеджер, подозрительный план, нельзя давать микрофон, сольная карьера.",
  };
  return scripts[step] || "";
}

function hallCopy() {
  const live = state.live;
  const team = teamMeta(state, live.team);
  const a = state.assignment[live.team] || {};
  if (live.step === "show" && live.showTimer) {
    return { kicker: team.name, title: a.crisis || "Выступление", sub: "90 секунд", timer: true, symbol: live.team };
  }
  if (live.step === "show") {
    return { kicker: team.name, title: a.crisis || "Вопросы", sub: "Вопросы из зала", timer: false, symbol: live.team };
  }
  const titles = {
    deal: ["Сбор", "Найдите свою команду", "Символ на карточке"],
    names: ["Знакомство", "Имя и инструмент", "Навык можно назвать как подсказку"],
    roles: ["Спецотряд", "Соберите персонажей", "Потом сдайте карточки ведущему"],
    plan: [live.conditionOpen ? "Условие" : "Катастрофа", live.conditionOpen ? "Откройте второй конверт" : "Соберите план", live.conditionOpen ? "Условие подачи" : "Первый конверт уже можно открыть"],
    final: ["Финал", "Аплодисменты", "Победителя выбирает зал"],
  };
  const t = titles[live.step] || titles.deal;
  return { kicker: t[0], title: t[1], sub: t[2], timer: live.left > 0 || live.running, symbol: null };
}

function renderHall() {
  document.body.classList.add("hall");
  const c = hallCopy();
  document.getElementById("app").innerHTML = `
    <div class="hall-screen">
      <img src="logo.svg" alt="">
      <div class="hall-kicker">${c.kicker}</div>
      ${c.symbol != null ? `<div class="hall-symbol">${logoHtml(state, c.symbol)}</div>` : ""}
      <div class="hall-title">${c.title}</div>
      <div class="hall-sub">${c.sub}</div>
      ${c.timer ? `<div class="hall-timer">${fmt(state.live.left)}</div>` : ""}
    </div>`;
}

function render() {
  if (HALL) return renderHall();
  if (location.hash === "#host") renderHost();
  else if (location.hash === "#rules") renderRules();
  else renderPrep();
}

function bind() {
  document.body.addEventListener("click", (e) => {
    const t = e.target.closest("button, label");
    if (!t) return;
    if (t.id === "to-host") { location.hash = "#host"; render(); }
    if (t.id === "to-prep") { location.hash = ""; render(); }
    if (t.id === "to-rules") { location.hash = "#rules"; render(); }
    if (t.id === "open-hall") window.open("index.html?view=hall", "ingenium-hall");
    if (t.id === "gen" || t.id === "reshuffle") generate();
    if (t.id === "print") printPack();
    if (t.id === "save") download("ingenium-party.json", JSON.stringify(state, null, 2), "application/json");
    if (t.dataset.step) { state.live.step = t.dataset.step; state.live.showTimer = t.dataset.step === "show"; persist(); }
    if (t.dataset.team) { state.live.team = +t.dataset.team; state.live.showTimer = true; persist(); }
    if (t.id === "questions") { state.live.showTimer = false; state.live.running = false; persist(); }
    if (t.id === "t-names") startTimer(60);
    if (t.id === "t-roles") startTimer(300);
    if (t.id === "t-plan") { state.live.conditionOpen = false; startTimer(360); }
    if (t.id === "t-show") { state.live.showTimer = true; startTimer(90); }
    if (t.id === "t-stop") { state.live.running = false; persist(); }
    if (t.dataset.add) {
      state[t.dataset.add].push("");
      if (t.dataset.add === "teamNames") ensureLogos(state);
      persist();
    }
    if (t.dataset.del) {
      state[t.dataset.del].splice(+t.dataset.i, 1);
      if (t.dataset.del === "teamNames") state.teamLogos.splice(+t.dataset.i, 1);
      persist();
    }
  });
  document.body.addEventListener("input", (e) => {
    const el = e.target;
    if (el.id === "people" || el.id === "teams" || el.id === "spare" || el.id === "cardsPerTeam") {
      state[el.id] = num(el.value);
      saveLive(state);
      const h = hint(state.people);
      const hintEl = document.querySelector(".hint");
      if (hintEl) hintEl.textContent = `Целых команд по 6: ${h.full}, остаток ${h.rest}. Обычно команд: ${h.suggest}. Сейчас комплектов: ${kitCount(state)}.`;
    }
    if (el.dataset.list) {
      state[el.dataset.list][+el.dataset.i] = el.value;
      saveLive(state);
    }
  });
  document.body.addEventListener("change", (e) => {
    const el = e.target;
    if (el.dataset.check) { state.checklist[el.dataset.check] = el.checked; persist(); }
    if (el.dataset.kitCrisis != null) {
      const i = +el.dataset.kitCrisis;
      state.assignment = ensureAssignment(state);
      if (el.value && state.assignment.some((a, j) => j !== i && a.crisis === el.value)) {
        alert("Эта катастрофа уже стоит у другой команды.");
        render();
        return;
      }
      state.assignment[i].crisis = el.value;
      persist();
    }
    if (el.dataset.kitCond != null) {
      state.assignment = ensureAssignment(state);
      state.assignment[+el.dataset.kitCond].condition = el.value;
      persist();
    }
    if (el.dataset.kitLock != null) {
      state.assignment = ensureAssignment(state);
      state.assignment[+el.dataset.kitLock].locked = el.checked;
      persist();
    }
    if (el.dataset.logoPreset != null && el.value) {
      ensureLogos(state);
      state.teamLogos[+el.dataset.logoPreset] = { type: "preset", id: el.value };
      persist();
    }
    if (el.dataset.logoUrl != null) {
      ensureLogos(state);
      const src = el.value.trim();
      state.teamLogos[+el.dataset.logoUrl] = src ? { type: "image", src } : defaultLogo(+el.dataset.logoUrl);
      persist();
    }
    if (el.dataset.logoFile != null && el.files[0]) {
      const i = +el.dataset.logoFile;
      shrinkImage(el.files[0], (src) => {
        ensureLogos(state);
        state.teamLogos[i] = { type: "image", src };
        persist();
      });
    }
    if (el.id === "load" && el.files[0]) {
      el.files[0].text().then((txt) => {
        const data = JSON.parse(txt);
        state = { ...fresh(), ...data, live: data.live || fresh().live };
        migrateRoles(state);
        state.assignment = ensureAssignment(state);
        ensureLogos(state);
        persist();
      }).catch(() => alert("Файл вечеринки не открылся."));
    }
  });
  window.addEventListener("storage", (e) => {
    if (e.key !== STORE) return;
    state = loadLive() || state;
    if (HALL) renderHall();
  });
  window.addEventListener("hashchange", render);
}

function selfCheck() {
  console.assert(hint(35).full === 5 && hint(35).rest === 5 && hint(35).suggest === 6, "hint");
  const s = fresh();
  s.teams = 6; s.spare = 2;
  const a = assign(s);
  console.assert(a.length === 8, "kits");
  console.assert(new Set(a.map((x) => x.crisis)).size === 8, "unique crises");
  s.assignment = a;
  s.assignment[0].locked = true;
  const kept = s.assignment[0].crisis;
  const b = assign(s);
  console.assert(b[0].crisis === kept && b[0].locked, "lock");
  console.assert(PRESETS.allegro.word === "Allegro" && PRESETS.pizz.word === "pizz." && PRESETS.sfz.word === "sfz", "words");
}

selfCheck();
bind();
if (state.live.running) arm();
render();
if (HALL) setInterval(() => { const next = loadLive(); if (next) { state = next; renderHall(); } }, 400);
