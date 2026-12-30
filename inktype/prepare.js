// One plan per selection. Existing WAVs are matched by model, voice and original text.
const prepDialog=el('dialog')
prepDialog.id='prepDialog'
document.body.append(prepDialog)
let prep=null
function planKey(){
 return JSON.stringify([current.id,selected,voiceOptions.model,voiceOptions.voice,voiceOptions.device])
}
function installPreparation(control,reading){
 if(reading)control(isFocus()?'minimize':'maximize',isFocus()?'Exit fullscreen':'Fullscreen',toggleFocus,'focusRead')
 let same=prep&&prep.key===planKey()
 if(prep?.busy){
   control('loader-circle','Audio preparation progress',showPreparation,'batchBtn busy').append(prep.total?'Audio '+prep.count+'/'+prep.total:'Checking audio…')
 }else{
   if(same&&prep.complete&&!speechJob){
     control('list-music','Play all selected sections',playPrepared,'playAll').append('Play all')
   }
   control('headphones','Prepare audio for selected sections',showPreparation,'batchBtn').append(same&&prep.error?'Retry audio':'Prepare audio')
 }
}
function playPrepared(){
 if(!prep||prep.key!==planKey()||!prep.complete)return
 if(prepDialog.open)prepDialog.close()
 if(!dialog.open||!$('readTools'))$('read').click()
 requestStart(true,null,true)
}
function renderPrep(){
 if(!prepDialog.open||!prep)return
 let j=prep
 prepDialog.replaceChildren()
 const top=el('div','row'),close=btn('',()=>prepDialog.close(),'push')
 close.innerHTML='<i data-lucide="x"></i>'
 close.setAttribute('aria-label','Close audio preparation')
 top.append(el('h2','','Prepare audio'),close)
 let desc=el('p','prepNote',j.name+' · '+j.ids.length+' section'+(j.ids.length===1?'':'s')+' · '+j.settings.voice)
 prepDialog.append(top,desc);icons()
 if(j.total){
   let group=el('div','prepSummary')
   for(let [n,label] of [[j.complete?j.ids.length:j.cached,'Sections saved'],[j.missing,'New batches'],[j.count+' / '+j.total,'Batches ready']]){
     let part=el('div')
     part.append(el('b','',String(n)),el('small','',label))
     group.append(part)
   }
   let progress=el('progress')
   progress.max=j.total;progress.value=j.count
   prepDialog.append(group,progress)
 }
 let state=el('p',j.error?'prepError':'prepStatus',j.error||j.status)
 state.setAttribute('role','status');prepDialog.append(state)
 let actions=el('div','row prepActions')
 if(j.busy){
   if(j.running){
     const cancel=btn(j.cancel?'Stopping…':'Stop after batch',()=>{j.cancel=true;renderPrep()})
     cancel.disabled=j.cancel
     actions.append(cancel,btn('Continue practicing',()=>prepDialog.close(),'push primary'))
   }
 }else if(j.needsVoice){
   actions.append(btn('Voice settings',()=>{prepDialog.close();voiceSettings(false)},'push primary'))
 }else if(j.key!==planKey()||j.error||j.cancel){
   actions.append(btn('Check selection again',showPreparation,'push primary'))
 }else if(j.complete){
   actions.append(btn('Done',()=>prepDialog.close()),btn('Play all',playPrepared,'push primary'))
 }else{
   let note=j.missing?'Only missing audio will be generated. Gemini charges may apply. ':'Saved audio will be reused. '
   prepDialog.append(el('p','prepNote',note+(scope?'Recordings sync to your Supabase account.':'Guest recordings stay on this device. Sign in for cloud sync.')))
   actions.append(btn('Cancel',()=>prepDialog.close()),btn(j.missing?(scope?'Generate in background':'Generate all'):'Load saved audio',()=>prepareSelection(j),'push primary'))
 }
 prepDialog.append(actions)
}
prepDialog.onclose=focusType
async function showPreparation(){
 pause()
 if(scope&&activeRun(current.id)){openJobs();return}
 if(!prepDialog.open)prepDialog.showModal()
 if(prep?.busy){renderPrep();return}
 let j=prep={key:planKey(),name:current.name,doc:current.id,sections:parts,ids:[...selected],settings:{...voiceOptions},preparing:true,controller:new AbortController(),busy:true,status:'Checking saved recordings…',count:0}
 renderPrep();renderPlayer()
 try{
   if(j.settings.device){j.needsVoice=true;throw Error('Choose a Gemini voice to save audio. Device speech is live only.')}
   if(scope){
     if(!canPush)await recoverCloud()
     if(!canPush||!navigator.onLine)throw Error('Reconnect to check your Supabase recordings before generating audio.')
     if(privateLoad&&!mediaReady)await privateLoad
     let [files,clips]=await Promise.all([
       client.rpc('inktype_media'),
       client.from('inktype_progress').select('doc_id,state').eq('owner_id',accountUser.id).like('doc_id','clip:'+j.doc+'/%')
     ])
     media=checked(files);mediaReady=true
     for(let r of checked(clips))readClipInfo(r)
   }
   let batches=await reuseRecordings(j,makeQueue(j.ids,j.sections,false))
   j.queue=[...new Map(batches.map(b=>[b.path,b])).values()]
   if(!j.queue.length)throw Error('There is no text to read in this selection.')
   j.total=j.queue.length
   j.missing=j.queue.filter(b=>!b.original).length
   let missingIds=new Set(batches.filter(b=>!b.original).flatMap(b=>b.ids))
   j.cached=j.ids.filter(id=>!missingIds.has(id)).length
   j.status=j.missing?(scope?'Supabase will generate missing batches in the background. Wait for queue confirmation before closing the tab.':'Saved sections will be skipped. Keep this tab open during guest generation.'):'All selected sections have recordings. No Gemini calls needed.'
   if(j.missing&&scope&&!hasKey){
     j.needsVoice=true;throw Error('Save a Gemini key to your account in Voice settings to generate audio after closing this tab.')
   }
   if(j.missing&&!apiKey&&!hasKey){
     j.needsVoice=true;throw Error('Add a Gemini API key in Voice settings, then return to Prepare audio.')
   }
 }catch(e){j.error=e.message||'Unable to check saved audio. Try again.'}
 finally{j.busy=false;renderPrep();renderPlayer()}
}
async function prepareSelection(j){
 if(j.busy||j.key!==planKey())return
 if(scope&&j.missing)return queueOnServer(j)
 j.busy=j.running=true
 let made=0
 try{
   for(let batch of j.queue){
     if(j.cancel||j.key!==planKey()){j.cancel=true;break}
     j.status=(batch.original?'Loading saved audio':'Generating audio')+' · batch '+(j.count+1)+' of '+j.total
     renderPrep();renderPlayer()
     let blob=await loadRecording(batch,j)
     if(!blob?.size)throw Error('The recording is empty. Check your connection and retry.')
     if(!batch.original)made++
     rememberBatch(batch.path,batch.original||batch,j)
     if(scope&&!media.some(m=>m.path===batch.path)&&!lookup('upload',[]).includes(batch.path)){
       queueAudio(batch.path,blob)
     }
     if(scope&&lookup('upload',[]).includes(batch.path)){
       j.status='Saving batch '+(j.count+1)+' to Supabase…';renderPrep()
       await flushCloud()
       if(lookup('upload',[]).includes(batch.path))throw Error('Upload pending. Reconnect and retry to finish syncing.')
     }
     if(j.storageFull)throw Error('This device has insufficient storage. Free space before preparing the remaining audio.')
     j.count++
   }
   j.complete=j.count===j.total
   j.status=j.complete?('Ready to play · '+made+' new, '+(j.total-made)+' reused. '+(scope?'Saved to Supabase.':'Saved on this device.')):'Stopped. Completed batches are saved and will be skipped next time.'
 }catch(e){
   j.error=(e.message==='key'?'Add a Gemini key in Voice settings.':e.message||'Audio preparation interrupted.')+' Completed recordings will be reused.'
 }finally{
   j.running=j.busy=false;renderPrep();renderPlayer()
 }
}
// Retain the section boundaries of combined recordings for other devices.
function readClipInfo(r){
 const c=r.state
 if(!r.doc_id.startsWith('clip:')||!Array.isArray(c?.segments)||!c.segments.length||!c.segments.every(p=>Array.isArray(p)&&p.length===2&&p.every(Number.isSafeInteger)))return
 save(r.doc_id,c)
}
async function saveClipInfo(uid,path){
 let meta=lookup('clip:'+path,null)
 if(meta?.segments?.length>1)checked(await client.from('inktype_progress').upsert([{owner_id:uid,doc_id:'clip:'+path,state:meta,updated:Date.now()}]))
}
function warmNext(j){
 let next=j.queue[j.i+1]
 if(!next||j.settings.device||!next.original)return
 // Preload one saved clip at a time. Never generate on speculation.
 j.warm={batch:next,promise:(async()=>{
   const blob=await loadRecording(next,{...j,cacheOnly:true})
   if(j!==speechJob)return
   let buffer=await audioCtx.decodeAudioData(await blob.arrayBuffer())
   if(j!==speechJob)return
   next.timing=positionBatch(next,buffer)
   return buffer
 })().catch(()=>null)}
}
