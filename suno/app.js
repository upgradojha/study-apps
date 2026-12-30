const $=id=>document.getElementById(id)
for(let j=0;j<84;j++)$('wave').innerHTML+='<i style="height:'+(5+Math.abs(Math.sin(j*.27)*Math.cos(j*.103))*57)+'px"></i>'
for(const [id,role,color,hair,shirt,voice] of [['Sanchit Sir','Teacher','#dfd6ff','M10 29Q4 5 27 7Q48 4 46 30L40 19Q27 25 16 18Z','#7950da','Charon'],['Prashant','Student','#ffdec5','M12 30Q3 19 11 14Q8 7 20 9Q28 0 36 8Q51 7 43 30L33 15Z','#ef7947','Puck']]){
$('people').innerHTML+='<div class="person"><svg class="portrait" viewBox="0 0 56 56"><rect width="56" height="56" fill="'+color+'"/><path d="'+hair+'" fill="#271d37"/><ellipse cx="28" cy="59" rx="21" ry="17" fill="'+shirt+'"/><path stroke="#dd9163" stroke-width="9" d="M28 37v10"/><ellipse cx="28" cy="28" rx="14" ry="15" fill="#ffbf8d"/><path fill="#271d37" d="M13 23Q14 10 28 11Q42 10 43 23Q33 22 29 16Q23 22 13 23"/><path d="M22 27v2m12-2v2m-9 6q3 3 6 0" stroke="#342132" stroke-width="2" stroke-linecap="round" fill="none"/></svg><div><b>'+id+'</b><small>'+role+'</small></div><select aria-label="'+role+' voice" id="'+id.replace(" ","")+'">'+['Charon','Kore','Puck','Aoede','Fenrir','Sulafat'].map(v=>'<option '+(v===voice?'selected':'')+'>'+v+'</option>').join('')+'</select></div>'
}
let pending,key='',url
$('notes').oninput=()=>$('count').textContent=($('notes').value.match(/\S+/g)||[]).length+' words'
$('example').onclick=()=>{$('notes').value='Sanchit Sir: Prashat, चलो binary search को एक example से समझते हैं। <short pause> Dictionary में कोई word ढूँढना हो तो कहाँ से शुरू करोगे?\nPrashant: Sanchit Sir, मैं बीच का page खोलूँगा।\nSanchit Sir: बिल्कुल! क्योंकि words sorted हैं, एक comparison से आधी dictionary छोड़ सकते हैं।';$('notes').oninput()}
$('upload').onclick=()=>$('file').click()
$('file').onchange=async e=>{if(e.target.files[0]){$('notes').value=await e.target.files[0].text();$('notes').oninput();e.target.value=''}}
function show(){ $('keyLabel').textContent=key?'Connected':'Gemini API key';$('forget').hidden=!hasKey()}
$('keys').onclick=()=>{$('error').textContent='';$('modal').showModal()}
$('closeKey').onclick=()=>$('modal').close()
$('modal').onclose=()=>{$('secret').value='';pending=null}
async function api(path,body,k=key){
const r=await fetch('https://generativelanguage.googleapis.com/v1beta/'+path,{method:body?'POST':'GET',headers:{'x-goog-api-key':k,...(body?{'Content-Type':'application/json'}:{})},signal:AbortSignal.timeout(body?.model==='gemini-transcribe-1'?25000:150000),body:JSON.stringify(body)})
if(!r.ok)throw Error(r.status===429?'Gemini quota reached. Check your limits or retry later.':r.status===404?'Gemini model unavailable for this key.':r.status===403||r.status===400?'Gemini rejected this request. Check your key, access and input.':'Gemini error '+r.status+'. Please retry.')
return r.json()}
$('save').onclick=async()=>{let k=$('secret').value.trim();if(!k)return
$('save').disabled=true
try{await api('models?pageSize=1',undefined,k);await saveKey(k);key=k;show();let next=pending;$('modal').close();if(next)run(next)}catch(e){$('error').textContent=e.message}finally{$('save').disabled=false}}
$('forget').onclick=async()=>{try{await removeKey();key='';show();$('modal').close()}catch(e){$('error').textContent=e.message}}
function chunks(t,max){let a=[];while(t.length>max){let i=Math.max(t.lastIndexOf('\n',max),t.lastIndexOf('. ',max),t.lastIndexOf('।',max));if(i<max/2)i=t.lastIndexOf(' ',max);if(i<1)i=max-1;a.push(t.slice(0,i+1));t=t.slice(i+1)}if(t.trim())a.push(t);return a}
function pack(pcm){let n=pcm.reduce((a,b)=>a+b.length,0),h=new Uint8Array(44),d=new DataView(h.buffer)
for(const [pos,id] of [[0,'RIFF'],[8,'WAVE'],[12,'fmt '],[36,'data']])h.set(new TextEncoder().encode(id),pos)
for(let [i,x] of [[4,n+36],[16,16],[24,24000],[28,48000],[40,n]])d.setUint32(i,x,true)
for(const [pos,value] of [[20,1],[22,1],[32,2],[34,16]])d.setUint16(pos,value,true);return new Blob([h,...pcm],{type:'audio/wav'})}
async function speak(content,speakers){
let single=speakers.length===1
if(single)content=content.map(p=>({...p,annotations:[{type:'speech_metadata',style:p.annotations[0].style}]}))
let r=await api('interactions',{model:'gemini-3.8-flash-tts',store:false,input:[{type:'user_input',content}],response_format:{type:'audio',mime_type:'audio/l16',sample_rate:24000},generation_config:{speech_config:single?[{voice:speakers[0].voice}]:{speakers}}})
let audio=r.steps?.flatMap(s=>s.content||[]).filter(p=>p.type==='audio'&&p.data)
if(!audio?.length)throw Error('No audio returned. Try a shorter passage.')
return audio.map(a=>{let b=Uint8Array.from(atob(a.data),c=>c.charCodeAt(0));if(b[0]===82&&b[1]===73&&b[2]===70&&b[3]===70){let d=new DataView(b.buffer);for(let i=12;i+8<=b.length;){if(d.getUint32(i)===0x64617461)return b.slice(i+8);let n=d.getUint32(i+4,true);i+=8+n+n%2}}return b})}
async function run(mode){
$('msg').textContent=''
let t=$('notes').value.trim(), precise=$('precise').checked
if(!t){$('msg').textContent='Add some text first.';return}
if(!key){pending=mode;$('keys').click();return}
const speakers=['Sanchit Sir','Prashant'].map(speaker=>({speaker,voice:$(speaker.replace(" ","")).value}))
const dialogue=spoken(t)
if(!dialogue.length){$('msg').textContent='Add some spoken text.';return}
const used=speakers.filter(s=>dialogue.some(p=>p.speaker===s.speaker))
if(used.length>1&&speakers[0].voice===speakers[1].voice){$('msg').textContent='Pick two different voices.';return}
$('go').disabled=true;$('reader').hidden=true;$('player').pause();$('download').hidden=true;$('sub').textContent='Keep this tab open'
try{
let groups=[[]],size=0
for(const {speaker,text:line} of dialogue){
for(let text of chunks(line,750)){if(size+text.length>850){groups.push([]);size=0}size+=text.length;groups.at(-1).push({type:'text',text,annotations:[{type:'speech_metadata',speaker,style:speaker==='Sanchit Sir'?'Warm, clear, deep Indian teacher voice, slow with thoughtful pauses':'Curious young Indian student, expressive and natural'}]})}}
let pcm=[],timeline=[],offset=0;
for(let i=0;i<groups.length;i++){$('status').textContent='Voicing lesson '+(i+1)+' / '+groups.length;const batch=groups[i]
const active=speakers.filter(s=>batch.some(p=>p.annotations[0].speaker===s.speaker))
const audio=await speak(batch,active)
$('status').textContent='Syncing words '+(i+1)+' / '+groups.length
if(audio.some(b=>b.length%2)||!audio.some(b=>new Int16Array(b.buffer,b.byteOffset,b.length/2).some(v=>Math.abs(v)>32)))throw Error("Gemini returned silent or invalid audio. Please retry.")
const duration=audio.reduce((n,b)=>n+b.length,0)/48000
timeline.push(...await align(groups[i],audio,offset,duration,precise))
offset+=duration+.5
pcm.push(...audio,new Uint8Array(24000))}
const player=$('player')
if(url)URL.revokeObjectURL(url)
const blob=pack(pcm);url=URL.createObjectURL(blob)
await new Promise((resolve,reject)=>{
 const timer=setTimeout(()=>finish(false),15000)
 function finish(ok){clearTimeout(timer);player.onloadedmetadata=player.onerror=null;ok?resolve():reject(Error('The browser could not decode this recording.'))}
 player.onloadedmetadata=()=>finish(Number.isFinite(player.duration)&&Math.abs(player.duration-offset)<.1)
 player.onerror=()=>finish(false)
 player.src=url;player.load()
})
saveRecording(blob,timeline,t).catch(issue);renderWords(timeline)
$('download').href=url;$('download').hidden=false;$('status').textContent='Your audio is ready'
$('sub').textContent=$('notes').value.trim()!==t?'Earlier recording · regenerate for edits':used.map(x=>x.speaker).join(' & ')
if(page==='listen')$('reader').scrollIntoView({block:'nearest'})
player.play().catch(()=>{$('sub').textContent='Press play to start listening'})
}catch(e){$('msg').textContent=e.message;$('status').textContent='Generation stopped';$('sub').textContent='Check the message above'}finally{$('go').disabled=false}}
$('go').onclick=()=>run('new')
show();loadKey().then(k=>{key=k;show()}).catch(()=>$('msg').textContent='Could not load saved key. Reconnect Gemini.')
