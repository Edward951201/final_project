'use strict';
const $ = id => document.getElementById(id);
const clone = value => JSON.parse(JSON.stringify(value));
const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
const mod = h => ((h % 360) + 360) % 360;
const groups = {
  '全站': {'background':'背景','heading':'標題','text':'內文','link':'連結','accent':'強調色'},
  '導覽列': {'nav-bg':'背景','nav-text':'文字','nav-hover':'Hover'},
  '主視覺': {'hero-bg':'背景','hero-title':'標題','hero-text':'描述'},
  '按鈕': {'button-bg':'背景','button-text':'文字','button-border':'邊框','button-hover':'Hover'},
  '卡片': {'card-bg':'背景','card-title':'標題','card-text':'內文','card-border':'邊框'},
  '表單': {'input-bg':'輸入框背景','input-text':'文字','input-border':'邊框'},
  '頁尾': {'footer-bg':'背景','footer-text':'文字'}
};
const roleKeys = Object.values(groups).flatMap(Object.keys);
const widths = {desktop:1440, tablet:768, mobile:390};
const presets = {2:[[50,50]],3:[[60,30,10],[70,20,10],[80,15,5],[50,30,20]],4:[[40,30,20,10]],5:[[50,25,15,7,3]]};
const offsets = {mono:[0],analogous:[0,30,-30],complement:[0,180],split:[0,150,210],triad:[0,120,240],square:[0,90,180,270],rectangle:[0,60,180,240]};
let serial = 3;
let state, past = [], future = [], pending = null, generationMessage = '';
let theme = 'light', device = 'desktop', frameHeight = 850;
let paletteSignature = '', optionSignature = '', rolesBuilt = false;

// Color conversion: HEX is the stored RGB value; hue is remembered for grayscale editing.
function hexToRgb(hex) { return [1,3,5].map(i => parseInt(hex.slice(i,i+2),16)); }
function rgbToHex(rgb) { return '#' + rgb.map(v => Math.round(clamp(v,0,255)).toString(16).padStart(2,'0')).join('').toUpperCase(); }
function rgbToHsl(rgb) {
  const [r,g,b] = rgb.map(v => v/255), max=Math.max(r,g,b), min=Math.min(r,g,b), d=max-min, l=(max+min)/2;
  let h=0; const s=d===0?0:d/(1-Math.abs(2*l-1));
  if(d) h=60*(max===r?(g-b)/d:max===g?(b-r)/d+2:(r-g)/d+4);
  return [mod(h),s*100,l*100];
}
function hslToHex(h,s,l) {
  h=mod(h);s=clamp(s,0,100)/100;l=clamp(l,0,100)/100;
  const c=(1-Math.abs(2*l-1))*s,x=c*(1-Math.abs((h/60)%2-1)),m=l-c/2;
  const rgb=h<60?[c,x,0]:h<120?[x,c,0]:h<180?[0,c,x]:h<240?[0,x,c]:h<300?[x,0,c]:[c,0,x];
  return rgbToHex(rgb.map(v=>(v+m)*255));
}
function colorHsl(c) { const hsl=rgbToHsl(hexToRgb(c.hex)); if(hsl[1]===0 && c.hue!==null) hsl[0]=c.hue; return hsl; }
function colorRecord(id,hex,pct) {return {id,hex,pct,locked:false,hue:null};}
function getColor(id) {return state.colors.find(c=>c.id===id);}
function activeColor() {return getColor(state.selected);}
function total() {return state.colors.reduce((n,c)=>n+c.pct,0);}
function luminance(hex) {return hexToRgb(hex).map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((sum,v,i)=>sum+v*[.2126,.7152,.0722][i],0);}
function contrast(a,b) {const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);}
function ink(hex) {return contrast(hex,'#FFFFFF')>=contrast(hex,'#000000')?'#FFFFFF':'#000000';}
function bestText(bg) {return [...state.colors].sort((a,b)=>contrast(bg.hex,b.hex)-contrast(bg.hex,a.hex))[0];}

