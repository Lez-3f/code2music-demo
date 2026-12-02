'use strict';
const REVIEW_KEY = 'code2music-v21-retry-20261201-review-v1';
let reviews = {};
try { reviews = JSON.parse(localStorage.getItem(REVIEW_KEY) || '{}'); } catch {}
if (!reviews || typeof reviews !== 'object' || Array.isArray(reviews)) reviews = {};
function reviewForm(item) {
  const box = el('fieldset', 'human-review');
  box.append(el('legend', '', '我的听评 · 0–4 分'));
  const saved = reviews[item.variant];
  const record = saved?.source_sha256 === item.media?.source_sha256 ? saved : {};
  const inputs = {};
  for (const [key, label] of [['overall', '整体听感'], ['clarity', '歌词可听懂程度'], ['naturalness', '人声自然度']]) {
    const wrap = el('label', 'review-label', label);
    const select = el('select'); select.setAttribute('aria-label', `${item.variant} ${label}`);
    for (const [value, text] of [['', '未评分'], ['0','0 · 很差'], ['1','1 · 较差'], ['2','2 · 一般'], ['3','3 · 较好'], ['4','4 · 很好']]) {
      const option = el('option', '', text); option.value = value; select.append(option);
    }
    select.value = typeof record[key] === 'number' ? String(record[key]) : '';
    inputs[key] = select; wrap.append(select); box.append(wrap);
  }
  const label = el('label', 'review-notes', '听评备注');
  const notes = el('textarea'); notes.rows = 2; notes.maxLength = 10000;
  notes.placeholder = '例如：哪里听不清、毛刺、旋律或编曲的感受';
  notes.value = record.notes || ''; label.append(notes); box.append(label);
  const status = el('p', 'score-note', '自动保存在当前浏览器，可下载备份。'); box.append(status);
  function save() {
    const record = {source_sha256: item.media?.source_sha256, notes: notes.value, updated_at: new Date().toISOString()};
    for (const [key, input] of Object.entries(inputs)) record[key] = input.value === '' ? null : Number(input.value);
    reviews[item.variant] = record;
    try { localStorage.setItem(REVIEW_KEY, JSON.stringify(reviews)); status.textContent = '已保存到当前浏览器。'; }
    catch { status.textContent = '浏览器无法持久保存，请下载听评备份。'; }
  }
  Object.values(inputs).forEach(input => input.addEventListener('change', save));
  notes.addEventListener('input', save);
  return box;
}
document.addEventListener('DOMContentLoaded', () => {
  const toggle = document.querySelector('#show-scores');
  toggle.addEventListener('change', () => document.body.classList.toggle('scores-hidden', !toggle.checked));
  document.querySelector('#export-review').addEventListener('click', () => {
    const data = {schema: 'code2music-human-review-v1', cohort: window.C2M_DATA.cohort,
      exported_at: new Date().toISOString(), comparison_sha256: window.C2M_DATA.comparison_sha256,
      scale: '0–4; higher is better; null means unrated', reviews};
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], {type:'application/json'}));
    const a = document.createElement('a'); a.href = url; a.download = 'code2music-v21-my-review.json'; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
});

