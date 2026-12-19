// Fight Camp XP, HUD look: log workouts for XP, lose XP for missed days, with a fighter quote that changes once you've trained.
const DAY = 86400000;
const dayAt = (year, month, day) => Date.UTC(year, month - 1, day) / DAY;
const FORMATS = new Map(), formatOf = (locale, options) => { const key = locale + JSON.stringify(options); if (!FORMATS.has(key)) FORMATS.set(key, new Intl.DateTimeFormat(locale, options)); return FORMATS.get(key); };
const dayOf = (when, zone) => {
  if (typeof when === "string" && /^\d{4}-\d{2}-\d{2}([T ][\d:.]+)?$/.test(when)) return dayAt(+when.slice(0, 4), +when.slice(5, 7), +when.slice(8, 10));
  if (typeof when === "number" && Math.abs(when) < 1e7) return when;
  const date = new Date(typeof when === "number" && when >= 1e9 && when < 4e9 ? when * 1000 : when ?? NaN), p = {};
  if (isNaN(date)) return NaN;
  for (const { type, value } of formatOf("en-US", { timeZone: zone, year: "numeric", month: "numeric", day: "numeric" }).formatToParts(date)) p[type] = +value;
  return dayAt(p.year, p.month, p.day);
};
const partsOf = day => { const d = new Date(day * DAY); return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, n: d.getUTCDate(), weekday: d.getUTCDay() }; };
const sayDay = (day, locale, options = { weekday: "short", month: "short", day: "numeric" }) => formatOf(locale, { ...options, timeZone: "UTC" }).format(new Date(day * DAY));
const count = (n, one, many = one + "s") => n + " " + (+n === 1 ? one : many);

// The rules of the game.
const GAIN = 100, BONUS = 10, BONUS_MAX = 50, EXTRA = 50, MAX_A_DAY = 3, LOSS = 50;
const GROUND = "#050B14", INK = "#E6F7FF", CYAN = "#3FD8FF", RED = "#FF5C5C", AMBER = "#FFB547", GRAY = "#BFEAF7CC", MUTED = "#BFEAF799";
const TRACK = { color: CYAN, opacity: 0.16 };

// Quotes from great boxers and UFC fighters. BEFORE shows until today's workout is logged, AFTER once it is.
const BEFORE = [
  ["Suffer now, and live the rest of your life as a champion.", "Muhammad Ali"],
  ["Discipline is doing what you hate to do, but doing it like you love it.", "Mike Tyson"],
  ["A champion is someone who gets up when he can't.", "Jack Dempsey"],
  ["There's no talent here. This is hard work. This is obsession.", "Conor McGregor"],
  ["You get better on the days when you don't want to go, but you go anyway.", "Georges St-Pierre"],
  ["Someone has to be best in the world. Why not you?", "Ronda Rousey"],
  ["The more you seek the uncomfortable, the more you will become comfortable.", "Conor McGregor"],
];
const AFTER = [
  ["Hard work, dedication.", "Floyd Mayweather"],
  ["Float like a butterfly, sting like a bee.", "Muhammad Ali"],
  ["We're not here to take part. We're here to take over.", "Conor McGregor"],
  ["My absolute worst day is better than their best.", "Ronda Rousey"],
  ["Progress only comes in small, incremental portions.", "Georges St-Pierre"],
  ["My life consists of training, religion, sleep and meals.", "Khabib Nurmagomedov"],
  ["Passion first, and everything will fall into place.", "Holly Holm"],
];
// A new random pick every 6 hours, the same at each render of that slot.
const quoteFor = (ctx, r) => { const list = r.done ? AFTER : BEFORE, slot = Math.floor(new Date(ctx.now).getHours() / 6), n = ((r.today * 4 + slot) * 2654435761) % 4294967296; return list[Math.floor(n / 4294967296 * list.length)]; };

