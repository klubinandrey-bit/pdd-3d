export const tickets = [
  { id: 1, q: "Билет 1 (вопрос 17): Движение днём в ясную погоду. Какие световые приборы нужно включить?",
    time: "day", weather: "clear", place: "road",
    check: L => (L.drl || L.low || L.fogF) && !L.high && !L.fogR && !L.hazard,
    isInvalid: L => L.high || L.fogR || L.hazard || L.rev,
    ok: "Верно с первого раза! П. 19.5 ПДД: днём должны гореть ДХО, ближний свет или передние ПТФ.",
    fail: "Ошибка! П. 19.5 ПДД: днём включите ДХО, ближний свет или передние ПТФ (дальний и задний ПТФ запрещены)." },

  { id: 2, q: "Билет 2 (вопрос 17): Движение в тоннеле с искусственным освещением.",
    time: "tunnel", weather: "clear", place: "road",
    check: L => (L.low || L.high) && !L.fogR,
    isInvalid: L => L.fogR || L.drl || L.fogF || L.hazard,
    ok: "Верно с первого раза! П. 19.1 ПДД: в любом тоннеле (даже освещённом) обязателен ближний или дальний свет.",
    fail: "Ошибка! П. 19.1 ПДД: в тоннеле одних ДХО, габаритов или ПТФ недостаточно — сразу включайте ближний или дальний свет." },

  { id: 4, q: "Билет 4 (вопрос 17): Ночь, неосвещённая дорога, сильный туман. Выберите правильный свет.",
    time: "night", weather: "fog", place: "road",
    check: L => L.low && !L.high,
    isInvalid: L => L.high || L.drl || L.hazard,
    ok: "Верно с первого раза! В тумане ночью обязателен ближний свет (можно с ПТФ), а дальний слепит водителя.",
    fail: "Ошибка! В тумане ночью сразу включайте ближний свет фар (дальний слепит отражением, одних ДХО мало)." },

  { id: 7, q: "Билет 7 (вопрос 17): Вы вынужденно остановились в неположенном месте (аварийная остановка).",
    time: "day", weather: "clear", place: "road",
    check: L => L.hazard,
    isInvalid: L => L.low || L.high || L.drl || L.fogF || L.fogR,
    ok: "Верно с первого раза! П. 7.1 ПДД: при вынужденной остановке в запрещённом месте включается аварийная сигнализация.",
    fail: "Ошибка! П. 7.1 ПДД: при вынужденной остановке необходимо включить аварийную световую сигнализацию." },

  { id: 9, q: "Билет 9 (вопрос 17): Тёмное время суток, движение по освещённой улице населённого пункта.",
    time: "night", weather: "clear", place: "road",
    check: L => L.low && !L.high && !L.fogR,
    isInvalid: L => L.high || L.fogR || L.drl || L.hazard,
    ok: "Верно с первого раза! П. 19.1 и 19.2 ПДД: на освещённой улице в городе разрешён только ближний свет.",
    fail: "Ошибка! На освещённой дороге в городе включите ближний свет; дальний, ДХО и задний ПТФ не подходят." },

  { id: 14, q: "Билет 14 (вопрос 17): Стоянка на неосвещённой обочине ночью (машина исправна).",
    time: "night", weather: "clear", place: "shoulder",
    check: L => L.pos && !L.low && !L.high && !L.fogR && !L.hazard,
    isInvalid: L => L.low || L.high || L.fogR || L.drl || L.hazard,
    ok: "Верно с первого раза! П. 19.3 ПДД: при стоянке в темноте на неосвещённой обочине включаются габаритные огни.",
    fail: "Ошибка! П. 19.3 ПДД: при стоянке на обочине включите только габаритные огни." },

  { id: 16, q: "Билет 16 (вопрос 17): Ночь, загородная трасса, встречный автомобиль ближе 150 м.",
    time: "night", weather: "clear", place: "road",
    check: L => L.low && !L.high && !L.fogR,
    isInvalid: L => L.high || L.fogR || L.drl || L.hazard,
    ok: "Верно с первого раза! П. 19.2 ПДД: при встречном разъезде ближе 150 м включается ближний свет фар.",
    fail: "Ошибка! П. 19.2 ПДД: включите ближний свет фар (дальний слепит встречного водителя)." },

  { id: 19, q: "Билет 19 (вопрос 17): Движение днём в сильный дождь (недостаточная видимость).",
    time: "day", weather: "rain", place: "road",
    check: L => (L.low || L.high) && !L.hazard,
    isInvalid: L => L.drl || L.hazard,
    ok: "Верно с первого раза! П. 19.1 ПДД: в дождь обязательны фары ближнего или дальнего света (одних ДХО мало).",
    fail: "Ошибка! П. 19.1 ПДД: при недостаточной видимости включите ближний или дальний свет." },

  { id: 22, q: "Билет 22 (вопрос 17): Ваш автомобиль буксируют на гибкой сцепке днём в ясную погоду.",
    time: "day", weather: "clear", place: "road",
    check: L => L.hazard && !L.high && !L.fogR,
    isInvalid: L => L.low || L.high || L.drl || L.fogR,
    ok: "Верно с первого раза! П. 7.1 ПДД: на буксируемом ТС должна быть включена аварийная сигнализация.",
    fail: "Ошибка! П. 7.1 ПДД: включите аварийную световую сигнализацию." },

  { id: 25, q: "Билет 25 (вопрос 17): Можно ли использовать передние ПТФ вместо ближнего света днём? Включите этот режим.",
    time: "day", weather: "clear", place: "road",
    check: L => L.fogF && !L.low && !L.high && !L.fogR,
    isInvalid: L => L.low || L.high || L.drl || L.fogR || L.hazard,
    ok: "Верно с первого раза! П. 19.4 и 19.5 ПДД: днём передние ПТФ можно использовать вместо ближнего света.",
    fail: "Ошибка! Включите именно передние ПТФ (без ближнего/дальнего и ДХО)." },

  { id: 28, q: "Билет 28 (вопрос 17): Стоянка на обочине в тумане (недостаточная видимость). Какие огни должны гореть?",
    time: "day", weather: "fog", place: "shoulder",
    check: L => L.pos && !L.high && !L.hazard,
    isInvalid: L => L.high || L.hazard || L.drl,
    ok: "Верно с первого раза! П. 19.3 ПДД: в условиях недостаточной видимости при стоянке на обочине обязательны габаритные огни.",
    fail: "Ошибка! П. 19.3 ПДД: на обочине в тумане включите габаритные огни (дальний свет и аварийка здесь не требуются)." },

  { id: 10, q: "Билет 10 (вопрос 17): Вы начинаете обгон на загородной трассе днём и хотите предупредить водителя обгоняемого авто.",
    time: "day", weather: "clear", place: "road",
    check: (L, horn) => horn || L.high,
    isInvalid: (L, horn) => !horn && !L.high && (L.low || L.fogF || L.fogR || L.hazard),
    ok: "Верно с первого раза! П. 19.10 и 19.11 ПДД: вне населённого пункта разрешён звуковой сигнал или моргание дальним светом.",
    fail: "Ошибка! Нажмите звуковой сигнал (клаксон) или моргните дальним светом фар." },

  { id: 17, q: "Билет 17 (вопрос 17): В населённом пункте водитель соседней машины не видит вас и создаёт угрозу ДТП. Ваши действия?",
    time: "day", weather: "clear", place: "road",
    check: (L, horn) => horn,
    isInvalid: (L, horn) => !horn && (L.high || L.low || L.hazard || L.fogR),
    ok: "Верно с первого раза! П. 19.10 ПДД: в населённом пункте звуковой сигнал разрешён только для предотвращения ДТП.",
    fail: "Ошибка! Для предотвращения ДТП в населённом пункте необходимо подать звуковой сигнал (клаксон)." },

  { id: 31, q: "Билет 31 (вопрос 17): Сильный снегопад днём. Включите головной свет и задний ПТФ.",
    time: "day", weather: "snow", place: "road",
    check: L => L.fogR && (L.low || L.high),
    isInvalid: L => L.drl || L.hazard,
    ok: "Верно с первого раза! П. 19.7 ПДД: задний ПТФ разрешён только при недостаточной видимости вместе с головным светом.",
    fail: "Ошибка! В снегопад включите ближний свет фар и задний противотуманный фонарь." },

  { id: 35, q: "Билет 35 (вопрос 17): Вы ослеплены светом фар встречного автомобиля ночью. Ваши действия?",
    time: "night", weather: "clear", place: "road",
    check: L => L.hazard,
    isInvalid: L => L.high || L.fogR || L.drl,
    ok: "Верно с первого раза! П. 19.2 ПДД: при ослеплении включите аварийную сигнализацию и, не меняя полосы, остановитесь.",
    fail: "Ошибка! П. 19.2 ПДД: при ослеплении необходимо сразу включить аварийную сигнализацию." },

  { id: 39, q: "Билет 39 (вопрос 17): Ночь, неосвещённая загородная трасса, встречных и попутных машин нет.",
    time: "night", weather: "clear", place: "road",
    check: L => (L.low || L.high) && !L.fogR,
    isInvalid: L => L.fogR || L.drl || L.hazard,
    ok: "Верно с первого раза! П. 19.1 и 19.2 ПДД: вне населённого пункта без встречных авто разрешён дальний или ближний свет.",
    fail: "Ошибка! Включите ближний или дальний свет фар (задний ПТФ в ясную погоду запрещён)." }
];

