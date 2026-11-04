const $ = id => document.getElementById(id);
const API = 'https://word-sync-danyang.setsunadan.chatgpt.site/api/game';
const STORAGE = 'word-sync:session:v1';
const seedPairs = [['蛋糕','功德'],['月亮','便利店'],['猫咪','宇宙'],['下雨','告白'],['加班','魔法'],['火锅','冒险'],['鲸鱼','情书'],['旅行','时光机']];
let state = null, session = null, selected = null, stamp = '', mode = 'create', busy = false, polling = false, failures = 0;
let timer = null, noticeTimer = null, renderKey = '', generationSince = 0;
function show(id, yes) { $(id).hidden = !yes; }
function notice(message, persist = false) {
  clearTimeout(noticeTimer); $('notice').textContent = message; show('notice', true);
  if (!persist) noticeTimer = setTimeout(() => show('notice', false), 6500);
}
function saveSession(value) {
  session = value;
  try { value ? localStorage.setItem(STORAGE, JSON.stringify(value)) : localStorage.removeItem(STORAGE); } catch { notice('浏览器未允许保存身份，请保持页面打开。'); }
}
async function request(path, body, authenticated = true) {
  const controller = new AbortController();
  const timeoutMs = /\/(start|next|retry)$/.test(path) ? 75000 : 12000;
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const r = await fetch(API + path, {method:body === undefined ? 'GET' : 'POST', credentials:'omit', cache:'no-store', signal:controller.signal,
      headers:{...(body === undefined ? {} : {'Content-Type':'application/json'}),...(authenticated && session ? {Authorization:`Bearer ${session.token}`} : {})},
      ...(body === undefined ? {} : {body:JSON.stringify(body)})});
    let data; try { data = await r.json(); } catch { throw new Error('暂时连不上房间，请稍后重试。'); }
    if (!r.ok) { const error = new Error(data.error || '操作没有成功，请重试。'); error.status = r.status; throw error; }
    return data;
  } catch (error) {
    if (error.name === 'AbortError') throw new Error('连接超时：当前网络可能无法访问联机服务，请稍后重试。');
    if (error instanceof TypeError) throw new Error('无法连接联机服务：可能被当前网络或服务平台拦截。');
    throw error;
  } finally { clearTimeout(timeout); }
}
function entryStatus(message, isError = false) {
  $('entry-status').textContent = message;
  $('entry-status').classList.toggle('entry-error', isError);
  show('entry-status', Boolean(message));
}
function setMode(value) {
  mode = value;
  $('create-tab').setAttribute('aria-selected', String(value === 'create'));
  $('join-tab').setAttribute('aria-selected', String(value === 'join'));
  show('join-field',value === 'join'); $('room-code').required = value === 'join';
  $('enter').textContent = value === 'join' ? '加入 TA 的房间 ↗' : '创建我们的房间 ↗';
  $('entry-heading').textContent = value === 'join' ? '你的同频搭子，在等你。' : '找一个人，和你同频。';
  $('entry-description').textContent = value === 'join' ? '输入房间码，让两条脑电波相遇。' : '建个小房间，把邀请链接发给 TA。';
}
function node(tag, text, className) { const n = document.createElement(tag); if (text != null) n.textContent = text; if (className) n.className = className; return n; }
function accept(next) {
  if (!session || next.id !== session.id) return;
  if (state && next.revision < state.revision) return;
  state = next;
  const newStamp = `${next.game}:${next.round}`;
  if (newStamp !== stamp) { stamp = newStamp; selected = null; }
  if (next.myChoice) selected = next.myChoice;
  render();
}
function render() {
  if(!state) return;
  const s=state;
  show('home',false); show('game',true); $('copy-code').textContent=s.id;
  $('players').replaceChildren(...[0,1].map(i => {
    const p=node('div',null,'player'); p.append(node('span',s.players[i] ? s.players[i].name.slice(0,1) : '?','avatar'));
    const name=node('span',s.players[i]?.name || '等 TA 加入'); name.append(node('span',s.players[i] ? i===s.me ? ' 你' : ' 搭子' : '','badge')); p.append(name);
    if(s.submitted[i] && s.phase==='choosing') p.append(node('span','✓ 已锁定','badge'));
    return p;
  }));
  const lobby=s.phase==='lobby'; show('lobby',lobby); show('round-stage',!lobby);
  if(lobby) {
    $('lobby-title').textContent=s.players.length<2?'等一个和你同频的人。': '人齐了，让脑洞碰个面。';
    $('lobby-help').textContent=s.players.length<2?'把右上角的邀请链接发给 TA，加入后就能开始。':s.me===0?'给这场联想选两个有趣的起点。':'等房主选好两个起始词，就能一起出发。';
    show('start-form',s.me===0); $('start').disabled=busy || s.players.length<2;
    show('history-panel',false); return;
  }
  $('round-label').textContent=`ROUND ${String(s.round).padStart(2,'0')} / 12`;
  $('word-a').textContent=s.pair[0]; $('word-b').textContent=s.pair[1];
  const generating=s.phase==='generating'; show('generating',generating); show('ai-error',s.phase==='error'); show('selection',s.phase==='choosing');
  if(generating) { if(!generationSince) generationSince=Date.now(); show('slow-retry',Date.now()-generationSince>95000); } else generationSince=0;
  $('ai-error-text').textContent=s.error || ''; $('retry').disabled=busy; $('slow-retry').disabled=busy;
  if(s.phase==='choosing') {
    const key=JSON.stringify([stamp,s.candidates]);
    if(key!==renderKey) {
      renderKey=key;
      $('candidates').replaceChildren(...s.candidates.map((value,i)=>{
        const button=node('button',null,'candidate'); button.type='button'; button.append(node('small',String((i+1)%10)),node('span',value));
        button.addEventListener('click',()=>{selected=value; renderSelection();});
        return button;
      }));
    }
    renderSelection();
  }
  const revealed=['revealed','won','finished'].includes(s.phase); show('reveal',revealed);
  if(revealed) {
    const won=s.phase==='won', finished=won || s.phase==='finished', result=s.history.at(-1);
    $('reveal').classList.toggle('won',won);
    $('result-caption').textContent=won?'SAME WAVELENGTH!':finished?'A DIFFERENT KIND OF CONNECTION':'A LITTLE CLOSER';
    $('result-title').textContent=won?'原来，我们想到一起了。':finished?'十二次碰面，也很有意思。':'还差一点，再靠近一点。';
    $('result-description').textContent=won?`第 ${s.round} 轮，你们选中了同一个词。`:finished?'这局的脑洞先收好，换两个词再来吧。':'这两个答案，就是下一轮的新起点。';
    $('reveal-words').replaceChildren(...result.choices.map((choice,i)=>{const n=node('div',null,'revealed-word');n.append(node('span',s.players[i].name),node('strong',choice));return n;}));
    show('next',!finished); $('next').disabled=busy || s.ready.includes(s.me);
    $('next').textContent=s.ready.includes(s.me)?'已准备，等 TA 一起出发…':s.ready.length?'TA 准备好了，继续 →':'准备好，下一轮 →';
    show('restart',s.me===0); $('restart').disabled=busy;
    if(finished && s.me!==0) $('result-description').textContent+=' 等房主开启下一局。';
  }
  show('history-panel',s.history.length>0);
  $('history-count').textContent=`${s.history.length} CONNECTION${s.history.length===1?'':'S'}`;
  $('history').replaceChildren(...s.history.map(h=>{const li=node('li');li.append(node('span',String(h.round).padStart(2,'0'),'trace-index'),node('span',h.pair.join(' × '),'trace-pair'),node('span','→'),node('span',h.choices.join(' / ')),node('span',h.matched?'✓ 同频':'继续靠近',`trace-result ${h.matched?'hit':''}`));return li;}));
}
function renderSelection() {
  if(!state || state.phase!=='choosing') return;
  const locked=state.submitted[state.me];
  [...$('candidates').children].forEach((button,i)=>{button.setAttribute('aria-pressed',String(state.candidates[i]===selected));button.disabled=locked || busy;});
  $('lock').disabled=!selected || locked || busy;
  $('lock').textContent=locked?'已锁定，等一起揭晓 ✓':busy?'正在锁定…':'锁定我的选择 →';
  $('choice-status').textContent=locked?`你的选择：${state.myChoice}`:selected?`你想到了「${selected}」`:'选一个最有感觉的词';
  $('partner-status').textContent=state.submitted[1-state.me]?'TA 已经锁定，等你的答案。':locked?'答案已保密，等 TA 做好决定。':'对方也在想…';
}
async function action(name, body={}) {
  if(busy || !session) return;
  const roomId=session.id; busy=true; render();
  try { const result=await request(`/${roomId}/${name}`,{...body,stamp}); if(session?.id===roomId) accept(result); }
  catch(error) { notice(error.name==='AbortError'?'网络慢了一点，正在重新同步房间。':error.message); await poll(); }
  finally {busy=false; render();}
}
async function poll() {
  if(polling || !session || document.hidden) return;
  const roomId=session.id; polling=true;
  try { const next=await request(`/${roomId}`); if(session?.id===roomId) accept(next); if(failures>=3) show('notice',false); failures=0; }
  catch(error) {
    failures++;
    if(error.status===401 || error.status===404) { leave(false); notice(error.message,true); }
    else if(failures===3) notice('连接暂时断开，正在自动重连，请保持页面打开。',true);
  } finally {polling=false;}
}
function watch() { clearInterval(timer); timer=setInterval(poll,1200); }
function leave(confirmLeave=true) {
  if(busy && confirmLeave) {notice('正在同步，请稍等一下再离开。');return;}
  clearInterval(timer); saveSession(null); state=null; selected=null; stamp='';renderKey='';
  show('game',false);show('home',true);history.replaceState(null,'',location.pathname);$('room-code').value='';setMode('create');
  if(confirmLeave) notice('已离开。原房间的位置会保留至过期；想再玩可新建房间。');
}
async function copy(text,message) {
  try {await navigator.clipboard.writeText(text);notice(message);} catch {notice(`请手动复制：${text}`,true);}
}
$('rules-toggle').addEventListener('click',()=>{$('rules').open=!$('rules').open;$('rules-toggle').setAttribute('aria-expanded',String($('rules').open));});
$('create-tab').addEventListener('click',()=>setMode('create'));$('join-tab').addEventListener('click',()=>setMode('join'));
$('entry-form').addEventListener('submit',async event=>{
  event.preventDefault();if(busy)return;
  const name=$('nickname').value.trim(),id=$('room-code').value.trim().toUpperCase();
  if(!name) { entryStatus('先填一个昵称，再加入房间。', true); $('nickname').focus(); return; }
  if(mode==='join' && !/^[A-HJ-NP-Z2-9]{12}$/.test(id)) {entryStatus('请输入完整的 12 位房间码。', true); $('room-code').focus(); return;}
  entryStatus('正在连接房间，请稍等…');
  busy=true;$('enter').disabled=true;$('enter').textContent='正在连接…';
  try {
    const result=await request(mode==='create'?'/create':`/${id}/join`,{name},false);
    saveSession({id:result.room.id,token:result.token});
    try {localStorage.setItem('word-sync:nickname',name);} catch {}
    history.replaceState(null,'',`${location.pathname}#room=${result.room.id}`);accept(result.room);watch();show('notice',false);entryStatus('');
  } catch(error) {entryStatus(error.message, true);}
  finally {busy=false;$('enter').disabled=false;setMode(mode);render();}
});
$('shuffle').addEventListener('click',()=>{const p=seedPairs[Math.floor(Math.random()*seedPairs.length)];$('seed-a').value=p[0];$('seed-b').value=p[1];});
$('start-form').addEventListener('submit',event=>{event.preventDefault();action('start',{pair:[$('seed-a').value.trim(),$('seed-b').value.trim()]});});
$('lock').addEventListener('click',()=>action('choose',{choice:selected}));
$('next').addEventListener('click',()=>action('next'));$('retry').addEventListener('click',()=>action('retry'));$('slow-retry').addEventListener('click',()=>action('retry'));
$('restart').addEventListener('click',()=>action('restart'));
$('invite').addEventListener('click',()=>copy(`${location.origin}${location.pathname}#room=${state.id}`,'邀请链接已复制，发给你的同频搭子吧。'));
$('copy-code').addEventListener('click',()=>copy(state.id,'房间码已复制。'));
$('leave').addEventListener('click',()=>leave());
document.addEventListener('visibilitychange',()=>{if(!document.hidden)poll();});
document.addEventListener('keydown',event=>{
  if(event.ctrlKey || event.metaKey || event.altKey || /^(INPUT|TEXTAREA|BUTTON)$/.test(document.activeElement.tagName) || !state || state.phase!=='choosing' || state.submitted[state.me] || busy) return;
  if(/^[0-9]$/.test(event.key)) {selected=state.candidates[(Number(event.key)+9)%10];renderSelection();}
  else if(event.key==='Enter' && selected) action('choose',{choice:selected});
});
async function init() {
  const invited=new URLSearchParams(location.hash.slice(1)).get('room');
  if(invited) {$('room-code').value=invited.toUpperCase();setMode('join');}
  let saved;try {$('nickname').value=localStorage.getItem('word-sync:nickname') || '';saved=JSON.parse(localStorage.getItem(STORAGE)||'null');}catch{}
  if(saved && (!invited || saved.id===invited.toUpperCase())) {
    session=saved;$('enter').disabled=true;
    try {accept(await request(`/${session.id}`));history.replaceState(null,'',`${location.pathname}#room=${session.id}`);watch();}
    catch(error) {if(error.status===401 || error.status===404)saveSession(null);else {notice('暂时连不上原房间，正在重连，请稍等。',true);watch();}}
    finally {$('enter').disabled=false;}
  }
}
init();