'use strict';
const DATA = window.C2M_DATA;
// Display preference only: preserve the original experimental records and export.
const visibleTake = item => item?.state === 'finished' && !item.exception_type && !!item.media;
const VISIBLE_PAIRS = DATA?.pairs || [];
const METRICS = [
  ['coherence', '连贯性'], ['musicality', '音乐性'], ['memorability', '记忆点'],
  ['structure_clarity', '结构清晰度'], ['vocal_naturalness', '人声自然度'],
];
function el(tag, cls, text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== undefined) node.textContent = text;
  return node;
}
const valid = value => typeof value === 'number' && Number.isFinite(value);
const score = value => valid(value) ? value.toFixed(2) : '—';
const signed = value => valid(value) ? `${value > 0 ? '+' : ''}${value.toFixed(2)}` : '—';
const percent = value => valid(value) ? `${(value * 100).toFixed(2)}%` : '—';
function duration(seconds) {
  if (!valid(seconds)) return '—';
  const rounded = Math.round(seconds);
  return `${Math.floor(rounded / 60)}:${String(rounded % 60).padStart(2, '0')}`;
}
function deltaClass(value) { return !valid(value) || value === 0 ? '' : value > 0 ? 'positive' : 'negative'; }
function makeSummary() {
  const raw = DATA.totals['neural-v2'], neural = DATA.totals['neural-v21'];
  const completedPairs = VISIBLE_PAIRS.filter(p => Object.values(p.settings).every(visibleTake)).length;
  const stats = [
    ['已结束轨迹', `${raw.terminal + neural.terminal}`, '/ 20', DATA.status === 'complete' ? '历史 V2 10 条 + V2.1 重跑 10 条' : '部分结果 · 实验仍在进行'],
    ['可试听歌曲', `${DATA.pairs.reduce((n,p) => n + Object.values(p.settings).filter(visibleTake).length, 0)}`, '/ 20', '仅展示正常结束且提交音频的作品'],
    ['完整试听配对', `${completedPairs}`, '/ 10', '双方歌曲均正常结束并可试听'],
    ['交付 / 重建通过', `${raw.delivery_pass + neural.delivery_pass} / ${raw.reconstruction_pass + neural.reconstruction_pass}`, '', '原始全量统计，分母为 20 条轨迹'],
  ];
  for (const [label, number, suffix, note] of stats) {
    const box = el('div', 'stat');
    box.append(el('div', 'stat-label', label));
    const value = el('div', 'stat-value', number); value.append(el('small', '', ` ${suffix}`));
    box.append(value, el('div', 'stat-note', note)); document.querySelector('#summary').append(box);
  }
  for (const [key, label] of METRICS) {
    const deltas = VISIBLE_PAIRS.filter(p => Object.values(p.settings).every(visibleTake))
      .map(p => { const a=p.settings['neural-v2'].scores?.[key], b=p.settings['neural-v21'].scores?.[key]; return valid(a)&&valid(b) ? b-a : null; }).filter(valid);
    const d = {matched_pairs:deltas.length, mean_delta:deltas.length ? deltas.reduce((a,b)=>a+b,0)/deltas.length : null};
    const box = el('div', 'delta'); box.append(el('div', 'label', label),
      el('div', `number ${deltaClass(d.mean_delta)}`, signed(d.mean_delta)),
      el('div', 'count', `${d.matched_pairs} / 10 有效配对`));
    document.querySelector('#deltas').append(box);
  }
}
function waveform(media) {
  const box = el('div', 'wave'); box.setAttribute('aria-hidden', 'true');
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 512 60'); svg.setAttribute('preserveAspectRatio', 'none');
  media.peaks.forEach((peak, i) => {
    const rect = document.createElementNS(svg.namespaceURI, 'rect');
    const h = Math.max(1, Math.min(56, peak * 56));
    for (const [k, v] of Object.entries({x: i * 4, y: (60 - h) / 2, width: 2.5, height: h, rx: 1, fill: 'currentColor'})) rect.setAttribute(k, v);
    svg.append(rect);
  });
  box.append(svg); return box;
}
function missingTake(item) {
  const box = el('div', `take missing-take ${item.setting === 'neural-v2' ? 'raw' : 'neural'}`);
  box.dataset.variant = item.variant;
  const pending = item.state !== 'finished';
  const timeout = item.exception_type === 'AgentTimeoutError';
  const title = pending ? '等待提交歌曲' : item.media ? '作品未展示' : '未提交歌曲';
  box.setAttribute('aria-label', `${item.setting === 'neural-v2' ? 'V2' : 'V2.1'}：${title}`);
  const top = el('div', 'take-top');
  top.append(el('span', 'take-label', item.setting === 'neural-v2' ? 'NEURAL-TOOL V2' : 'NEURAL-TOOL V2.1'),
    el('span', `state ${item.exception_type ? 'bad' : ''}`, timeout ? '超时' : item.exception_type ? '异常结束' : pending ? '进行中' : '无提交'));
  const button = el('button', 'placeholder', '无可播放音频'); button.disabled = true;
  box.append(top, el('div', 'wave empty', title), button,
    el('div', 'facts', `Agent ${duration(item.agent_seconds)}`));
  const reason = timeout ? `达到 ${DATA.agent_timeout_seconds / 3600} 小时时间上限，${item.media ? '异常结束的作品不展示。' : '未提交最终歌曲。'}` :
    item.exception_type ? '任务异常结束，作品不展示。' : pending ? '任务尚未交付最终歌曲。' : '本次未提交可播放的最终歌曲。';
  box.append(el('p', 'score-note reference-flag', reason), el('p', 'score-note', '缺失评分显示“—”，不计为音质 0 分。'));
  return box;
}
function take(item, pair) {
  const box = el('div', `take ${item.setting === 'neural-v2' ? 'raw' : 'neural'}`); box.dataset.variant = item.variant;
  const top = el('div', 'take-top'); top.append(el('span', 'take-label', item.setting === 'neural-v2' ? 'NEURAL-TOOL V2' : 'NEURAL-TOOL V2.1'));
  let state = item.state === 'queued' ? '排队中' : item.state === 'running' ? '正在生成' : item.exception_type ? '异常结束' : '已结束';
  if (item.state === 'finished' && !item.media) state += ' · 无可试听文件';
  top.append(el('span', `state ${item.exception_type ? 'bad' : ''}`, state)); box.append(top);
  if (item.media) {
    box.append(waveform(item.media));
    const audio = document.createElement('audio'); audio.controls = true; audio.preload = 'metadata';
    audio.src = item.media.url; audio.setAttribute('aria-label', `${pair.title} ${pair.language === 'zh' ? '中文' : '英文'} ${item.setting} 播放器`);
    audio.addEventListener('play', () => document.querySelectorAll('audio').forEach(other => { if (other !== audio) other.pause(); }));
    audio.addEventListener('error', () => { const warning = el('p', 'reference-flag', '音频加载失败，请重新打开页面或下载试听文件。'); box.append(warning); }, {once:true});
    box.append(audio);
    const facts = el('div', 'facts'); facts.append(el('span', '', `${item.media.duration.toFixed(1)} s`), el('span', '', `Agent ${duration(item.agent_seconds)}`));
    const download = el('a', '', '下载试听'); download.href = item.media.url; download.download = `${item.variant}.mp3`; facts.append(download); box.append(facts);
  } else {
    box.append(el('div', 'wave empty', item.state === 'finished' ? '未提交可播放歌曲' : '等待歌曲完成'));
    const button = el('button', 'placeholder', item.state === 'finished' ? '无音频' : '尚不可播放'); button.disabled = true; box.append(button);
    box.append(el('div', 'facts', item.state === 'finished' ? `Agent ${duration(item.agent_seconds)}` : '完成并导出后显示'));
  }
  if (item.successful_audio_tool_calls) {
    const labels = {music_synthesize_singing_v2:'SoulX',music_synthesize_singing:'DiffSinger',music_synthesize_speech:'TTS',music_singmos:'SingMOS',music_transcribe:'ASR',music_align:'对齐',music_pitch:'音高',music_audio_defects:'缺陷检测'};
    const used = Object.entries(labels).filter(([k])=>item.successful_audio_tool_calls[k]>0).map(([k,v])=>`${v} ×${item.successful_audio_tool_calls[k]}`);
    if (used.length) box.append(el('p','score-note',`成功调用过：${used.join(' · ')}`));
  }
  if (item.verified_submitted_asset_models && Object.keys(item.verified_submitted_asset_models).length) {
    const names = {'Soul-AILab/SoulX-Singer':'SoulX', 'DiffSinger/Alemon-v3.5':'DiffSinger'};
    const assets = Object.entries(item.verified_submitted_asset_models).map(([name,count])=>`${names[name] || name} ×${count}`);
    box.append(el('p','score-note',`已核验的交付素材：${assets.join(' · ')}`));
  }
  const checks = el('div', 'checks');
  for (const [key, label] of [['delivery', '交付'], ['reconstruction', '重建']]) {
    const value = item.rewards?.[key];
    const notRun = key === 'reconstruction' && item.reconstruction_status === 'not_run';
    checks.append(el('span', `check ${value === 1 ? 'pass' : value === 0 ? 'fail' : ''}`, `${label} ${notRun ? '未执行' : value === 1 ? '✓' : value === 0 ? '未通过' : '—'}`));
  }
  if (item.quality_status) checks.append(el('span', 'check', `感知评分 ${item.quality_status === 'complete' ? '已完成' : item.quality_status === 'no_song' ? '无音频' : '未完成'}`));
  if (item.service_audit) checks.append(el('span', `check ${item.service_audit === 'verified' ? 'pass' : ''}`, `素材来源 ${item.service_audit === 'verified' ? '✓' : '需核对'}`));
  box.append(checks); box.append(reviewForm(item));
  if (item.engineering_errors && Object.keys(item.engineering_errors).length) {
    const failure = el('details', 'lyrics failure');
    failure.append(el('summary', 'reference-flag', '查看验收未通过原因'));
    failure.append(el('pre', '', Object.entries(item.engineering_errors).map(([key, value]) => `${key}: ${value}`).join('\n')));
    box.append(failure);
  }
  if (item.exception_type) box.append(el('p', 'score-note reference-flag', item.exception_type));
  if (item.lyrics) {
    const lyrics = el('details', 'lyrics'); lyrics.append(el('summary', '', '查看 Agent 提交的歌词'), el('pre', '', item.lyrics)); box.append(lyrics);
  } else box.append(el('p', 'score-note', item.state === 'finished' ? '未提交歌词文本' : '歌词待提交'));
  return box;
}
function scoreCell(value, setting) {
  const cell = el('td'); const inner = el('div', 'score-cell');
  if (valid(value)) {
    const bar = el('span', `bar ${setting}`); bar.setAttribute('aria-hidden', 'true');
    const fill = el('i'); fill.style.width = `${Math.max(0, Math.min(100, value / 4 * 100))}%`; bar.append(fill); inner.append(bar);
  }
  inner.append(el('span', '', score(value))); cell.append(inner); return cell;
}
function scores(pair) {
  const box = el('div', 'score-wrap'); box.append(el('div', 'score-title', 'VERIFIER · 分项评分'));
  const table = el('table'); table.setAttribute('aria-label', `${pair.title} ${pair.language} 评分对比`);
  const header = el('tr'); ['指标', 'V2', 'V2.1', 'Δ V2.1 − V2'].forEach(x => { const th = el('th', '', x); th.scope = 'col'; header.append(th); });
  const head = el('thead'); head.append(header); table.append(head); const body = el('tbody');
  const raw = visibleTake(pair.settings['neural-v2']) ? pair.settings['neural-v2'] : {}, neural = visibleTake(pair.settings['neural-v21']) ? pair.settings['neural-v21'] : {};
  for (const [key, label] of [...METRICS, ['intelligibility', 'ASR 可辨识度代理']]) {
    const a = raw.scores?.[key], b = neural.scores?.[key], delta = valid(a) && valid(b) ? b - a : null;
    const tr = el('tr'); tr.append(el('td', '', `${label} ↑`), scoreCell(a, 'raw'), scoreCell(b, 'neural'), el('td', deltaClass(delta), signed(delta))); body.append(tr);
  }
  const metric = pair.language === 'zh' ? 'CER' : 'WER';
  const primary = item => valid(item.scores?.intelligibility) ? item.mix_error_rate : null;
  const a = primary(raw), b = primary(neural);
  const cer = el('tr'); cer.append(el('td', '', `歌词 ${metric} ↓`), el('td', '', percent(a)), el('td', '', percent(b)), el('td', '', valid(a) && valid(b) ? `${((b-a)*100).toFixed(2)} pp` : '—')); body.append(cer);
  if (raw.supplementary || neural.supplementary) {
    const supplementary = el('tr', 'supplement');
    supplementary.append(el('td', '', `补充 ${metric}（同步去重）↓`),
      el('td', '', percent(raw.supplementary?.asr?.mix?.error_rate)), el('td', '', percent(neural.supplementary?.asr?.mix?.error_rate)), el('td', '', '独立诊断'));
    body.append(supplementary);
  }
  table.append(body);
  box.append(table);
  const issues = [raw, neural].filter(x => x.lyric_reference?.reference_status === 'needs_review' || x.lyric_reference?.status === 'error');
  if (issues.length) box.append(el('p', 'score-note reference-flag', `${issues.map(x => x.setting === 'neural-v2' ? 'V2' : 'V2.1').join(' / ')}：歌词参考需核对，主 CER/WER 暂不作为有效分数。`));
  const removed = [raw, neural].filter(x => x.supplementary?.duplicates_removed > 0);
  if (removed.length) box.append(el('p', 'score-note', `补充诊断只合并起止时间和文字完全相同的条目（${removed.map(x => `${x.setting}：${x.supplementary.duplicates_removed} 条`).join('；')}），保留不同时刻的重复歌词。`));
  return box;
}
function renderPairs() {
  VISIBLE_PAIRS.forEach(pair => {
    const card = el('article', 'pair'); card.id = pair.id; card.dataset.language = pair.language;
    const header = el('div', 'pair-head');
    const title = el('div', 'pair-title'); title.append(el('h3', '', pair.title), el('div', 'pair-code', pair.id)); header.append(title);
    const tags = el('div', 'tags'); tags.append(el('span', 'tag', pair.genre), el('span', 'tag', pair.language === 'zh' ? '中文 · ZH' : '英文 · EN')); header.append(tags);
    const body = el('div', 'pair-body');
    for (const setting of ['neural-v2', 'neural-v21']) {
      const item = pair.settings[setting];
      body.append(visibleTake(item) ? take(item, pair) : missingTake(item));
    }
    card.append(header, body, scores(pair)); document.querySelector('#pairs').append(card);
  });
  document.querySelector('#visible-count').textContent = `${VISIBLE_PAIRS.length} / 10`;
  document.querySelectorAll('[data-filter]').forEach(button => {
    const filter=button.dataset.filter;
    const count=VISIBLE_PAIRS.filter(p=>filter==='all'||p.language===filter).length;
    button.textContent=`${filter==='all'?'全部':filter==='zh'?'中文':'英文'} ${count}`;
  });
  document.querySelectorAll('[data-filter]').forEach(button => button.addEventListener('click', () => {
    document.querySelectorAll('audio').forEach(a => a.pause()); let count = 0;
    document.querySelectorAll('.pair').forEach(card => { card.hidden = button.dataset.filter !== 'all' && card.dataset.language !== button.dataset.filter; if (!card.hidden) count++; });
    document.querySelectorAll('[data-filter]').forEach(other => { other.classList.toggle('active', other === button); other.setAttribute('aria-pressed', String(other === button)); });
    document.querySelector('#visible-count').textContent = `${count} / 10`; document.querySelector('#empty').hidden = count > 0;
  }));
}
if (DATA?.pairs?.length) {
  makeSummary(); renderPairs();
  document.querySelector('#updated').textContent = `数据快照 ${new Date(DATA.generated_at).toLocaleString('zh-CN', {timeZone:'Asia/Shanghai', hour12:false})} CST`;
} else {
  document.querySelector('#pairs').append(el('p', 'reference-flag', '评分数据未加载，请确认 data.js 与页面在同一目录。'));
}
