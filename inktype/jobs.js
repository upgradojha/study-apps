// Durable jobs live in Supabase. The browser submits one plan and polls only while active.
const jobsDialog=el('dialog')
jobsDialog.id='jobsDialog';document.body.append(jobsDialog)
let audioJobs=[],jobTimer,jobRead=0,jobsMessage='',jobActionBusy=false
function jobNote(r){return r.doc==='example'?sampleDoc:docs.find(d=>d.id===r.doc)}
function activeRun(doc){return audioJobs.find(r=>r.doc===doc&&r.active)}
function installJobs(control){
 if(!scope)return
 let running=audioJobs.find(r=>r.active),unfinished=audioJobs.filter(r=>r.failed||r.paused).length
 const text=running?'Audio '+running.ready+'/'+running.total:unfinished?'Audio jobs · '+unfinished:'Audio jobs'
 control(running?'loader-circle':'list-music','Audio jobs',openJobs,'jobsButton'+(running?' busy':'')+(unfinished?' attention':'')).append(text)
}
function openJobs(){
 pause()
 if(prepDialog.open)prepDialog.close()
 if(!jobsDialog.open)jobsDialog.showModal()
 renderJobs();refreshJobs()
}
jobsDialog.onclose=focusType
function renderJobs(){
 if(!jobsDialog.open)return
 let header=el('div','row'),close=btn('',()=>jobsDialog.close(),'push')
 close.innerHTML='<i data-lucide="x"></i>'
 close.setAttribute('aria-label','Close audio jobs')
 header.append(el('h2','','Audio jobs'),close)
 jobsDialog.replaceChildren(header);icons()
 let message=el('p',jobsMessage?'prepError':'prepNote',jobsMessage||(audioJobs.some(r=>r.active)?'You can close this tab. Supabase will keep preparing queued batches.':audioJobs.length?'Retry checks storage first and skips saved recordings.':'Use Prepare audio to queue selected sections with your saved Gemini key.'))
 message.setAttribute('role','status');jobsDialog.append(message)
 for(let r of audioJobs){
   let row=el('div','jobRow'),top=el('div','row'),note=jobNote(r)
   top.append(el('strong','',note?.name||'Synced note'),el('span','push',r.ready+' / '+r.total+' ready'))
   let progress=el('progress');progress.max=r.total;progress.value=r.ready
   let desc=r.voice+' · '+r.selection.length+' section'+(r.selection.length===1?'':'s')+' · '+(r.working?'Generating batch '+r.working:r.active?'Queued':r.ready===r.total?'Saved to Supabase':r.paused?'Paused':'Needs attention')
   row.append(top,el('small','',desc),progress)
   if(r.failed)row.append(el('div','prepError','Failed batches '+r.failures.slice(0,12).join(', ')+(r.failed>12?'…':'')+' · '+r.message))
   if(r.paused)row.append(el('small','',r.paused+' waiting to resume'))
   let actions=el('div','row')
   function action(label,handler,cls=''){
     let button=btn(label,handler,cls);button.disabled=jobActionBusy;actions.append(button)
   }
   if(r.active)action('Pause queue',()=>changeJob(r,'pause'))
   else{
     action('Dismiss',()=>{
       if(r.ready===r.total||confirm('Remove this job and its unfinished tasks? Saved recordings will remain.'))changeJob(r,'dismiss')
     })
     if(r.failed||r.paused)action(r.failed?(r.paused?'Retry & resume':'Retry failed'):'Resume queue',()=>changeJob(r,'retry'),'push primary')
     else if(note)action('Play all',()=>playJob(r),'push primary')
   }
   row.append(actions);jobsDialog.append(row)
 }
 let bottom=el('div','row')
 bottom.append(btn('Refresh',()=>{jobsMessage='';refreshJobs()}),btn('Voice settings',()=>{jobsDialog.close();voiceSettings(false)},'push'))
 jobsDialog.append(bottom)
}
async function refreshJobMedia(doc){
 let [files,clips]=await Promise.all([client.rpc('inktype_media'),client.from('inktype_progress').select('doc_id,state').eq('owner_id',accountUser.id).like('doc_id','clip:'+doc+'/%')])
 media=checked(files);mediaReady=true
 for(let c of checked(clips))readClipInfo(c)
}
async function refreshJobs(){
 if(!scope||!accountUser)return
 const serial=++jobRead
 clearTimeout(jobTimer)
 try{
   let rows=checked(await client.rpc('inktype_audio_jobs'))||[]
   if(serial!==jobRead)return
   let prev=audioJobs
   audioJobs=rows
   if(jobsMessage==='Progress unavailable. Reconnect to refresh.')jobsMessage=''
   if(ready&&JSON.stringify(prev)!==JSON.stringify(rows))renderPlayer()
   renderJobs()
   for(let r of rows)if(!r.active&&prev.some(p=>p.id===r.id&&p.active))refreshJobMedia(r.doc).catch(()=>{})
 }catch{
   if(serial===jobRead){jobsMessage='Progress unavailable. Reconnect to refresh.';renderJobs()}
 }finally{
   if(serial===jobRead&&!document.hidden&&(audioJobs.some(r=>r.active)||jobsMessage==='Progress unavailable. Reconnect to refresh.'))jobTimer=setTimeout(refreshJobs,jobsMessage?15000:6000)
 }
}
async function changeJob(r,action){
 jobActionBusy=true;jobsMessage='';renderJobs()
 try{
   checked(await client.rpc('inktype_audio_action',{job:r.id,action}))
   await refreshJobs()
 }catch(e){jobsMessage=e.message||'Could not update the job. Refresh and retry.'}
 finally{jobActionBusy=false;renderJobs()}
}
async function playJob(r){
 let note=jobNote(r)
 if(!note)return
 try{
   audioCtx??=new AudioContext()
   audioCtx.resume().catch(()=>{})
   jobActionBusy=true;renderJobs()
   await refreshJobMedia(r.doc)
   jobsDialog.close();closeRecording()
   if(dialog.open)await new Promise(resolve=>{
     dialog.addEventListener('close',resolve,{once:true});dialog.close()
   })
   openDoc(note)
   const ids=r.selection.filter(i=>Number.isInteger(i)&&parts[i])
   if(!ids.length)return
   const before=selected[index];selected=ids
   go(Math.max(0,ids.indexOf(before)))
   $('read').click()
   playSpeech(true,null,0,null,true,{...voiceOptions,model:r.model,voice:r.voice,device:false})
 }catch{jobsMessage='Could not load saved audio. Reconnect and try again.'}
 finally{jobActionBusy=false;renderJobs()}
}
async function queueOnServer(j){
 if(j.busy)return
 j.busy=true;j.status='Saving the batch plan. Keep the tab open until the queue is confirmed.'
 renderPrep();renderPlayer()
 try{
   if(!scope||!canPush)throw Error('Reconnect before starting background generation.')
   for(let batch of j.queue){
     if(!batch.original||media.some(m=>m.path===batch.path))continue
     let clip=await loadRecording(batch,{...j,cacheOnly:true})
     if(!clip)throw Error('Saved audio is unavailable. Reconnect and try again.')
     rememberBatch(batch.path,batch.original,j)
     queueAudio(batch.path,clip)
   }
   await flushCloud()
   const items=j.queue.map(b=>{
     let src=b.original||b
     return {path:b.path,text:src.text,segments:src.units.map(u=>[u.id,u.seq])}
   })
   const id=checked(await client.rpc('inktype_audio_start',{doc:j.doc,model:j.settings.model,voice:j.settings.voice,selection:j.ids,items}))
   if(!id)throw Error('Queue confirmation unavailable. Check Audio jobs before retrying.')
   jobsMessage=''
   await refreshJobs()
   j.status='Queued on Supabase. You can close the tab.'
   if(prepDialog.open)openJobs()
 }catch(e){
   j.error=(e.message||'Submission interrupted.')+' Check Audio jobs before retrying.'
   refreshJobs()
 }finally{j.busy=false;renderPrep();renderPlayer()}
}
window.addEventListener('online',refreshJobs)
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshJobs();else clearTimeout(jobTimer)})
