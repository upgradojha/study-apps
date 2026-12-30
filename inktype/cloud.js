
let scope='',client=null,accountUser=null,project=window.inktypeProject
let uploading=false,pending=false,timer,canPush=false,known=new Set(),sent={},upTask
const audioBucket=()=>client.storage.from('inktype-audio')
function assignedStatus(msg,warning=false){if(!storageProblem)status(msg,warning)}
function checked(result){if(result.error)throw result.error;return result.data}
function authMsg(message){if($('authMsg'))$('authMsg').textContent=message}
function accountPanel(){

 if(accountUser){profilePanel();return}
 modal('Sign in to InkType','<p>Sync your notes, completed sections and recordings with Supabase.</p><form id=authForm><label>Email<input type=email autocomplete=username id=email required></label><label>Password<input type=password autocomplete=current-password id=password required minlength=6></label><label class=choice><input type=checkbox checked id=bring>Copy this browser’s notes, completed sections and audio. Use its practice settings if my account has none.</label><div class=row><button class="primary" type=submit id=signin>Sign in</button><button type=submit id=signup>Create account</button></div></form><p id=authMsg role=status></p>')

 const localCount=el('div','charSummary')
 localCount.append(el('b','',formatChars(totalCharacters())),el('span','','Characters typed on this device'))
 $('body').prepend(localCount)
 $('authForm').onsubmit=async e=>{
   e.preventDefault()
   let register=e.submitter?.id==='signup',email=$('email').value.trim(),password=$('password').value,bring=$('bring').checked
   $('signup').disabled=$('signin').disabled=true
   try{
     let result=checked(await client.auth[register?'signUp':'signInWithPassword']({email,password}))
     if(!result.session){$('password').value='';authMsg('Check your inbox to confirm your email, then sign in here.');return}
     if(bring){
       sessionStorage.setItem('ink-import',result.user.id)
       if(apiKey)sessionStorage.setItem('ink-gemini:'+project.url.split('//')[1]+':'+result.user.id+':',apiKey)
     }
     sessionStorage.removeItem('ink-gemini:')
     location.reload()
   }catch(err){authMsg(err.message||'Unable to sign in.')}
   finally{if($('signup'))$('signup').disabled=$('signin').disabled=false}
 }
}
$('account').onclick=accountPanel
async function migrateGuest(){
 if(!scope||sessionStorage.getItem('ink-import')!==accountUser.id)return
 let myDB=db,own=scope,guest
 try{
   scope='';guest=await openDB();db=guest
   let local=await fileStore('getAll'),preferences=lookup('voice',null),last=lookup('last',null),guestPractice=lookup('practice',null)
   const guestCounter=lookup('counterId',''),guestCount=lookup('typedHere',0)
   let progress=[...local,sampleDoc].map(d=>[d.id,record(d)]).filter(([id,b])=>id!=='example'||Object.keys(b.sections).length)
   scope=own;db=myDB
   queueCount(guestCounter,guestCount)
   for(let doc of local){
     if(docs.some(d=>d.id===doc.id))continue
     await fileStore('put',doc);docs.push(doc)
   }
   for(let [id,b] of progress)if(b.updated>(lookup(id,{updated:0}).updated||0)){
     save(id,b);for(let key of Object.keys(b.sections))queueCompletion(id,key,b,false)
   }
   if(guestPractice&&!lookup('practice',null))save('guestPractice',guestPractice)
   if(last)save('last',last)
   if(preferences&&!lookup('voice',null))save('voice',preferences)
   for(let key of await audioStore('getAllKeys',null,null,guest).catch(()=>[])){
     if(await audioStore('get',key))continue
     let blob=await audioStore('get',key,null,guest)
     await audioStore('put',key,blob);queueAudio(key,blob,false)
   }
   sessionStorage.removeItem('ink-import')
 }finally{scope=own;db=myDB;guest?.close()}
}