export function initExam(state, applyEnv, checkPDD) {
  let cur = null, idx = 0, locked = false, total = 0, correct = 0;
  const box = document.getElementById("ticket-box");
  const qEl = document.getElementById("ticket-q");
  const scoreEl = document.getElementById("ticket-score");
  const bar = document.getElementById("pdd-bar");
  const msg = document.getElementById("pdd-msg");

  const updateScore = () => {
    scoreEl.textContent = `Счёт: ${correct} / ${total}`;
  };

  const load = () => {
    cur = tickets[idx++ % tickets.length];
    locked = false;
    state.time = cur.time;
    state.weather = cur.weather;
    state.place = cur.place || "road";

    document.querySelectorAll("#time-seg button").forEach(b => b.classList.toggle("active", b.dataset.val === cur.time));
    document.querySelectorAll("#weather-seg button").forEach(b => b.classList.toggle("active", b.dataset.val === cur.weather));
    document.querySelectorAll("#pos-seg button").forEach(b => b.classList.toggle("active", b.dataset.val === state.place));

    Object.keys(state.lights).forEach(k => state.lights[k] = false);
    state.hornUsed = false;
    state.manualPos = false;
    applyEnv();

    box.style.display = "block";
    qEl.textContent = cur.q;
    bar.className = "pdd-bar warn";
    msg.textContent = "Экзамен (с 1-й попытки): включите нужные световые приборы или сигнал.";
  };

  const onAction = () => {
    if (!cur || locked) return;
    const L = state.lights;
    const horn = Boolean(state.hornUsed);

    if (cur.check(L, horn)) {
      locked = true;
      total++;
      correct++;
      updateScore();
      bar.className = "pdd-bar ok";
      msg.textContent = cur.ok;
    } else if (cur.isInvalid && cur.isInvalid(L, horn)) {
      locked = true;
      total++;
      updateScore();
      bar.className = "pdd-bar danger";
      msg.textContent = cur.fail;
    }
  };

  document.getElementById("btn-exam-toggle").onclick = () => {
    if (box.style.display === "block") { box.style.display = "none"; cur = null; checkPDD(); }
    else load();
  };
  document.getElementById("btn-ticket-new").onclick = load;
  document.getElementById("btn-ticket-close").onclick = () => { cur = null; box.style.display = "none"; checkPDD(); };

  return onAction;
}
