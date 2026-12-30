const {marked,sanitize,math,createClient,get,set,keys,zipSync}=lib
const cloud=createClient('https://wgnemfmgjafxrmuueivo.supabase.co','sb_publishable_CrehE9E0jU7wCKG_8-NKcg_7KWxtocQ',{auth:{storageKey:'suno-auth',detectSessionInUrl:false}})
let user,folder,note,timer,writing=Promise.resolve(),page='all',scope='local',font=18,previewUrls=[],boardId
const uuid=()=>crypto.randomUUID()
const safeName=s=>s.replace(/[^\p{L}\p{N} _-]/gu,'').trim().slice(0,72)||'Untitled'
const localId=id=>'suno:'+scope+':'+id
const bucket=cloud.storage.from('suno-private')
function status(s){$('saved').textContent=s}
function issue(e){status(e.message||String(e));$('notice').textContent=e.message||String(e)}
function html(md){
 const raw=marked.parse(md,{breaks:true,gfm:true})
 return sanitize.sanitize(raw,{ALLOWED_TAGS:'p br hr h1 h2 h3 h4 h5 h6 b strong em i u s del sup sub pre code blockquote ul ol li a img table thead tbody tr th td input details summary'.split(' '),ALLOWED_ATTR:['href','src','alt','title','type','checked','disabled','start'],ALLOW_DATA_ATTR:false})
}
function spoken(md){
 const raw=md.replace(/<(short |long )?pause>/gi,(_,s)=>s?'[short pause]':'[pause]')
 const doc=new DOMParser().parseFromString(html(raw),'text/html')
 doc.querySelectorAll('img,input').forEach(x=>x.remove())
 doc.querySelectorAll('br').forEach(x=>x.replaceWith('\n'))
 doc.querySelectorAll('th,td').forEach(x=>x.append(' '))
 doc.querySelectorAll('h1,h2,h3,h4,h5,h6,li,blockquote,strong').forEach(x=>x.append(' [short pause] '))
 doc.querySelectorAll('p,tr,h1,h2,h3,h4,h5,h6,li,pre,blockquote').forEach(x=>x.append('\n'))
 const lines=doc.body.textContent.replace(/\\(log|sin|cos|tan|sqrt|pi)\b/g,' $1 ').replace(/\$+/g,'').replace(/(?:\s*\[short pause\][ \t]*)+/g,' [short pause] ').trim()
 const list=turns(lines.replace(/(Sanchit Sir|Prashant|Teacher|Student|Speaker [12]): +\[short pause\]/gi,'$1:')).filter(x=>x.text.replace(/<[^>]+>/g,'').trim())
 for(const [i,x] of list.entries()){
  x.text=x.text.replace(/(important|remember|key point|note|ध्यान रखें|याद रखें)([^\n.!?।]*[.!?।])(?!\s*<)/gi,'$1$2 <short pause>')
  x.text=x.text.replace(/(?:<short pause>\s*){2,}/g,'<short pause> ')
  if(i<list.length-1&&!/pause>\s*$/.test(x.text))x.text+=' <short pause>'
 }
 return list
}
function preview(){
 const root=$('dialogue');root.replaceChildren()
 for(const turn of spoken($('notes').value)){
  let p=document.createElement('p'),b=document.createElement('b');b.textContent=turn.speaker
  p.append(b,turn.text.replace(/<[^>]*pause>/g,'  ·  '));root.append(p)
 }
 if(!root.children.length)root.textContent='Write or import some text to listen.'
}
async function read(){
 const root=$('paper');const top=root.scrollTop,atEnd=root.scrollHeight>root.clientHeight&&root.scrollHeight-root.clientHeight-top<18
 previewUrls.forEach(URL.revokeObjectURL);previewUrls=[]
 root.innerHTML=html($('notes').value)
 root.querySelectorAll('input').forEach(x=>{x.type='checkbox';x.disabled=true})
 root.querySelectorAll('a').forEach(x=>{x.target='_blank';x.rel='noopener noreferrer'})
 for(const img of root.querySelectorAll('img')){
  const name=img.getAttribute('src')||'';img.dataset.source=name
  img.referrerPolicy='no-referrer'
  if(note.assets.includes(name)){
   img.removeAttribute('src')
   const blob=await fileBlob(note,name)
   const u=URL.createObjectURL(blob);previewUrls.push(u);img.src=u
   if(name.startsWith('drawing-')){img.title='Edit in Excalidraw';img.onclick=()=>board(name).catch(issue)}
   else img.onclick=()=>zoom(img.src)
  }else if(/^https:\/\//i.test(name))img.onclick=()=>zoom(img.src)
  else img.removeAttribute('src')
 }
 
 math(root,{throwOnError:false,trust:false,delimiters:[{left:'$$',right:'$$',display:true},{left:'$',right:'$',display:false}]});root.scrollTop=atEnd?root.scrollHeight:top
 root.querySelectorAll('.katex').forEach(el=>el.contentEditable='false')
 if(page==='all')mapAudio()
}
function zoom(src){let d=document.createElement('dialog'),img=new Image();d.style.width='95vw';img.style.cssText='display:block;max-width:100%;max-height:80vh;margin:auto';img.src=src;d.append(img);document.body.append(d);d.onclick=()=>d.close();d.onclose=()=>d.remove();d.showModal()}
const isCanvas=(p=page)=>p==='sketch'
let liveTimer
function refreshLive(){
 clearTimeout(liveTimer)
 if(page!=='all')return
 read().catch(issue)
 if($('listen').classList.contains('config'))preview()
}
$('voices').onclick=()=>{
 const open=$('listen').classList.toggle('config')
 $('voices').setAttribute('aria-expanded',open)
 if(open)preview()
}
function view(name){
 const combined=name==='all'
 if(isCanvas()&&!isCanvas(name))leaveSketch()
 const entering=isCanvas(name)&&(!mounted||!isCanvas())
 page=name
 document.body.classList.toggle('together',combined)
 $('title').hidden=name==='sketch';$('boardTitle').hidden=!isCanvas()
 if(combined){
  $('boardTitle').hidden=true
  $('mix').append($('go'))
 }else{
  $('bar').insertBefore($('boardTitle'),$('modes'))
  $('settings').append($('go'))
 }
 for(const b of document.querySelectorAll('[data-page]')){
  b.classList.toggle('active',b.dataset.page===name)
  if(b.dataset.page!=='all')$(b.dataset.page).hidden=combined?!['read','listen'].includes(b.dataset.page):b.dataset.page!==name
 }
 if(entering)enterSketch().catch(issue)
 $('paper').contentEditable=combined?'true':'false'
 if(combined){refreshLive();paintInk()}
 else CSS.highlights?.delete('spoken')
 if(name==='read')read().catch(issue)
 if(name==='listen')preview()
 window.scrollTo(0,0)
}
document.querySelectorAll('[data-page]').forEach(b=>b.onclick=()=>view(b.dataset.page))
$('toRead').onclick=()=>view('read');$('toListen').onclick=()=>view('listen')
$('minus').onclick=()=>resize(-2);$('plus').onclick=()=>resize(2)
function resize(n){font=Math.min(36,Math.max(14,font+n));$('paper').style.fontSize=font+'px';queue()}
$('expand').onclick=async()=>{
 if(document.fullscreenElement){await document.exitFullscreen();return}
 if(document.body.classList.contains('focus')){document.body.classList.remove('focus');return}
 document.body.classList.add('focus')
 try{await document.documentElement.requestFullscreen()}catch{}
}
document.onfullscreenchange=()=>document.body.classList.toggle('focus',!!document.fullscreenElement)
$('library').onclick=()=>document.querySelector('aside').classList.toggle('open')
document.addEventListener('click',e=>{if(!e.target.closest('aside,#library'))document.querySelector('aside').classList.remove('open')})
function insert(s){
 if(page==='all'){insertRich(s);return}
 const t=$('notes');t.setRangeText(s,t.selectionStart,t.selectionEnd,'end');t.focus();t.oninput()
}
document.querySelectorAll('[data-wrap]').forEach(b=>b.onclick=()=>{
 let t=$('notes'),w=b.dataset.wrap,v=t.value.slice(t.selectionStart,t.selectionEnd)||'text'
 insert(w+v+(w.endsWith(' ')?'':w))
})
document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>b.closest('dialog').close())
$('picture').onclick=()=>$('images').showModal()
async function asset(name,blob){
 await set('asset:'+note.id+':'+name,blob)
 if(!note.assets.includes(name))note.assets.push(name)
}
async function addImage(blob){
 const ext={'image/png':'png','image/jpeg':'jpg','image/webp':'webp','image/gif':'gif','image/avif':'avif'}[blob.type]
 if(!ext||blob.size>20000000)throw Error('Use a PNG, JPG, WebP, GIF or AVIF under 20 MB.')
 const name='image-'+uuid()+'.'+ext
 await asset(name,blob);insert('\n![Image]('+name+')\n');$('images').close()
}
$('notes').addEventListener('paste',e=>{
 const f=[...e.clipboardData.files].find(f=>f.type.startsWith('image/'))
 if(f){e.preventDefault();addImage(f).catch(issue)}
})
$('photo').onchange=e=>{let f=e.target.files[0];if(f)addImage(f).catch(e=>$('imgMsg').textContent=e.message);e.target.value=''}
$('insertUrl').onclick=async()=>{
 let u
 try{u=new URL($('remote').value);if(u.protocol!=='https:')throw Error()}catch{$('imgMsg').textContent='Enter an HTTPS image URL.';return}
 try{const r=await fetch(u,{credentials:'omit',referrerPolicy:'no-referrer'});if(!r.ok)throw Error();await addImage(await r.blob())}
 catch{insert('\n![Online image](<'+u.href+'>)\n');$('images').close();alert('The provider blocked copying. This image stays linked online. Paste a screenshot to save a local copy.')}
}
let ready
async function loadDrawingTools(){

 window.EXCALIDRAW_ASSET_PATH=new URL('lib/',location.href).href
 if(!ready)ready=new Promise((resolve,reject)=>{
  let css=document.createElement('link');css.rel='stylesheet';css.href='lib/board.css';document.head.append(css)
  let js=document.createElement('script');js.src='lib/board.js';js.onload=resolve;js.onerror=()=>reject(Error('Drawing tools could not load.'));document.head.append(js)
 })
 await ready
}
$('board').onclose=()=>{window.stopBoard?.()}
async function board(name){
 boardId=name;$('board').showModal();$('boardMsg').textContent='Loading drawing tools…'
 await loadDrawingTools()
 if(!$('board').open)return
 const scene=name?JSON.parse(await (await fileBlob(note,name.replace('.png','.excalidraw'))).text()):null
 window.startBoard(scene);$('boardMsg').textContent=''
}
$('draw').onclick=()=>board().catch(e=>$('boardMsg').textContent=e.message)
$('insertDrawing').onclick=async()=>{
 try{
 const [png,json]=await window.getDrawing(),name='drawing-'+uuid()
 await asset(name+'.png',png);await asset(name+'.excalidraw',json)
 if(boardId){$('notes').value=$('notes').value.replaceAll(boardId,name+'.png');$('notes').oninput();await read()}
 else insert('\n![Drawing]('+name+'.png)\n')
 $('board').close()
 }catch(e){$('boardMsg').textContent=e.message}
}
function blank(){return {id:uuid(),title:'',markdown:'',assets:[],settings:{},media:null,updated:new Date().toISOString()}}
const uploaded=new Set(),written=new Set()
async function fileBlob(n,name){
 if(!/^[\w.-]+$/.test(name))throw Error('Invalid attachment name')
 let path='asset:'+n.id+':'+name,b=await get(path)
 if(!b&&user){
 const {data,error}=await bucket.download(user.id+'/'+n.id+'/'+name)
 if(error)throw error;b=data;await set(path,b)
 }
 if(!b)throw Error('Attachment missing. Sign in to load it.')
 return b
}
function filenames(n){return [...n.assets,...(n.media?.files||[])]}
async function put(dir,name,blob){
 const handle=await dir.getFileHandle(name,{create:true}),stream=await handle.createWritable()
 await stream.write(blob);await stream.close()
}
async function desktop(n){
 if(!folder)return
 const dir=await folder.getDirectoryHandle('Suno-'+n.id,{create:true})
 if(n.settings.kind==='drawing'){await put(dir,'canvas.excalidraw',n.markdown);await put(dir,'title.txt',n.title);return}
 for(const name of n.assets){
 if(written.has(n.id+name))continue
 await put(dir,name,await fileBlob(n,name));written.add(n.id+name)
 }
 await put(dir,'note.md',n.markdown)
 await put(dir,'suno.json',JSON.stringify({title:n.title,settings:n.settings,media:n.media}))
 if(n.media&&!written.has(n.media.id)){
 const b=await Promise.all(n.media.files.map(f=>fileBlob(n,f)))
 await put(dir,'lesson.wav',new Blob(b));written.add(n.media.id)
 }
}
async function sync(n){
 if(!user)return
 for(const name of filenames(n)){
 const path=user.id+'/'+n.id+'/'+name
 if(uploaded.has(path))continue
 const {error}=await bucket.upload(path,await fileBlob(n,name),{upsert:false})
 if(error&&String(error.statusCode)!=='409'&&!/already exists/i.test(error.message))throw error
 uploaded.add(path)
 }
 const {error}=await cloud.from('suno_notebooks').upsert({owner:user.id,id:n.id,title:n.title,markdown:n.markdown,settings:{...n.settings,assets:n.assets},media:n.media,updated:n.updated})
 if(error)throw error
}
function queue(){
 if(!note)return
 clearTimeout(timer);status('Saving…');timer=setTimeout(save,800)
}
function save(){
 clearTimeout(timer);if(!note||(!note.title&&!note.markdown&&!$('title').value&&!$('notes').value&&!note.media))return Promise.resolve()
 note.markdown=$('notes').value;note.title=$('title').value
 note.settings={strokes:note.settings.strokes||[],font,teacher:$('SanchitSir').value,student:$('Prashant').value,precise:$('precise').checked,follow:$('follow').checked,speed:audioPlayer.playbackRate,position:audioPlayer.currentTime||0}
 note.updated=new Date().toISOString()
 const n=structuredClone(note),id=localId(n.id)
 writing=writing.then(async()=>{
 await set(id,n)
 if(note.id===n.id)await shelf()
 const results=await Promise.allSettled([desktop(n),sync(n)])
 const errors=results.filter(x=>x.status==='rejected')
 if(errors.length)status('Saved locally · '+errors.map(x=>x.reason.message).join(' · '))
 else status(['Saved locally',folder&&'Desktop',user&&'Cloud'].filter(Boolean).join(' · '))
 }).catch(issue)
 return writing
}
async function shelf(){
 const ids=(await keys()).filter(x=>String(x).startsWith('suno:'+scope+':'))
 const all=(await Promise.all(ids.map(getId=>get(getId)))).filter(Boolean).sort((a,b)=>b.updated.localeCompare(a.updated))
 $('shelf').replaceChildren()
 for(const n of all){
 if(n.settings.kind==='drawing')continue
 const b=document.createElement('button');b.textContent=n.title||n.markdown.slice(0,36)||'Untitled note'
 b.className=n.id===note?.id?'current':''
 b.onclick=async()=>{if($('go').disabled)return;await save();await openNote(await get(localId(n.id)))}
 $('shelf').append(b)
 }
 return all
}
let restoring=false
async function openNote(n){
 restoring=true;clearTimeout(timer)
 document.querySelector('aside').classList.remove('open')
 audioPlayer.pause();audioPlayer.removeAttribute('src');audioPlayer.load()
 if(url)URL.revokeObjectURL(url)
 $('reader').hidden=$('download').hidden=true;$('status').textContent='Your audio lesson';$('sub').textContent='Generate audio to listen';$('msg').textContent=''
 note=n;window.wordTrack=[];$('title').value=n.title;$('notes').value=n.markdown
 $('count').textContent=(n.markdown.match(/\S+/g)||[]).length+' words'
 const s=n.settings
 $('SanchitSir').value=s.teacher||'Charon';$('Prashant').value=s.student||'Puck';$('follow').checked=s.follow??true;$('precise').checked=!!s.precise
 font=s.font||18;$('paper').style.fontSize=font+'px'
 audioPlayer.defaultPlaybackRate=audioPlayer.playbackRate=s.speed||1;$('speed').textContent=audioPlayer.playbackRate+'×'
 view(page==='all'?'all':'write');await shelf();status('Ready')
 if(n.media)try{
  const parts=await Promise.all(n.media.files.map(name=>fileBlob(n,name)))
  if(note!==n)return
  url=URL.createObjectURL(new Blob(parts,{type:'audio/wav'}));audioPlayer.src=$('download').href=url
  audioPlayer.addEventListener('loadedmetadata',()=>{audioPlayer.currentTime=s.position||0},{once:true})
  $('download').hidden=false;renderWords(structuredClone(n.media.timeline));$('status').textContent='Saved recording';$('sub').textContent='Last generated audio'
 }catch(e){issue(e)}
 restoring=false
}
async function saveRecording(blob,list,text){
 const n=note,id=uuid(),files=[]
 for(let i=0;i<blob.size;i+=4000000){
 const name=id+'-'+i+'.bin';await set('asset:'+n.id+':'+name,blob.slice(i,i+4000000,'application/octet-stream'));files.push(name)
 }
 n.media={id,files,timeline:list.map(({word,speaker,time,end,fallback})=>({word,speaker,time,end,fallback}))}
 if(note===n)await save()
}
async function start(){
 const {data}=await cloud.auth.getSession()
 user=data.session?.user;scope=user?.id||'local'
 $('login').hidden=!!user;$('logout').hidden=!user
 if(user){
 $('account').textContent=user.email+' · Private Suno storage'
 try{
 const {data:rows,error}=await cloud.from('suno_notebooks').select('*').eq('owner',user.id)
 if(error)throw error
 for(const r of rows){
 const own=await get(localId(r.id))
 if(!own||Date.parse(own.updated)<Date.parse(r.updated)){
 const n={id:r.id,title:r.title,markdown:r.markdown,assets:r.settings.assets||[],media:r.media,settings:r.settings,updated:r.updated}
 await set(localId(n.id),n)
 }
 }
 }catch(e){$('account').textContent+=' · '+e.message}
 }
 const dir=await get('folder:'+scope)
 if(dir&&await dir.queryPermission({mode:'readwrite'})==='granted'){folder=dir;$('path').textContent=dir.name}
 const all=await shelf()
 await openNote(all.find(n=>n.settings.kind!=='drawing')||blank())
}
$('sync').onclick=()=>{if(isCanvas())storeSketch();$('prefs').showModal()}
$('login').onsubmit=async e=>{
 e.preventDefault();$('notice').textContent='Signing in…'
 try{
 await save()
 const {data,error}=await cloud.auth.signInWithPassword({email:$('mail').value,password:$('password').value})
 if(error)throw error
 const local=await shelf()
 user=data.user;scope=user.id;folder=null
 for(const n of local){
 if(!n.markdown&&!n.title&&!n.media)continue
 const {data:existing,error:err}=await cloud.from('suno_notebooks').select('id').eq('id',n.id).maybeSingle()
 if(err)throw err
 if(!existing){await set(localId(n.id),n);await sync(n)}
 }
 location.reload()
 }catch(e){$('notice').textContent=e.message}
}
$('logout').onclick=async()=>{await save();await cloud.auth.signOut({scope:'local'});sessionStorage.removeItem('suno');location.reload()}
$('fresh').onclick=async()=>{if($('go').disabled)return;await save();await openNote(blank());$('title').focus()}
$('saveNow').onclick=()=>page==='sketch'?storeSketch(true):save()
$('folder').onclick=async()=>{
 if(!window.showDirectoryPicker){$('path').textContent='Use Chrome or Edge, or download ZIP.';return}
 try{folder=await window.showDirectoryPicker({mode:'readwrite',startIn:'desktop'});written.clear();await set('folder:'+scope,folder);$('path').textContent=folder.name;await save();for(const n of await shelf())if(n.id!==note.id)await desktop(n)}catch(e){if(e.name!=='AbortError')$('path').textContent=e.message}
}
$('exportNote').onclick=async()=>{
 try{
 await save();const n=note,files={'note.md':new TextEncoder().encode(n.markdown)}
 for(const f of n.assets)files[f]=new Uint8Array(await (await fileBlob(n,f)).arrayBuffer())
 if(n.settings.strokes?.length)files['annotations.json']=new TextEncoder().encode(JSON.stringify(n.settings.strokes));if(n.media)files['lesson.wav']=new Uint8Array(await new Blob(await Promise.all(n.media.files.map(f=>fileBlob(n,f)))).arrayBuffer())
 let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([zipSync(files,{level:0})],{type:'application/zip'}));a.download=safeName(n.title)+'.zip';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
 }catch(e){issue(e)}
}
$('file').onchange=async e=>{
 const f=e.target.files[0];if(!f||$('go').disabled)return
 await save();await openNote({...blank(),title:f.name.replace(/\.[^.]+$/,''),markdown:await f.text()});e.target.value='';await save();if(page!=='all')view('read')
}
const countInput=$('notes').oninput
$('notes').oninput=()=>{countInput();queue();if(page==='all'&&!window.fromPaper){clearTimeout(liveTimer);liveTimer=setTimeout(refreshLive,180)}if(note?.media)$('sub').textContent='Earlier recording · regenerate for edits'}
$('title').oninput=queue
for(const id of ['SanchitSir','Prashant','precise','follow'])$(id).addEventListener('change',queue)
let lastProgress=0
audioPlayer.addEventListener('timeupdate',()=>{if(!restoring&&note?.media&&Date.now()-lastProgress>20000){lastProgress=Date.now();queue()}})
audioPlayer.addEventListener('pause',()=>{if(!restoring&&note?.media)queue()})
document.addEventListener('visibilitychange',()=>{if(document.hidden&&note&&!restoring){if(isCanvas())storeSketch();save()}})
document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key==='s'){e.preventDefault();page==='sketch'?storeSketch(true):save()}})