// Largest remainder allocation keeps all percentages integral and the sum exact.
function allocate(values, amount=100) {
  if(!values.length) return [];
  const sum=values.reduce((a,b)=>a+b,0);
  const raw=values.map(v=>sum?amount*v/sum:amount/values.length), out=raw.map(Math.floor);
  const order=raw.map((v,i)=>i).sort((a,b)=>(raw[b]-out[b])-(raw[a]-out[a])||a-b);
  const remaining=amount-out.reduce((a,b)=>a+b,0);
  for(let i=0;i<remaining;i++)out[order[i]]++;
  return out;
}
function assignPercentages(values){state.colors.forEach((c,i)=>c.pct=values[i]);}
function normalize(){assignPercentages(allocate(state.colors.map(c=>c.pct)));}
function changeRatio(id,value) {
  const c=getColor(id); if(!c)return;
  c.pct=clamp(Math.round(value),0,100);
  if(state.ratioMode==='auto') {const others=state.colors.filter(x=>x.id!==id);const result=allocate(others.map(x=>x.pct),100-c.pct);others.forEach((x,i)=>x.pct=result[i]);}
  syncLinked();
}

// All preview roles refer to stable palette IDs rather than array positions.
function distributeRoles(){
  const ranked=[...state.colors].sort((a,b)=>b.pct-a.pct), primary=ranked[0], secondary=ranked[1], accent=ranked[2]||secondary;
  const card=ranked[3]||primary, input=primary, mainText=bestText(primary), navText=bestText(secondary), cardText=bestText(card), btnText=bestText(accent);
  const hover=[...state.colors].filter(c=>c.id!==accent.id && c.id!==btnText.id).sort((a,b)=>contrast(btnText.hex,b.hex)-contrast(btnText.hex,a.hex))[0]||accent;
  const roles={'background':primary.id,'heading':mainText.id,'text':mainText.id,'link':mainText.id,'accent':accent.id,
    'nav-bg':secondary.id,'nav-text':navText.id,'nav-hover':accent.id,'hero-bg':primary.id,'hero-title':mainText.id,'hero-text':mainText.id,
    'button-bg':accent.id,'button-text':btnText.id,'button-border':accent.id,'button-hover':hover.id,'card-bg':card.id,'card-title':cardText.id,'card-text':cardText.id,'card-border':secondary.id,
    'input-bg':input.id,'input-text':bestText(input).id,'input-border':secondary.id,'footer-bg':secondary.id,'footer-text':navText.id};
  state.roles=roles;
}
function syncLinked(){if(state.linkMode==='linked' && total()===100)distributeRoles();}
function repairRoles(){const valid=new Set(state.colors.map(c=>c.id));for(const k of roleKeys)if(!valid.has(state.roles[k]))state.roles[k]=state.colors[0].id;}
function initialState(){state={colors:[colorRecord(1,'#EAE5DA',60),colorRecord(2,'#405B50',30),colorRecord(3,'#BF9163',10)],selected:2,base:2,scheme:'analogous',ratioMode:'auto',linkMode:'independent',roles:{}};distributeRoles();return state;}
initialState();

