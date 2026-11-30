// Interactive demonstrations. Everything runs in the browser; nothing is sent anywhere.
// 1. 3PL curve   2. Representative game + adaptive staircase   3. Practice vs transfer   4. Voice pipeline + illustrative fusion
(() => {
  const $ = (s) => document.querySelector(s);
  const INK = '#15140f', MUTED = '#6f6a5f', RULE = '#d8d2c5', CY = '#c2401c', RO = '#1d5f5b', MU = '#3f3b8f';
  const f = (n) => Number(n.toFixed(2));
  const bind = (id, fn) => { const el = $('#' + id); if (!el) return () => 0; const out = $('#o-' + id.slice(2)); const upd = () => { if (out) out.textContent = el.value; fn(); }; el.addEventListener('input', upd); return () => Number(el.value); };
  const axis = (x0, y0, x1, y1) => `<line x1="${x0}" y1="${y0}" x2="${x1}" y2="${y0}" stroke="${INK}" stroke-width="1"/><line x1="${x0}" y1="${y0}" x2="${x0}" y2="${y1}" stroke="${INK}" stroke-width="1"/>`;
  const t = (x, y, s, o = {}) => `<text x="${f(x)}" y="${f(y)}" font-size="${o.size || 11}" font-family="${o.mono === false ? 'Inter' : 'Plex Mono'}" fill="${o.fill || MUTED}" paint-order="stroke" stroke="#fbfaf6" stroke-width="${o.halo === false ? 0 : 4}" stroke-linejoin="round" text-anchor="${o.anchor || 'start'}">${s}</text>`;

  // ------------------------------------------------------------------ 1. 3PL
  (() => {
    const svg = $('#c-3pl');
    if (!svg) return;
    const X0 = 46, X1 = 540, Y0 = 258, Y1 = 22;
    const px = (th) => X0 + ((th - 0) / 11) * (X1 - X0), py = (p) => Y0 - p * (Y0 - Y1);
    let a, b, c;
    const draw = () => {
      const A = a(), B = b(), C = c();
      const P = (th) => C + (1 - C) / (1 + Math.exp(-A * (th - B)));
      const I = (th) => { const p = P(th); return A * A * ((p - C) / (1 - C)) ** 2 * ((1 - p) / p); };
      let dP = '', dI = '', maxI = 0;
      for (let i = 0; i <= 110; i++) maxI = Math.max(maxI, I(i / 10));
      for (let i = 0; i <= 110; i++) { const th = i / 10; dP += `${i ? 'L' : 'M'}${f(px(th))} ${f(py(P(th)))}`; dI += `${i ? 'L' : 'M'}${f(px(th))} ${f(py((I(th) / Math.max(maxI, 1e-6)) * 0.55 * Math.min(1, maxI / 0.9)))}`; }
      let g = axis(X0, Y0, X1, Y1);
      for (const p of [0, 0.25, 0.5, 0.75, 1]) g += `<line x1="${X0}" y1="${py(p)}" x2="${X1}" y2="${py(p)}" stroke="${RULE}" stroke-width="${p ? 0.6 : 0}"/>` + t(X0 - 8, py(p) + 4, p.toFixed(2), { anchor: 'end' });
      for (let th = 1; th <= 10; th++) g += t(px(th), Y0 + 16, th, { anchor: 'middle' });
      g += t((X0 + X1) / 2, Y0 + 34, 'ability θ (level scale)', { anchor: 'middle' });
      g += `<line x1="${X0}" y1="${py(C)}" x2="${X1}" y2="${py(C)}" stroke="${MUTED}" stroke-dasharray="2 4"/>` + t(X1, py(C) - 5, 'guessing floor c', { anchor: 'end' });
      g += `<line x1="${px(B)}" y1="${Y0}" x2="${px(B)}" y2="${Y1}" stroke="${MUTED}" stroke-dasharray="2 4"/>` + t(px(B) + 5, Y1 + 10, 'b');
      g += `<path d="${dI}" fill="none" stroke="${MU}" stroke-width="1.5" stroke-dasharray="6 4"/><path d="${dP}" fill="none" stroke="${INK}" stroke-width="2.2"/>`;
      g += t(X0 + 8, Y1 + 10, 'P(correct)', { fill: INK }) + t(X0 + 8, Y1 + 26, 'information', { fill: MU });
      svg.innerHTML = g;
    };
    a = bind('i-a', draw); b = bind('i-b', draw); c = bind('i-c', draw);
    draw();
  })();

  // ------------------------------------------------------------------ 2. game + staircase
  (() => {
    const board = $('#board'), svg = $('#c-stair');
    if (!board || !svg) return;
    const POS = [[18, 30], [42, 22], [68, 28], [86, 46], [58, 52], [30, 58], [14, 80], [46, 82], [76, 78]];
    const stones = POS.map(([x, y], i) => { const b = document.createElement('button'); b.className = 'stone'; b.style.left = x + '%'; b.style.top = y + '%'; b.setAttribute('aria-label', 'stone ' + (i + 1)); b.disabled = true; board.appendChild(b); return b; });
    const msg = $('#g-msg'), start = $('#g-start');
    const S = { upAfter: 2, level: 2, run: 0, levels: [], correct: [], dir: 0, reversals: [], busy: false, seq: [], at: 0, token: 0 };
    const reset = () => { S.token++; Object.assign(S, { level: 2, run: 0, levels: [], correct: [], dir: 0, reversals: [], busy: false, seq: [], at: 0 }); stones.forEach((b) => { b.disabled = true; b.className = 'stone'; }); msg.textContent = ''; start.style.display = 'grid'; draw(); };
    const theta = () => { if (S.reversals.length >= 4) { const r = S.reversals.slice(-6); return r.reduce((a, b) => a + b, 0) / r.length; } if (S.levels.length >= 10) { const r = S.levels.slice(-10); return r.reduce((a, b) => a + b, 0) / 10; } return null; };
    const step = (ok) => {
      S.levels.push(S.level); S.correct.push(ok);
      let move = 0;
      if (ok) { S.run++; if (S.run >= S.upAfter) { move = 1; S.run = 0; } } else { move = -1; S.run = 0; }
      if (move) { if (S.dir && move !== S.dir) S.reversals.push(S.level); S.dir = move; S.level = Math.max(1, Math.min(8, S.level + move)); }
      draw();
    };
    function draw() {
      const X0 = 40, X1 = 546, Y0 = 214, Y1 = 16, n = S.levels.length, N = Math.max(40, n);
      const px = (i) => X0 + (i / N) * (X1 - X0), py = (L) => Y0 - ((L - 0.5) / 8.5) * (Y0 - Y1);
      let g = axis(X0, Y0, X1, Y1);
      for (let L = 1; L <= 8; L++) g += `<line x1="${X0}" y1="${py(L)}" x2="${X1}" y2="${py(L)}" stroke="${RULE}" stroke-width="0.6"/>` + t(X0 - 8, py(L) + 4, L, { anchor: 'end' });
      g += t(X0, Y0 + 30, 'trial →') + t(X1, Y0 + 30, `${S.upAfter} correct in a row: up · 1 error: down`, { anchor: 'end' });
      let d = '';
      for (let i = 0; i < n; i++) d += `${i ? 'L' : 'M'}${f(px(i))} ${f(py(S.levels[i]))}L${f(px(i + 1))} ${f(py(S.levels[i]))}`;
      if (n) g += `<path d="${d}" fill="none" stroke="${INK}" stroke-width="2"/>`;
      for (let i = 0; i < n; i++) if (!S.correct[i]) g += `<circle cx="${f(px(i + 0.5))}" cy="${f(py(S.levels[i]))}" r="3.2" fill="#fbfaf6" stroke="${CY}" stroke-width="1.6"/>`;
      const th = theta();
      if (th !== null) g += `<line x1="${X0}" y1="${py(th)}" x2="${X1}" y2="${py(th)}" stroke="${CY}" stroke-dasharray="6 4" stroke-width="1.4"/>` + t(X1, py(th) - 6, 'ability level', { anchor: 'end', fill: CY });
      g += t(X0 + 8, Y1 + 8, 'level', { fill: INK }) + `<circle cx="${X0 + 62}" cy="${Y1 + 4}" r="3.2" fill="#fbfaf6" stroke="${CY}" stroke-width="1.6"/>` + t(X0 + 72, Y1 + 8, 'error');
      svg.innerHTML = g;
      $('#r-level').textContent = S.level; $('#r-trials').textContent = n;
      const tail = S.correct.slice(-40);
      $('#r-hit').textContent = n >= 8 ? Math.round((100 * tail.filter(Boolean).length) / tail.length) + '%' : '–';
      $('#r-theta').textContent = th === null ? '–' : th.toFixed(1);
    }
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    async function trial() {
      const tok = S.token; S.busy = true;
      const len = S.level + 1, seq = [];
      while (seq.length < len) { const k = Math.floor(Math.random() * 9); if (seq[seq.length - 1] !== k) seq.push(k); }
      S.seq = seq; S.at = 0;
      stones.forEach((b) => { b.disabled = true; b.className = 'stone'; });
      msg.textContent = 'Watch'; await wait(500);
      for (const k of seq) { if (tok !== S.token) return; stones[k].classList.add('lit'); await wait(520); stones[k].classList.remove('lit'); await wait(180); }
      if (tok !== S.token) return;
      msg.textContent = `Your turn: ${len} stones in the same order`; stones.forEach((b) => (b.disabled = false)); S.busy = false;
    }
    stones.forEach((b, k) => b.addEventListener('click', async () => {
      if (S.busy) return;
      const tok = S.token, ok = S.seq[S.at] === k;
      b.classList.add(ok ? 'good' : 'bad');
      if (ok && ++S.at < S.seq.length) return;
      S.busy = true; stones.forEach((x) => (x.disabled = true)); msg.textContent = ok ? 'Correct' : 'Not this time';
      step(ok); await wait(800); if (tok === S.token) trial();
    }));
    $('#g-go').addEventListener('click', () => { start.style.display = 'none'; trial(); });
    $('#g-reset').addEventListener('click', reset);
    const ab = $('#g-ability'); ab.addEventListener('input', () => ($('#g-ab-o').textContent = ab.value));
    $('#g-sim').addEventListener('click', async () => {
      reset(); start.style.display = 'none'; msg.textContent = 'Simulated player'; const tok = S.token; const A = Number(ab.value);
      for (let i = 0; i < 60; i++) { if (tok !== S.token) return; step(Math.random() < 1 / (1 + Math.exp(1.2 * (S.level - A)))); await wait(28); }
      msg.textContent = 'Simulated player: 60 trials'; start.style.display = 'grid';
    });
    const mm = $('#m-meas'), mt = $('#m-train');
    const mode = (k) => { S.upAfter = k; mm.setAttribute('aria-pressed', k === 2); mt.setAttribute('aria-pressed', k === 4); reset(); };
    mm.addEventListener('click', () => mode(2)); mt.addEventListener('click', () => mode(4));
    draw();
    // a first picture for readers who do not interact (and for the PDF)
    (() => { const A = 5; let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647); for (let i = 0; i < 48; i++) step(rnd() < 1 / (1 + Math.exp(1.2 * (S.level - A)))); msg.textContent = 'Simulated player: 48 trials'; })();
  })();

  // ------------------------------------------------------------------ 3. practice vs transfer
  (() => {
    const svg = $('#c-transfer');
    if (!svg) return;
    const N = 8, FMAX = 1.2;
    const noiseSeq = (seed) => { const out = []; let s = seed; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647); for (let i = 0; i <= N; i++) out.push(Math.sqrt(-2 * Math.log(r() + 1e-9)) * Math.cos(2 * Math.PI * r())); return out; };
    const n1 = noiseSeq(11), n2 = noiseSeq(29);
    let fam, tr, noise;
    const draw = () => {
      const F = fam(), T = tr(), S = noise();
      const X0 = 46, X1 = 540, Y0 = 270, Y1 = 22, lo = -0.6, hi = 2.6;
      const px = (i) => X0 + (i / N) * (X1 - X0), py = (v) => Y0 - ((Math.max(lo, Math.min(hi, v)) - lo) / (hi - lo)) * (Y0 - Y1);
      const ability = (i) => T * i, famil = (i) => FMAX * (1 - (1 - F) ** i);
      let g = axis(X0, Y0, X1, Y1);
      for (const v of [0, 1, 2]) g += `<line x1="${X0}" y1="${py(v)}" x2="${X1}" y2="${py(v)}" stroke="${RULE}" stroke-width="0.6"/>` + t(X0 - 8, py(v) + 4, (v > 0 ? '+' : '') + v, { anchor: 'end' });
      for (let i = 0; i <= N; i++) g += t(px(i), Y0 + 16, i === 0 ? 'start' : i, { anchor: 'middle' });
      g += t((X0 + X1) / 2, Y0 + 36, 'training session', { anchor: 'middle' }) + t(X0 + 6, Y1 + 4, 'score, SD units');
      const line = (fn, col, dash, w = 2) => { let d = ''; for (let i = 0; i <= N; i++) d += `${i ? 'L' : 'M'}${f(px(i))} ${f(py(fn(i)))}`; return `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}"${dash ? ` stroke-dasharray="${dash}"` : ''}/>`; };
      const trained = (i) => ability(i) + famil(i) + S * n1[i] * (i ? 1 : 0.5), untrained = (i) => ability(i) + S * n2[i] * (i ? 1 : 0.5);
      // familiarity band
      let band = ''; for (let i = 0; i <= N; i++) band += `${i ? 'L' : 'M'}${f(px(i))} ${f(py(ability(i) + famil(i)))}`; for (let i = N; i >= 0; i--) band += `L${f(px(i))} ${f(py(ability(i)))}`;
      g += `<path d="${band}Z" fill="${CY}" opacity="0.09"/>`;
      g += line(ability, MUTED, '3 5', 1.4) + line(untrained, RO, '', 2) + line(trained, INK, '', 2.4);
      for (let i = 0; i <= N; i++) g += `<circle cx="${f(px(i))}" cy="${f(py(trained(i)))}" r="3.4" fill="${INK}"/><circle cx="${f(px(i))}" cy="${f(py(untrained(i)))}" r="3.4" fill="#fbfaf6" stroke="${RO}" stroke-width="1.8"/>`;
      g += `<line x1="${X0 + 12}" y1="${Y1 + 22}" x2="${X0 + 34}" y2="${Y1 + 22}" stroke="${INK}" stroke-width="2.4"/>` + t(X0 + 40, Y1 + 26, 'trained task', { fill: INK }) + `<line x1="${X0 + 12}" y1="${Y1 + 40}" x2="${X0 + 34}" y2="${Y1 + 40}" stroke="${RO}" stroke-width="2"/>` + t(X0 + 40, Y1 + 44, 'untrained task, same ability', { fill: RO }) + `<line x1="${X0 + 12}" y1="${Y1 + 58}" x2="${X0 + 34}" y2="${Y1 + 58}" stroke="${MUTED}" stroke-width="1.4" stroke-dasharray="3 5"/>` + t(X0 + 40, Y1 + 62, 'true ability', {});
      if (famil(N) > 0.25) g += t(px(N / 2), py(ability(N / 2) + famil(N / 2) / 2) + 4, 'familiarity', { anchor: 'middle', fill: CY });
      svg.innerHTML = g;
      const gT = ability(N) + famil(N), gU = ability(N), share = gT > 0.01 ? Math.round((100 * famil(N)) / gT) : 0;
      $('#t-verdict').innerHTML = `After eight sessions the trained task shows <b>+${gT.toFixed(2)} SD</b>; the untrained task shows <b>+${gU.toFixed(2)} SD</b>. About <b>${share}%</b> of the visible gain is familiarity with the task.`;
    };
    fam = bind('i-fam', draw); tr = bind('i-tr', draw); noise = bind('i-noise', draw);
    document.querySelectorAll('[data-preset]').forEach((b) => b.addEventListener('click', () => { const [a, c] = b.dataset.preset.split(','); $('#i-fam').value = a; $('#i-tr').value = c; $('#o-fam').textContent = a; $('#o-tr').textContent = c; draw(); }));
    draw();
  })();

  // ------------------------------------------------------------------ 4. voice pipeline (real DSP on a synthetic or recorded signal)
  (() => {
    const cw = $('#c-wave'), cs = $('#c-spec'), cm = $('#c-mfcc');
    if (!cw || !cs || !cm) return;
    const SR = 22050, DUR = 3, NFFT = 2048, HOP = 512, NMEL = 64, NMFCC = 60;
    for (const c of [cw, cs, cm]) { c.height = Math.round((c.height * 1120) / c.width); c.width = 1120; }
    // --- FFT (radix 2, in place)
    const fft = (re, im) => {
      const n = re.length;
      for (let i = 1, j = 0; i < n; i++) { let bit = n >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
      for (let len = 2; len <= n; len <<= 1) { const ang = (-2 * Math.PI) / len, wr = Math.cos(ang), wi = Math.sin(ang); for (let i = 0; i < n; i += len) { let cr = 1, ci = 0; for (let k = 0; k < len / 2; k++) { const ur = re[i + k], ui = im[i + k], vr = re[i + k + len / 2] * cr - im[i + k + len / 2] * ci, vi = re[i + k + len / 2] * ci + im[i + k + len / 2] * cr; re[i + k] = ur + vr; im[i + k] = ui + vi; re[i + k + len / 2] = ur - vr; im[i + k + len / 2] = ui - vi; const nr = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = nr; } } }
    };
    const hann = Float32Array.from({ length: NFFT }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (NFFT - 1)));
    const hz2mel = (h) => 2595 * Math.log10(1 + h / 700), mel2hz = (m) => 700 * (10 ** (m / 2595) - 1);
    const fb = (() => { const pts = []; const lo = hz2mel(0), hi = hz2mel(SR / 2); for (let i = 0; i < NMEL + 2; i++) pts.push(Math.floor(((NFFT + 1) * mel2hz(lo + ((hi - lo) * i) / (NMEL + 1))) / SR)); return Array.from({ length: NMEL }, (_, m) => { const w = new Float32Array(NFFT / 2 + 1); for (let k = pts[m]; k < pts[m + 1]; k++) w[k] = (k - pts[m]) / Math.max(1, pts[m + 1] - pts[m]); for (let k = pts[m + 1]; k < pts[m + 2]; k++) w[k] = (pts[m + 2] - k) / Math.max(1, pts[m + 2] - pts[m + 1]); return w; }); })();
    const analyse = (x) => {
      const frames = Math.floor((x.length - NFFT) / HOP) + 1, mel = [], mfcc = new Float32Array(NMFCC);
      for (let fr = 0; fr < frames; fr++) {
        const re = new Float32Array(NFFT), im = new Float32Array(NFFT);
        for (let i = 0; i < NFFT; i++) re[i] = x[fr * HOP + i] * hann[i];
        fft(re, im);
        const row = new Float32Array(NMEL);
        for (let m = 0; m < NMEL; m++) { let s = 0; const w = fb[m]; for (let k = 0; k <= NFFT / 2; k++) if (w[k]) s += w[k] * (re[k] * re[k] + im[k] * im[k]); row[m] = 10 * Math.log10(s + 1e-10); }
        mel.push(row);
        for (let c = 0; c < NMFCC; c++) { let s = 0; for (let m = 0; m < NMEL; m++) s += row[m] * Math.cos((Math.PI * c * (m + 0.5)) / NMEL); mfcc[c] += s / frames; }
      }
      return { mel, mfcc };
    };
    const synth = (f0, jit, amp, rate) => {
      const n = SR * DUR, x = new Float32Array(n); let ph = 0, seed = 5; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) - 0.5;
      let drift = 0; const formants = [[700, 110], [1220, 130], [2600, 170]];
      const gain = (hz) => formants.reduce((s, [fc, bw]) => s + 1 / (1 + ((hz - fc) / bw) ** 2), 0.04);
      const H = []; for (let k = 1; k <= 24; k++) H.push(k);
      for (let i = 0; i < n; i++) {
        const tt = i / SR;
        if (i % 220 === 0) drift = 0.92 * drift + 0.5 * rnd();
        const f = f0 * (1 + jit * (0.35 * Math.sin(2 * Math.PI * 1.7 * tt) + 0.9 * drift));
        ph += (2 * Math.PI * f) / SR;
        const env = Math.max(0, Math.sin(Math.PI * rate * tt)) ** 1.5 * (0.75 + 0.25 * Math.sin(2 * Math.PI * 0.4 * tt));
        let s = 0; for (const k of H) if (k * f < SR / 2) s += (gain(k * f) / k) * Math.sin(k * ph);
        x[i] = amp * env * s * 0.55 + amp * 0.004 * rnd();
      }
      return x;
    };
    const paint = (x, res) => {
      let g = cw.getContext('2d'); g.fillStyle = '#fbfaf6'; g.fillRect(0, 0, cw.width, cw.height); g.strokeStyle = INK; g.lineWidth = 1; g.beginPath();
      let pk = 1e-6; for (const v of x) if (Math.abs(v) > pk) pk = Math.abs(v); const sc = Math.min(8, 0.95 / pk); const per = x.length / cw.width; for (let i = 0; i < cw.width; i++) { let lo = 1, hi = -1; for (let k = Math.floor(i * per); k < (i + 1) * per; k++) { if (x[k] < lo) lo = x[k]; if (x[k] > hi) hi = x[k]; } g.moveTo(i + 0.5, cw.height / 2 - hi * sc * cw.height * 0.46); g.lineTo(i + 0.5, cw.height / 2 - lo * sc * cw.height * 0.46 + 1); } g.stroke();
      g = cs.getContext('2d'); let mx = -1e9; for (const r of res.mel) for (const v of r) if (v > mx) mx = v; const fw = cs.width / res.mel.length, fh = cs.height / NMEL;
      g.fillStyle = '#fbfaf6'; g.fillRect(0, 0, cs.width, cs.height);
      res.mel.forEach((r, i) => { for (let m = 0; m < NMEL; m++) { const v = Math.max(0, Math.min(1, (r[m] - (mx - 55)) / 55)); if (v < 0.03) continue; g.fillStyle = `rgba(21,20,15,${(v * v).toFixed(3)})`; g.fillRect(i * fw, cs.height - (m + 1) * fh, fw + 0.6, fh + 0.6); } });
      g = cm.getContext('2d'); g.fillStyle = '#fbfaf6'; g.fillRect(0, 0, cm.width, cm.height); const vals = Array.from(res.mfcc).slice(1); const m2 = Math.max(...vals.map(Math.abs), 1e-6), bw = cm.width / NMFCC, mid = cm.height / 2;
      g.strokeStyle = RULE; g.beginPath(); g.moveTo(0, mid + 0.5); g.lineTo(cm.width, mid + 0.5); g.stroke();
      g.fillStyle = MUTED; g.fillRect(2, 2, bw - 5, cm.height - 4); // c0 (overall energy) shown as a full bar
      vals.forEach((v, i) => { const h = Math.sign(v) * Math.sqrt(Math.abs(v) / m2) * (mid - 6); g.fillStyle = INK; g.fillRect((i + 1) * bw + 2, h > 0 ? mid - h : mid, bw - 5, Math.abs(h)); });
    };
    let cur = null, voiceFeat = null;
    const sg = (z) => 1 / (1 + Math.exp(-z));
    const fuse = () => {
      const study = Number($('#i-study').value), sleep = Number($('#i-sleep').value);
      const life = sg(0.6 * (study - 6) - 0.7 * (sleep - 7));
      const v = voiceFeat || { f0: 180, jit: 0.15, amp: 0.5 };
      const voice = sg(0.012 * (v.f0 - 180) + 2.5 * (v.jit - 0.15) + 2 * (v.amp - 0.5));
      const fused = (life + voice) / 2;
      const set = (k, val) => { $('#b-' + k).style.width = Math.round(val * 100) + '%'; $('#v-' + k).textContent = val.toFixed(2); };
      set('life', life); set('voice', voice); set('fused', fused);
    };
    let pf0, pj, pa, pr;
    const run = () => { const f0 = pf0(), jit = pj(), amp = pa(), rate = pr(); cur = synth(f0, jit, amp, rate); voiceFeat = { f0, jit, amp }; paint(cur, analyse(cur)); fuse(); };
    let timer = 0; const later = () => { clearTimeout(timer); timer = setTimeout(run, 60); };
    pf0 = bind('i-f0', later); pj = bind('i-jit', later); pa = bind('i-amp', later); pr = bind('i-rate', later);
    bind('i-study', fuse); bind('i-sleep', fuse);
    let ctx = null; const audio = () => (ctx ||= new (window.AudioContext || window.webkitAudioContext)());
    $('#s-play').addEventListener('click', () => { if (!cur) return; const a = audio(), buf = a.createBuffer(1, cur.length, SR); buf.copyToChannel(cur, 0); const src = a.createBufferSource(); src.buffer = buf; src.connect(a.destination); src.start(); });
    $('#s-mic').addEventListener('click', async () => {
      const note = $('#s-mic-note');
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        note.textContent = 'Recording 3 seconds…';
        const rec = new MediaRecorder(stream), chunks = []; rec.ondataavailable = (e) => chunks.push(e.data);
        rec.onstop = async () => {
          stream.getTracks().forEach((tr) => tr.stop());
          const buf = await audio().decodeAudioData(await new Blob(chunks).arrayBuffer()); const src = buf.getChannelData(0), x = new Float32Array(SR * DUR), ratio = buf.sampleRate / SR;
          for (let i = 0; i < x.length; i++) { const p = i * ratio, k = Math.floor(p); x[i] = k + 1 < src.length ? src[k] * (1 - (p - k)) + src[k + 1] * (p - k) : 0; }
          let rms = 0; for (const v of x) rms += v * v; rms = Math.sqrt(rms / x.length);
          // pitch by autocorrelation on the loudest 2048-sample frame
          let best = 0, at = 0; for (let s = 0; s + 2048 < x.length; s += 1024) { let e = 0; for (let i = 0; i < 2048; i++) e += x[s + i] ** 2; if (e > best) { best = e; at = s; } }
          let bl = 0, bv = 0; for (let lag = Math.floor(SR / 400); lag < Math.floor(SR / 70); lag++) { let c = 0; for (let i = 0; i < 2048 - lag; i++) c += x[at + i] * x[at + i + lag]; if (c > bv) { bv = c; bl = lag; } }
          cur = x; voiceFeat = { f0: bl ? SR / bl : 180, jit: 0.15, amp: Math.min(1, rms * 6) }; paint(x, analyse(x)); fuse();
          note.textContent = `Your recording was analysed on this page (estimated pitch ${Math.round(voiceFeat.f0)} Hz) and has been discarded. Nothing was stored or sent.`;
        };
        rec.start(); setTimeout(() => rec.stop(), 3000);
      } catch { note.textContent = 'The microphone is not available here. The synthetic signal above shows the same pipeline.'; }
    });
    run();
  })();
})();
