// Saccoccia: the total in the file `saccoccia` of github.com/marcksim/saccoccia, and its last updates.
const RAW = "https://raw.githubusercontent.com/marcksim/saccoccia/", COMMITS = "https://api.github.com/repos/marcksim/saccoccia/commits?path=saccoccia&per_page=12";
const M = Modifier, { Normal, Medium, SemiBold } = FontWeight, middle = Alignment.CenterVertically, gap = Arrangement.spacedBy;
const K = { ground: ColorProvider("#6B2AA0", "#451B69"), ink: ColorProvider("#FFFFFF", "#FFFFFF"), soft: ColorProvider("#DED0EA", "#CBC0D5"), muted: ColorProvider("#DACAE7", "#B8A8C6"), accent: ColorProvider("#FFC9E1", "#FFC9E1"), onAccent: ColorProvider("#451B69", "#451B69"), track: ColorProvider("#844EB0", "#6E4D8A"), rim: ColorProvider("#F2A6C8", "#F2A6C8") };
const edge = ctx => (ctx.width < 150 || ctx.height < 130 ? 16 : 20);
const say = (text, size, weight, color, m = M, more) => Text(String(text), m, { fontSize: size, fontWeight: weight, color, letterSpacing: 0, maxLines: 1, overflow: TextOverflow.Ellipsis, ...more });
const heroSize = (value, room, most = 34) => [48, 34, 28].find(s => s <= most && [...String(value)].reduce((w, c) => w + (/[a-z .,:]/.test(c) ? 0.52 : c > '\u2E7F' ? 1 : 0.6), 0) * s <= room * 0.92) ?? 20;
const hero = (value, room, most = 34) => say(value, heroSize(value, room, most), FontWeight.Bold, K.ink, M, { fontFeatureSettings: "tnum" });
const disc = (icon, says, onClick, size = 36) => FilledIconButton(M.size(size), { onClick, colors: IconButtonDefaults.filledIconButtonColors({ containerColor: K.track, contentColor: K.ink }) }, Icon(icon, M.size(20), { bold: true, contentDescription: says }));
// The coin: a flat disc with a rim, the euro sign on it.
const coin = d => Box(M.size(d), { contentAlignment: Alignment.Center },
  Canvas(M.size(d), { viewport: [48, 48] }, c => { c.drawCircle({ color: K.accent, radius: 24, center: Offset(24, 24) }); c.drawCircle({ color: K.rim, radius: 19, center: Offset(24, 24), style: Stroke({ width: Math.max(2, d / 24) }) }); }),
  say("\u20AC", d >= 100 ? 48 : d >= 56 ? 28 : 20, FontWeight.Bold, K.onAccent));