// One history entry per completed action, including a slider or wheel drag.
function pushHistory(before){if(JSON.stringify(before)===JSON.stringify(state))return;past.push(before);if(past.length>10)past.shift();future=[];}
function finish(){if(pending){pushHistory(pending);pending=null;updateHistory();}}
function commit(fn){finish();const before=clone(state);fn();pushHistory(before);render();}
function live(fn){if(!pending)pending=clone(state);fn();render();}
function undo(){finish();if(!past.length)return;future.push(clone(state));state=past.pop();generationMessage='';render();}
function redo(){finish();if(!future.length)return;past.push(clone(state));state=future.pop();generationMessage='';render();}
function updateHistory(){$('undo').disabled=!past.length&&!pending;$('redo').disabled=!future.length||!!pending;}
function selectColor(id){finish();state.selected=id;$('colorError').textContent='';render();}
function updateHex(hex,hue=null){const c=activeColor();c.hex=hex.toUpperCase();c.hue=hue;syncLinked();}
function updateHsl(h,s,l){updateHex(hslToHex(h,s,l),mod(h));}
function numberValues(ids,min,max){const values=ids.map(id=>$(id).value.trim());if(values.some(v=>v===''))return null;const nums=values.map(Number);return nums.every((v,i)=>Number.isFinite(v)&&v>=min[i]&&v<=max[i])?nums:null;}
function validateColor(type){
  if(type==='hex') {const hex=$('hex').value.trim();if(!/^#[0-9a-f]{6}$/i.test(hex))return colorError('請輸入六位 HEX 色碼，例如 #405B50。');commit(()=>updateHex(hex));}
  else if(type==='rgb'){const rgb=numberValues(['r','g','b'],[0,0,0],[255,255,255]);if(!rgb||rgb.some(v=>!Number.isInteger(v)))return colorError('RGB 必須是 0～255 的整數。');commit(()=>updateHex(rgbToHex(rgb)));}
  else{const hsl=numberValues(['h','s','l'],[0,0,0],[359,100,100]);if(!hsl)return colorError('H 為 0～359，S、L 為 0～100。');commit(()=>updateHsl(...hsl));}
  $('colorError').textContent='';renderEditor(true);
}
function colorError(msg){$('colorError').textContent=msg;}
function randomHex(){return hslToHex(Math.random()*360,25+Math.random()*60,20+Math.random()*65);}
function addColor(){if(state.colors.length>=10)return;commit(()=>{const n=state.colors.length+1;const old=allocate(state.colors.map(c=>c.pct),100-Math.round(100/n));assignPercentages(old);const c=colorRecord(++serial,randomHex(),100-old.reduce((a,b)=>a+b,0));state.colors.push(c);state.selected=c.id;syncLinked();});}
function deleteColor(id){if(state.colors.length<=2)return;commit(()=>{state.colors=state.colors.filter(c=>c.id!==id);if(state.selected===id)state.selected=state.colors[0].id;if(state.base===id)state.base=state.colors[0].id;normalize();repairRoles();syncLinked();});}
function generate(){
  generationMessage=''; const base=getColor(state.base), isRandom=state.scheme==='random';
  const editable=state.colors.filter(c=>!c.locked&&(isRandom||c.id!==base.id));
  if(!editable.length){generationMessage=state.colors.every(c=>c.locked)?'所有顏色皆已鎖定。':'除了基準色，沒有可修改的顏色。';render();return;}
  commit(()=>{const [h,s,l]=colorHsl(base);const pattern=offsets[state.scheme];let i=0;for(const c of editable){
    if(isRandom){c.hex=randomHex();c.hue=null;continue;}
    // Use the other theoretical hues first, then cycle with lightness/saturation variations.
    const n=pattern.length, k=i+1, hue=mod(h+pattern[k%n]), cycle=Math.floor(k/n);
    const variation=n===1?k:cycle;
    const delta=variation===0?0:(variation%2?1:-1)*Math.ceil(variation/2)*13;
    c.hex=hslToHex(hue,clamp((s<8?45:s)+(variation%2?-8:5)*Math.min(2,variation),0,90),clamp(l+delta,8,94));c.hue=hue;i++;
  }syncLinked();});
}

function renderPalette(){
  const signature=state.colors.map(c=>c.id).join(',');
  if(signature!==paletteSignature){paletteSignature=signature;$('palette').replaceChildren();for(const c of state.colors){
    const row=document.createElement('div');row.className='color-row';row.dataset.id=c.id;
    row.innerHTML='<button class="swatch" title="編輯顏色"></button><button class="color-name"></button><input class="pct" type="number" min="0" max="100" step="1"><button class="mini lock" type="button"></button><button class="mini remove" type="button" title="刪除顏色">×</button><input class="row-range" type="range" min="0" max="100" step="1">';
    row.querySelector('.swatch').onclick=()=>selectColor(c.id);row.querySelector('.color-name').onclick=()=>selectColor(c.id);
    row.querySelector('.lock').onclick=()=>commit(()=>{const current=getColor(c.id);current.locked=!current.locked;});row.querySelector('.remove').onclick=()=>deleteColor(c.id);
    const pct=row.querySelector('.pct'), slider=row.querySelector('.row-range');
    pct.onchange=()=>{const n=Number(pct.value);if(pct.value!==''&&Number.isFinite(n))commit(()=>changeRatio(c.id,n));pct.value=getColor(c.id).pct;};
    slider.oninput=()=>live(()=>changeRatio(c.id,Number(slider.value)));slider.onchange=finish;slider.onblur=finish;slider.onpointercancel=finish;
    $('palette').append(row);
  }}
  state.colors.forEach((c,i)=>{const row=$('palette').children[i];row.classList.toggle('active',c.id===state.selected);const swatch=row.querySelector('.swatch');swatch.style.background=c.hex;swatch.setAttribute('aria-label',`編輯顏色 ${i+1} ${c.hex}`);row.querySelector('.color-name').innerHTML=`${c.hex}<small>${c.id===state.base?'基準色':'顏色 '+(i+1)}</small>`;const pct=row.querySelector('.pct');if(document.activeElement!==pct)pct.value=c.pct;pct.setAttribute('aria-label',`顏色 ${i+1} 比例百分比`);const slider=row.querySelector('.row-range');slider.value=c.pct;slider.setAttribute('aria-label',`顏色 ${i+1} 比例滑桿`);const lock=row.querySelector('.lock');lock.textContent=c.locked?'🔒':'🔓';lock.setAttribute('aria-pressed',c.locked);lock.title=c.locked?'解除鎖定':'鎖定自動配色';lock.setAttribute('aria-label',`${lock.title} 顏色 ${i+1}`);row.querySelector('.remove').disabled=state.colors.length<=2;row.querySelector('.remove').setAttribute('aria-label',`刪除顏色 ${i+1}`);});
  $('count').textContent=`${state.colors.length} / 10 色`;$('add').disabled=state.colors.length>=10;
}
function optionsHtml(){return state.colors.map((c,i)=>`<option value="${c.id}">色 ${i+1} · ${c.hex}</option>`).join('');}
function renderOptions(){const sig=state.colors.map(c=>c.id+':'+c.hex).join(',');if(sig!==optionSignature){optionSignature=sig;$('base').innerHTML=optionsHtml();for(const el of $('roles').querySelectorAll('select'))el.innerHTML=optionsHtml();}$('base').value=state.base;$('scheme').value=state.scheme;$('generationMessage').textContent=generationMessage;}
function setInput(id,v,force=false){if(force||document.activeElement!==$(id))$(id).value=v;}
function renderEditor(force=false){const c=activeColor(), rgb=hexToRgb(c.hex), [h,s,l]=colorHsl(c);$('editorLabel').textContent=`顏色 ${state.colors.indexOf(c)+1}`;$('picker').value=c.hex;setInput('hex',c.hex,force);['r','g','b'].forEach((id,i)=>setInput(id,rgb[i],force));['h','s','l'].forEach((id,i)=>setInput(id,[Math.round(h)%360,Math.round(s),Math.round(l)][i],force));$('sat').value=Math.round(s);$('light').value=Math.round(l);$('satValue').textContent=Math.round(s)+'%';$('lightValue').textContent=Math.round(l)+'%';$('wheelCenter').style.background=c.hex;const a=(h-90)*Math.PI/180;$('wheelDot').style.left=`${50+40*Math.cos(a)}%`;$('wheelDot').style.top=`${50+40*Math.sin(a)}%`;$('wheel').setAttribute('aria-valuenow',Math.round(h)%360);}
function presetList(){const n=state.colors.length;return [...(presets[n]||[]),allocate(Array(n).fill(1))].filter((a,i,all)=>all.findIndex(b=>b.join()===a.join())===i);}
function renderRatios(){const sum=total();$('ratioBar').replaceChildren();for(const c of state.colors){const el=document.createElement('div');el.className='ratio-segment';el.style.background=c.hex;el.style.color=ink(c.hex);el.style.flex=`${c.pct} 1 0`;el.title=`${c.hex} · ${c.pct}%`;el.textContent=c.pct>=8?c.pct+'%':'';if(c.pct>0)$('ratioBar').append(el);}$('sum').textContent=`合計 ${sum}%`;$('sum').classList.toggle('invalid',sum!==100);$('ratioMessage').textContent=sum!==100?'比例合計需為 100%；長條圖暫以相對比例顯示，比例連動暫停。':'';
  const list=presetList(), sig=list.map(a=>a.join()).join('|');if($('preset').dataset.sig!==sig){$('preset').dataset.sig=sig;$('preset').innerHTML='<option value="">自訂</option>'+list.map(a=>`<option value="${a.join(',')}">${a.join(' / ')}</option>`).join('');}$('preset').value=list.some(a=>a.join()===state.colors.map(c=>c.pct).join())?state.colors.map(c=>c.pct).join():'';
  setPressed('ratioMode','mode',state.ratioMode);setPressed('linkMode','link',state.linkMode);$('linkHint').textContent=state.linkMode==='linked'?'比例改動時重新分配元素；手動設定保留至下次連動。':'比例與預覽元素分開設定。';}
function setPressed(id,key,value){for(const b of $(id).querySelectorAll('button'))b.setAttribute('aria-pressed',b.dataset[key]===value);}
function renderRoles(){if(!rolesBuilt){rolesBuilt=true;for(const [group,entries] of Object.entries(groups)){const el=document.createElement('section');el.className='role-group';const h=document.createElement('h3');h.textContent=group;el.append(h);for(const [key,label] of Object.entries(entries)){const l=document.createElement('label');l.textContent=label;const select=document.createElement('select');select.dataset.role=key;select.setAttribute('aria-label',`${group} ${label}`);select.innerHTML=optionsHtml();select.onchange=()=>commit(()=>{state.roles[key]=Number(select.value);});l.append(select);el.append(l);}$('roles').append(el);}}
  for(const select of $('roles').querySelectorAll('select')){select.value=state.roles[select.dataset.role];select.style.borderLeft=`5px solid ${getColor(state.roles[select.dataset.role]).hex}`;}}
function renderValues(){$('values').innerHTML=state.colors.map(c=>{const rgb=hexToRgb(c.hex),hsl=colorHsl(c);return `<article class="value-card"><div class="sample" style="background:${c.hex}"></div><div class="details"><strong>${c.hex}</strong><span>RGB ${rgb.join(', ')}</span><span>HSL ${Math.round(hsl[0])%360}°, ${Math.round(hsl[1])}%, ${Math.round(hsl[2])}%</span></div></article>`;}).join('');}
function sendPreview(){const colors=Object.fromEntries(roleKeys.map(k=>[k,getColor(state.roles[k]).hex]));$('preview').contentWindow?.postMessage({type:'studio-colors',colors},'*');}
function sizePreview(){const frame=$('preview'), area=$('frameArea'), width=widths[device], available=area.clientWidth-2*parseFloat(getComputedStyle(area).paddingLeft);if(available<=0)return;const scale=Math.min(1,available/width);frame.style.width=width+'px';frame.style.height=Math.max(300,frameHeight)+'px';frame.style.transform=`scale(${scale})`;$('frameShell').style.width=Math.floor(width*scale)+'px';$('frameShell').style.height=Math.ceil(Math.max(300,frameHeight)*scale)+'px';$('deviceSize').textContent=`${width} px`;setPressed('device','device',device);}
function render(){renderPalette();renderRoles();renderOptions();renderEditor();renderRatios();renderValues();sendPreview();sizePreview();updateHistory();}

// UI events
$('add').onclick=addColor;$('generate').onclick=generate;$('undo').onclick=undo;$('redo').onclick=redo;
$('reset').onclick=()=>{commit(()=>{initialState();generationMessage='';});theme='light';device='desktop';applyTheme();render();renderEditor(true);$('colorError').textContent='';};
$('base').onchange=()=>commit(()=>{state.base=Number($('base').value);});$('scheme').onchange=()=>commit(()=>{state.scheme=$('scheme').value;generationMessage='';});
$('picker').oninput=()=>live(()=>updateHex($('picker').value));$('picker').onchange=()=>{finish();renderEditor(true);};$('picker').onblur=finish;
$('hex').onchange=()=>validateColor('hex');for(const id of ['r','g','b'])$(id).onchange=()=>validateColor('rgb');for(const id of ['h','s','l'])$(id).onchange=()=>validateColor('hsl');
for(const id of ['hex','r','g','b','h','s','l'])$(id).addEventListener('keydown',e=>{if(e.key==='Enter')e.target.blur();});
for(const id of ['sat','light']){$(id).oninput=()=>live(()=>{const [h,s,l]=colorHsl(activeColor());updateHsl(h,id==='sat'?Number($(id).value):s,id==='light'?Number($(id).value):l);});$(id).onchange=finish;$(id).onblur=finish;$(id).onpointercancel=finish;}
const wheel=$('wheel');let dragging=false;function wheelMove(e){const r=wheel.getBoundingClientRect(),h=mod(Math.atan2(e.clientY-r.top-r.height/2,e.clientX-r.left-r.width/2)*180/Math.PI+90);const [,s,l]=colorHsl(activeColor());live(()=>updateHsl(h,s,l));}
wheel.onpointerdown=e=>{e.preventDefault();wheel.focus();dragging=true;wheel.setPointerCapture(e.pointerId);wheelMove(e);};wheel.onpointermove=e=>{if(dragging)wheelMove(e);};wheel.onpointerup=wheel.onpointercancel=()=>{dragging=false;finish();};wheel.onkeydown=e=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(e.key))return;e.preventDefault();const [h,s,l]=colorHsl(activeColor());commit(()=>updateHsl(e.key==='Home'?0:e.key==='End'?359:h+(['ArrowRight','ArrowUp'].includes(e.key)?5:-5),s,l));};
$('ratioMode').onclick=e=>{const m=e.target.closest('button')?.dataset.mode;if(m&&m!==state.ratioMode)commit(()=>{state.ratioMode=m;if(m==='auto'){normalize();syncLinked();}});};
$('preset').onchange=()=>{if($('preset').value)commit(()=>{assignPercentages($('preset').value.split(',').map(Number));syncLinked();});};
$('linkMode').onclick=e=>{const m=e.target.closest('button')?.dataset.link;if(m&&m!==state.linkMode)commit(()=>{state.linkMode=m;syncLinked();});};$('autoRoles').onclick=()=>commit(distributeRoles);
$('device').onclick=e=>{const d=e.target.closest('button')?.dataset.device;if(d){device=d;sizePreview();}};
function applyTheme(){document.body.classList.toggle('dark',theme==='dark');$('theme').innerHTML=theme==='dark'?'☀ <span>淺色</span>':'☾ <span>深色</span>';$('theme').setAttribute('aria-label',theme==='dark'?'切換淺色模式':'切換深色模式');}
$('theme').onclick=()=>{theme=theme==='light'?'dark':'light';applyTheme();};
function route(){finish();const learn=location.hash==='#learn';$('studio').hidden=learn;$('learn').hidden=!learn;$('studioLink').setAttribute('aria-current',learn?'false':'page');$('learnLink').setAttribute('aria-current',learn?'page':'false');for(const id of ['undo','redo','reset'])$(id).hidden=learn;if(!learn){render();requestAnimationFrame(sizePreview);}window.scrollTo(0,0);}
window.addEventListener('hashchange',route);window.addEventListener('message',e=>{if(e.source!==$('preview').contentWindow)return;if(e.data?.type==='studio-ready')sendPreview();if(e.data?.type==='studio-height'&&Number.isFinite(e.data.height)){frameHeight=clamp(e.data.height,300,10000);sizePreview();}});$('preview').addEventListener('load',sendPreview);new ResizeObserver(sizePreview).observe($('frameArea'));
document.addEventListener('keydown',e=>{if($('studio').hidden||e.target.matches('input,select,textarea')||!(e.ctrlKey||e.metaKey))return;if(e.key.toLowerCase()==='z'){e.preventDefault();e.shiftKey?redo():undo();}else if(e.key.toLowerCase()==='y'){e.preventDefault();redo();}});
render();route();