let restoring=false,retryTimer,backoff=3000,startingCloud=false
function queueCompletion(doc,id,state,schedule=true){
 if(!scope)return
 let section=state.sections[id]
 if(!confirmedSection(section))return
 if(schedule)queueCount()
 let queue=lookup('doneQueue',{}),next=queue[doc]?.sections||{}
 next[id]={...section,changed:section.changed||state.updated}
 let groups=state.selected||[],same=groups.length===parts?.length&&groups.every((x,i)=>x===i)
 queue[doc]={sections:next,updated:state.updated,index:state.index,stop:state.stop,lower:state.lower,ignoreCase:!!state.ignoreCase,plain:state.plain,hidePunctuation:!!state.hidePunctuation,...(same?{}:{selected:groups})}
 save('doneQueue',queue)
 if(schedule)cloudChanged(true)
}
function retryLater(){
 if(retryTimer||!scope)return
 retryTimer=setTimeout(()=>{retryTimer=null;recoverCloud()},backoff)
 backoff=Math.min(backoff*2,90000)
}
async function recoverCloud(){
 if(!scope||startingCloud||!navigator.onLine)return
 if(!canPush)await cloudStart()
 if(canPush)await flushCloud().catch(()=>{})
}
async function cloudStart(){
 if(!scope){initVoice();return}
 startingCloud=true
 try{
   await migrateGuest()
   const uid=accountUser.id
   let [notes,progress]=await Promise.all([
     client.from('inktype_notes').select('doc_id,removed').eq('owner_id',uid).then(checked),
     client.from('inktype_progress').select('doc_id,state,updated').eq('owner_id',uid).then(checked)
   ])
   let removed=new Set(lookup('removed',[])),missing=[]
   for(let n of notes){
     if(n.removed){removed.add(n.doc_id);continue}
     known.add(n.doc_id)
     if(!removed.has(n.doc_id)&&!docs.some(d=>d.id===n.doc_id))missing.push(n.doc_id)
   }
   for(let start=0;start<missing.length;start+=40){
     let rows=checked(await client.from('inktype_notes').select('*').eq('owner_id',uid).in('doc_id',missing.slice(start,start+40)))
     for(let n of rows){
       if(n.removed)continue
       let doc={id:n.doc_id,name:n.name,md:n.markdown,total:n.total,created:n.created}
       await fileStore('put',doc);docs.push(doc)
     }
   }
   for(let id of removed){
     dropPoints(id)
     let queue=lookup('doneQueue',{});delete queue[id];save('doneQueue',queue)
     save('upload',lookup('upload',[]).filter(p=>!p.startsWith(id+'/')))
     if(docs.some(d=>d.id===id)){await fileStore('delete',id);docs=docs.filter(d=>d.id!==id);await purgeAudio(id)}
     localStorage.removeItem('inktype:'+scope+id)
   }
   for(let r of progress){
     if(r.doc_id.startsWith('typed:')){mergeCount(r);continue}
     if(r.doc_id==='practice'){receivePractice(r);continue}
     if(r.doc_id.startsWith('clip:')){readClipInfo(r);continue}
     if(r.doc_id.startsWith('audio:')){receivePoint(r);continue}
     if(removed.has(r.doc_id))continue
     if(r.doc_id!=='voice'&&r.doc_id!=='example'&&!docs.some(d=>d.id===r.doc_id))continue
     let local=lookup(r.doc_id,null)
     sent[r.doc_id]=r.updated
     if(!local){save(r.doc_id,r.state);continue}
     if(r.doc_id==='voice'){
       if(r.updated>local.updated)save('voice',r.state)
       continue
     }
     let newer=r.updated>local.updated
     let merged={...(newer?r.state:local),sections:{...local.sections}}
     for(let [id,s] of Object.entries(r.state.sections||{})){
       let mine=local.sections[id]
       if(!mine){merged.sections[id]=s;continue}
       let replace=(s.changed||r.updated)>(mine.changed||local.updated)
       merged.sections[id]={...(replace?s:mine),completed:mine.completed||s.completed}
     }
     save(r.doc_id,merged)
     if(ready&&r.doc_id===current?.id){
       for(let [id,s] of Object.entries(merged.sections))if(+id!==selected[index])book.sections[id]=s
       updateSummary()
     }
   }
   let last=[...docs,sampleDoc].sort((a,b)=>(record(b).updated||0)-(record(a).updated||0))[0]
   if(!ready&&last&&record(last).updated)save('last',last.id)
   canPush=true
   if(!ready)initVoice()
   else{
     if(!lookup('practice',null))loadPractice()
     restorePractice()
     if(lookup('practice',{})?.updated>(sent.practice||0))cloudChanged(true)
   }
   privateLoad=refreshPrivateInfo().catch(()=>{})
   if(ready&&!speechJob)renderPlayer()
   if(Object.keys(lookup('countQueue',{})).length||Object.keys(lookup('audioQueue',{})).length||docs.some(d=>!known.has(d.id))||Object.keys(lookup('doneQueue',{})).length||lookup('upload',[]).length||lookup('removed',[]).length||lookup('voice',{})?.updated>(sent.voice||0))cloudChanged()
 }catch{canPush=false;assignedStatus('Offline · sync pending',true);retryLater();if(!ready)initVoice()}
 finally{startingCloud=false}
}