widget = {
  initialState: { hist: [], failed: 0 },
  refreshMinutes: 60,
  leftOut: { small: ["refresh"] },
  async load(ctx) {
    const r = await fetch(RAW + "main/saccoccia");
    if (!r.ok) throw new Error("status " + r.status);
    const v = parseFloat(String(await r.text()).trim());
    if (!isFinite(v)) throw new Error("no number");
    let hist = [];
    try {   // the history: the value of each of the last 12 updates
      const c = await fetch(COMMITS);
      if (c.ok) {
        const list = (await c.json()).filter(x => x && x.sha && x.commit?.committer?.date).slice(0, 12);
        const vals = await Promise.all(list.map(x => fetch(RAW + x.sha + "/saccoccia").then(q => q.ok ? q.text() : "").catch(() => "")));
        hist = list.map((x, i) => ({ t: Date.parse(x.commit.committer.date), v: parseFloat(String(vals[i]).trim()) })).filter(h => isFinite(h.v) && isFinite(h.t)).reverse();
      }
    } catch (e) { hist = []; }
    if (!hist.length) { hist = (ctx.state.hist || []).slice(-11); if (!hist.length || hist[hist.length - 1].v !== v) hist.push({ t: ctx.now, v }); }
    else if (hist[hist.length - 1].v !== v) hist.push({ t: ctx.now, v });
    ctx.state.hist = hist.slice(-12);
  },
  actions: { async refresh(ctx) { try { await widget.load(ctx); ctx.state.failed = 0; } catch (e) { ctx.state.failed = (ctx.state.failed || 0) + 1; } } },
  render(ctx) {
    const E = edge(ctx), W = ctx.width, H = ctx.height, room = W - 2 * E, hist = ctx.state.hist || [], last = hist[hist.length - 1], prev = hist[hist.length - 2];
    const money = (v, d) => new Intl.NumberFormat(ctx.locale, { style: "currency", currency: "EUR", minimumFractionDigits: d, maximumFractionDigits: d }).format(v);
    const time = t => new Intl.DateTimeFormat(ctx.locale, { hour: "numeric", minute: "2-digit", hour12: ctx.units?.hours === 12, timeZone: ctx.timeZone }).format(new Date(t));
    const value = last ? money(last.v, 0) : null, diff = last && prev ? last.v - prev.v : 0, s = Math.sign(+diff.toFixed(2));
    const change = last && prev ? Row({ horizontalArrangement: gap(4), verticalAlignment: middle },
      say(money(Math.abs(diff), 2), 15, Medium, K.accent, M, { fontFeatureSettings: "tnum" }),
      Icon(["arrowDown", "minus", "arrowUp"][s + 1], M.size(20), { tint: K.accent, bold: true, contentDescription: ["Down", "Same", "Up"][s + 1] })) : null;
    const exact = last ? say(money(last.v, 2), 15, Normal, K.soft, M, { fontFeatureSettings: "tnum" }) : null;
    const note = say(ctx.loadError || ctx.state.failed ? "No total now" : "Getting total", 20, FontWeight.Bold, K.ink, M, { maxLines: 2 });
    const label = m => say("Saccoccia", 15, Normal, K.soft, m);
    const refresh = disc("arrowClockwise", "Refresh", action("refresh"));
    const root = x => Surface({ color: K.ground, contentColor: K.ink }, x);
    const chart = m => Chart(m, { type: "line", data: hist.map(h => h.v), color: K.accent, lineWidth: 2.5, xAxis: false, yAxis: false, fill: { from: 0.25, to: 0 }, mark: { at: -1, dot: 10 } });
    // flat: 1 row
    if (H < 170 && W >= 250) return root(Row(M.fillMaxSize().padding({ horizontal: E, vertical: 8 }), { horizontalArrangement: gap(12), verticalAlignment: middle },
      coin(44), Column(M.weight(1), label(), last ? hero(value, room - 104 - (W >= 330 ? 100 : 0)) : note),
      W >= 330 ? change : null, refresh));
    // small: the coin, the name, the total, its last change
    if (W < 250 && H < 280) return root(Column(M.fillMaxSize().padding(E), coin(44), Spacer(M.weight(1)), label(), last ? hero(value, room) : note, H >= 190 ? change : null));
    // wide: the coin beside the total; from 330 wide the history beside
    if (H < 280) return root(Column(M.fillMaxSize().padding(E), Row(M.fillMaxWidth(), { verticalAlignment: middle }, label(M.weight(1)), refresh), Spacer(M.weight(1)),
      Row(M.fillMaxWidth(), { horizontalArrangement: gap(16), verticalAlignment: middle }, coin(64),
        Column(M.weight(1), { verticalArrangement: gap(4) }, last ? hero(value, room - 80 - (W >= 330 && hist.length >= 3 ? 116 : 0), 48) : note, change ?? exact),
        W >= 330 && hist.length >= 3 ? chart(M.size(100, 64)) : null), Spacer(M.weight(1))));
    // tall and large: coin and refresh, the total, then the history of the last updates
    const low = hist.length ? Math.min(...hist.map(h => h.v)) : 0, high = hist.length ? Math.max(...hist.map(h => h.v)) : 0;
    const range = hist.length >= 2 && H >= 340 ? (W >= 250
      ? Row(M.fillMaxWidth(), { verticalAlignment: middle }, say("Min " + money(low, 0), 13, Normal, K.muted, M.weight(1)), say("Max " + money(high, 0), 13, Normal, K.muted))
      : Column({ verticalArrangement: gap(4) }, say("Min " + money(low, 0), 13, Normal, K.muted), say("Max " + money(high, 0), 13, Normal, K.muted))) : null;
    const lower = hist.length >= 3 ? chart(M.weight(1).fillMaxWidth().padding({ vertical: 8 })) : Box(M.weight(1).fillMaxWidth(), { contentAlignment: Alignment.Center }, coin(Math.max(56, Math.min(room, H - 2 * E - 170, 160))));
    return root(Column(M.fillMaxSize().padding(E), { verticalArrangement: gap(4) },
      Row(M.fillMaxWidth(), { verticalAlignment: Alignment.Top }, coin(W >= 250 ? 56 : 44), Spacer(M.weight(1)), refresh), Spacer(M.height(4)),
      label(), last ? hero(value, room, 48) : note,
      room >= 190 ? Row({ horizontalArrangement: gap(12), verticalAlignment: middle }, exact, change) : Column({ verticalArrangement: gap(4) }, exact, change),
      lower, range));
  },
};
