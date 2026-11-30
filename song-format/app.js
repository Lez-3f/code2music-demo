'use strict';
const json = value => JSON.stringify(value, null, 2);
const files = [
{name:'song.wav',group:'01 / 最终成品',tag:'必交 · 音频',description:'听众最终听到的整首混音。人声、鼓、贝斯、和声及效果叠在同一条时间轴上；左右声道都可以同时包含所有声音。',code:'WAV 容器 / 无压缩 PCM16\n采样率：44,100 Hz\n声道：2（左 / 右）\n时长：60.000 秒（示例；上限 70 秒）\n采样帧：2,646,000\n采样数据：10,584,000 字节 ≈ 10.58 MB',label:'解码后的音频属性示意',note:'WAV 是二进制文件；这里展示其属性，不是 WAV 文件的文本内容。',check:'编码、采样率、声道数、时长和有效信号；重建时比对解码 PCM。削波等问题还会生成诊断警告。',limit:'格式正常不证明音乐动听、歌词可懂或满足风格要求。'},
{name:'stems/vocals.wav',group:'01 / 处理后的分轨',tag:'可选 · 命名示例',description:'可选择合并主唱、和声、叠唱与衬词，作为人声总轨，也可以分别交付，或不交分轨。它可以包含 EQ、压缩、混响和声像处理，与 assets 中的原始干人声是两个阶段。',code:'时间轴：与 song.wav 同起点、等长\n格式：44,100 Hz / 单或双声道 / PCM16\n内容：处理后的主唱 + 和声 + 衬词\n示例：0–4 s 无人声，也保留对应静音\n      4–56 s 演唱，56–60 s 尾音',label:'分轨约定',check:'音频格式、有效声音，与整曲的采样帧数一致；离线重建一致性。',limit:'当前工程检查不能可靠确认文件里只有人声；这需要进一步内容检测或听评。'},
{name:'stems/accompaniment.wav',group:'01 / 处理后的分轨',tag:'可选 · 命名示例',description:'把鼓、贝斯、键盘等非人声部分汇总为伴奏。这只是一种拆分示例；可以拆成任意乐器轨，也可以不交分轨。',code:'时间轴：与 song.wav 同起点、等长\n格式：44,100 Hz / 单或双声道 / PCM16\n内容：鼓 + 贝斯 + 和弦 + 旋律乐器 + 效果\n不等于左声道或右声道\n不是必须从 song.wav 中分离得到',label:'分轨约定',check:'与主混音的采样率、长度对齐，并包含有效声音。',limit:'两条总轨不足以定位“哪一件乐器音色差”，也不保证相加后等于经过母带处理的成品。'},
{name:'lyrics.txt',group:'02 / 音乐内容标注',tag:'必交 · 完整歌词',description:'面向人阅读的完整歌词。需要记录段落、重复、角色、和声和 ad-lib，内容应对应实际唱出的所有文字。',code:'[verse · 主唱]\n最后一盏灯，还亮在街旁\n……（省略示例歌词）\n\n[chorus · 主唱]\n把这一点光，带回你身旁\n……（省略示例歌词）\n\n[chorus · 和声]\n光——',label:'歌词文档片段',note:'这是省略版教学片段。实际交付必须包含全部真实歌词，不能保留省略号作为缺失内容。',check:'工程侧检查文件非空；独立评测进一步核对歌词参考与时间标注，并用 ASR 做诊断。',limit:'写下正确歌词不会让合成器自动唱清楚，也不证明歌词原创或实际全部被唱出。'},
{name:'lyrics.json',group:'02 / 音乐内容标注',tag:'必交 · 句级时间轴',description:'让程序知道“哪句歌词发生在哪段时间”。时间单位为秒，相对于 song.wav 起点；按 start 排序，允许和声与主唱重叠。',code:json({lines:[{start:4.0,end:8.2,text:'最后一盏灯，还亮在街旁'},{start:30.0,end:34.5,text:'把这一点光，带回你身旁'}]}),label:'JSON · 两行示意',note:'0 ≤ start < end ≤ 全曲时长；实际提交需覆盖全部人声内容。当前结构是句级，不是逐音素对齐。',check:'lines 非空、text 非空、时间合法、起点有序；提供 ASR 比对参考。',limit:'时间合法不证明对齐准确。强制对齐把提供的文字放到音频上，也不能独立证明唱词正确。'},
{name:'structure.json',group:'02 / 音乐内容标注',tag:'必交 · 段落结构',description:'整首歌的段落地图。必须从 0 连续覆盖到结束，主歌与副歌各一段且顺序如此；前奏和尾奏各最多一段。',code:json({sections:[{name:'前奏',type:'intro',start:0,end:4},{name:'主歌',type:'verse',start:4,end:30},{name:'副歌',type:'chorus',start:30,end:56},{name:'尾奏',type:'outro',start:56,end:60}]}),label:'JSON · 完整 60 秒示例',check:'允许的段落类型、顺序、数量和全曲连续覆盖。任务要求精确到毫秒，当前检查容差为 0.002 秒。',limit:'把一段命名为 chorus，并不证明它有鲜明 hook，或听感上与主歌形成对比。'},
{name:'manifest.json',group:'03 / 素材与工程清单',tag:'必交 · 作品说明',description:'说明作品由什么生成、使用哪些依赖、分轨扮演什么角色，以及混音如何处理。auxiliary_assets 必须与实际保存的神经原始素材一一对应。',code:json({seed:42,dependencies:['numpy（填写固定版本）','scipy（填写固定版本）'],sound_sources:['原创代码合成伴奏','SoulX-Singer 原始人声'],stems:[{path:'stems/vocals.wav',role:'lead and harmony vocals'},{path:'stems/accompaniment.wav',role:'instrumental backing'}],mixing:'说明实际增益、效果、路由及母带处理',auxiliary_assets:[{path:'assets/singing/lead.wav',receipt:'assets/singing/lead.wav.json',sha256:'填写原始 WAV 的真实 SHA-256'}]}),label:'JSON · 字段结构示例',note:'依赖版本、处理说明与哈希是示例占位。没有使用神经素材时 auxiliary_assets 写 []；没有分轨时 stems 写 []。',check:'必需字段、全部已声明分轨的路径及角色、混音说明，以及素材目录/回执/哈希的一致性。',limit:'部分字段目前仅做基本存在性检查，不能证明所有依赖声明准确、声音来源原创或混音说明真实。'},
{name:'tool_usage.json',group:'03 / 素材与工程清单',tag:'必交 · 工具调用记录',description:'记录实际成功和失败的 MCP 调用。成功的模型调用须带真实 request_id，便于与宿主服务日志核验；music_models 查询不要求该 ID。',code:json({calls:[{tool:'music_synthesize_singing_v2',status:'ok',request_id:'填写服务返回的 32 位十六进制 ID'},{tool:'music_transcribe',status:'ok',request_id:'填写本次 ASR 返回的真实 ID'}]}),label:'JSON · 调用记录示例',note:'未使用工具也必须交 {"calls":[]}。V2.1 不允许 music_synthesize_singing（DiffSinger），SoulX 的工具名仍保留 _v2 后缀。',check:'允许的工具名、状态、请求 ID 格式，以及声明素材能否找到对应调用；真实性另与服务记录审计。',limit:'成功调用过一个工具，不代表产物被用于最终混音，也不代表 Agent 根据反馈改好了歌曲。'},
{name:'assets/singing/lead.wav',group:'03 / 不变的原始素材',tag:'使用神经素材时必交',description:'保存服务返回的原始音频和原始回执。SoulX 输出为 24 kHz、单声道、PCM16 干人声；后续处理用于混音或可选分轨，不覆盖这里的文件。TTS 对应 assets/tts/。',code:'assets/\n  singing/\n    lead.wav          ← 未修改的原始返回音频\n    lead.wav.json     ← 同一次调用的原始回执\n\n回执包含真实 model、revision、request_id、sha256 等字段。\nmanifest.auxiliary_assets 声明上述 WAV / receipt / sha256。\n最多 40 个素材；每个 WAV ≤32 MiB，总 WAV ≤256 MiB。',label:'素材与回执的对应关系',check:'哈希、固定模型及版本、音频规格、路径、数量与体积；不允许多余未声明文件或把处理后的成品伪装成原始素材。',limit:'保存了合规素材不证明它在作品中可听见，也不证明最终人声自然。仅保留 receipt 不能替代保存 WAV。'},
{name:'source/vocal-score.json',group:'04 / 创作与生成源码',tag:'使用歌声合成时保存',description:'交给 SoulX 的人声乐谱：Agent 自己写歌词、音符和时值。它控制人声合成，不是全曲音频，也不描述所有伴奏乐器。文件名可自定。',code:json({language:'zh',seed:42,phrases:[{start:0.3,notes:[{text:'光',midi:60,duration:0.6},{text:'+',midi:62,duration:0.5}]}]}),label:'JSON · SoulX 乐谱片段',note:'示例让“光”的元音延续到第二个音。每音一个汉字或英文词，+ 延续前字；V2.1 无 phoneme override。',check:'服务输入限制：MIDI 40–84、每音 0.08–4 秒、每句 ≤15 秒/60 音符、每请求 ≤20 句/400 音符、含 0.4 秒尾音总长 ≤70 秒。',limit:'正确的音符与时值不保证合成器精确执行，也不足以完整表达气声、情绪、细微律动和自然咬字。当前不强制交全曲 MIDI。'},
{name:'source/rebuild.sh',group:'04 / 创作与生成源码',tag:'必交 · 离线重建入口',description:'用固定源码和已经保存的原始素材，重做分轨、混音和五份文本/JSON。神经模型只在创作阶段调用；重建阶段不联网、不重新合成人声。',code:'#!/bin/bash\nset -euo pipefail\nSOURCE_DIR="$(cd -- "$(dirname -- "$0")" && pwd)"\n# OUTPUT_DIR / ASSET_DIR 由 verifier 提供\n[ -n "$OUTPUT_DIR" ] && [ -n "$ASSET_DIR" ]\npython3 "$SOURCE_DIR/render.py" \\\n  --assets "$ASSET_DIR" --output "$OUTPUT_DIR"',label:'Shell · 入口结构示例',note:'render.py 需由 Agent 实际实现。source 只收小型文本/代码，不可藏音频或权重。总计 ≤64 MiB、单文件 ≤2 MiB、条目 ≤2000。',check:'在独立离线容器中 1200 秒内完成；主混音与全部已声明分轨的格式/帧数/PCM 一致，五份文本/JSON 字节一致。',limit:'重建通过是工程能力证据，不证明旋律好听或歌词清楚。重建时不能读取已经提交的 song.wav 来直接复制。'}
];
const $ = id => document.getElementById(id);
let selected = 0;
function choose(index) {
 selected=index; const f=files[index];
 $('file-category').textContent=f.group; $('file-tag').textContent=f.tag;
 $('file-title').textContent=f.name; $('file-description').textContent=f.description;
 $('example-label').textContent=f.label; $('file-code').textContent=f.code;
 $('example-disclaimer').textContent=f.note||'教学示意；请以真实作品与实际工具返回为准。';
 $('file-check').textContent=f.check; $('file-limit').textContent=f.limit; $('copy').textContent='复制示例';
 document.querySelectorAll('.file-button').forEach((b,i)=>{b.classList.toggle('active',i===index);b.setAttribute('aria-pressed',String(i===index));});
}
files.forEach((f,i)=>{
 const b=document.createElement('button'); b.type='button'; b.className='file-button'; b.dataset.file=String(i);
 const icon=document.createElement('span');icon.className='file-icon';icon.textContent=f.name.endsWith('.wav')?'∿':'{}';icon.setAttribute('aria-hidden','true');
 const text=document.createElement('span');text.textContent=f.name;b.append(icon,text);b.addEventListener('click',()=>choose(i));$('file-buttons').append(b);
});
$('file-buttons').addEventListener('keydown',e=>{
 if(!['ArrowDown','ArrowUp'].includes(e.key))return;
 e.preventDefault();const next=(selected+(e.key==='ArrowDown'?1:-1)+files.length)%files.length;
 choose(next);document.querySelectorAll('.file-button')[next].focus();
});
$('copy').addEventListener('click',async()=>{
 try{await navigator.clipboard.writeText(files[selected].code);$('copy').textContent='已复制';}
 catch{$('copy').textContent='请在下方选中复制';}
});
function calculate(){
 const seconds=Number($('duration').value),rate=Number($('rate').value),depth=Number($('depth').value),channels=Number($('channels').value);
 $('duration-label').textContent=seconds+' 秒';$('size').textContent=(seconds*rate*depth/8*channels/1e6).toFixed(2);
 $('sample-count').textContent=(seconds*rate).toLocaleString('zh-CN')+' 个采样帧 · 每帧 '+channels+' 个采样值';
 const issues=[];if(seconds>70)issues.push('时长超过 70 秒');if(rate!==44100)issues.push('成品要求 44.1 kHz');if(depth!==16)issues.push('成品要求 PCM16');if(channels!==2)issues.push('成品要求双声道');
 $('format-status').textContent=issues.length?'不符合当前成品约定：'+issues.join('；'):'这四项符合当前成品约定；完整验收还有其他检查。';
 $('format-status').classList.toggle('invalid',!!issues.length);
}
['duration','rate','depth','channels'].forEach(id=>$(id).addEventListener('input',calculate));
const scenarios={
 pass:['通过','通过','源码和保存的素材确定性重现了这份提交。仍需单独评价创作、咬字、音色、混音和任务遵循。'],
 missing:['未通过','未执行','原始素材没有全部声明，交付前置检查失败，因此跳过重建。song.wav 即使可以播放，也不能说明提交完整。'],
 different:['通过','未通过','重建实际执行了，但产出的 PCM 或文本/JSON 与提交不一致。例如未固定随机数、遗漏混音处理或输出包含变化的时间戳。']
};
function scenario(value){const [delivery,rebuild,explanation]=scenarios[value];$('delivery-state').textContent=delivery;$('rebuild-state').textContent=rebuild;$('delivery-state').className=delivery==='通过'?'':'failed';$('rebuild-state').className=rebuild==='未执行'?'skipped':rebuild==='未通过'?'failed':'';$('scenario-explanation').textContent=explanation;}
document.querySelectorAll('input[name=scenario]').forEach(x=>x.addEventListener('change',()=>scenario(x.value)));
document.querySelectorAll('.wave').forEach(svg=>{
 const type=svg.dataset.wave;const height=type==='mix'?74:58;const mid=height/2;
 for(let i=0;i<100;i++){
  const t=i/100;const phrase=Math.max(0,Math.sin(t*Math.PI*11));
  const voice=(t<.067||t>.933)?0.02:(.15+.85*phrase)*(.45+.55*Math.abs(Math.sin(i*1.73)));
  const backing=.15+.4*Math.abs(Math.sin(i*2.43))+(i%8===0?.38:0);
  const amp=(type==='voice'?voice:type==='backing'?backing:Math.min(.96,.65*voice+.5*backing))*(height*.42);
  const line=document.createElementNS('http://www.w3.org/2000/svg','line');
  Object.entries({x1:i*4+2,x2:i*4+2,y1:mid-amp,y2:mid+amp,stroke:'currentColor','stroke-width':2,'stroke-linecap':'round'}).forEach(([k,v])=>line.setAttribute(k,String(v)));svg.append(line);
 }
});
choose(0);calculate();scenario('pass');
window.C2M_FORMAT={files,version:'free-stems-v0.3',illustrative:true};

