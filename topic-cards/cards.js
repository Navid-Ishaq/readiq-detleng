'use strict';
const $ = id => document.getElementById(id);
const paraNames = ["الٓمّٓ", "سَيَقُولُ", "تِلْكَ الرُّسُلُ", "لَن تَنَالُواْ", "وَالْمُحْصَنَاتُ", "لَا يُحِبُّ اللهُ", "وَإِذَا سَمِعُواْ", "وَلَوْ أَنَّنَا", "قَالَ الْمَلَأُ", "وَاعْلَمُواْ", "يَعْتَذِرُونَ", "وَمَا مِن دَآبَّةٍ", "وَمَا أُبَرِّىءُ", "رُبَمَا", "سُبْحَانَ الَّذِي", "قَالَ أَلَمْ", "إِقْتَرَبَ", "قَدْ أَفْلَحَ", "وَقَالَ الَّذِينَ", "أَمَّنْ خَلَقَ", "أُتْلُ مَا أُوحِيَ", "وَمَن يَقْنُتْ", "وَمَا لِيَ", "فَمَنْ أَظْلَمُ", "إِلَيْهِ يُرَدُّ", "حٰمٓ", "قَالَ فَمَا خَطْبُكُمْ", "قَدْ سَمِعَ اللّٰهُ", "تَبَارَكَ الَّذِي", "عَمَّ"];
const surahNames = ["al-Fatihah", "al-Baqarah", "Al-i-Imran", "an-Nisa", "al-Maidah", "al-Anam", "al-Aaraf", "al-Anfal", "at-Tawbah", "Yunus", "Hud", "Yusuf", "ar-Rad", "Ibrahim", "al-Hijr", "an-Nahl", "al-Isra", "al-Kahf", "Maryam", "Taha", "al-Ambiya", "al-Hajj", "al-Muminun", "an-Nur", "al-Furqan", "ash-Shuara’", "an-Naml", "al-Qasas", "al-Ankabut", "ar-Rum", "Luqman", "as-Sajdah", "al-Ahzab", "Saba", "Fatir", "Yasīn", "as-Saffat", "Sad", "az-Zumar", "Ghafir", "Fussilat", "ash-Shura", "az-Zukhruf", "ad-Dukhan", "al-Jathiyah", "al-Ahqaf", "Muhammad", "al-Fath", "al-Hujurat", "Qaf", "adh-Dhariyāt", "at-Tur", "an-Najm", "al-Qamar", "ar-Rahman", "al-Waqiah", "al-Hadid", "al-Mujadalah", "al-Hashr", "al-Mumtahinah", "as-Saff", "al-Jumuah", "al-Munafiqun", "at-Taghabun", "at-Talaq", "at-Tahrim", "al-Mulk", "al-Qalam", "al-Haqqah", "al-Maarij", "Nuh", "al-Jinn", "al-Muzzammil", "al-Muddaththir", "al-Qiyamah", "al-Insan", "al-Mursalat", "an-Naba", "an-Naziat", "Abasa", "at-Takwir", "al-Infitar", "al-Mutaffifin", "al-Inshiqaq", "al-Buruj", "at-Tariq", "al-Ala", "al-Ghashiyah", "al-Fajr", "al-Balad", "ash-Shams", "al-Layl", "ad-Duha", "ash-Sharh", "at-Tin", "al-Alaq", "al-Qadr", "al-Bayyinah", "az-Zalzalah", "al-Adiyat", "al-Qariah", "at-Takathur", "al-Asr", "al-Humazah", "al-Fil", "al-Quraysh", "al-Maun", "al-Kawthar", "al-Kafirun", "an-Nasr", "al-masad", "al-Ikhlas", "al-Falaq", "al-Nas"];
const themes = {
 Classic: ['#fcf6e5','#20372d','#305740','#f5ecd4','#efe3c9'],
 Midnight: ['#101d33','#ffffff','#dce9ff','#1a2b47','#253954'],
 Editorial: ['#fffdf9','#34292a','#792b45','#f9f1eb','#f3e7e4'],
 Creative: ['#effaf5','#17363b','#116367','#e3f3eb','#d8eee8']
};
const palette = ['#124e57','#49376d','#225442','#752e4c','#273e6a','#704622'];
const names = {en:'English',ar:'Arabic',ur:'Urdu'};
const tags = {en:'en-US',ar:'ar',ur:'ur'};
const synth = window.speechSynthesis;
const cache = new Map();
let inventory, selected, verses = [], revision = 0, index = 0, repetition = 1, round = 1, session = 0, running = false, paused = false, utterance;
let fallbackNotice = '';
let prefs = {each:1, rounds:1, rate:0.9, voices:{}};
try { Object.assign(prefs, JSON.parse(localStorage.getItem('readiq-topic-listening') || '{}')); } catch {}
const pad = value => String(value).padStart(2,'0');
const displayOrder = ['ar','ur','en'];
const displayInputs = [...$('language').querySelectorAll('input')];
const displayLanguages = () => displayOrder.filter(lang=>displayInputs.some(input=>input.value===lang && input.checked));
let listeningLanguage = 'en';
const language = () => listeningLanguage;
const design = () => $('design').querySelector('input:checked').value;
const textOf = verse => verse[language()];
const sayStatus = text => { $('status').textContent = text; };
function make(tag, text, parent) {
 const node = document.createElement(tag);
 node.textContent = text;
 parent?.append(node);
 return node;
}
function route(para, card) {
 return para ? '#'+para+(card ? '/'+card : '') : '#';
}
async function json(url) {
 const response = await fetch(url);
 if (!response.ok) throw Error('Could not load topic cards. Please reload and try again.');
 return response.json();
}
function paraData(para) {
 if (!cache.has(para)) cache.set(para,json('../'+inventory[para-1].url).catch(error=>{cache.delete(para);throw error;}));
 return cache.get(para);
}
function tile(title, caption, href, i) {
 const link = make('a','',$('grid'));
 link.href = href;
 link.style.setProperty('--tile',palette[i%palette.length]);
 make('strong',title,link);
 make('small',caption,link);
}
function resetSelect(select, prompt) {
 select.replaceChildren(new Option(prompt,''));
}
function reference(card) {
 return card.from === card.to ? card.from : card.from+' → '+card.to;
}
function paraLabel(para) { return 'Para '+pad(para)+' · '+paraNames[para-1]; }
const translationCredit = 'Irfan-ul-Quran Translation';
function endpoint(code) {
 const [,para,surah,verse] = /^P(\d+)-S(\d+)-(\d+)$/.exec(code).map(Number);
 return 'Para '+pad(para)+' · Surah '+surah+' · '+surahNames[surah-1]+' · Verse '+verse;
}
function cardEndpoints({from,to}) {
 return from===to ? [['',endpoint(from)]] : [['From',endpoint(from)],['To',endpoint(to)]];
}
function paper() { return themes[design()].slice(0,3); }
function stripes() { return themes[design()].slice(3); }
function paint() {
 if (!selected) return;
 const card = $('card');
 card.replaceChildren();
 card.dataset.design = design().toLowerCase();
 const [bg,ink,accent] = paper();
 const [a,b] = stripes();
 for (const [k,v] of Object.entries({paper:bg,ink,accent,'stripe-a':a,'stripe-b':b})) card.style.setProperty('--'+k,v);
 const meta = make('div','',card);
 meta.className = 'card-meta';
 make('span','Para '+pad(selected.para)+' · Card '+selected.card.number,meta);
 make('span',translationCredit,meta).className = 'card-credit';
 make('h2',selected.card.title,card);
 const range = make('small','',card);
 range.className = 'card-reference';
 for (const [label,text] of cardEndpoints(selected.card)) {
  const part = make('span','',range);
  if (label) {make('strong',label,part);part.append(' ');}
  part.append(text);
 }
 const languages = displayLanguages();
 for (const verse of verses) {
  const block = make('div','',card);
  block.className = 'card-verse';
  for (const lang of languages) {
   const p = make('p',verse[lang],block);
   p.lang = lang;
   p.dir = lang==='en'?'ltr':'rtl';
  }
 }
}
async function render() {
 const ticket = ++revision;
 if ($('player').open) $('player').close();
 halt();
 selected = null;
 sayStatus('');
 $('detail').hidden = true;
 $('grid').replaceChildren();
 resetSelect($('topic'),'Choose a para');
 $('topic').disabled = true;
 const match = /^#(\d{1,2})(?:\/(\d{1,3}))?$/.exec(location.hash);
 const para = Number(match?.[1]), number = Number(match?.[2]);
 const entry = inventory[para-1];
 $('para').value = entry ? String(para) : '';
 $('back').href = route(number && entry ? para : null);
 $('back').hidden = !entry;
 if (!entry) {
  $('heading').textContent = 'Choose a para';
  inventory.forEach((item,i)=>tile(paraLabel(item.para),item.count+' topics',route(item.para),i));
  return;
 }
 $('heading').textContent = paraLabel(para);
 sayStatus('Loading topics…');
 try {
  const data = await paraData(para);
  if (ticket!==revision) return;
  sayStatus('');
  resetSelect($('topic'),'All topics');
  $('topic').disabled = false;
  data.cards.forEach(card=>$('topic').add(new Option(pad(card.number)+' · '+card.title,card.number)));
  const card = data.cards[number-1];
  if (!card) {
   data.cards.forEach((c,i)=>tile(pad(c.number)+' · '+c.title,reference(c),route(para,c.number),i));
   return;
  }
  $('topic').value = String(number);
  const a = data.verses.findIndex(v=>v.code===card.from);
  const b = data.verses.findIndex(v=>v.code===card.to);
  if (a<0||b<a) throw Error('This card’s verse range is unavailable.');
  verses = data.verses.slice(a,b+1);
  selected = {para,card,count:data.cards.length};
  $('previous').disabled = number===1;
  $('next').disabled = number===data.cards.length;
  $('detail').hidden = false;
  paint();
  window.scrollTo(0,0);
 } catch (error) {
  if (ticket===revision) sayStatus(error.message);
 }
}
function matchingVoices() {
 return (synth?.getVoices()||[]).filter(v=>v.lang.split(/[-_]/)[0].toLowerCase()===language());
}
function chosenVoice() {
 const list = matchingVoices();
 return list.find(v=>v.voiceURI===prefs.voices[language()])
  || (language()==='en' && list.find(v=>/^Microsoft Brian Online \(Natural\)/i.test(v.name)))
  || (language()==='ur' && list.find(v=>/^Microsoft Asad\b/i.test(v.name)))
  || list.find(v=>v.lang.toLowerCase()===tags[language()].toLowerCase())
  || list.find(v=>v.default) || list[0];
}
function fillVoices() {
 const chosen = chosenVoice();
 $('voice').replaceChildren(new Option(chosen?'Auto · '+chosen.name:'Browser default',''),
  ...matchingVoices().map(v=>new Option(v.name,v.voiceURI)));
 $('voice').value = matchingVoices().some(v=>v.voiceURI===prefs.voices[language()]) ? prefs.voices[language()] : '';
}
function showSettings() {
 halt();
 for (const field of ['each','rounds','rate']) $(field).value = prefs[field];
 fillVoices();
 $('preferences').showModal();
}
$('preferences').querySelector('form').addEventListener('submit',()=>{
 for (const field of ['each','rounds','rate']) prefs[field] = Number($(field).value);
 prefs.voices[language()] = $('voice').value;
 try {localStorage.setItem('readiq-topic-listening',JSON.stringify(prefs));}catch{}
 if ($('player').open) updatePlayer();
});
synth?.addEventListener('voiceschanged',()=>{if ($('preferences').open) fillVoices();});
function halt() {
 session++;
 if (running) synth?.cancel();
 running = false;
 paused = false;
 utterance = null;
 $('play').textContent = 'Play';
 syncScreenWakeLock();
}
let fitFrame;
function scheduleFit() {
 if (!$('player').open || !$('player').classList.contains('slides')) return;
 cancelAnimationFrame(fitFrame);
 fitFrame = requestAnimationFrame(fit);
}
function fit() {
 const stage = $('stage');
 const text = stage.firstElementChild;
 if (!$('player').open || !$('player').classList.contains('slides') || !text) return;
 const bounds = stage.getBoundingClientRect();
 const padding = getComputedStyle(stage);
 const width = bounds.width - parseFloat(padding.paddingLeft) - parseFloat(padding.paddingRight);
 const height = bounds.height - parseFloat(padding.paddingTop) - parseFloat(padding.paddingBottom);
 if (width <= 0 || height <= 0) return;
 let best = 16, low = 16, high = 260;
 while (low <= high) {
  const size = Math.floor((low+high)/2);
  text.style.fontSize = size+'px';
  if (text.getBoundingClientRect().height <= height - 2 && text.scrollWidth <= width + 1) {
   best = size;
   low = size+1;
  } else high = size-1;
 }
 text.style.fontSize = best+'px';
}
let ownsFullscreen = false;
let screenLock, screenLockPending = false;
function needsScreenWakeLock() {
 return $('player').open && $('player').classList.contains('slides') &&
  running && !paused && !document.hidden;
}
async function syncScreenWakeLock() {
 if (!needsScreenWakeLock()) {
  const lock = screenLock;
  screenLock = null;
  if (lock) await lock.release().catch(()=>{});
  return;
 }
 if (!navigator.wakeLock || screenLockPending || (screenLock && !screenLock.released)) return;
 screenLockPending = true;
 try {
  const lock = await navigator.wakeLock.request('screen');
  if (needsScreenWakeLock()) screenLock = lock;
  else await lock.release();
 } catch {
  // Playback continues if the browser or device denies the wake lock.
 } finally {
  screenLockPending = false;
 }
}
function enterPlayerFullscreen() {
 const root = document.documentElement;
 if (!$('player').open || document.fullscreenElement || !root.requestFullscreen) return;
 root.requestFullscreen().then(()=>{
  if ($('player').open) ownsFullscreen = document.fullscreenElement === root;
  else if (document.fullscreenElement === root) document.exitFullscreen().catch(()=>{});
 }).catch(()=>{});
}
function togglePlayerFullscreen() {
 if (document.fullscreenElement === document.documentElement) document.exitFullscreen().catch(()=>{});
 else enterPlayerFullscreen();
}
function updatePlayer() {
 if (!verses[index]) return;
 const player = $('player');
 const [background, foreground] = paper();
 player.style.setProperty('--screen',palette[index%palette.length]);
 player.style.setProperty('--reading-paper',background);
 player.style.setProperty('--reading-ink',foreground);
 $('stage').lang = language();
 $('stage').dir = language()==='en'?'ltr':'rtl';
 if ($('player').classList.contains('slides')) {
  $('stage').replaceChildren(make('span',textOf(verses[index])));
  $('stage').scrollTop = 0;
 } else {
  const active = $('stage').children[index];
  for (const row of $('stage').children) {
   row.classList.toggle('speaking',row===active);
   if (row===active) row.setAttribute('aria-current','true');
   else row.removeAttribute('aria-current');
  }
  if (active) $('stage').scrollTop += active.getBoundingClientRect().top -
   $('stage').getBoundingClientRect().top - ($('stage').clientHeight-active.offsetHeight)/2;
 }
 $('progress').textContent = 'Verse '+(index+1)+'/'+verses.length+' · Repeat '+repetition+'/'+prefs.each+' · Round '+round+'/'+prefs.rounds+fallbackNotice;
 $('prevVerse').disabled = index===0;
 $('nextVerse').disabled = index===verses.length-1;
 scheduleFit();
}
function speak(token, retry = Boolean(fallbackNotice)) {
 if (token!==session||!running) return;
 updatePlayer();
 utterance = new SpeechSynthesisUtterance(textOf(verses[index]));
 const preferred = chosenVoice();
 const voice = retry
  ? matchingVoices().find(v=>v.voiceURI!==preferred?.voiceURI && v.localService)
  : preferred;
 utterance.lang = voice?.lang || tags[language()];
 utterance.rate = prefs.rate;
 if (voice) utterance.voice=voice;
 utterance.onend = ()=>{
  if (token!==session) return;
  if (repetition<prefs.each) repetition++;
  else if (index+1<verses.length) {repetition=1;index++;}
  else if (round<prefs.rounds) {repetition=1;index=0;round++;}
  else {halt();$('progress').textContent+=' · Finished';return;}
  speak(token);
 };
 utterance.onerror = event=>{
  if (token!==session) return;
  if (!retry && ['synthesis-failed','synthesis-unavailable','voice-unavailable','network'].includes(event.error)) {
   fallbackNotice = ' · Trying fallback voice';
   speak(token,true);
   return;
  }
  halt();
  $('progress').textContent='Speech unavailable ('+event.error+'). Try another voice in Settings.';
 };
 synth.speak(utterance);
}
function togglePlay() {
 if (!synth) {$('progress').textContent='Speech is unavailable in this browser.';return;}
 if (running) {
  if (paused) synth.resume(); else synth.pause();
  paused=!paused;
  $('play').textContent=paused?'Resume':'Pause';
  syncScreenWakeLock();
  return;
 }
 repetition=round=1;
 fallbackNotice='';
 running=true;
 $('play').textContent='Pause';
 speak(++session);
 syncScreenWakeLock();
}
function openPlayer(full) {
 halt();
 index=0;
 repetition=round=1;
 $('player').classList.toggle('slides',full);
 if (!full) $('stage').replaceChildren(...verses.map(verse=>make('p',textOf(verse))));
 $('player').showModal();
 updatePlayer();
 document.fonts?.ready?.then(scheduleFit);
}
function stepVerse(delta) {
 const next=index+delta;
 if (next<0||next>=verses.length) return;
 const restart=running&&!paused;
 halt();index=next;repetition=round=1;updatePlayer();
 if (restart) togglePlay();
}
$('player').addEventListener('close',()=>{
 halt();
 const exit = ownsFullscreen && document.fullscreenElement;
 ownsFullscreen = false;
 if (exit) document.exitFullscreen().catch(()=>{});
});
$('player').addEventListener('keydown',e=>{
 if (!['ArrowLeft','ArrowRight'].includes(e.key)) return;
 e.preventDefault();stepVerse(e.key==='ArrowLeft'?-1:1);
});
window.addEventListener('resize',scheduleFit);
document.addEventListener('visibilitychange',()=>{scheduleFit();syncScreenWakeLock();});
document.addEventListener('fullscreenchange',()=>{
 if (!document.fullscreenElement) ownsFullscreen = false;
 $('playerFullscreen').textContent = document.fullscreenElement === document.documentElement ? 'Exit fullscreen' : 'Fullscreen';
 scheduleFit();
});
if (typeof ResizeObserver !== 'undefined') new ResizeObserver(scheduleFit).observe($('stage'));
const prompts = {
 EN1: ['Explain','Explain the selected verses in plain English. Give their central message, then clarify what they say about duties to Allah, responsibilities toward others, and guidance for daily life where the passage supports those points.'],
 EN2: ['Reflect','Write a short reflection in English. Explain what the verses invite a reader to think about in their relationship with Allah and their conduct toward others. End with one question for self-reflection grounded in the passage.'],
 EN3: ['Apply','Explain the selected verses in simple English and give up to three everyday applications supported by the passage. Where relevant, consider devotion to Allah, respect for other people’s rights, and helping others. Briefly explain the link to the text.'],
 UR1: ['وضاحت','منتخب آیات کا مرکزی پیغام آسان اردو میں واضح کریں۔ جہاں آیات سے بات واضح ہو، حقوق اللہ، حقوق العباد اور روزمرہ زندگی کی رہنمائی بیان کریں۔'],
 UR2: ['غور و فکر','ان آیات پر آسان اردو میں مختصر غور و فکر پیش کریں۔ بتائیں کہ یہ اللہ تعالیٰ سے تعلق اور دوسروں سے برتاؤ کے بارے میں انسان کو کیا سوچنے کی دعوت دیتی ہیں۔ آخر میں آیات پر مبنی ایک سوال دیں جس پر قاری خود غور کرے۔'],
 UR3: ['عملی رہنمائی','آسان اردو میں ان آیات کی مختصر وضاحت اور ان سے واضح طور پر نکلنے والی زیادہ سے زیادہ تین عملی مثالیں دیں۔ جہاں مناسب ہو، اللہ تعالیٰ سے تعلق، دوسروں کے حقوق اور ان کی مدد کو سامنے رکھیں۔ ہر مثال کا آیات سے تعلق بتائیں۔']
};
const promptLimits = {
 EN: 'Use only the supplied Arabic verses and their Urdu and English translations. Respect the wording of both translations. Refer only to verse codes supplied here. Do not cite, quote, or introduce other Quranic verses, external references, or specific tafsir books or scholars. Use respectful language for Allah and say “peace and blessings be upon him” if mentioning Prophet Muhammad. Keep the explanation simple and grounded in the text, without personal opinions. Clearly distinguish explanation and reflection from the verse text. Close with a short note that this is an AI explanation for understanding, may contain errors, and that readers can consult reliable tafsir works by qualified scholars for more detail.',
 UR: 'صرف فراہم کردہ عربی آیات اور ان کے اردو و انگریزی ترجموں کی بنیاد پر جواب دیں۔ دونوں ترجموں کے الفاظ کا احترام کریں۔ صرف یہاں دیے گئے آیت کوڈ استعمال کریں۔ قرآن کی کسی دوسری آیت، بیرونی ماخذ، تفسیر کی کسی مخصوص کتاب یا عالم کا حوالہ یا اقتباس نہ دیں۔ اللہ تعالیٰ کا ذکر ادب سے کریں، اور نبی کریم کا ذکر آئے تو صلی اللہ علیہ وسلم لکھیں۔ آسان زبان استعمال کریں، ذاتی رائے نہ دیں، اور وضاحت و غور و فکر کو آیات کے متن سے الگ رکھیں۔ آخر میں مختصر نوٹ دیں کہ یہ سمجھنے کے لیے AI کی وضاحت ہے، اس میں غلطی ممکن ہے، اور مزید تفصیل کے لیے اہلِ علم کی معتبر تفاسیر سے رجوع کریں۔'
};
const copyOrder = ['ar','ur','en'];
const promptButtons = new Map();
let activePrompt = '';
let manualCopyLanguages = null;
function copyNotice(title, message) {
 $('copy-notice-title').textContent = title;
 $('copy-feedback').textContent = message;
 const dialog = $('copy-notice');
 if (!dialog.open) dialog.showModal();
}
function copyLanguageLabel(languages) {
 const list = languages.map(key=>names[key]);
 return list.length<2 ? list[0] : list.slice(0,-1).join(', ')+' and '+list.at(-1);
}

