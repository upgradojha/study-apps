
let privateLoad=null,hasKey=false,media=[],photoURL='',profilePlayer,profileBlob,mediaReady=false
async function refreshPrivateInfo(){
 if(!accountUser)return
 let [key,files]=await Promise.all([client.rpc('inktype_voice_key',{action:'status'}),client.rpc('inktype_media')])
 if(!key.error)hasKey=key.data===true
 if(files.error)return
 media=files.data;mediaReady=true
 if($('profileSummary')&&dialog.open){
   $('clips').replaceChildren();listRecordings()
   if(hasKey)$('voiceNote').textContent=(voiceOptions.device?'Device':voiceOptions.voice)+' · Key saved in Vault'
 }
 let avatar=media.find(f=>f.kind==='inktype-avatars')
 if(avatar&&!photoURL){
   let res=await client.storage.from('inktype-avatars').download(accountUser.id+'/avatar')
   if(res.data)setPhoto(res.data)
 }
}
function setPhoto(blob){
 if(photoURL)URL.revokeObjectURL(photoURL)
 photoURL=blob?URL.createObjectURL(blob):''
 let button=$('account')
 button.querySelector('svg,img')?.remove()
 let node=photoURL?el('img','accountPhoto'):el('i')
 if(photoURL){node.src=photoURL;node.alt='Profile photo'}
 else node.dataset.lucide='circle-user-round'
 button.prepend(node);icons()
 if($('portrait'))paintAvatar()
}
function paintAvatar(){
 let portrait=$('portrait')
 portrait.replaceChildren()
 if(photoURL){let img=el('img');img.src=photoURL;img.alt='Your profile photo';portrait.append(img)}
 else portrait.textContent=accountUser.email.slice(0,1).toUpperCase()
 $('removePhoto').hidden=!photoURL
}
async function changePhoto(file){
 if(!file)return
 if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>2*1024*1024)return authMsg('Choose a JPEG, PNG or WebP file up to 2 MB.')
 let path=accountUser.id+'/avatar'
 try{
   authMsg('Uploading photo…')
   let image=new Image(),url=URL.createObjectURL(file)
   try{image.src=url;await image.decode()}finally{URL.revokeObjectURL(url)}
   checked(await client.storage.from('inktype-avatars').upload(path,file,{contentType:file.type,cacheControl:'0',upsert:true}))
   setPhoto(file);authMsg('Profile photo saved.')
 }catch{authMsg('Could not save this image. Check your connection and file.')}
}
function setupKeyForm(){
 let input=$('ttsKey'),options=$('keyOptions')
 input.value=''
 input.placeholder=hasKey?'Saved in Vault · enter a replacement':apiKey?'Key in this tab · enter a replacement':'Paste your Gemini API key'
 $('keyHint').textContent=accountUser?(hasKey?'A key is saved in your account.':'Save your key privately to use it on your other devices.'):'Sign in to save your key across devices.'
 if(accountUser){
   let label=el('label','choice'),ck=el('input');ck.type='checkbox';ck.checked=true;ck.id='saveToVault'
   label.append(ck,'Save key to my account with Supabase Vault')
   options.append(label)
 }
 if(hasKey||apiKey){
   let remove=btn(hasKey?'Remove saved key':'Forget tab key',async()=>{
     if(hasKey&&!confirm('Remove the stored Gemini key from your account?'))return
     try{
       if(hasKey)checked(await client.rpc('inktype_voice_key',{action:'remove'}))
       hasKey=false;apiKey='';sessionStorage.removeItem('ink-gemini:'+scope)
       options.replaceChildren();setupKeyForm();$('ttsModel').onchange()
     }catch{$('keyNotice').textContent='Removal failed. Please retry.'}
   },'danger')
   remove.type='button';options.append(remove)
 }
 options.append(el('small','keyNotice'));options.lastChild.id='keyNotice'
}
async function saveKeyForm(){
 let entered=$('ttsKey').value.trim()
 let key=entered||apiKey
 if(!key)return true
 if($('saveToVault')?.checked){
   $('saveVoice').disabled=true
   try{
     let ok=checked(await client.rpc('inktype_voice_key',{action:'save',value:key}))
     if(!ok)throw Error()
     hasKey=true;apiKey=''
     sessionStorage.removeItem('ink-gemini:'+scope)
     return voiceDialog.open
   }catch{
     if($('keyNotice'))$('keyNotice').textContent='Could not save this key. Check the key and your connection.'
     return false
   }finally{if($('saveVoice'))$('saveVoice').disabled=false}
 }
 apiKey=key
 try{sessionStorage.setItem('ink-gemini:'+scope,key)}catch{}
 return true
}
async function serverVoice(text,settings,signal){
 let session=checked(await client.auth.getSession()).session
 if(!session)throw Error('Please sign in again to use your saved key.')
 return fetch(project.url+'/functions/v1/inktype-speech',{method:'POST',signal,
   headers:{Authorization:'Bearer '+session.access_token,apikey:project.key,'Content-Type':'application/json'},
   body:JSON.stringify({text,model:settings.model,voice:settings.voice})})
}
function updateSyncBadge(){
 updatePlaceBadge()
 if(!$('syncBadge'))return
 let waiting=!canPush||pending||Object.keys(lookup('audioQueue',{})).length>0||Object.keys(lookup('doneQueue',{})).length>0||lookup('upload',[]).length>0
 $('syncBadge').textContent=waiting?'Sync pending':'Sync enabled'
 $('syncBadge').className=waiting?'waiting':'complete'
}
function rememberBatch(path,batch,job){
 save('clip:'+path,{first:batch.ids[0]+1,last:batch.ids.at(-1)+1,voice:job.settings.voice,segments:batch.units.map(u=>[u.id,u.seq])})
}
function closeRecording(){
 if(profilePlayer){profilePlayer.syncPlace();profilePlayer.pause();profilePlayer.removeAttribute('src');profilePlayer=null}
 if(profileBlob)URL.revokeObjectURL(profileBlob)
 profileBlob=''
}
async function playRecording(path,name){
 closeRecording();let host=$('recordPlayer')
 host.replaceChildren(el('small','','Loading audio…'))
 let blob=await audioStore('get',path).catch(()=>null)
 if(!blob)blob=await cloudAudio(path)
 if(!host.isConnected)return
 if(!blob){host.textContent='Audio is unavailable. Please reconnect and retry.';return}
 await audioStore('put',path,blob).catch(()=>{})
 if(!host.isConnected)return
 closeRecording()
 profilePlayer=el('audio');profilePlayer.controls=true
 let audio=profilePlayer,key='track:'+path,last=0
 audio.dataset.path=path
 let savedAt=-1
 audio.syncPlace=()=>{
   if(!audio.readyState)return
   let at=audio.ended?0:audio.currentTime
   if(savedAt===at)return
   savedAt=at;save(key,at)
   queuePoint(path.split('/')[0],{path,at},true)
   if($('clips')&&dialog.open)listRecordings()
 }
 audio.savePlace=()=>{
   if(audio.readyState>0)save(key,audio.ended?0:audio.currentTime)
 }
 audio.onloadedmetadata=()=>{
   let at=lookup(key,0)
   if(at>0&&at<audio.duration)audio.currentTime=at
 }
 audio.ontimeupdate=()=>{if(Date.now()-last>1200){audio.savePlace();last=Date.now()}}
 audio.onended=audio.onpause=audio.syncPlace
 profileBlob=URL.createObjectURL(blob);profilePlayer.src=profileBlob
 host.replaceChildren(el('small','',name),profilePlayer)
 profilePlayer.play().catch(()=>{})
 host.scrollIntoView({block:'nearest'})
}
function metrics(){
 let totals={n:0,completed:0,started:0,ms:0,hits:0,errors:0}
 for(let d of docs){
   let b=record(d);totals.n+=d.total;totals.completed+=completed(b)
   for(let s of Object.values(b.sections)){
     if(s.pos&&!confirmedSection(s))totals.started++
     totals.ms+=s.elapsed||0;totals.hits+=s.attempts||0;totals.errors+=s.errors||0
   }
 }
 return totals
}
function profilePanel(){
 stopSpeech();closeRecording()
 modal('My profile','<div id=profileSummary><div class="row profileTop"><div id=portrait></div><div class=profileDetails><div id=mail></div><small id=syncBadge></small><div class="row photoTools"><button id=pickPhoto>Upload avatar</button><button id=removePhoto>Remove</button><input hidden type=file id=avatarFile accept="image/png,image/jpeg,image/webp"></div></div></div><div id=authMsg role=status></div><div id=summaryGrid></div><div class=row><h3>My notes</h3><button class=push id=openNotes>Open library →</button></div><div id=progressList></div><div id=audioArea><h3>Saved audio</h3><div id=recordPlayer></div><div id=clips></div></div><div class="row keyRow"><div><b>Gemini voice</b><small id=voiceNote></small></div><button id=voiceEdit class=push>Voice & key</button></div><p class=syncInfo>Practice settings sync when changed. Typing progress syncs on section completion and audio positions sync on pause or stop. Unfinished typing stays on this device. Characters include retries and sample practice. Other totals exclude the sample.</p><div class=row><button class=primary id=syncNow>Sync now</button><button class=push id=signout>Sign out</button></div></div>')
 $('mail').textContent=accountUser.email;updateSyncBadge();paintAvatar()
 $('pickPhoto').onclick=()=>$('avatarFile').click()
 $('avatarFile').onchange=e=>changePhoto(e.target.files[0])
 $('removePhoto').onclick=async()=>{
   if(!confirm('Remove your avatar from this account?'))return
   try{checked(await client.storage.from('inktype-avatars').remove([accountUser.id+'/avatar']));setPhoto(null);authMsg('Photo removed.')}catch{authMsg('Could not remove the photo.')}
 }
 const charCount=el('div','charSummary')
 charCount.append(el('b','',formatChars(totalCharacters())),el('span','','Characters typed'))
 $('summaryGrid').before(charCount)
 let stats=metrics()
 for(let [label,value] of [['Completed',stats.completed+' / '+stats.n],['In progress',stats.started],['Recordings','…'],['Accuracy',stats.hits?Math.round(100*(1-stats.errors/stats.hits))+'%':'—']]){
   let tile=el('div'),n=el('b','',value)
   if(label==='Recordings')n.id='audioCount'
   tile.append(n,el('small','',label));$('summaryGrid').append(tile)
 }
 $('openNotes').onclick=()=>{closeRecording();library()}
 let rows=$('progressList')
 if(!docs.length)rows.append(el('small','','Upload a Markdown file or paste notes to begin.'))
 for(let d of docs.slice().sort((a,b)=>(record(b).updated||0)-(record(a).updated||0))){
   let filled=completed(record(d)),row=el('div','noteEntry'),name=el('div','row')
   name.append(el('b','',d.name),el('small','push',filled+' / '+d.total))
   let track=el('div','track'),bar=el('div')
   bar.style.width=100*filled/d.total+'%';track.append(bar)
   row.append(name,track)
   let line=el('div','row')
   line.append(row,btn('Open',()=>{closeRecording();openDoc(d);$('sections').click()},'active'))
   rows.append(line)
 }
 $('voiceNote').textContent=(voiceOptions.device?'Device':voiceOptions.voice)+' · '+(hasKey?'Key saved in Vault':apiKey?'Key in this tab':'No saved key')
 $('voiceEdit').onclick=()=>{closeRecording();voiceSettings(false)}
 $('syncNow').onclick=async()=>{
   authMsg('Syncing…')
   try{await flushCloud();location.reload()}catch{authMsg('Sync pending. Changes are saved locally.')}
 }
 $('signout').onclick=async()=>{
   closeRecording();stopSpeech()
   try{await flushCloud()}catch{}
   sessionStorage.removeItem('ink-gemini:'+scope)
   let {error}=await client.auth.signOut({scope:'local'})
   if(error)authMsg('Sign out failed. Please retry.');else location.reload()
 }
 dialog.addEventListener('close',closeRecording,{once:true})
 listRecordings()
}
async function listRecordings(){
 let box=$('clips')
 let paths=await audioStore('getAllKeys').catch(()=>[])
 let all=new Map(media.filter(m=>m.kind==='inktype-audio').map(m=>[m.path,m]))
 for(let path of paths)if(!all.has(path))all.set(path,{path})
 if(!box.isConnected)return
 box.replaceChildren();let count=0
 for(let item of all.values()){
   let id=item.path.split('/')[0],doc=docs.find(d=>d.id===id)
   if(!doc)continue
   count++
   let info=lookup('clip:'+item.path,null)
   let name=doc.name
   let detail=info?'Section '+info.first+(info.last!==info.first?'–'+info.last:'')+' · '+info.voice:'Recording '+count
   if(item.bytes)detail+=' · '+(item.bytes/1048576).toFixed(1)+' MB'
   let row=el('div','row audioItem'),left=el('div','',name)
   left.append(el('small','',detail))
   let at=lookup('track:'+item.path,0)
   row.append(left,btn(at?'▶ Resume '+timeLabel(at):'▶ Play',()=>playRecording(item.path,name+' · '+detail),'push active'))
   box.append(row)
 }
 $('audioCount').textContent=count
 if(!count)box.append(el('small','',mediaReady?'Gemini recordings will appear here.':'No local audio. Checking your account…'))
}

