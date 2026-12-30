// Only explicit playback boundaries enter the Supabase outbox. Frame ticks stay local.
function bookmarkKey(doc,path){
 return 'audio:'+doc+(path?':'+path.split('/')[1]:'')
}
function savedPoint(doc){
 return lookup(bookmarkKey(doc),null)
}
function queuePoint(doc,data,track=false){
 if(!scope||!accountUser||lookup('removed',[]).includes(doc))return
 if(doc!=='example'&&!docs.some(d=>d.id===doc&&!d.temporary))return
 let key=bookmarkKey(doc,track?data.path:null),old=lookup(key,null)
 let time=Math.max(Date.now(),(old?.time||0)+1)
 let state={...data,doc,time,track}
 save(key,state)
 const queue=lookup('audioQueue',{})
 queue[key]=state;save('audioQueue',queue)
 cloudChanged(true)
}
function syncSpeechPlace(j,finished=false){
 if(!scope||!j||j.settings.device)return
 if(finished){
   let old=savedPoint(j.doc)
   if(old&&!old.finished&&j.queue.some(b=>b.ids.includes(old.id)))queuePoint(j.doc,{finished:true,id:old.id,voice:old.voice,model:old.model})
   return
 }
 if(!j.started||j.loading||j.syncedPause)return
 checkpoint()
 let mark=lookup(sessionName(j.doc,j.settings),null),batch=j.queue[j.i]
 if(!mark||mark.path!==batch.path)return
 let segments=(batch.original||batch).units.map(u=>[u.id,u.seq])
 queuePoint(j.doc,{...mark,segments,model:j.settings.model,voice:j.settings.voice})
 if(j.paused)j.syncedPause=true
}
function receivePoint(row){
 let state=row.state,doc=state?.doc,key=row.doc_id
 if(!doc||doc!=='example'&&!docs.some(d=>d.id===doc))return false
 if(!Number.isSafeInteger(state.time)||state.time!==row.updated)return false
 if(!state.finished&&(typeof state.path!=='string'||!state.path.startsWith(doc+'/')||!(/^[a-f0-9]{64}\.wav$/).test(state.path.slice(doc.length+1))||!Number.isFinite(state.at)||state.at<0))return false
 if(!state.track&&!state.finished&&(!Array.isArray(state.segments)||!state.segments.length||!state.segments.every(p=>Array.isArray(p)&&p.length===2&&p.every(Number.isSafeInteger))))return false
 if(key!==bookmarkKey(doc,state.track?state.path:null))return false
 let old=lookup(key,null)
 if(old?.time>=state.time)return false
 let queue=lookup('audioQueue',{})
 if(queue[key]){delete queue[key];save('audioQueue',queue)}
 save(key,state)
 if(state.track){
   if(!profilePlayer||profilePlayer.dataset.path!==state.path)save('track:'+state.path,state.at)
   return true
 }
 let name=sessionName(doc,state)
 if(state.finished){
   for(let k of [name,name+':'+state.id]){
     if((lookup(k,null)?.time||0)<=state.time)localStorage.removeItem('inktype:'+scope+k)
   }
 }else{
   let segments=state.segments
   save('clip:'+state.path,{first:segments[0][0]+1,last:segments.at(-1)[0]+1,voice:state.voice,segments})
   for(let k of [name,name+':'+state.id])if((lookup(k,null)?.time||0)<state.time)save(k,state)
 }
 return true
}
async function sendPoints(uid){
 const queue=lookup('audioQueue',{})
 let rows=Object.entries(queue).map(([doc_id,state])=>({doc_id,state,updated:state.time,owner_id:uid}))
 if(!rows.length)return
 checked(await client.from('inktype_progress').upsert(rows))
 let rest=lookup('audioQueue',{})
 for(let r of rows)if(rest[r.doc_id]?.time===r.updated)delete rest[r.doc_id]
 save('audioQueue',rest)
}
function dropPoints(doc){
 let queue=lookup('audioQueue',{})
 for(let key of Object.keys(queue))if(queue[key].doc===doc)delete queue[key]
 save('audioQueue',queue)
 for(let key of Object.keys(localStorage)){
   let prefix='inktype:'+scope
   if([bookmarkKey(doc),'listen:'+doc+':','track:'+doc+'/','clip:'+doc+'/'].some(k=>key.startsWith(prefix+k)))localStorage.removeItem(key)
 }
}
function resumePoint(reading,mark){
 if(!parts[mark.id])return
 if(!selected.includes(mark.id)){
   pause()
   let prev=selected[index]
   selected=[...selected,mark.id].sort((a,b)=>a-b)
   index=selected.indexOf(prev)
   if(reading){
     $('read').click()
     $('count').textContent='Sections '+(index+1)+'/'+selected.length
     $('prev').disabled=!index;$('next').disabled=index===selected.length-1
     persist()
   }
 }
 if(!reading&&selected[index]!==mark.id)go(selected.indexOf(mark.id))
 requestStart(reading,mark,true)
}
let fetchingPoints=false
async function refreshPoints(){
 if(!ready||!scope||!canPush||document.hidden||fetchingPoints||!navigator.onLine)return
 fetchingPoints=true
 try{
   let rows=checked(await client.from('inktype_progress').select('doc_id,state,updated').eq('owner_id',accountUser.id).like('doc_id','audio:%'))
   let changed=false
   for(let r of rows)if(receivePoint(r))changed=true
   if(changed){
     if(!speechJob||speechJob.paused)renderPlayer()
     if($('clips')&&dialog.open)listRecordings()
   }
 }catch{/* The next foreground or account sync retries the read. */}
 finally{fetchingPoints=false}
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshPoints()})
window.addEventListener('focus',refreshPoints)
window.addEventListener('online',refreshPoints)
function updatePlaceBadge(){
 const label=$('placeBadge')
 if(!label||!current)return
 let waiting=lookup('audioQueue',{})[bookmarkKey(current.id)]
 label.textContent=waiting?'Position sync pending':'✓ Position synced'
 label.classList.toggle('waiting',!!waiting)
}