function selectedCopyLanguages() {
 return activePrompt ? copyOrder : manualCopyLanguages ?? ['en'];
}
function updateCopyControls() {
 for (const [id,button] of promptButtons) button.setAttribute('aria-pressed',String(id===activePrompt));
 for (const key of copyOrder) {
  const box = $('copy-'+key);
  box.checked = selectedCopyLanguages().includes(key);
  box.disabled = Boolean(activePrompt);
 }
}

for (const [id,[label]] of Object.entries(prompts)) {
 const button = make('button',id+' · '+label,$('prompt-buttons'));
 button.type = 'button';
 promptButtons.set(id,button);
 button.onclick = ()=>{
  activePrompt = activePrompt===id ? '' : id;
  updateCopyControls();
  if (activePrompt) {
   copyNotice(id+' selected','Arabic, Urdu and English will be included. Close this message, click Copy Text, then paste into your AI tool.');
  } else {
   const languages = selectedCopyLanguages();
   copyNotice(id+' deselected',languages.length
    ? 'Copy Text will use your selected languages: '+copyLanguageLabel(languages)+'.'
    : 'Select a copy language before using Copy Text.');
  }
 };
}
for (const key of copyOrder) {
 $('copy-'+key).onchange = ()=>{
  manualCopyLanguages = copyOrder.filter(lang=>$('copy-'+lang).checked);
 };
}