let canvasNote,canvasTimer,canvasSession=0,canvasPending=Promise.resolve(),mounted=false
function choices(list){
 const select=$('boards')
 select.replaceChildren()
 for(const drawing of list)select.add(new Option(drawing.title||'Untitled drawing',drawing.id))
 select.value=canvasNote.id
}
function storeSketch(force=false){
 clearTimeout(canvasTimer)
 if(!canvasNote||!mounted)return canvasPending
 const json=window.sceneText?.()||canvasNote.markdown
 const title=$('boardTitle').value
 if(!force&&json===canvasNote.markdown&&title===canvasNote.title)return canvasPending
 if(!force&&!canvasNote.markdown&&title===canvasNote.title&&!JSON.parse(json||'{}').elements?.length)return canvasPending
 Object.assign(canvasNote,{markdown:json,title,updated:new Date().toISOString()})
 const snapshot=structuredClone(canvasNote),local=localId(snapshot.id)
 if($('boards').selectedOptions[0])$('boards').selectedOptions[0].textContent=title||'Untitled drawing'
 canvasPending=canvasPending.then(async()=>{
  await set(local,snapshot)
  const result=await Promise.allSettled([desktop(snapshot),sync(snapshot)])
  const err=result.find(x=>x.status==='rejected')
  if(isCanvas())status(err?'Drawing saved locally · '+err.reason.message:['Drawing saved',folder&&'Desktop',user&&'Cloud'].filter(Boolean).join(' · '))
 }).catch(issue)
 return canvasPending
}
function leaveSketch(){
 ++canvasSession
 storeSketch();mounted=false;window.stopBoard?.()
}
function scheduleSketch(){
 if(!mounted)return
 clearTimeout(canvasTimer)
 canvasTimer=setTimeout(()=>storeSketch(),700)
}
async function enterSketch(id){
 const token=++canvasSession
 $('copyBoard').disabled=true
 await Promise.all([loadDrawingTools(),canvasPending])
 if(!isCanvas()||canvasSession!==token)return
 const list=(await shelf()).filter(n=>n.settings.kind==='drawing')
 if(!isCanvas()||canvasSession!==token)return
 let target=list.find(n=>n.id===(id||canvasNote?.id))
 if(!target&&id!=='new')target=list[0]
 if(!target){
  target={...blank(),settings:{kind:'drawing'},title:'Drawing '+(list.length+1)}
  list.unshift(target)
 }
 canvasNote=target;choices(list);$('boardTitle').value=target.title
 let signature=''
 window.startBoard(target.markdown?JSON.parse(target.markdown):null,'surface',(elements,app)=>{
  if(canvasSession!==token)return
  const sig=elements.map(x=>x.id+':'+x.version).join(',')+app.viewBackgroundColor
  if(sig!==signature){signature=sig;scheduleSketch()}
 })
 mounted=true;$('copyBoard').disabled=false
 if(page==='sketch')status('Independent canvas · '+($('title').value||'Untitled note')+' is open')
}
function switchSketch(id){leaveSketch();enterSketch(id).catch(issue)}
$('newBoard').onclick=()=>switchSketch('new')
$('boards').onchange=e=>{
 const id=e.target.value
 $('boards').value=canvasNote.id
 switchSketch(id)
}
$('boardTitle').oninput=scheduleSketch
$('getScene').onclick=async()=>{
 await storeSketch(true)
 if(!canvasNote?.markdown)return
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([canvasNote.markdown],{type:'application/json'}))
 a.download=safeName(canvasNote.title)+'.excalidraw';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
$('copyBoard').onclick=async()=>{
 const current=note,token=canvasSession
 try{
 const [png,json]=await window.getDrawing(),id='drawing-'+uuid()
 if(token!==canvasSession||current!==note)return
 await asset(id+'.png',png);await asset(id+'.excalidraw',json)
 if(token!==canvasSession||current!==note)return
 if(page!=='all')view('write');insert('\n![Drawing]('+id+'.png)\n');await save()
 }catch(e){issue(e)}
}