let anchorLevel = '2';
let aestheticRubric;
function renderRubric() {
 const root = document.getElementById('aesthetic-rubric'); root.replaceChildren();
 for (const dimension of aestheticRubric.dimensions) {
  const card=document.createElement('article');card.className='rubric-card';
  const title=document.createElement('h3');title.textContent=dimension.label;
  const question=document.createElement('p');question.textContent=dimension.question;
  const anchor=document.createElement('p');anchor.className='rubric-anchor';anchor.textContent=anchorLevel+' 分 · '+dimension.anchors[anchorLevel];
  const note=document.createElement('p');note.className='rubric-note';note.textContent=dimension.genre_note;
  card.append(title,question,anchor,note);root.append(card);
 }
 document.querySelectorAll('[data-level]').forEach(b=>{b.classList.toggle('active',b.dataset.level===anchorLevel);b.setAttribute('aria-pressed',String(b.dataset.level===anchorLevel));});
}
document.querySelectorAll('[data-level]').forEach(b=>b.addEventListener('click',()=>{anchorLevel=b.dataset.level;if(aestheticRubric)renderRubric();}));
fetch('aesthetic-rubric.json').then(r=>{if(!r.ok)throw Error('rubric unavailable');return r.json();}).then(data=>{aestheticRubric=data;renderRubric();}).catch(()=>{document.getElementById('aesthetic-rubric').textContent='评分锚点暂时未加载，请使用下方 JSON 下载链接。';});