const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const system = ({ ground = { light: "#FFFFFF", dark: "#1F1F1F" }, well = { light: "#F4F4F4", dark: "#2C2C2C" }, ink = { light: "#1A1A1A", dark: "#EFEFEF" }, gray = { light: "#1A1A1AB3", dark: "#EFEFEFB3" }, accent = ink, muted = { light: "#1A1A1A9E", dark: "#EFEFEF8C" } } = {}) => {
  const t = (s, font, weight, o = {}) => Text(String(s), { font, weight, color: ink, lineLimit: 1, ...o }), pill = (label, color, { icon, font = 15, ...o }) => HStack({ spacing: 6, clip: "capsule", ...o }, icon ? Icon(icon, { font: 17, weight: "semibold", color }) : null, t(label, font, "semibold", { color, padding: { trailing: icon ? 4 : 0 } }));
  return { ground, well, ink, gray, accent, muted, t, second: (s, font = 15, o = {}) => t(s, font, "regular", { color: gray, ...o }),
    main: (label, action, args, o = {}) => Button({ action, args }, pill(label, ground, { height: 40, padding: { horizontal: 16 }, background: ink, ...o })),
    quiet: (label, action, args, o = {}) => Button({ action, args }, pill(label, ink, { height: 32, padding: { horizontal: 12 }, border: { color: { color: ink, opacity: 0.2 }, width: 1 }, ...o })),
    round: (icon, label, action, args, o = {}) => Button({ action, args }, Icon(icon, { label, font: 17, color: gray, width: 32, height: 32, ...o })),
    tile: (name, o = {}) => Icon(name, { font: 20, color: accent, width: 36, height: 36, background: well, cornerRadius: 12, ...o }),
    hero: (label, value, font = 34, o = {}) => VStack({ align: "leading", spacing: 2 }, t(label, 15, "regular", { color: gray }), t(value, font, "bold", { contentTransition: "numericText", accentable: true, ...o })),
    pair: (title, line, font = 15, o = {}) => VStack({ align: "leading", spacing: font > 13 ? 6 : 4, maxWidth: "infinity", frameAlign: "leading" }, t(title, font, "semibold", o), line ? t(line, font, "regular", { color: gray, ...o }) : null),
    chip: (value, font = 15, o = {}) => t(value, font, "bold", { color: ground, background: accent, cornerRadius: 10, height: 36, padding: { horizontal: 8 }, ...o }),
    box: (o, ...kids) => VStack({ align: "leading", spacing: 6, padding: 12, background: well, cornerRadius: 16, ...o }, kids),
    root: { containerBackground: { linear: [ground, ground] }, tint: accent, color: ink, lineGap: 3, padding: 4, ...FULL } }; };
const { t, second, root } = system({ ground: GROUND, well: "#0C1A2A", ink: INK, gray: GRAY, accent: CYAN, muted: MUTED });

// The HUD ground: deep navy to black, with faint scan lines, edge to edge.
const draw = (d, w, h, paint) => Path({ d, width: w, height: h, ...paint });
const scanlines = (w, h, gap = 4, color = "#FFFFFF12") => { const p = Math.max(gap, 2, h / 98), d = []; for (let y = p / 2; y < h; y += p) d.push(["M", 0, Math.round(y / h * 1e4) / 1e4], ["L", 1, Math.round(y / h * 1e4) / 1e4]); return draw(d, w, h, { stroke: color, lineWidth: p / 2 }); };
const hud = (ctx, body) => ZStack({ ...root, fullBleed: true, padding: 0 },
  Rectangle({ fill: { linear: ["#0B2236", "#03070D"], from: "topLeading", to: "bottomTrailing" } }),
  scanlines(ctx.width, ctx.height, 4, "#3FD8FF0D"), body);

// Level 1 needs 200 XP, each next level 50 more.
const levelOf = xp => { let level = 1, need = 200, into = xp; while (into >= need) { into -= need; level++; need += 50; } return { level, into, need }; };

