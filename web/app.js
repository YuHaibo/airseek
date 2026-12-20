(() => {
  const root = document.getElementById('air-ui'),
    q = (id) => root.querySelector('#a-' + id);
  const esc = (x) =>
    String(x)
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;');
  let en = localStorage.getItem('language') === 'en';
  const tr = (a, b) => (en ? b : a);
  const icons = {
    radio:
      'M8.6 7.6a5.6 5.6 0 0 0 0 8.8m6.8 0a5.6 5.6 0 0 0 0-8.8M5.6 4.5a10 10 0 0 0 0 15m12.8 0a10 10 0 0 0 0-15M12 10a2 2 0 1 0 .01 4A2 2 0 0 0 12 10',
    stations: 'M3 5h2M3 12h2M3 19h2M9 5h12M9 12h12M9 19h12',
    spectrum: 'M3 12v3m3-7v10m3-14v17m3-14v12m3-8v5m3-11v15m3-10v6',
    radar:
      'M21.5 12a9.5 9.5 0 1 1-6.3-9M17.5 12a5.5 5.5 0 1 1-6-5.5M12 12l8-8M12 11a1 1 0 1 0 .01 2A1 1 0 0 0 12 11',
    settings:
      'M10 2h4l.6 2.3 2 .9 2.2-1.1 2.9 3-1.2 2.2.9 2 2.1.6v3l-2.4.7-1.1 2 1 2-3 2.7-2.3-1.2-1.7.6-.5 2.3H10l-.6-2.4-2-.8-2.2 1.1-2.7-2.8 1.1-2.3-.8-1.9-2.3-.7v-3.5l2.4-.6.9-2-1.1-2.1 2.8-2.7 2.2 1.2 1.9-.7zM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
    mixer:
      'M3 6h4m4 0h10M3 17h10m4 0h4M11.5 6a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0M17.5 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0',
    speaker: 'M2 9h4l5-4v14l-5-4H2zM15 8.5q4 3.5 0 7M18 5q7 7 0 14',
    phones: 'M3 13v-2a9 9 0 1 1 18 0v2M3 13h4v7H5q-2 0-2-2zM21 13h-4v7h2q2 0 2-2z',
    go: 'M9 5l7 7-7 7',
    down: 'm6 9 6 6 6-6',
    up: 'm5 15 7-7 7 7',
    close: 'M6 6l12 12M6 18 18 6',
    add: 'M5 12h14M12 5v14',
    minus: 'M5 12h14',
    tick: 'M4 13l5 5L20 6',
    wifi: 'M2 8q10-9 20 0M5.5 12q6.5-6 13 0M9 16q3-3 6 0M12 19v.4',
    ellip: 'M4 12h.1M12 12h.1M20 12h.1',
    device: 'M5 3h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2V5q0-2 2-2ZM3 14h18m-13 3.5h.1m4 0h.1m4 0h.1',
    globe: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2q-8 10 0 20 8-10 0-20',
    prev: 'M12 12l9-7v14zM3 12l9-7v14z',
    next: 'M12 12 3 5v14zM21 12l-9-7v14z',
    signal: 'M4 19v-3m5 3v-7m5 7V8m5 11V4',
    pause: 'M6 5h4v14H6zM14 5h4v14h-4z',
    pin: 'M12 22S4 14 4 9a8 8 0 1 1 16 0c0 5-8 13-8 13M15 9a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  };
  const icon = (n, size = '') =>
    `<svg class="ico ${size}" viewBox="0 0 24 24" aria-hidden="true" stroke="currentColor" stroke-width="${n === 'signal' || n === 'ellip' ? 3.3 : 1.85}" fill="${['prev', 'next', 'pause'].includes(n) ? 'currentColor' : 'none'}" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[n]}"/></svg>`;
  const b = (act, txt, cls = '', label = '', attrs = '') =>
    `<button type="button" data-act="${act}" class="cursor-interaction ${cls}" ${label ? 'aria-label="' + esc(label) + '"' : ''} ${attrs}>${txt}</button>`;
  const ib = (act, sym, label, cls = '') => b(act, icon(sym), 'iconBtn ' + cls, label);
  const seg = (key, list, cur) =>
    `<div class="seg">${list.map((n, i) => b(key + ':' + i, n, '', '', 'aria-pressed="' + (cur === i) + '"')).join('')}</div>`;
  const group = (s) => '<div class="group">' + s + '</div>';
  const sub = (s) => '<span class="sub">' + s + '</span>';
  const info = (s) => '<div class="info">' + s + '</div>';
  const row = (l, r, h = '') => `<div class="row"><span>${l}${h ? sub(h) : ''}</span>${r}</div>`;
  const opt = (key, l, names, i, h = '') =>
    row(
      l,
      `<select data-key="${key}" aria-label="${l}">${names.map((x, j) => '<option value="' + j + '" ' + (i === j ? 'selected' : '') + '>' + x + '</option>').join('')}</select>`,
      h,
    );
  const sw = (k, l, h = '') =>
    row(
      l,
      `<input type="checkbox" role="switch" data-key="${k}" aria-label="${l}" ${s[k] ? 'checked' : ''}>`,
      h,
    );
  const bands = [
    ['航空频段', 'Airband', 118000000, 136975000, 135200000, 'AM', [25000, 8333]],
    ['FM 广播', 'FM Broadcast', 87500000, 108000000, 97500000, 'WFM', [100000, 50000]],
    ['2 米业余', '2m Amateur', 144000000, 146000000, 145500000, 'NFM', [12500, 25000, 5000]],
    ['海事 VHF', 'Marine VHF', 156000000, 162025000, 156800000, 'NFM', [25000, 12500]],
    ['70 厘米业余', '70cm Amateur', 430000000, 440000000, 433500000, 'NFM', [12500, 25000, 5000]],
    ['PMR446', 'PMR446', 446006250, 446193750, 446006250, 'NFM', [12500]],
    ['军用航空', 'UHF MilAir', 225000000, 399975000, 243000000, 'AM', [25000, 50000]],
    ['CB 27 MHz', 'CB 27 MHz', 26965000, 27405000, 27185000, 'NFM', [10000, 5000]],
    ['全频段', 'Wide / All', 24000000, 1700000000, 145500000, 'NFM', [25000, 12500, 100000, 5000]],
  ];
  const mlist = ['AM', 'NFM', 'WFM'],
    gains = [null, 14, 23, 33, 42, 49],
    hangs = ['1.0 s', '1.5 s', '2.5 s', '4.0 s'];
  const s = {
    page: 0,
    band: 0,
    hz: 0,
    step: 0,
    mod: 2,
    sql: 9,
    gain: 0,
    hang: 1,
    voice: true,
    auto: true,
    keep: false,
    src: 0,
    style: 0,
    hits: 0,
    listen: false,
    zone: 0,
    task: 'fm',
    mode: 0,
    decoder: 0,
    range: 1,
    rf: 0,
    radar: true,
    site: '',
    mark: 20,
    water: true,
    max: true,
    base: 0,
    delta: false,
    rows: [],
    sweep: -1,
    targets: [],
    volume: Math.max(0, Math.min(100, Number(localStorage.getItem('airseek.volume') ?? 75))),
    appVolume: 75,
    systemVolume: null,
    systemMute: false,
    route: 'device',
    only: false,
  };
  const navs = ['radio', 'stations', 'spectrum', 'radar', 'settings'];
  const titles = () =>
    en
      ? ['Radio', 'Channels', 'Spectrum', 'Digital', 'Settings']
      : ['收听', '频道', '频谱', '解码', '设置'];
  const modes = ['ADS-B', 'AIS', 'rtl_433'];
  let zones = [],
    channelsCache = [],
    zoneIndex = 0,
    sheet = '',
    toastTimer,
    selected,
    selection = '',
    drag = null;
  const chs = () => channelsCache;
  const zoneName = (z) => esc(typeof z.name === 'string' ? z.name : z.name[+en]);
  const skipped = (c) => c.skip || (s.auto && c.c && !c.force);
  const band = () => bands[s.band],
    brand = () => band()[+en],
    step = () => band()[6][s.step];
  const fstr = (f) => {
    const d = (f / 1e6).toFixed(6);
    return d.slice(0, -3) + d.slice(-3).replace(/0+$/, '');
  };
  const fshort = (f) => String(Number(fstr(f)));
  const align = (f) =>
    Math.max(band()[2], Math.min(band()[3], band()[2] + step() * Math.round((f - band()[2]) / step())));
  const sig = () => s.snr ?? 0;
  const reason = () =>
    s.task !== 'fm'
      ? tr('收听已暂停', 'Listening paused')
      : s.rx === 'NoDevice'
        ? tr('未检测到 SDR', 'No SDR')
        : s.rx === 'Connecting'
          ? tr('连接中', 'Connecting')
          : s.listen && s.style === 2
            ? tr('静默建图', 'Silent mapping')
            : s.rx.startsWith('Seeking')
              ? tr('搜台中', 'Seeking')
              : s.listen && !s.open
                ? tr('监听中', 'Monitoring')
                : !s.open
                  ? tr('静噪中', 'Squelched')
                  : s.route === 'web' && !s.volume
                    ? tr('已静音', 'Muted')
                    : tr('播放中', 'Playing');
  const summary = () =>
    s.task === 'fm'
      ? fshort(s.hz) + ' MHz'
      : s.task === 'spec'
        ? tr('全段扫频', 'Band sweep')
        : modes[s.decoder];
  const gain = () => (s.gain ? gains[s.gain] + ' dB' : tr('自动', 'Auto'));
  const dialog = q('dialog');
  function toast(msg) {
    clearTimeout(toastTimer);
    q('note').hidden = false;
    q('note').textContent = msg;
    toastTimer = setTimeout(() => (q('note').hidden = true), 2200);
  }
  function nav() {
    return titles()
      .map((str, i) =>
        b('nav:' + i, icon(navs[i]) + str, '', '', s.page === i ? 'aria-current="page"' : ''),
      )
      .join('');
  }
  const brandmark = () =>
    `<div class="brand"><span class="mark">${icon('radio', 'big')}</span>AirSeek</div>`;
  const shortcut = () =>
    chs()
      .filter((c) => !skipped(c))
      .slice(0, 8)
      .map((c) =>
        b(
          'tune:' + c.f,
          `<span>${fstr(c.f)} ${sub('MHz')}</span>${c.f === s.hz ? icon('spectrum', 'xs') : ''}`,
          'stationShortcut ' + (c.f === s.hz ? 'picked' : ''),
        ),
      )
      .join('');
  const rendered = new Map();
  function replaceContent(id, html) {
    if (rendered.get(id) === html) return false;
    rendered.set(id, html);
    q(id).innerHTML = html;
    return true;
  }
  function shell() {
    root.lang = en ? 'en' : 'zh-CN';
    replaceContent(
      'rail',
      brandmark() +
        '<nav>' +
        nav() +
        '</nav><div class="asideLabel">' +
        tr('活跃频道', 'Active channels') +
        '</div>' +
        shortcut() +
        b(
          'device',
          icon('device', 'big') +
            '<span>Cardputer Zero' +
            sub('<i class="dot"></i>' + tr('已连接', 'Connected')) +
            '</span>',
          'devBtn',
        ),
    );
    replaceContent(
      'bar',
      `<h1 class="desktop">${titles()[s.page]}</h1><div class="compact">${s.page ? '<h1>' + titles()[s.page] + '</h1>' : brandmark()}</div><div class="line">${b('device', icon('wifi') + '<span class="desktop">Cardputer Zero</span>', 'lang', tr('设备与连接', 'Device and connection'))}${b('language', icon('globe', 'xs') + '<span class="desktop">' + tr('English', '简体中文') + '</span><span class="compact">' + tr('EN', '中') + '</span>', 'lang', tr('English', '简体中文'))}${ib('tools', 'mixer', tr('接收参数', 'Receiver controls'))}</div>`,
    );
    replaceContent('bottom', nav());
  }
  function route() {
    const web = s.route === 'web',
      pending = s.route === 'pending';
    replaceContent(
      'out',
      b(
        'audio',
        icon(web ? 'phones' : 'speaker') +
          '<span class="strong">' +
          (web ? tr('网页收听', 'This browser') : 'Cardputer Zero') +
          sub(summary() + ' · ' + reason()) +
          '</span>',
        'routeMain',
      ) +
        '<div class="line">' +
        (!web && !pending && !s.only && s.task === 'fm'
          ? b('only', tr('仅遥控', 'Controls Only'), 'actionText')
          : '') +
        (s.task !== 'fm'
          ? b('resume', tr('返回收听', 'Resume Radio'), 'primary')
          : b(
              'route',
              web
                ? tr('回到设备', 'Play on Device')
                : pending
                  ? tr('准备中 · 取消', 'Connecting · Cancel')
                  : tr('网页收听', 'Listen Here'),
              s.only && !web ? 'actionText' : 'primary',
            )) +
        '</div>',
    );
  }
  function dial() {
    const width = Math.max(280, q('body').clientWidth),
      unit = step(),
      interval = width < 420 ? 2 : width < 640 ? 3 : 4;
    const ticks = interval * 10;
    let lines = '',
      marks = '',
      wave = '';
    for (let i = -ticks; i <= ticks; i++) {
      const x = 500 + (i * 500) / ticks,
        val = s.hz + (i * unit) / 5;
      if (val < band()[2] || val > band()[3]) continue;
      const major = i % 10 === 0,
        st = i % 5 === 0;
      lines += 'M' + x + ' 92v-' + (major ? 17 : st ? 12 : 6);
      if (
        major &&
        Math.abs(i) < ticks &&
        (i === 0 || Math.abs(i) % 20 === 0 || fshort(Math.round(val)).length <= 7 || interval === 2)
      )
        marks += `<span style="left:${x / 10}%" class="${i === 0 ? 'hit' : ''}">${unit % 100000 === 0 ? (val / 1e6).toFixed(1) : fshort(Math.round(val))}</span>`;
    }
    // The receiver supplies 64 four-kilohertz bins. Leave unsampled frequencies blank.
    const sample = s.task === 'fm' ? s.bars || [] : [];
    if (sample.length) {
      const dx = (4000 * 500) / (unit * interval * 2);
      const pts = sample.map(
        (a, i) => (500 + (i - 32) * dx).toFixed(2) + ' ' + (92 - a * 0.86).toFixed(1),
      );
      wave =
        '<path d="M' +
        (500 - 32 * dx) +
        ' 92 L' +
        pts.join(' L') +
        ' L' +
        (500 + 31 * dx) +
        ' 92 Z" fill="url(#ink0)" stroke="var(--peak)" stroke-width="1.5" vector-effect="non-scaling-stroke"/>';
    }
    return `<div class="axis"><div class="dialLayer" id="a-layer"><svg class="drawing" viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true"><defs>${[0, 1, 2].map((i) => '<linearGradient id="ink' + i + '" x1="0" y1="0" x2="0" y2="1"><stop stop-color="' + (i ? 'var(--v)' : 'var(--peak)') + '" stop-opacity=".86"/><stop offset="1" stop-color="var(--peak)" stop-opacity=".04"/></linearGradient>').join('')}</defs>${wave}<path d="${lines}" fill="none" stroke="var(--secondary)" opacity=".68" vector-effect="non-scaling-stroke"/></svg><div class="scale">${marks}</div></div><div class="needle"></div><input type="range" id="a-dial" min="${band()[2]}" max="${band()[3]}" step="${unit}" value="${s.hz}" aria-label="${tr('拖动调谐刻度', 'Drag tuning scale')}" aria-valuetext="${fstr(s.hz)} MHz"></div>`;
  }
  function sql() {
    return `<label><span>${tr('静噪', 'Squelch')}</span><input class="range" type="range" min="2" max="36" data-key="sql" style="--n:${((s.sql - 2) / 34) * 100}%" value="${s.sql}"><output>${s.sql} dB</output></label>`;
  }
  function radio() {
    const num = fstr(s.hz),
      active = s.task === 'fm';
    return `<div class="radioBody">${!active ? '<div style="margin:0 5%">' + info(summary() + tr(' 正在使用接收机，请先返回收听。', ' is active. Resume radio to tune.')) + '</div>' : ''}
 <div class="dialBox">${b('bands', brand() + icon('down', 'xs'), 'band')}
 ${b('freq', '<span id="a-num">' + num + '</span><span class="unit">MHz</span>', 'tuneNum ' + (num.length > 7 ? 'precise' : ''), tr('输入频率', 'Enter Frequency') + ' ' + num + ' MHz')}
 <div class="meta"><span>${mlist[s.mod]}</span><span>${icon('signal', 'xs')} SNR ${sig()} dB</span><span>${step() / 1000} kHz</span></div><div class="stationName">${esc(s.label || '')}</div></div>
 <div id="a-scale">${dial()}</div>
 <div class="transport">${ib('prev', 'prev', tr('向下搜台', 'Seek Down'))}${ib('minus', 'minus', tr('降低频率', 'Step Down'), 'step')}${b('monitor', icon(s.listen ? 'pause' : 'radio'), 'watch', s.listen ? tr('固定守听', 'Hold') : tr('开始自动监听', 'Start Monitor'), 'aria-pressed="' + s.listen + '"')}${ib('plus', 'add', tr('提高频率', 'Step Up'), 'step')}${ib('next', 'next', tr('向上搜台', 'Seek Up'))}</div>
 <div class="transportLabel">${b('monitorOpts', (s.listen ? tr('正在监听', 'Monitoring') : tr('自动监听', 'Monitor')) + icon('down', 'xs'))}</div>
 <div class="levels">${sql()}${b('tools', tr('增益 ', 'Gain ') + gain() + icon('down', 'xs'), 'gain')}</div></div>`;
  }

  function channels() {
    const header =
      b('zones', icon('pin') + zoneName(zones[s.zone]) + icon('down', 'xs'), 'quiet wrap') +
      b('bands', brand() + icon('down', 'xs'), 'blue');
    const rows = chs()
      .map(
        (c, i) =>
          `<div class="row">${b('tune:' + c.f, '<span class="strong">' + fstr(c.f) + ' MHz' + sub(c.h + tr(' 次命中', ' hits') + ' · ' + c.p + ' dB' + (c.c ? ' · CONST' : '') + ' · ' + ago(c.seen) + (c.label ? ' · ' + esc(c.label) : '')) + '</span>' + (c.f === s.hz ? icon('spectrum', 'xs') : ''), 'choose ' + (c.f === s.hz ? 'blue' : ''))}${b('skip:' + i, skipped(c) ? tr('恢复', 'Keep') : tr('跳过', 'Skip'), 'actionText')} </div>`,
      )
      .join('');
    return (
      '<div class="pad"><div class="spread">' +
      header +
      '</div><div class="spread"><h2>' +
      tr('已学习', 'Learned') +
      ' · ' +
      chs().length +
      '</h2>' +
      ib('cleanup', 'ellip', tr('频道管理', 'Manage Channels'), 'quiet') +
      '</div>' +
      (rows
        ? group(rows)
        : info(
            tr(
              '当前频段暂无频道，请开启自动监听。',
              'No channels in this band. Start monitoring to find signals.',
            ),
          )) +
      '<div class="spread">' +
      b('zones', tr('管理区域', 'Manage Zones'), 'actionText') +
      b('hop', tr('仅轮询活跃频道', 'Hop Active Only'), 'quiet') +
      '</div></div>'
    );
  }

  const markHz = () => align(band()[2] + ((band()[3] - band()[2]) * s.mark) / 95);
  function specPlot() {
    const y = (d) => 100 - Math.max(0, Math.min(98, d));
    const curve = (values) =>
      values
        .map(
          (v, i) =>
            (i ? 'L' : 'M') +
            i * 10 +
            ' ' +
            y(
              s.delta && s.ref ? ((v - s.ref[i] - 1.5) * 100) / 28 : ((v - s.floor + 2) * 100) / 42,
            ).toFixed(1),
        )
        .join(' ');
    return (
      '<div class="graph"><svg viewBox="0 0 950 100" preserveAspectRatio="none" aria-hidden="true" style="background:var(--wash)">' +
      (s.live
        ? '<path d="' +
          curve(s.live) +
          ' L950 100 H0Z" fill="var(--peak)" fill-opacity=".18" stroke="var(--peak)" stroke-width="1.5" vector-effect="non-scaling-stroke"/>' +
          (s.max
            ? '<path d="' +
              curve(s.hold) +
              '" fill="none" stroke="var(--v)" stroke-dasharray="4 2" vector-effect="non-scaling-stroke"/>'
            : '')
        : '') +
      '<path d="M' +
      s.mark * 10 +
      ' 0v100" stroke="var(--hot)" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>' +
      (s.water ? '<canvas class="water" width="96" height="22"></canvas>' : '') +
      '<input type="range" min="0" max="95" value="' +
      s.mark +
      '" data-key="mark" aria-label="' +
      tr('频谱标记', 'Marker') +
      '"></div>'
    );
  }
  function waterfall() {
    const c = root.querySelector('canvas.water');
    if (!c) return;
    const g = c.getContext('2d');
    g.fillStyle = getComputedStyle(root).backgroundColor;
    g.fillRect(0, 0, 96, 22);
    for (const [j, values] of (s.rows || []).entries())
      for (const [i, v] of values.entries()) {
        g.fillStyle = 'hsl(' + (228 - v * 1.85) + ' 85% ' + (17 + v * 0.55) + '%)';
        g.fillRect(i, j, 1, 1);
      }
  }
  function spectrum() {
    const running = s.task === 'spec';
    return `<div class="pad"><div class="spread">${b('bands', brand() + icon('down', 'xs'), 'quiet')}${b(running ? 'resume' : 'startSpec', running ? tr('停止扫频', 'Stop Sweep') : tr('开始扫频', 'Start Sweep'), 'primary')}</div>

 ${
   !running
     ? '<div class="empty">' + fshort(band()[2]) + ' – ' + fshort(band()[3]) + ' MHz</div></div>'
     : `
 <div class="spread"><strong id="a-mhz" class="metric">${fstr(markHz())} MHz</strong>${b('peak', tr('最强峰', 'Peak'), 'actionText')}</div>
 <div class="traffic">${s.live ? s.live[s.mark].toFixed(1) + ' dB · ' + tr('峰值 ', 'Peak ') + s.hold[s.mark].toFixed(1) + ' dB' + (s.ref ? ' · Δ ' + (s.live[s.mark] - s.ref[s.mark]).toFixed(1) + ' dB' : '') : tr('扫描中', 'Scanning')}</div>
 ${specPlot()}<div class="spread sub"><span>${fshort(band()[2])} MHz</span><span>${fshort(band()[3])} MHz</span></div>
 <div class="spread">${b('tuneMark', tr('调到标记频率', 'Tune to Marker'), 'quiet')}${b('base', s.base >= 3 ? tr('清除基线', 'Clear Baseline') : s.base ? tr('采集中 ', 'Capturing ') + s.base + '/3' : tr('采集基线', 'Capture Baseline'), 'actionText')}</div>
 ${group(sw('delta', tr('差值显示', 'Delta')) + sw('max', tr('峰值保持', 'Peak Hold')) + sw('water', tr('瀑布图', 'Waterfall')))}
 ${b('clearSpec', tr('清除峰值与瀑布历史', 'Clear Peaks and History'), 'blue')}</div>`
 }`;
  }

  const num = (x, suffix = '', digits = 0) => (Number.isFinite(x) ? x.toFixed(digits) + suffix : '—');
  const ago = (t) => {
    const d = Math.max(0, s.now - t);
    return !t
      ? '—'
      : d < 60
        ? d + tr(' 秒前', 's ago')
        : d < 3600
          ? Math.floor(d / 60) + tr(' 分钟前', 'm ago')
          : Math.floor(d / 3600) + tr(' 小时前', 'h ago');
  };
  const ident = (t) => t.icao || t.mmsi || t.key;
  const nameOf = (t) => t.callsign || t.name || t.model || ident(t);
  const position = (t) =>
    t.lat != null && t.lon != null ? num(t.lat, '', 5) + ', ' + num(t.lon, '', 5) : '—';
  const radarRange = () => [50, 100, 200][s.range];
  function point(t) {
    if (t.lat == null || t.lon == null || t.dist_km == null || t.dist_km > radarRange() || !s.center)
      return null;
    const [lat, lon] = s.center.split(',').map(Number);
    const rad = Math.PI / 180,
      dl = (t.lon - lon) * rad,
      ref = lat * rad,
      dest = t.lat * rad;
    const a = Math.atan2(
      Math.sin(dl) * Math.cos(dest),
      Math.cos(ref) * Math.sin(dest) - Math.sin(ref) * Math.cos(dest) * Math.cos(dl),
    );
    const r = (126 * t.dist_km) / radarRange();
    return [150 + r * Math.sin(a), 150 - r * Math.cos(a)];
  }
  function radar(data) {
    const marks = data
      .map((t, i) => {
        const p = point(t);
        if (!p) return '';
        const [x, y] = p,
          heading = t.heading ?? t.cog,
          focus = selection === ident(t);
        const shape =
          heading == null
            ? '<circle r="3.6"/>'
            : '<path d="M0-7 5 6 0 3-5 6Z" transform="rotate(' + heading + ')"/>';
        return (
          '<g transform="translate(' +
          x +
          ' ' +
          y +
          ')" data-act="target:' +
          i +
          '" fill="' +
          (focus ? 'var(--hot)' : s.mode ? 'var(--signal)' : 'var(--blue)') +
          '" style="cursor:pointer"><circle r="10" fill="transparent"/>' +
          shape +
          (focus ? '<circle r="11" fill="none" stroke="var(--hot)"/>' : '') +
          '</g>'
        );
      })
      .join('');
    return (
      '<svg class="radar" viewBox="0 0 300 300" role="img" aria-label="' +
      tr('目标雷达', 'Target radar') +
      '"><circle cx="150" cy="150" r="144" fill="var(--wash)"/><g stroke="var(--separator)" fill="none">' +
      [42, 84, 126].map((r) => '<circle cx="150" cy="150" r="' + r + '"/>').join('') +
      '<path d="M24 150H276M150 24V276M61 61 239 239M61 239 239 61" stroke-dasharray="3 5"/></g><circle cx="150" cy="150" r="4" fill="var(--hot)"/><g text-anchor="middle" fill="var(--secondary)" font-size="11"><text x="150" y="19">N</text><text x="284" y="154">E</text><text x="150" y="287">S</text><text x="16" y="154">W</text></g>' +
      marks +
      '</svg>'
    );
  }
  function targetRow(t, i) {
    const rtl = s.mode === 2,
      air = s.mode === 0;
    const label = esc(nameOf(t)),
      id = esc(t.icao || t.mmsi || t.id || '—'),
      k = ident(t);
    const primary = rtl
      ? esc(t.summary)
      : air
        ? num(t.alt_ft, ' ft')
        : esc(t.destination || t.ship_type || '—');
    const vel = rtl ? num(t.freq_mhz, ' MHz', 2) : num(t.speed_kt ?? t.sog_kt, ' kt', s.mode);
    const bearing = rtl ? (t.is_tpms ? 'TPMS' : 'RF') : num(t.heading ?? t.cog, '°');
    const metric = rtl ? num(t.rssi, ' dB') : num(t.dist_km, ' km', 1);
    const hits = t.msgs ?? t.hits;
    const subline = (id === label ? '' : id + ' · ') + primary;
    return b(
      'target:' + i,
      '<span class="wrap"><strong>' +
        label +
        '</strong>' +
        sub(subline + '<span class="short"> · ' + vel + ' · ' + bearing + '</span>') +
        '</span><span class="extra">' +
        vel +
        ' · ' +
        bearing +
        sub(hits + ' ' + tr('次', 'hits')) +
        '</span><span class="dist">' +
        metric +
        sub(ago(t.last_seen)) +
        '</span>' +
        icon('go', 'xs'),
      'target',
      '',
      'aria-pressed="' + (k === selection) + '"',
    );
  }
  function targetDetails(t) {
    const items =
      s.mode === 0
        ? [
            ['ICAO', t.icao],
            [tr('呼号', 'Callsign'), t.callsign],
            [tr('地区', 'Region'), t.country],
            [tr('高度', 'Altitude'), num(t.alt_ft, ' ft')],
            [tr('地速', 'Ground speed'), num(t.speed_kt, ' kt', 1)],
            [tr('航向', 'Heading'), num(t.heading, '°')],
            [tr('升降率', 'Vertical rate'), num(t.vrate_fpm, ' ft/min')],
          ]
        : s.mode === 1
          ? [
              ['MMSI', t.mmsi],
              [tr('地区', 'Region'), t.country],
              [tr('类型', 'Ship type'), t.ship_type],
              [tr('目的地', 'Destination'), t.destination],
              ['SOG', num(t.sog_kt, ' kt', 1)],
              ['COG', num(t.cog, '°', 1)],
              [tr('信道', 'Channel'), t.channel],
              ['RSSI', num(t.rssi, ' dB', 1)],
            ]
          : [
              ['ID', t.id],
              [tr('频率', 'Frequency'), num(t.freq_mhz, ' MHz', 3)],
              ['RSSI', num(t.rssi, ' dB', 1)],
              [tr('读数', 'Readings'), t.summary],
              ['TPMS', t.is_tpms ? tr('是', 'Yes') : tr('否', 'No')],
            ];
    if (s.mode !== 2)
      items.push(
        [tr('坐标', 'Coordinates'), position(t)],
        [tr('距离', 'Distance'), num(t.dist_km, ' km', 2)],
      );
    items.push(
      [tr('报文数', 'Messages'), t.msgs ?? t.hits],
      [tr('最后接收', 'Last seen'), ago(t.last_seen)],
    );
    return (
      '<div class="details">' +
      group(
        items
          .map(([label, val]) =>
            row(label, '<span>' + esc(val == null || val === '' ? '—' : val) + '</span>'),
          )
          .join(''),
      ) +
      '</div>'
    );
  }
  function digital() {
    const run = s.task === 'rec' && s.decoder === s.mode,
      rtl = s.mode === 2;
    const data = run ? s.targets : [],
      showRadar = run && !rtl && s.radar && s.center;
    const where = b(
      'site',
      icon('pin') +
        (s.site
          ? esc(
              s.site
                .split(',')
                .map((n) => Number(n).toFixed(5))
                .join(', '),
            )
          : tr('设置 GPS 坐标', 'Set GPS Coordinates')),
      'actionText wrap',
    );
    const signals = run
      ? s.running
        ? '<strong>' +
          data.length +
          '</strong>' +
          tr(' 个目标', data.length === 1 ? ' target' : ' targets') +
          ' · ' +
          s.frames +
          tr(' 条报文', s.frames === 1 ? ' frame' : ' frames') +
          (rtl
            ? ' · ' + s.tpms + ' TPMS'
            : showRadar
              ? ' · ' + data.filter(point).length + tr(' 个在范围内', ' in range')
              : '')
        : s.starting
          ? tr('正在启动解码', 'Starting decoder')
          : tr('解码已停止，请检查接收机', 'Decoder stopped. Check the receiver.')
      : '';
    const chart = showRadar
      ? '<div class="scope">' +
        radar(data) +
        seg('range', ['50 km', '100 km', '200 km'], s.range) +
        '<div class="scopeFoot">' +
        where +
        '</div></div>'
      : '';
    const rows = run
      ? '<div class="tracker ' +
        (showRadar ? 'withScope' : '') +
        '">' +
        chart +
        '<div class="targetList"><div class="trackHead"><span>' +
        signals +
        '</span></div>' +
        (data.length
          ? data.map(targetRow).join('')
          : '<div class="empty">' +
            (s.running ? tr('等待接收报文', 'Waiting for messages') : '') +
            '</div>') +
        '</div></div>'
      : '';
    return (
      '<div class="pad">' +
      seg('mode', modes, s.mode) +
      '<div class="detector"><h2>' +
      (rtl ? ['433.92', '868.3'][s.rf] + ' MHz' : s.mode ? 'AIS · 162 MHz' : 'ADS-B · 1090 MHz') +
      '</h2>' +
      b(
        run ? 'resume' : 'startRec',
        run ? tr('停止解码', 'Stop Decoder') : tr('开始解码', 'Start Decoder'),
        'primary',
      ) +
      '</div>' +
      (rtl
        ? seg('rf', ['433.92 MHz', '868.3 MHz'], s.rf)
        : '<div class="spread">' +
          (!showRadar
            ? where
            : '<div class="traffic">' + tr('接收半径', 'Range') + ' · ' + radarRange() + ' km</div>') +
          (run && s.center
            ? b('radar', s.radar ? tr('只看列表', 'List Only') : tr('显示雷达', 'Show Radar'), 'quiet')
            : '') +
          '</div>') +
      rows +
      '</div>'
    );
  }

  function radioSettings() {
    return group(
      opt(
        'band',
        tr('频段', 'Band'),
        bands.map((b) => b[+en]),
        s.band,
      ) +
        opt('mod', tr('调制', 'Modulation'), mlist, s.mod) +
        opt(
          'step',
          tr('步进', 'Step'),
          band()[6].map((a) => a / 1000 + ' kHz'),
          s.step,
        ) +
        opt(
          'gain',
          tr('增益', 'Gain'),
          gains.map((x) => (x ? x + ' dB' : tr('自动', 'Auto'))),
          s.gain,
        ) +
        opt('hang', tr('停留时间', 'Hang Time'), hangs, s.hang) +
        sw(
          'voice',
          tr('人声过滤', 'Voice Filter'),
          s.mod === 2 ? tr('WFM 广播不使用此项', 'Inactive in WFM') : 'VAD',
        ),
    );
  }
  function monSettings() {
    return group(
      opt(
        'style',
        tr('监听方式', 'Monitor Style'),
        en ? ['Learn + Hop', 'Hop Only', 'Silent Map'] : ['学习并轮询', '仅轮询', '静默建图'],
        s.style,
      ) +
        opt('hits', tr('最低命中', 'Min Hits'), ['1', '2', '3'], s.hits) +
        sw('auto', tr('自动跳过持续载波', 'Skip Constant Carriers')),
    );
  }
  function browserVolume(n) {
    s.volume = Math.min(100, Math.max(0, n));
    localStorage.setItem('airseek.volume', String(s.volume));
    if (stream) stream.gain.gain.setTargetAtTime(s.volume / 100, stream.ctx.currentTime, 0.015);
  }
  function audioLevels() {
    const level = (key, label) => {
      const n = s[key];
      if (n == null) return row(label, tr('不可用', 'Unavailable'));
      return `<label class="row volumeRow"><span>${label}</span><input class="range" type="range" aria-label="${label}" min="0" max="100" data-key="${key}" style="--n:${n}%" value="${n}"><output>${n}%</output></label>`;
    };
    return group(
      level('systemVolume', tr('系统音量', 'System Volume')) +
      (s.systemVolume == null ? '' : sw('systemMute', tr('系统静音', 'System Mute'))) +
      level('appVolume', tr('AirSeek 音量', 'AirSeek Volume')) +
      level('volume', tr('网页音量', 'Web Volume'))
    );
  }
  function settings() {
    return (
      '<div class="pad"><h3>' +
      tr('音频', 'Audio') +
      '</h3>' + audioLevels() + '<h3>' +
      tr('接收参数', 'Receiver') +
      '</h3>' +
      radioSettings() +
      '<h3>' +
      tr('自动监听', 'Monitor') +
      '</h3>' +
      monSettings() +
      '<h3>' +
      tr('设备与连接', 'Device and Connection') +
      '</h3>' +
      group(
        row(
          tr('GPS 坐标', 'GPS Coordinates'),
          b('site', tr('编辑', 'Edit'), 'actionText', tr('编辑 GPS 坐标', 'Edit GPS coordinates')),
          esc(s.site || tr('未设置', 'Not set')),
        ) +
          opt('src', tr('信号源', 'Source'), ['USB RTL-SDR', tr('内置信号源', 'Built-in source')], s.src) +
          row('SDR', b('reconnect', tr('重新连接', 'Reconnect'), 'actionText')) +
          sw('keep', tr('屏幕常亮', 'Keep Screen On')) +
          row(tr('语言', 'Language'), b('language', en ? '简体中文' : 'English', 'actionText')) +
          row('Cardputer Zero', b('device', tr('设备面板', 'Device Panel'), 'actionText')),
      ) +
      '</div>'
    );
  }
  function modal(type) {
    sheet = type;
    const current = zones[s.zone],
      name = zoneName(current);
    const field = (value, label, numeric = false) =>
      `<label>${label}<input id="a-entry" type="text" value="${value}" autocomplete="off" maxlength="48" ${numeric ? 'inputmode="decimal"' : ''}></label><div role="alert" class="error" id="a-error" hidden></div>`;
    const save = (act, label) => b(act, label, 'primary');
    const zoneRows = () =>
      zones
        .map(
          (z, i) =>
            `<div class="row">${b('zone:' + i, zoneName(z) + (i === s.zone ? icon('tick', 'xs') : ''), 'choose wrap ' + (i === s.zone ? 'blue' : ''))}${ib('editzone:' + i, 'ellip', tr('编辑区域', 'Edit Zone') + ' ' + zoneName(z))}</div>`,
        )
        .join('');
    let title = '',
      html = '';
    switch (type) {
      case 'tools':
        title = tr('接收参数', 'Receiver Controls');
        html =
          radioSettings() +
          group(
            row(tr('频率', 'Frequency'), b('freq', fstr(s.hz) + ' MHz', 'blue')) +
              row('RSSI', s.rssi + ' dB', tr('噪声 ', 'Noise ') + s.noise + ' dB') +
              row('VAD', s.speech ? tr('检测到人声', 'Voice detected') : '—') +
              row('CTCSS', num(s.tone, ' Hz', 1)),
          ) +
          b('monitorOpts', tr('自动监听选项', 'Monitor Options'), 'quiet');
        break;
      case 'monitorOpts':
        title = tr('自动监听', 'Monitor');
        html =
          monSettings() +
          group(
            row(tr('当前频道', 'Channel'), fstr(s.hz) + ' MHz') +
              row(tr('活跃频道', 'Active'), s.active) +
              row(tr('已学习', 'Learned'), s.learned) +
              row(tr('已跳过', 'Skipped'), s.skipped) +
              row(tr('扫描次数', 'Sweeps'), s.sweeps),
          ) +
          '<div class="line">' +
          b('skipNow', tr('跳过当前', 'Skip Current'), 'quiet') +
          b('nextActive', tr('下一台', 'Next'), 'quiet') +
          '</div>' +
          save('monitor', s.listen ? tr('固定守听', 'Hold') : tr('开始监听', 'Start Monitor'));
        break;
      case 'freq':
        title = tr('输入频率', 'Enter Frequency');
        html =
          field(fshort(s.hz), 'MHz', true) +
          sub(
            brand() +
              ' · ' +
              fshort(band()[2]) +
              ' – ' +
              fshort(band()[3]) +
              ' MHz · ' +
              step() / 1000 +
              ' kHz',
          ) +
          save('setFreq', tr('调谐', 'Tune'));
        break;
      case 'bands':
        title = tr('选择频段', 'Band');
        html = group(
          bands
            .map(
              (a, i) =>
                '<div class="row">' +
                b(
                  'band:' + i,
                  '<span>' +
                    a[+en] +
                    sub(fshort(a[2]) + ' – ' + fshort(a[3]) + ' MHz') +
                    '</span>' +
                    (s.band === i ? icon('tick') : a[5]),
                  'linkrow ' + (s.band === i ? 'blue' : ''),
                ) +
                '</div>',
            )
            .join(''),
        );
        break;
      case 'audio':
        title = tr('音频输出', 'Audio Output');
        html =
          group(
            row(
              'Cardputer Zero',
              s.route === 'device'
                ? icon('tick')
                : b('return', tr('回到设备', 'Play on Device'), 'blue'),
            ) +
              row(
                tr('此网页', 'This Browser'),
                s.route === 'web'
                  ? icon('tick')
                  : b(
                      'route',
                      s.route === 'pending' ? tr('取消', 'Cancel') : tr('在这里收听', 'Listen Here'),
                      'blue',
                    ),
              ),
          ) +
          audioLevels() +
          sub(
            tr(
              '关页或失联后，声音自动回到设备。',
              'Closing this page or losing the connection returns audio to the device.',
            ),
          );
        break;
      case 'device':
        title = 'Cardputer Zero';
        html =
          group(
            row('Wi-Fi', esc(location.host)) +
              row('SDR', esc(s.tuner || '—')) +
              row(tr('当前任务', 'Current Task'), summary()) +
              row(
                tr('音频输出', 'Output'),
                s.route === 'web' ? tr('网页', 'Browser') : tr('设备', 'Device'),
              ),
          ) +
          (s.route !== 'device' ? b('return', tr('回到设备', 'Play on Device'), 'quiet') : '') +
          b('logout', tr('断开连接', 'Disconnect'), 'danger');
        break;
      case 'zones':
        title = tr('管理区域', 'Manage Zones');
        html = group(zoneRows()) + b('new', icon('add') + tr('新建区域', 'New Zone'), 'quiet');
        break;
      case 'editzone':
        title = zoneName(zones[zoneIndex]);
        html =
          b('rename', tr('重命名', 'Rename'), 'quiet') +
          (zoneIndex === s.zone
            ? b('autoName', tr('自动命名', 'Auto Name'), 'quiet') +
              sub(tr('当前区域不可删除', 'You can’t delete the active zone.'))
            : b('delete', tr('删除区域', 'Delete Zone'), 'danger'));
        break;
      case 'new':
      case 'rename':
        title = type === 'new' ? tr('新建区域', 'New Zone') : tr('重命名', 'Rename');
        html =
          field(type === 'new' ? '' : zoneName(zones[zoneIndex]), tr('区域名称', 'Zone Name')) +
          save('saveZone', tr('保存', 'Save'));
        break;
      case 'cleanup':
        title = tr('频道管理', 'Manage Channels');
        html =
          sub(name + ' · ' + brand()) +
          b('prune', tr('清理仅命中一次的弱信号', 'Prune Single Hits'), 'quiet') +
          b('clear', tr('清空本频段', 'Clear Band'), 'danger');
        break;
      case 'clear':
      case 'delete':
      case 'prune':
        title =
          type === 'delete'
            ? tr('删除这个区域？', 'Delete this zone?')
            : type === 'clear'
              ? tr('清空本频段？', 'Clear this band?')
              : tr('清理弱信号？', 'Prune single hits?');
        html =
          (type === 'delete' ? zoneName(zones[zoneIndex]) : name + ' · ' + brand()) +
          b('confirm', tr('确认操作', 'Confirm'), 'quiet danger') +
          b('dismiss', tr('取消', 'Cancel'), 'blue');
        break;
      case 'site': {
        title = tr('接收机 GPS 坐标', 'Receiver GPS Coordinates');
        const [lat = '', lon = ''] = s.site.split(',');
        const coord = (id, l, v, help) =>
          `<div class="coordinate"><label for="a-${id}">${l}</label>
            <div class="coordinateEntry">
              <input type="text" inputmode="decimal" id="a-${id}" value="${esc(v)}" maxlength="32" autocomplete="off">
              ${b('sign:' + id, '±', 'quiet', tr('切换' + l + '正负', 'Change ' + l.toLowerCase() + ' sign'))}
            </div>${sub(help)}</div>`;
        html =
          '<div class="pinpad">' +
          coord(
            'lat',
            tr('纬度', 'Latitude'),
            lat,
            tr('−90 至 90，南纬填负数', '−90 to 90, negative south'),
          ) +
          coord(
            'lon',
            tr('经度', 'Longitude'),
            lon,
            tr('−180 至 180，西经填负数', '−180 to 180, negative west'),
          ) +
          '</div><div role="alert" class="error" id="a-error" hidden></div>' +
          (s.task === 'rec' && s.decoder !== 2
            ? sub(tr('更改位置会重新启动解码。', 'Changing the position restarts decoding.'))
            : '') +
          save('setSite', tr('保存到设备', 'Save to Device'));
        break;
      }
      case 'target':
        title = esc(nameOf(selected));
        html = targetDetails(selected);
        break;
    }
    dialog.innerHTML = `<div class="sheethead spread"><h2 id="a-name" class="wrap">${title}</h2>${ib('dismiss', 'close', tr('关闭', 'Close'), 'quiet')}</div><div class="sheet">${html}</div>`;
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
    const input = q('entry') || q('lat');
    if (input) {
      input.focus();
      input.select();
    }
  }
  function render() {
    const active = document.activeElement;
    const id = active?.dataset?.act,
      key = active?.dataset?.key;
    q('offline').hidden = true;
    q('app').hidden = false;
    shell();
    if (replaceContent('body', [radio, channels, spectrum, digital, settings][s.page]())) waterfall();
    route();
    if (sheet) modal(sheet);
    if ((id || key) && !active.isConnected) {
      const a = Array.from((sheet ? dialog : root).querySelectorAll('button,input,select')).find(
        (e) => (id ? e.dataset.act === id : e.dataset.key === key) && e.getClientRects().length,
      );
      if (a) a.focus({ preventScroll: true });
    }
  }
  function dismiss() {
    sheet = '';
    if (dialog.open) dialog.close();
  }

  let key = sessionStorage.getItem('airseek') || '',
    timer,
    stream = null,
    revision = 0,
    pressing = false;
  let pending = Promise.resolve(),
    waiting = 0,
    listAt = 0,
    errors = 0,
    connected = false;
  const headers = () => ({ 'Content-Type': 'application/json', 'X-AirSeek': key });
  function post(url, body, extra = {}) {
    return fetch(url, { method: 'POST', headers: headers(), body: JSON.stringify(body), ...extra });
  }
  function login(msg = '') {
    dismiss();
    clearTimeout(timer);
    root.lang = en ? 'en' : 'zh-CN';
    connected = false;
    q('app').hidden = true;
    q('offline').hidden = false;
    q('offline').innerHTML =
      brandmark() +
      '<h2>' +
      tr('连接 Cardputer Zero', 'Connect to Cardputer Zero') +
      '</h2>' +
      sub(
        tr(
          '在设备上打开 AirSeek，按 I 查看配对码。',
          'Press I in AirSeek on your device to see the pairing code.',
        ),
      ) +
      '<form class="pair"><label>' +
      tr('配对码', 'Pairing code') +
      '<input id="pin" type="text" autocomplete="one-time-code" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" required></label><button type="submit" class="primary">' +
      tr('连接', 'Connect') +
      '</button></form><span class="pairError" role="alert">' +
      esc(msg) +
      '</span>' +
      b('language', icon('globe') + tr('English', '简体中文'), 'blue');
    root.querySelector('form').onsubmit = async (e) => {
      e.preventDefault();
      try {
        const r = await post('/pair', { pin: root.querySelector('#pin').value.trim() });
        if (!r.ok) return login(tr('配对码无效或已过期', 'Invalid or expired code'));
        key = (await r.json()).key;
        sessionStorage.setItem('airseek', key);
        s.only = false;
        listAt = 0;
        send();
      } catch {
        login(tr('无法连接设备', 'Device unreachable'));
      }
    };
  }
  function logOut(reason = '') {
    clearTimeout(timer);
    release();
    key = '';
    revision++;
    sessionStorage.removeItem('airseek');
    login(reason);
  }
  function apply(d, changed) {
    const old = s.task,
      oldMode = s.decoder;
    if (
      sheet &&
      (d.band !== s.band ||
        s.zoneId !== d.zoneId ||
        d.task !== old ||
        (d.zones &&
          ['zones', 'editzone', 'rename', 'delete'].includes(sheet) &&
          (d.zones.length !== zones.length || d.zones.some((z, i) => z.id !== zones[i].id))))
    )
      dismiss();
    if (d.task === 'rec' && oldMode !== d.decoder && sheet === 'target') dismiss();
    if (d.task === 'rec' && s.mode === 2 && d.decoder !== 2 && oldMode === d.decoder && old === d.task)
      delete d.rf;
    if (d.band !== s.band) {
      d.label = '';
      d.bars = [];
    }
    if (d.task === 'spec' && d.analyzer && d.analyzer.sweep !== s.sweep) rendered.delete('body');
    if (d.band !== s.band || s.zoneId !== d.zoneId || d.task !== s.task) {
      listAt = 0;
      channelsCache = [];
      s.sweep = -1;
      s.rows = [];
      s.live = null;
      s.targets = [];
      s.label = '';
    }
    if (d.channels) {
      channelsCache = d.channels;
      delete d.channels;
    }
    if (d.zones) {
      zones = d.zones;
      delete d.zones;
    }
    if (d.analyzer) {
      if (!d.analyzer.live) {
        s.live = null;
        s.rows = [];
      }
      Object.assign(s, d.analyzer);
      delete d.analyzer;
    }
    if (d.task === 'rec' && (old !== 'rec' || oldMode !== d.decoder)) {
      s.mode = d.decoder;
      s.targets = [];
      selection = '';
    }
    if (d.task !== 'rec') s.center = d.site;
    Object.assign(s, d);
    s.zone = zones.findIndex((z) => z.id === s.zoneId);
    if (s.zone < 0) {
      zones.push({ id: s.zoneId, name: s.zoneId });
      s.zone = zones.length - 1;
    }
    if (stream && s.playing && s.route !== 'web') {
      clearTimeout(stream.timeout);
      stream.gain.gain.setTargetAtTime(s.volume / 100, stream.ctx.currentTime, 0.015);
      s.route = 'web';
    } else if (stream && s.route === 'web' && !s.playing) {
      release();
    }
    if (sheet === 'target') {
      const fresh = s.targets.find((t) => ident(t) === selection);
      if (fresh && s.mode === s.decoder) {
        selected = fresh;
        q('name').textContent = nameOf(fresh);
        dialog.querySelector('.sheet').innerHTML = targetDetails(fresh);
      } else if (d.targets) {
        selection = '';
        dismiss();
      }
    }
    if (sheet === 'audio' && !changed && !pressing) {
      for (const x of dialog.querySelectorAll('.volumeRow input')) {
        const n = s[x.dataset.key];
        x.value = n;
        x.style.setProperty('--n', n + '%');
        x.nextElementSibling.textContent = n + '%';
      }
      const mute = dialog.querySelector('[data-key="systemMute"]');
      if (mute) mute.checked = s.systemMute;
    }
    if (!sheet || changed) render();
    else route();
  }
  function schedule(ms) {
    clearTimeout(timer);
    if (key)
      timer = setTimeout(() => {
        if (!waiting) send();
        else schedule(120);
      }, ms);
  }
  function send(a = 'state', v) {
    const version = revision,
      request = { a, v, band: s.band, zone: s.zoneId, task: s.task };
    waiting++;
    const job = async () => {
      if (!key || version !== revision) return;
      const page = document.hidden ? -1 : s.page;
      const lists = page >= 0 && (!connected || a !== 'state' || performance.now() >= listAt);
      const p = stream;
      if (p && p.ready && performance.now() - p.last >= 2700) release();
      const clock =
        p?.ready && p.ctx.state === 'running' && performance.now() - p.last < 1800
          ? Math.floor(p.ctx.currentTime * 1000)
          : 0;
      const ctl = new AbortController(),
        limit = setTimeout(() => ctl.abort(), 7000);
      try {
        const r = await post(
          '/api',
          { ...request, page, lists, sweep: s.rows?.length ? s.sweep : -1, stream: p?.id, clock },
          { signal: ctl.signal },
        );
        if (version !== revision) return;
        if (r.status === 401) {
          logOut(tr('请重新配对', 'Pair again'));
          return;
        }
        if (r.status === 409) {
          const reason = (await r.json()).error;
          const msg =
            {
              mixer: tr('无法调整系统音量', 'Cannot adjust system volume'),
              busy: tr('请先关闭设备子页面', 'Close the device menu first'),
              resume: tr('请先返回收听', 'Resume radio first'),
              stale: tr('设备状态已更新，请重试', 'Device state changed. Try again.'),
              save: tr('设备保存失败', 'Could not save on the device'),
            }[reason] || tr('参数无效', 'Invalid value');
          if (sheet && q('error')) error(msg);
          else {
            dismiss();
            toast(msg);
          }
          listAt = 0;
          return;
        }
        if (!r.ok) throw new Error('HTTP ' + r.status);
        const d = await r.json();
        if (version !== revision) return;
        if (errors > 0) {
          errors = 0;
          q('note').hidden = true;
        }
        if ((drag || pressing) && a === 'state') return;
        if (page !== s.page && a === 'state' && connected) return;
        if (lists) listAt = performance.now() + (page === 1 ? 1300 : 3000);
        connected = true;
        if (a !== 'state' && !['tools', 'monitorOpts', 'audio'].includes(sheet)) dismiss();
        apply(d, a !== 'state');
        if (a === 'site') toast(tr('GPS 坐标已保存', 'GPS coordinates saved'));
      } catch (e) {
        if (version !== revision) return;
        if (e.name !== 'AbortError') console.warn('AirSeek', e.message);
        if (++errors >= 2 || !connected) {
          release();
          dismiss();
          connected = false;
          login(tr('连接中断，正在重试', 'Disconnected. Retrying…'));
        } else toast(tr('正在重新连接', 'Reconnecting'));
      } finally {
        clearTimeout(limit);
      }
    };
    pending = pending.then(job).finally(() => {
      waiting--;
      if (!waiting && key)
        schedule(
          errors
            ? 1800
            : document.hidden
              ? stream
                ? 800
                : 15000
              : s.task === 'rec'
                ? 340
                : s.page === 0 || s.page === 2
                  ? 130
                  : stream
                    ? 600
                    : 950,
        );
    });
    return pending;
  }
  function release() {
    const p = stream;
    if (!p) return;
    stream = null;
    s.route = 'device';
    s.only = true;
    clearTimeout(p.timeout);
    p.abort.abort();
    p.ctx.close().catch(() => {});
    post('/release', { stream: p.id }, { keepalive: true }).catch(() => {});
    if (connected) route();
  }
  function queueBlock(p, view, start, n, freq) {
    const ctx = p.ctx;
    if (freq !== p.freq) {
      for (const old of p.nodes) old.stop();
      p.nodes.clear();
      p.next = 0;
      p.freq = freq;
    }
    if (p.next > ctx.currentTime + 0.26) return;
    const buffer = ctx.createBuffer(1, n, 16000),
      out = buffer.getChannelData(0);
    for (let i = 0; i < n; i++) out[i] = view.getInt16(start + i * 2, true) / 32768;
    const node = ctx.createBufferSource();
    node.buffer = buffer;
    node.connect(p.gain);
    if (p.next < ctx.currentTime + 0.006) p.next = ctx.currentTime + 0.095;
    node.start(p.next);
    p.next += buffer.duration;
    p.nodes.add(node);
    node.onended = () => {
      p.nodes.delete(node);
      p.ready = true;
    };
  }
  async function listenHere() {
    if (stream) {
      release();
      return;
    }
    if (s.rx === 'NoDevice' && s.task === 'fm') return toast(tr('未检测到 SDR', 'No SDR'));
    let p;
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const gain = ctx.createGain();
      gain.gain.value = 0;
      gain.connect(ctx.destination);
      const id = Array.from(crypto.getRandomValues(new Uint8Array(12)), (n) =>
        n.toString(16).padStart(2, '0'),
      ).join('');
      p = stream = {
        ctx,
        gain,
        id,
        abort: new AbortController(),
        nodes: new Set(),
        next: 0,
        ready: false,
        last: performance.now(),
      };
      s.route = 'pending';
      route();
      p.timeout = setTimeout(() => {
        if (stream === p && s.route === 'pending') {
          release();
          toast(tr('播放连接超时', 'Playback timed out'));
        }
      }, 5000);
      await ctx.resume();
      if (stream !== p) return;
      const r = await post('/audio', { stream: id }, { signal: p.abort.signal });
      if (!r.ok || !r.body) throw new Error();
      const reader = r.body.getReader();
      let rest = new Uint8Array(0);
      while (stream === p) {
        const { done, value } = await reader.read();
        if (done) break;
        p.last = performance.now();
        const raw = new Uint8Array(rest.length + value.length);
        raw.set(rest);
        raw.set(value, rest.length);
        const view = new DataView(raw.buffer);
        let i = 0;
        while (i + 6 <= raw.length) {
          const hz = view.getUint32(i, true),
            n = view.getUint16(i + 4, true);
          if (i + 6 + 2 * n > raw.length) break;
          if (n) queueBlock(p, view, i + 6, n, hz);
          else if (s.task !== 'fm' || s.listen) p.ready = true;
          i += 6 + n * 2;
        }
        rest = raw.slice(i);
      }
    } catch (err) {
    } finally {
      if (stream === p || !p) {
        const active = s.route === 'web';
        release();
        toast(
          active
            ? tr('音频已回到设备', 'Audio returned to device')
            : tr('无法开始播放，请重试', 'Playback unavailable. Try again.'),
        );
      }
    }
  }
  window.addEventListener('pagehide', release);
  document.addEventListener('visibilitychange', () => {
    if (key) schedule(0);
  });

  function error(msg, id = 'entry') {
    if (!q('error')) return toast(msg);
    q('error').textContent = msg;
    q('error').hidden = false;
    q(id)?.focus();
  }
  function act(code) {
    const [a, index] = code.split(':'),
      i = Number(index);
    if (
      [
        'tools',
        'monitorOpts',
        'freq',
        'bands',
        'audio',
        'device',
        'zones',
        'new',
        'rename',
        'cleanup',
        'prune',
        'clear',
        'delete',
        'site',
      ].includes(a)
    ) {
      modal(a);
      return;
    }
    switch (a) {
      case 'dismiss':
        dismiss();
        schedule(0);
        return;
      case 'language':
        en = !en;
        localStorage.setItem('language', en ? 'en' : 'zh');
        if (!connected) return login();
        break;
      case 'nav':
        s.page = i;
        listAt = 0;
        dismiss();
        render();
        window.scrollTo(0, 0);
        send();
        return;
      case 'only':
        s.only = true;
        break;
      case 'return':
        release();
        break;
      case 'route':
        dismiss();
        listenHere();
        return;
      case 'logout':
        post('/logout', {}).catch(() => {});
        logOut();
        return;
      case 'tune':
      case 'tuneMark':
        s.page = 0;
        send('tune', a === 'tune' ? i : markHz());
        break;
      case 'monitor':
        dismiss();
        return send(a, !s.listen);
      case 'hop':
        s.page = 0;
        send(a);
        break;
      case 'setFreq': {
        const mhz = q('entry').value.trim().replace(',', '.'),
          hz = Math.round(Number(mhz) * 1e6);
        if (!/^\d+(\.\d{0,6})?$/.test(mhz) || hz < band()[2] || hz > band()[3])
          return error(tr('请检查频段范围', 'Outside this band'));
        return send('tune', hz);
      }
      case 'band':
        return send('band', i);
      case 'skip':
        return send('skip', chs()[i].f);
      case 'editzone':
        zoneIndex = i;
        return modal('editzone');
      case 'zone':
        return send('zone', { id: zones[i].id });
      case 'saveZone': {
        const name = q('entry').value.trim();
        if (!name) return error(tr('请输入区域名称', 'Enter a zone name'));
        return send(sheet, { name, id: zones[zoneIndex]?.id });
      }
      case 'autoName':
        return send(a, { id: zones[zoneIndex].id });
      case 'confirm':
        return send(sheet, { id: zones[zoneIndex]?.id });
      case 'resume':
        s.page = 0;
        send(a);
        break;
      case 'peak':
        return send('mark', s.peak);
      case 'mode':
        s.mode = i;
        selection = '';
        break;
      case 'target':
        selected = s.targets[i];
        selection = ident(selected);
        render();
        return modal('target');
      case 'startRec':
        return send(a, [s.mode, s.rf]);
      case 'radar':
        if (!s.center) return modal('site');
        return send(a, !s.radar);
      case 'rf':
        if (s.task === 'rec' && s.decoder === 2) return send(a, i);
        s.rf = i;
        break;
      case 'range':
        return send(a, i);
      case 'sign': {
        const input = q(index);
        const text = input.value.trim();
        input.value = /^[-−]/.test(text) ? text.slice(1) : '-' + text.replace(/^\+/, '');
        input.focus();
        input.setSelectionRange(input.value.length, input.value.length);
        return;
      }
      case 'setSite': {
        const values = [];
        for (const [id, max] of [
          ['lat', 90],
          ['lon', 180],
        ]) {
          const x = q(id).value.trim().replace('−', '-').replace(',', '.');
          if (!/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(x) || Math.abs(Number(x)) > max)
            return error(
              (id === 'lat' ? tr('纬度', 'Latitude') : tr('经度', 'Longitude')) +
                '  −' +
                max +
                ' … ' +
                max,
              id,
            );
          values.push(x);
        }
        return send('site', values.join(','));
      }
      default:
        dismiss();
        return send(a);
    }
    dismiss();
    render();
  }
  root.addEventListener('click', (e) => {
    const el = e.target.closest('[data-act]');
    if (el) act(el.dataset.act);
    else if (e.target === dialog) {
      const r = dialog.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
        dismiss();
    }
  });
  dialog.addEventListener('cancel', () => {
    sheet = '';
  });

  dialog.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target.matches('input[type=text]')) {
      e.preventDefault();
      act(sheet === 'freq' ? 'setFreq' : sheet === 'site' ? 'setSite' : 'saveZone');
    }
  });
  root.addEventListener('pointerdown', () => {
    pressing = true;
  });
  window.addEventListener('pointerup', () => {
    pressing = false;
  });
  window.addEventListener('pointercancel', () => {
    pressing = false;
  });
  window.addEventListener('blur', () => {
    pressing = false;
  });
  root.addEventListener('paste', (e) => {
    if (e.target.id !== 'a-lat' && e.target.id !== 'a-lon') return;
    const arr = e.clipboardData
      .getData('text')
      .trim()
      .split(/\s*[,，]\s*|\s+/);
    if (arr.length === 2) {
      e.preventDefault();
      q('lat').value = arr[0];
      q('lon').value = arr[1];
    }
  });
  root.addEventListener('input', (e) => {
    let x = e.target,
      k = x.dataset.key;
    if (x.closest('.volumeRow')) {
      x.style.setProperty('--n', x.value + '%');
      x.nextElementSibling.textContent = x.value + '%';
      if (k === 'volume') browserVolume(+x.value);
    }
    if (k === 'sql') {
      s.sql = +x.value;
      x.style.setProperty('--n', ((s.sql - 2) / 34) * 100 + '%');
      x.nextElementSibling.textContent = s.sql + ' dB';
      route();
    }
    if (k === 'mark') {
      s.mark = +x.value;
      q('mhz').textContent = fstr(markHz()) + ' MHz';
      x.parentElement.querySelector('path:last-of-type').setAttribute('d', 'M' + s.mark * 10 + ' 0v100');
    }
  });

  root.addEventListener('change', (e) => {
    const x = e.target,
      k = x.dataset.key;
    if (k) {
      rendered.delete('body');
      if (k === 'volume') {
        browserVolume(+x.value);
        render();
        return;
      }
      send(k, x.type === 'checkbox' ? x.checked : +x.value);
    }
  });
  function move(dir) {
    send(dir > 0 ? 'plus' : 'minus');
  }

  root.addEventListener('pointerdown', (e) => {
    if (e.target.id !== 'a-dial') return;
    e.preventDefault();
    const x = e.target;
    x.focus({ preventScroll: true });
    x.setPointerCapture(e.pointerId);
    drag = {
      x: e.clientX,
      start: s.hz,
      f: s.hz,
      w: x.clientWidth,
      d: x.clientWidth < 420 ? 8 : x.clientWidth < 640 ? 12 : 16,
    };
  });
  root.addEventListener('pointermove', (e) => {
    if (!drag) return;
    drag.f = align(drag.start + Math.round(((drag.x - e.clientX) * drag.d) / drag.w) * step());
    q('layer').style.transform =
      'translateX(' + Math.max(-drag.w * 0.32, Math.min(drag.w * 0.32, e.clientX - drag.x)) + 'px)';
    q('num').textContent = fstr(drag.f);
    q('dial').setAttribute('aria-valuetext', fstr(drag.f) + ' MHz');
  });
  root.addEventListener('pointerup', (e) => {
    if (!drag) return;
    if (Math.abs(drag.x - e.clientX) < 4) {
      const x = q('dial').getBoundingClientRect();
      drag.f = align(drag.start + Math.round(((e.clientX - x.left) / x.width - 0.5) * drag.d) * step());
    }
    send('tune', drag.f);
    drag = null;
    render();
    q('dial')?.focus({ preventScroll: true });
  });
  root.addEventListener('pointercancel', () => {
    if (drag) {
      drag = null;
      render();
    }
  });
  root.addEventListener('keydown', (e) => {
    if (
      e.target.id === 'a-dial' &&
      ['ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp'].includes(e.key)
    ) {
      e.preventDefault();
      move(['ArrowLeft', 'ArrowDown'].includes(e.key) ? -1 : 1);
      render();
      q('dial').focus({ preventScroll: true });
    }
  });
  let wheelAt = 0;
  root.addEventListener(
    'wheel',
    (e) => {
      if (e.target.id === 'a-dial' && e.target === document.activeElement && e.deltaY) {
        e.preventDefault();
        if (Date.now() - wheelAt > 120) {
          move(e.deltaY > 0 ? -1 : 1);
          wheelAt = Date.now();
          render();
          q('dial').focus({ preventScroll: true });
        }
      }
    },
    { passive: false },
  );

  if (key) {
    send();
  } else {
    login();
  }
  let width = 0;
  new ResizeObserver(() => {
    if (q('scale') && !drag && q('body').clientWidth !== width) {
      width = q('body').clientWidth;
      q('scale').innerHTML = dial();
      rendered.delete('body');
    }
  }).observe(q('body'));
})();
