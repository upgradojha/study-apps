
// Frequent playback checkpoints stay on this device.
const liveClips=new Map(),inFlight=new Map()
let clickToRead=true,offer=null,wordPlan=null,latestBuffer=null
function sessionName(doc,settings){
 return 'listen:'+doc+':'+(settings.device?'device':settings.model+':'+settings.voice)
}
function positionFor(reading){
 if(!current||!voiceOptions)return null
 let key=sessionName(current.id,voiceOptions)
 let mark=lookup(key,null)
 let remote=scope&&savedPoint(current.id)
 if(remote&&!remote.finished&&parts[remote.id]&&remote.time>=(mark?.time||0))return remote
 if(reading)return mark&&selected.includes(mark.id)?mark:null
 let id=selected[index]
 return mark?.id===id?mark:lookup(key+':'+id,null)
}
function keepPosition(j,force=false){
 if(!j||j.loading||!j.starts||!j.queue[j.i]||!j.started)return
 if(!force&&Date.now()-j.lastSaved<1200)return
 let batch=j.queue[j.i],token=batch.tokens[j.lastWord]
 if(!token)return
 let mark={id:token.section,seq:token.seq,word:token.ordinal,at:Math.min(j.played,j.stopAt||Infinity),path:batch.path,time:Date.now()}
 if(!j.settings.device&&!mark.path)return
 let key=sessionName(j.doc,j.settings)
 save(key,mark);save(key+':'+mark.id,mark)
 j.lastSaved=mark.time
}
function clearPosition(j,id){
 let key=sessionName(j.doc,j.settings)
 if(lookup(key,null)?.id===id)localStorage.removeItem('inktype:'+scope+key)
 localStorage.removeItem('inktype:'+scope+key+':'+id)
}
function timeLabel(sec){
 sec=Math.max(0,Math.floor(sec||0))
 return Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0')
}
function checkpoint(){
 let j=speechJob
 if(j&&!j.syncedPause){
   updateClock(j)
   if(j.started&&!j.settings.device)while(j.lastWord+1<j.starts.length&&j.played>=j.starts[j.lastWord+1])j.lastWord++
   keepPosition(j,true)
 }
}
window.addEventListener('pagehide',checkpoint)
document.addEventListener('visibilitychange',()=>{if(document.hidden)checkpoint()})
function sectionUnits(id,sections,device){
 return batches(transcript(sections[id]),device?210:900).map((text,seq)=>({id,seq,text}))
}
function combineUnits(units){
 return {text:units.map(u=>u.text).join('\n\n'),ids:[...new Set(units.map(u=>u.id))],units}
}
function makeQueue(ids,sections,device){
 let out=[],group=[],size=0
 for(let id of ids)for(let unit of sectionUnits(id,sections,device)){
   if(size+unit.text.length>(device?210:900)&&group.length){out.push(combineUnits(group));group=[];size=0}
   group.push(unit);size+=unit.text.length+2
 }
 if(group.length)out.push(combineUnits(group))
 return out
}
function tokeniseBatch(b){
 let at=0
 b.tokens=b.units.flatMap(u=>{
   let tokens=spokenWords(u.text).map((t,ordinal)=>({...t,at:t.at+at,end:t.end+at,section:u.id,seq:u.seq,ordinal}))
   at+=u.text.length+2
   return tokens
 })
}
function unitId(u){return u.id+':'+u.seq}
async function clipPath(doc,settings,text){
 let raw=new TextEncoder().encode(JSON.stringify([settings.model,settings.voice,text]))
 let hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',raw)),b=>b.toString(16).padStart(2,'0')).join('')
 return doc+'/'+hash+'.wav'
}
function cacheBlob(path,blob){
 liveClips.delete(path);liveClips.set(path,blob)
 if(liveClips.size>3)liveClips.delete(liveClips.keys().next().value)
}
// Match whole, single-section and combined recordings without changing the TTS input.
// Each slice points to a time range in its original WAV, even across different selections.
async function reuseRecordings(j,requested){
 let sections=j.sections,doc=j.doc
 let keys=await audioStore('getAllKeys').catch(()=>[])
 if(accountUser&&privateLoad&&!mediaReady&&!keys.includes(j.mark?.path))await privateLoad
 if(!j.preparing&&j!==speechJob)return []
 let available=new Set([...keys,...liveClips.keys(),...media.map(m=>m.path),...inFlight.keys()].filter(k=>k.startsWith(doc+'/')))
 let candidates=new Map(),units=new Map(),priorities=new Map()
 function add(batch,weight){
   let k=batch.units.map(unitId).join(';')
   if(!candidates.has(k)||candidates.get(k).weight<weight)candidates.set(k,{batch,weight})
 }
 function allFor(id){
   if(!units.has(id))units.set(id,sectionUnits(id,sections,false))
   return units.get(id)
 }
 for(let b of requested){
   add(b,5)
   for(let u of b.units)add(combineUnits([u]),2)
 }
 if(available.size||j.mark?.path){
   for(let b of makeQueue(sections.map((_,i)=>i),sections,false))add(b,1)
   for(let path of new Set([...available,j.mark?.path].filter(Boolean))){
     let meta=j.mark?.path===path&&j.mark.segments?j.mark:lookup('clip:'+path,null)
     if(meta?.segments){
       let arr=meta.segments.map(([id,seq])=>sections[id]?allFor(id)[seq]:null)
       if(arr.length&&arr.every(Boolean))add(combineUnits(arr),3)
     }else if(meta?.first>0&&meta.last<=sections.length&&meta.last>meta.first){
       // Legacy recordings stored section bounds only. Verify candidates by the original audio hash.
       const left=allFor(meta.first-1).at(-1),right=allFor(meta.last-1)[0]
       const middle=[]
       for(let id=meta.first;id<meta.last-1;id++)middle.push(...allFor(id))
       if(left&&right){
         add(combineUnits([left,...middle,right]),3)
         if(middle.length)add(combineUnits([left,right]),3)
       }
     }
   }
 }
 await Promise.all([...candidates.values()].map(async ({batch,weight})=>{
   let path=await clipPath(doc,j.settings,batch.text)
   if(!available.has(path)&&path!==j.mark?.path)return
   if(path===j.mark?.path)weight=10
   batch.units.forEach((u,part)=>{
     let key=unitId(u)
     if((priorities.get(key)?.weight||0)<weight)priorities.set(key,{batch,part,path,weight})
   })
 }))
 let result=[]
 for(let b of requested){
   let unsaved=[]
   function finish(){if(unsaved.length){result.push(combineUnits(unsaved));unsaved=[]}}
   for(let u of b.units){
     let hit=priorities.get(unitId(u))
     if(!hit){unsaved.push(u);continue}
     finish()
     let prev=result.at(-1)
     if(prev?.path===hit.path&&prev.to===hit.part){
       Object.assign(prev,combineUnits([...prev.units,u]));prev.to++
     }else result.push({...combineUnits([u]),original:hit.batch,path:hit.path,from:hit.part,to:hit.part+1})
   }
   finish()
 }
 await Promise.all(result.map(async b=>{if(!b.path)b.path=await clipPath(doc,j.settings,b.text)}))
 if(j.mark?.path){
   const target=result.find(b=>b.units.some(u=>u.id===j.mark.id&&u.seq===j.mark.seq))
   if(target?.path!==j.mark.path)throw Error('The saved recording could not be matched. Reopen your notes and try again.')
 }
 return result
}
function offerGeneration(j,b){
 offer={reading:j.reading,mark:{id:b.units[0].id,seq:b.units[0].seq,word:0,...j.mark}}
 clearSpeech()
 playerMessage='This part has no saved audio.'
 renderPlayer()
}
async function loadRecording(batch,j){
 const path=batch.path
 if(liveClips.has(path))return liveClips.get(path)
 if(inFlight.has(path))return inFlight.get(path)
 let work=(async()=>{
   let cached=await audioStore('get',path).catch(()=>null)
   if(cached){cacheBlob(path,cached);return cached}
   let listed=media.some(m=>m.path===path)
   let downloaded=accountUser&&(listed||!mediaReady||batch.original)?await cloudAudio(path):null
   if(!downloaded&&(listed||batch.original||j.mark?.path===path)){
     throw Error('Saved audio is unavailable. Reconnect and try again.')
   }
   if(!downloaded&&scope&&activeRun(j.doc))throw Error('Audio is being prepared. Check Audio jobs for progress.')
   if(!downloaded&&j.cacheOnly)throw Error('uncached')
   if(!downloaded&&!apiKey&&!hasKey&&accountUser&&privateLoad)await privateLoad
   if(!downloaded&&!apiKey&&!hasKey)throw Error('key')
   if(j.controller.signal.aborted)throw Error('Stopped')
   let blob=downloaded
   if(!blob){
     j.generating=true
     try{blob=await generateSpeech(batch.text,j.settings,j.controller.signal)}
     finally{j.generating=false}
     rememberBatch(path,batch,j)
   }
   cacheBlob(path,blob)
   try{await audioStore('put',path,blob)}catch{j.storageFull=true;playerMessage='Storage full. Audio is available until you close this tab.'}
   if(!downloaded)queueAudio(path,blob)
   return blob
 })()
 inFlight.set(path,work)
 try{return await work}finally{inFlight.delete(path)}
}
async function decodedRecording(batch,j){
 if(j.warm?.batch===batch){
   const warm=await j.warm.promise
   j.warm=null
   if(warm){latestBuffer={path:batch.path,buffer:warm};return warm}
 }
 if(latestBuffer?.path===batch.path)return latestBuffer.buffer
 let blob=await loadRecording(batch,j)
 if(j!==speechJob)return
 let buffer=await audioCtx.decodeAudioData(await blob.arrayBuffer())
 if(j!==speechJob)return
 latestBuffer={path:batch.path,buffer}
 rememberBatch(batch.path,batch.original||batch,j)
 return buffer
}
function positionBatch(batch,buffer){
 let source=batch.original||batch
 if(!source.tokens)tokeniseBatch(source)
 let starts=wordStarts(source,buffer)
 let from=0
 if(batch.original)for(let u of source.units.slice(0,batch.from))from+=spokenWords(u.text).length
 return {starts:starts.slice(from,from+batch.tokens.length),first:from?(starts[from]||0):0,end:starts[from+batch.tokens.length]??buffer.duration}
}
function requestStart(reading,mark=null,cacheOnly=false){
 if(!ready)return
 let previous=speechJob
 if(previous&&previous.reading===reading&&mark){
   let b=previous.queue[previous.i]
   if(b?.tokens?.length&&b.tokens.some(t=>t.section===mark.id&&t.seq===mark.seq)){
     if(previous.loading){
       previous.mark=mark;previous.cacheOnly=cacheOnly
       return
     }
     if(!previous.settings.device&&previous.node?.buffer){
       previous.cacheOnly=cacheOnly
       reposition(previous,mark)
       return
     }
   }
 }
 playSpeech(reading,null,0,mark,cacheOnly)
}
function targetIndex(b,mark){
 if(!mark)return 0
 let idx=b.tokens.findIndex(t=>t.section===mark.id&&t.seq===mark.seq&&t.ordinal>=mark.word)
 return Math.max(0,idx)
}
function reposition(j,mark){
 let buffer=j.node.buffer
 j.node.onended=null;j.node.stop()
 cancelAnimationFrame(j.raf);j.paused=false;j.syncedPause=false;j.mark=mark
 audioCtx.resume().catch(()=>{})
 startBuffer(j,buffer);renderPlayer()
}
function startBuffer(j,buffer){
 const batch=j.queue[j.i],pos=batch.timing||positionBatch(batch,buffer)
 let word=targetIndex(batch,j.mark)
 let offset=j.mark?.path===batch.path&&Number.isFinite(j.mark.at)?j.mark.at:(j.mark?pos.starts[word]:pos.first)
 offset=Math.max(pos.first,Math.min(offset||0,Math.max(pos.first,pos.end-.01)))
 j.stopAt=pos.end;j.node=audioCtx.createBufferSource()
 j.node.buffer=buffer;j.node.playbackRate.value=voiceOptions.rate;j.node.connect(audioCtx.destination)
 j.node.onended=()=>advanceBatch(j)
 j.mark=null;j.loading=false;j.started=true;j.syncedPause=false
 beginFollow(j,buffer,pos.starts,offset,word)
 j.node.start(0,offset,Math.max(.01,pos.end-offset))
 if(!j.warm)warmNext(j)
 keepPosition(j,true)
 if(j.paused&&scope){syncSpeechPlace(j);j.pauseTime=savedPoint(j.doc)?.time}
}
function advanceBatch(j){
 if(speechJob!==j)return
 let batch=j.queue[j.i],next=j.queue[j.i+1]
 for(let id of batch.ids)if(!next?.ids.includes(id))clearPosition(j,id)
 j.started=false;j.i++;j.node=null;j.utter=null;j.clock=null
 runBatch(j)
}
function playableToken(e){
 let reading=!!(dialog.open&&$('readTools'))
 let id=reading?Number(e.target.closest('section[data-section]')?.dataset.section):selected[index]
 if(!Number.isInteger(id)||!parts[id])return null
 let root=reading?e.target.closest('section[data-section]'):words.firstElementChild
 if(wordPlan?.root!==root||wordPlan?.id!==id||wordPlan?.device!==voiceOptions.device){
   let plan={queue:makeQueue([id],parts,voiceOptions.device)}
   planWords(plan)
   wordPlan={root,id,device:voiceOptions.device,items:plan.queue.flatMap(b=>b.tokens.filter(t=>t.target))}
 }
 let math=e.target.closest('.math')
 if(math)return wordPlan.items.find(t=>t.target.math===math)
 let caret=document.caretPositionFromPoint?.(e.clientX,e.clientY)
 let range=!caret&&document.caretRangeFromPoint?.(e.clientX,e.clientY)
 let node=caret?.offsetNode||range?.startContainer
 if(!node||node.nodeType!==3)return
 let offset=caret?.offset??range.startOffset
 for(let t of wordPlan.items){
   let {a,b,math}=t.target
   if(math)continue
   if(a.node===b.node){
     if(node!==a.node||offset<a.offset||offset>b.offset+1)continue
   }else{
     if(a.node!==node&&!(a.node.compareDocumentPosition(node)&4))continue
     if(b.node!==node&&!(b.node.compareDocumentPosition(node)&2))continue
   }
   let r=document.createRange();r.setStart(a.node,a.offset);r.setEnd(b.node,b.offset+1)
   let rect=r.getBoundingClientRect()
   if(e.clientX>=rect.left-1&&e.clientX<=rect.right+1&&e.clientY>=rect.top-1&&e.clientY<=rect.bottom+1)return t
 }
}
function jumpToWord(e){
 if(e.target.closest('.codeLanguage'))return
 if(!ready||!clickToRead||e.detail>1||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||!window.getSelection().isCollapsed)return
 if(!e.target.closest('#words,#title,article section[data-section]'))return
 let t=playableToken(e)
 if(!t)return
 let reading=!!(dialog.open&&$('readTools'))
 requestStart(reading,{id:t.section,seq:t.seq,word:t.ordinal},true)
}
document.addEventListener('click',jumpToWord,true)