// Walks the log from the first workout to today: XP for each workout day, XP lost for each day missed.
const tally = ctx => {
  const today = dayOf(ctx.now, ctx.timeZone), log = ctx.state.log || {};
  const days = Object.keys(log).map(Number).filter(d => log[d] > 0 && d <= today);
  const r = { today, start: null, xp: 0, before: 0, run: 0, delta: {}, missed: 0, lost: 0, done: log[today] || 0 };
  if (days.length) {
    r.start = Math.min(...days);
    for (let d = r.start; d <= today; d++) {
      if (d === today) r.before = r.xp;
      const n = Math.min(log[d] || 0, MAX_A_DAY);
      if (n) { r.run++; const g = GAIN + Math.min(BONUS_MAX, BONUS * (r.run - 1)) + EXTRA * (n - 1); r.xp += g; r.delta[d] = g; r.missed = 0; r.lost = 0; }
      else if (d < today) { const x = Math.max(0, r.xp - LOSS); r.delta[d] = x - r.xp; r.lost += r.xp - x; r.xp = x; r.run = 0; r.missed++; }
    }
  }
  return { ...r, ...levelOf(r.xp), was: levelOf(r.before).level };
};

// The line that says how today stands.
const status = r => {
  const g = r.delta[r.today] || 0;
  if (g) return { text: (r.level > r.was ? "Level up · +" + g + " XP" : "+" + g + " XP today"), color: CYAN };
  if (r.missed) return { text: r.lost ? "−" + r.lost + " XP lost" : "Missed " + (r.missed === 1 ? "yesterday" : count(r.missed, "day")), color: RED };
  if (r.start !== null) return { text: "−" + Math.min(LOSS, r.xp) + " XP at midnight", color: AMBER };
  return { text: "+" + GAIN + " XP to start", color: CYAN };
};

// How many workouts in a row reach xp, with the streak bonus.
const workoutsFor = (xp, run) => { let n = 0, got = 0; while (got < xp && n < 99) { run++; n++; got += GAIN + Math.min(BONUS_MAX, BONUS * (run - 1)); } return n; };

// The HUD ring: a tick scale in 10% steps of the level, a faint track, the XP arc with a soft glow, the level in the middle.
const ring = (d, r, { ticks = true } = {}) => {
  const k = Math.min(1, r.into / r.need), tl = ticks ? Math.max(4, Math.round(d * 0.06)) : 0, gap = ticks ? Math.max(3, Math.round(d * 0.035)) : 2;
  const w = Math.max(5, Math.round(d * 0.07)), td = d - 6 - tl, a = d - 6 - 2 * tl - 2 * gap - w, n = d >= 120 ? 60 : 40, C = Math.PI * td, inner = a - w - 6;
  const font = d >= 140 ? 48 : d >= 90 ? 34 : 28, dash = { lineWidth: tl, lineCap: "butt", dash: [1.5, C / n - 1.5], rotation: -90, width: td, height: td };
  return ZStack({ width: d, height: d, label: "Level " + r.level + ", " + r.into + " of " + r.need + " XP" },
    Ellipse({ fill: { radial: [{ color: CYAN, opacity: 0.24 }, { color: CYAN, opacity: 0.08 }, { color: CYAN, opacity: 0 }], radius: d / 2 }, width: d, height: d }),
    ticks ? Circle({ stroke: { color: CYAN, opacity: 0.45 }, lineWidth: 1, width: d - 1, height: d - 1 }) : null,
    ticks ? Circle({ stroke: { color: CYAN, opacity: 0.22 }, ...dash }) : null,
    ticks && k > 0 ? Circle({ trim: [0, k], stroke: CYAN, ...dash }) : null,
    Circle({ trim: [0, 1], stroke: TRACK, lineWidth: w, width: a, height: a }),
    ticks && k > 0 ? Circle({ trim: [0, k], stroke: { color: CYAN, opacity: 0.25 }, lineWidth: w + 8, lineCap: "round", rotation: -90, width: a, height: a }) : null,
    k > 0 ? Circle({ trim: [0, k], stroke: CYAN, lineWidth: w, lineCap: "round", rotation: -90, width: a, height: a, accentable: true, shadow: { color: CYAN, radius: 8, x: 0, y: 0 } }) : null,
    d >= 100 ? Circle({ stroke: { color: CYAN, opacity: 0.5 }, lineWidth: 1.5, dash: [4, 3], width: inner, height: inner }) : null,
    t(r.level, font, "bold", { contentTransition: "numericText", accentable: true, minScale: 0.5, width: Math.round((d >= 100 ? inner : a - w) * 0.72) }));
};
const readout = (r, font, o = {}) => t(r.into + "/" + r.need + " XP", font, "semibold", { color: CYAN, design: "monospaced", minScale: 0.6, ...o });