async function purgeAudio(id){
 let paths=await audioStore('getAllKeys').catch(()=>[])
 for(let k of paths.filter(k=>k.startsWith(id+'/')))await audioStore('delete',k)
}
function markRemoved(id){
 dropPoints(id)
 purgeAudio(id).catch(()=>{});let queue=lookup('doneQueue',{});delete queue[id];save('doneQueue',queue)
 if(!scope)return
 save('upload',lookup('upload',[]).filter(p=>!p.startsWith(id+'/')))
 save('removed',[...new Set([...lookup('removed',[]),id])]);cloudChanged()
}
function cloudChanged(immediate=false){
 if(!scope)return
 if(!canPush){assignedStatus('Local copy · sync pending',true);retryLater();return}
 pending=true;assignedStatus('Sync pending…')
 if(immediate){flushCloud().catch(()=>{});return}
 if(!timer&&!uploading)timer=setTimeout(()=>flushCloud().catch(()=>{}),2000)
}
async function pushChanges(){
 let uid=accountUser.id
 let removed=lookup('removed',[])
 for(let id of removed){
   let prefix=uid+'/'+id
   let list
   do{
     list=checked(await audioBucket().list(prefix,{limit:100}))
     if(list.length)checked(await audioBucket().remove(list.map(f=>prefix+'/'+f.name)))
   }while(list.length===100)
   checked(await client.from('inktype_notes').upsert({owner_id:uid,doc_id:id,removed:true,name:'',markdown:'',created:0,total:0}))
   checked(await client.from('inktype_progress').delete().eq('owner_id',uid).in('doc_id',[id,bookmarkKey(id)]))
   checked(await client.from('inktype_progress').delete().eq('owner_id',uid).like('doc_id',bookmarkKey(id)+':%'))
   checked(await client.from('inktype_progress').delete().eq('owner_id',uid).like('doc_id','clip:'+id+'/%'))
   save('removed',lookup('removed',[]).filter(k=>k!==id))
 }
 let newDocs=docs.filter(d=>!known.has(d.id)&&!d.temporary)
 if(newDocs.length){
   checked(await client.from('inktype_notes').upsert(newDocs.map(d=>({owner_id:uid,doc_id:d.id,markdown:d.md,name:d.name,total:d.total,created:d.created})),{ignoreDuplicates:true}))
   newDocs.forEach(d=>known.add(d.id))
 }
 let rows=[],queue=lookup('doneQueue',{}),preference=lookup('voice',null)
 const counts=lookup('countQueue',{})
 for(const [doc_id,characters] of Object.entries(counts))rows.push({owner_id:uid,doc_id,state:{characters},updated:characters})
 const practiceState=lookup('practice',null)
 if(practiceState?.updated>(sent.practice||0))rows.push({owner_id:uid,doc_id:'practice',state:practiceState,updated:practiceState.updated})
 for(let [id,state] of Object.entries(queue))rows.push({owner_id:uid,doc_id:id,state,updated:state.updated})
 if(preference?.updated>(sent.voice||0))rows.push({owner_id:uid,doc_id:'voice',state:preference,updated:preference.updated})
 if(rows.length){
   checked(await client.from('inktype_progress').upsert(rows))
   const queuedCounts=lookup('countQueue',{})
   for(const [key,n] of Object.entries(counts))if(queuedCounts[key]===n)delete queuedCounts[key]
   save('countQueue',queuedCounts)
   let remaining=lookup('doneQueue',{})
   rows.forEach(r=>{
     sent[r.doc_id]=r.updated
     if(remaining[r.doc_id]?.updated===r.updated)delete remaining[r.doc_id]
   })
   save('doneQueue',remaining)
 }
 for(let path of lookup('upload',[])){
   let blob=await audioStore('get',path).catch(()=>null)||liveClips.get(path)
   if(!blob&&Object.values(lookup('audioQueue',{})).some(m=>m.path===path))throw Error('Audio is still pending')
   if(blob){
     checked(await audioBucket().upload(uid+'/'+path,blob,{contentType:'audio/wav',upsert:true}))
     await saveClipInfo(uid,path)
     if(!media.some(m=>m.path===path))media.push({path,kind:'inktype-audio',bytes:blob.size})
   }
   save('upload',lookup('upload',[]).filter(p=>p!==path))
 }
 if(Object.keys(lookup('audioQueue',{})).length)await sendPoints(uid)
}
function flushCloud(){
 clearTimeout(timer);timer=null
 if(!scope||!canPush)return Promise.resolve()
 if(uploading)return upTask
 uploading=true
 upTask=(async()=>{
   try{
     do{pending=false;await pushChanges()}while(pending)
     clearTimeout(retryTimer);retryTimer=null;backoff=3000;assignedStatus(typed.length&&!done?'Saved locally · sync on completion':'✓ Synced to Supabase');updateSyncBadge()
   }catch(err){pending=true;assignedStatus('Local copy · sync pending',true);retryLater();updateSyncBadge();throw err}
   finally{uploading=false}
 })()
 return upTask
}
function queueAudio(path,blob,run=true){
 if(!scope)return
 save('upload',[...new Set([...lookup('upload',[]),path])])
 if(run)cloudChanged()
}
async function cloudAudio(path){
 if(!canPush)return null
 try{
   let {data,error}=await audioBucket().download(accountUser.id+'/'+path)
   return error?null:data
 }catch{return null}
}
async function initialize(){
 $('account').disabled=true;document.querySelector('main').inert=true
 try{
   if(project){
     client=supabase.createClient(project.url,project.key,{auth:{detectSessionInUrl:false}})
     accountUser=(await client.auth.getSession()).data.session?.user||null
     if(accountUser){
       scope=project.url.split('//')[1]+':'+accountUser.id+':'
       $('accountLabel').textContent='Profile';$('account').setAttribute('aria-label','My profile')
       client.auth.onAuthStateChange((event,session)=>{
         if(event==='SIGNED_OUT'||session&&session.user.id!==accountUser.id)location.reload()
       })
     }
   }
   await boot()
   if(location.hash.includes('access_token=')||location.hash.includes('error_description=')){
     let fragment=new URLSearchParams(location.hash.slice(1));history.replaceState(null,'',location.pathname)
     if(!accountUser){accountPanel();authMsg(fragment.get('error_description')||'Email confirmed. Sign in to start syncing.')}
   }
 }finally{$('account').disabled=false;document.querySelector('main').inert=false;focusType()}
}
addEventListener('online',recoverCloud)
document.addEventListener('visibilitychange',()=>{if(document.hidden&&pending)flushCloud().catch(()=>{})})
initialize()