function copyPayload() {
 const languages = selectedCopyLanguages();
 if (!languages.length) throw Error('Select at least one copy language.');
 const {title,from,to} = selected.card;
 const content = languages.length===1
  ? verses.map(verse=>verse[languages[0]])
  : verses.map(verse=>[verse.code,...languages.map(lang=>names[lang]+': '+verse[lang])].join('\n'));
 const passage = [title,reference({from,to}),...content].join('\n\n');
 if (!activePrompt) return 'Para '+pad(selected.para)+' · Card '+selected.card.number+'\n'+passage;
 return [prompts[activePrompt][1],promptLimits[activePrompt.slice(0,2)],
  activePrompt.startsWith('UR')?'فراہم کردہ آیات اور تراجم':'Supplied verses and translations',passage].join('\n\n');
}
updateCopyControls();

function exportData() {
 const languages = displayLanguages();
 return {
  title:selected.card.title,
  credit:translationCredit,
  meta:'Para '+pad(selected.para)+' · Card '+selected.card.number,
  refs:cardEndpoints(selected.card).map(([label,text])=>label ? label+' '+text : text),
  groups:verses.map(verse=>languages.map(lang=>({lang,text:verse[lang]}))),
  verseRefs:verses.map(verse=>endpoint(verse.code)),
  colors:paper(),stripes:stripes(),
  name:'ReadIQ-P'+pad(selected.para)+'-Card-'+pad(selected.card.number)+'-'+languages.join('-')+'-'+design()
 };
}
function action(fn) {
 return async()=>{try{sayStatus('');await fn(exportData());}catch(e){sayStatus(e.message);}};
}
$('para').onchange=()=>{location.hash=route($('para').value);};
$('topic').onchange=()=>{location.hash=route($('para').value,$('topic').value);};
$('previous').onclick=()=>{location.hash=route(selected.para,selected.card.number-1);};
$('next').onclick=()=>{location.hash=route(selected.para,selected.card.number+1);};
$('language').onchange=event=>{
 const input = event.target;
 if (!displayInputs.includes(input)) return;
 const enabled = displayLanguages();
 if (!enabled.length) {input.checked=true;return;}
 if (input.checked) listeningLanguage = input.value;
 else if (!enabled.includes(listeningLanguage)) listeningLanguage = enabled[0];
 for (const id of ['listen','slides','settings']) $(id).title = 'Listening language: '+names[listeningLanguage];
 paint();
};
$('design').onchange=paint;
$('settings').onclick=$('playerSettings').onclick=showSettings;
function startPlayer(slides) {
 openPlayer(slides);
 // Start speech while the click can still activate both speech and fullscreen.
 togglePlay();
 enterPlayerFullscreen();
}
$('listen').onclick=()=>startPlayer(false);
$('slides').onclick=()=>startPlayer(true);
$('close').onclick=()=>$('player').close();
$('play').onclick=()=>{
 if ((!running || paused) && $('player').classList.contains('slides')) enterPlayerFullscreen();
 togglePlay();
};
$('playerFullscreen').onclick=togglePlayerFullscreen;
$('stop').onclick=()=>{halt();index=0;repetition=round=1;updatePlayer();};
$('prevVerse').onclick=()=>stepVerse(-1);
$('nextVerse').onclick=()=>stepVerse(1);
$('copy').onclick=async()=>{
 if (!selected) return;
 try {
  const prompt = activePrompt;
  const languages = selectedCopyLanguages();
  await navigator.clipboard.writeText(copyPayload());
  const label = copyLanguageLabel(languages);
  if (prompt) copyNotice('Copied with '+prompt,label+' verses copied with the prompt. Paste into your AI tool.');
  else copyNotice('Text copied',label+' '+(languages.length===1?'text':'verses')+' copied. Paste wherever you need.');
 } catch (error) {
  copyNotice('Could not copy',error.message || 'Please try again.');
 }
};
$('jpg').onclick=action(d=>TopicExports.jpg(d));
$('word').onclick=action(d=>TopicExports.word(d));
$('pdf').onclick=()=>window.print();
$('reader').onclick=e=>{
 if (history.state?.readerBack) {e.preventDefault();history.go(-history.state.readerBack);}
};
window.addEventListener('hashchange',e=>{
 const depth=history.state?.readerBack;
 if (!depth && window.topicReaderDepth) history.replaceState({readerBack:++window.topicReaderDepth},'');
 else if (depth) window.topicReaderDepth=depth;
 render();
});
(async()=>{
 try {
  if (document.referrer && new URL(document.referrer).href.split('#')[0]===new URL('../',location.href).href) {
   window.topicReaderDepth=history.state?.readerBack||1;
   history.replaceState({readerBack:window.topicReaderDepth},'');
  }
  const library=await json('../library.json');
  inventory=await json('../'+library.topicCards);
  inventory.forEach(item=>$('para').add(new Option(paraLabel(item.para)+' · '+item.count+' topics',item.para)));
  await render();
 } catch(e) {sayStatus(e.message);}
})();