// 1 day as a square: cyan with a check for a workout, red dash for a missed day, a cyan ring for today.
const cell = (r, d, sq, locale) => {
  const done = (r.delta[d] || 0) > 0, missed = !done && r.start !== null && d >= r.start && d < r.today, open = d === r.today && !done;
  const rad = Math.round(sq / 4), name = sayDay(d, locale, { weekday: "long" }) + ", " + (done ? "workout" : missed ? "missed" : open ? "not yet" : "no workout");
  return ZStack({ width: sq, height: sq, label: name },
    RoundedRectangle({ fill: done ? CYAN : missed ? { color: RED, opacity: 0.22 } : TRACK, radius: rad }),
    open ? RoundedRectangle({ stroke: CYAN, lineWidth: 2, radius: rad }) : null,
    done && sq >= 24 ? Icon("check", { font: 17, weight: "bold", color: GROUND }) : null,
    missed ? Capsule({ fill: RED, width: Math.round(sq * 0.45), height: 3 }) : null);
};
const strip = (r, days, sq, letters, deltas, locale) => HStack({ spacing: 0, maxWidth: "infinity" }, days.map((d, i) => {
  const v = r.delta[d] || 0, now = d === r.today, letter = sayDay(d, locale, { weekday: "narrow" });
  return [VStack({ spacing: 4 },
    letters ? (now ? t(letter, 13, "semibold", { fixedSize: true }) : second(letter, 13, { fixedSize: true })) : null,
    cell(r, d, sq, locale),
    deltas ? t(v > 0 ? "+" + v : v < 0 ? "−" + -v : "0", 13, "semibold", { color: v > 0 ? CYAN : RED, hidden: !v, fixedSize: true }) : null),
  i < days.length - 1 ? Spacer({ minLength: 0 }) : null];
}));

const undo = (side, r) => Button({ action: "undo", hidden: !r.done }, Icon("arrow-bend-up-left", { label: "Undo", font: 17, weight: "semibold", color: INK, width: side, height: side, border: { color: { color: CYAN, opacity: 0.4 }, width: 1 }, clip: "circle" }));
const buttons = (r, h, label = "Log workout", icon = null, margin = { horizontal: -4, bottom: -4 }) => HStack({ spacing: 8, maxWidth: "infinity", margin },
  Button({ action: "log", hidden: r.done >= MAX_A_DAY }, HStack({ spacing: 6, height: h, maxWidth: "infinity", background: { color: CYAN, opacity: 0.16 }, border: { color: CYAN, width: 1.5 }, clip: "capsule" },
    icon ? Icon(icon, { font: 17, weight: "semibold", color: CYAN, label: "Workout" }) : null, t(label, 15, "semibold", { color: CYAN, padding: { trailing: icon ? 4 : 0 } }))),
  undo(h, r));

// The quote and who said it.
const quoteText = (q, font, lines) => VStack({ align: "leading", spacing: font > 13 ? 8 : 4, maxWidth: "infinity", frameAlign: "leading" },
  t("“" + q[0] + "”", font, "regular", { lineLimit: lines, maxWidth: "infinity", frameAlign: "leading" }),
  t("— " + q[1], 13, "regular", { color: MUTED, minScale: 0.8 }));

widget = {
  layout: 2,
  initialState: { log: {} },
  refreshMinutes: 720,
  timeline(ctx) {
    const d = new Date(ctx.now), at = [];
    for (let i = 0; i <= 2; i++) for (const h of [0, 6, 12, 18]) at.push(new Date(d.getFullYear(), d.getMonth(), d.getDate() + i, h).getTime() + 1000);
    return at.filter(x => x > ctx.now).map(x => ({ at: x, state: {} }));
  },
  relevantNow(ctx) { const r = tally(ctx); return r.start !== null && !r.done && new Date(ctx.now).getHours() >= 18; },
  actions: {
    log(ctx) { const s = ctx.state, d = dayOf(ctx.now, ctx.timeZone), log = s.log || {}; if ((log[d] || 0) >= MAX_A_DAY) return; s.log = { ...log, [d]: (log[d] || 0) + 1 }; },
    undo(ctx) { const s = ctx.state, d = dayOf(ctx.now, ctx.timeZone), log = { ...(s.log || {}) }; if (!log[d]) return; if (log[d] > 1) log[d]--; else delete log[d]; s.log = log; },
  },
  render(ctx) {
    const f = ctx.family, r = tally(ctx), W = ctx.width - 40, s = status(r), loc = ctx.locale, q = quoteFor(ctx, r);
    const card = { spacing: 0, align: "leading", padding: 20, ...FULL }, gap = (n = 12) => Spacer({ minLength: n });
    const fire = () => Icon("fire", { font: 17, style: "fill", color: r.run ? AMBER : "#E6F7FF66", effect: { value: r.done }, label: "day streak" });
    const days = n => Array.from({ length: n }, (_, i) => r.today - n + 1 + i);

    if (f === "small") {
      const lost = !r.done && r.missed && r.lost;
      const flag = lost ? t("−" + r.lost, 15, "semibold", { color: RED, minScale: 0.7, label: r.lost + " XP lost" })
        : HStack({ spacing: 4, hidden: !r.run }, t(r.run, 15, "semibold"), fire());
      return hud(ctx, VStack(card,
        second("Workout level"), gap(4),
        HStack({ spacing: 10, maxWidth: "infinity" }, ring(56, r, { ticks: false }),
          VStack({ align: "leading", spacing: 4, maxWidth: "infinity", frameAlign: "leading" }, flag, t(r.into + " XP", 13, "regular", { color: CYAN, design: "monospaced", minScale: 0.8 }))),
        gap(8), buttons(r, 36, "Log", "barbell")));
    }

    if (f === "medium") {
      const LW = 122;
      return hud(ctx, HStack({ ...card, spacing: 20, align: "top" },
        VStack({ align: "leading", spacing: 0, width: LW, maxHeight: "infinity" },
          HStack({ spacing: 0, align: "top", maxWidth: "infinity" }, ring(76, r), Spacer({ minLength: 8 }),
            VStack({ align: "trailing", spacing: 8 }, Icon("boxing-glove", { font: 28, style: "duotone", color: CYAN, label: "Fight camp" }),
              HStack({ spacing: 4, hidden: !r.run }, t(r.run, 13, "semibold"), fire()))),
          gap(8), buttons(r, 36, "Log", "plus", { leading: -4, bottom: -4 })),
        VStack({ align: "leading", spacing: 0, ...FULL },
          VStack({ align: "leading", spacing: 8, maxWidth: "infinity" }, t(s.text, 13, "semibold", { color: s.color, minScale: 0.8 }), quoteText(q, 13, 4)),
          Spacer({ minLength: 0 }))));
    }

    const top = d => HStack({ spacing: 16, align: "center", maxWidth: "infinity" }, ring(d, r),
      VStack({ align: "leading", spacing: 6, maxWidth: "infinity", frameAlign: "leading" },
        second("Workout level"),
        readout(r, 20),
        t(s.text, 15, "semibold", { color: s.color, lineLimit: 2 }),
        HStack({ spacing: 6 }, t(r.run ? r.run + "-day streak" : "No streak", 13, "semibold"), fire()),
        second((r.need - r.into) + " XP to level " + (r.level + 1), 13, { lineLimit: 2 })));
    const quoteBlock = () => HStack({ spacing: 10, align: "top", maxWidth: "infinity" },
      Icon("quotes", { font: 17, style: "fill", color: CYAN, label: "Quote" }), quoteText(q, 15, 3));
    const rules = () => HStack({ spacing: 8, maxWidth: "infinity", align: "top" },
      [["+" + GAIN + " XP", "a workout", CYAN], ["Up to +50", "streak bonus", CYAN], ["−" + LOSS + " XP", "missed day", RED]].map(([a, b, c]) =>
        VStack({ align: "leading", spacing: 4, maxWidth: "infinity", frameAlign: "leading" }, t(a, 13, "semibold", { color: c }), second(b, 13))));
    const two = (deltas, sq) => { const all = days(14); return VStack({ align: "leading", spacing: 8, maxWidth: "infinity" }, second("Last 14 days", 15),
      strip(r, all.slice(0, 7), sq, true, deltas, loc), strip(r, all.slice(7), sq, false, deltas, loc)); };
    const road = () => {
      const steps = []; let left = r.need - r.into, need = r.need;
      for (let k = 1; k <= 3; k++) { steps.push({ lv: r.level + k, xp: left, n: workoutsFor(left, r.run) }); need += 50; left += need; }
      return VStack({ align: "leading", spacing: 8, maxWidth: "infinity" }, second("Next levels", 15),
        HStack({ spacing: 8, maxWidth: "infinity", align: "top" }, steps.map((p, i) => VStack({ align: "leading", spacing: 8, maxWidth: "infinity", frameAlign: "leading" },
          t("Level " + p.lv, 15, "semibold", { color: i ? INK : CYAN }),
          VStack({ align: "leading", spacing: 4 }, second(count(p.n, "workout"), 13), t(p.xp + " XP", 13, "regular", { color: MUTED, design: "monospaced" }))))));
    };

    if (f === "extraWide") {
      const CW = (W - 32) / 2;
      return hud(ctx, HStack({ ...card, spacing: 32, align: "top" },
        VStack({ align: "leading", spacing: 0, width: CW, maxHeight: "infinity" }, top(140), gap(), quoteBlock(), gap(), buttons(r, 44, "Log workout", null, { leading: -4, bottom: -4 })),
        VStack({ align: "leading", spacing: 0, width: CW, maxHeight: "infinity" }, two(true, 32), gap(), road(), gap(), rules())));
    }
    if (f === "extraLarge") return hud(ctx, VStack(card, top(140), gap(8), quoteBlock(), gap(8), two(false, 28), gap(8), road(), gap(8), buttons(r, 44)));
    return hud(ctx, VStack(card, top(120), gap(6), quoteBlock(), gap(6), strip(r, days(7), 24, true, false, loc), gap(6), buttons(r, 44)));
  },
  extraWide: ctx => widget.render(ctx),
  lockScreen: {
    circular: ctx => { const r = tally(ctx); return Gauge({ value: r.into, min: 0, max: r.need, valueLabel: String(r.level), label: "Lv", style: "circularCapacity" }); },
    rectangular: ctx => { const r = tally(ctx); return VStack({ align: "leading", spacing: 3, maxWidth: "infinity", frameAlign: "leading" },
      HStack({ spacing: 4 }, Icon("barbell", { font: 14, style: "fill" }), Text("Level " + r.level, { font: 15, weight: "semibold", lineLimit: 1 })),
      Text(r.into + " / " + r.need + " XP", { font: 15, lineLimit: 1, minScale: 0.6 }),
      Progress({ value: r.into, total: r.need })); },
    inline: ctx => { const r = tally(ctx); return Text("Level " + r.level + " · " + r.into + "/" + r.need + " XP"); },
  },
  control: ctx => { const r = tally(ctx); return { title: "Log workout", value: "Level " + r.level, icon: "barbell", action: "log" }; },
};
