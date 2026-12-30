
// Match narration to rendered words without altering typing spans or KaTeX layout.
const wordRE=/[\p{L}\p{M}\p{N}]+/gu
function spokenWords(s){
 return Array.from(s.matchAll(wordRE),m=>({word:m[0].toLowerCase(),at:m.index,end:m.index+m[0].length}))
}
function visualWords(roots){
 let result=[],buffer='',refs=[]
 function flush(){
   for(let w of spokenWords(buffer)){
     let a=refs[w.at],b=refs[w.end-1]
     result.push({word:w.word,a,b})
   }
   buffer='';refs=[]
 }
 function visit(n){
   if(n.nodeType===3){
     buffer+=n.data
     for(let i=0;i<n.length;i++)refs.push({node:n,offset:i})
     return
   }
   if(n.nodeType!==1||n.matches('.trail,.codeLanguage'))return
   if(n.classList.contains('math')){
     flush()
     for(let w of spokenWords(speakMath(n.dataset.plain)))result.push({word:w.word,math:n})
     return
   }
   let block=n.matches('p,li,td,th,h1,h2,h3,h4,h5,h6,pre,br,blockquote')
   if(block)flush()
   for(let child of n.childNodes)visit(child)
   if(block)flush()
 }
 for(let root of roots){visit(root);flush()}
 return result
}
function mapNarration(job){
 let reading=dialog.open&&$('readTools')
 let cursor=new Map(),targets=new Map()
 for(let batch of job.queue){
   let list=[]
   for(let id of batch.ids){
     if(!targets.has(id)){
       let roots=reading?[document.querySelector('article section[data-section="'+id+'"]')]:id===selected[index]?[$('title'),words]:[]
       targets.set(id,visualWords(roots.filter(Boolean)))
     }
     let arr=targets.get(id),from=cursor.get(id)||0
     for(let pos=from;pos<Math.min(arr.length,from+batch.tokens.length+36);pos++)list.push({node:arr[pos],id,pos})
   }
   let ptr=0
   for(let t of batch.tokens){
     t.target=null
     for(let j=ptr;j<Math.min(list.length,ptr+12);j++){
       if(list[j].node.word!==t.word)continue
       let match=list[j]
       t.target=match.node;cursor.set(match.id,match.pos+1);ptr=j+1
       break
     }
   }
 }
}
function clearMark(){
 if(window.CSS?.highlights)CSS.highlights.delete('spoken')
 document.querySelectorAll('.spokenMath,.spokenFallback').forEach(x=>x.classList.remove('spokenMath','spokenFallback'))
}
function paintWord(job,i){
 let token=job.queue[job.i]?.tokens[i]
 if(!token||job.marked===token)return
 job.marked=token
 let t=token.target
 if(!t)return
 clearMark()
 let rect
 if(t.math){
   t.math.classList.add('spokenMath');rect=t.math.getBoundingClientRect()
 }else{
   let range=document.createRange()
   range.setStart(t.a.node,t.a.offset);range.setEnd(t.b.node,t.b.offset+1)
   if(window.CSS?.highlights&&window.Highlight)CSS.highlights.set('spoken',new Highlight(range))
   else {
     const a=t.a.node.parentElement,b=t.b.node.parentElement
     for(let n=a;n;n=n.nextElementSibling){n.classList.add('spokenFallback');if(n===b)break}
   }
   rect=range.getBoundingClientRect()
 }
 let reading=dialog.open&&$('readTools'),host=reading?dialog:words
 let view=host.getBoundingClientRect()
 let top=reading?reading.getBoundingClientRect().bottom+10:view.top+3
 let bottom=Math.min(view.bottom-6,innerHeight-12)
 let node=t.math||t.a.node
 if(host.contains(node)){
   if(rect.top<top||rect.bottom>bottom-18){
     host.scrollTo({top:Math.max(0,host.scrollTop+rect.top-top-(bottom-top)*.33),behavior:'instant'})
   }
 }else if(!reading&&$('title').contains(node))words.scrollTop=0
 if(!reading&&(view.bottom>innerHeight||view.top<0)&&view.height<innerHeight*.83){
   words.scrollIntoView({block:'center',behavior:'instant'})
 }
}
function refreshFollow(){
 if(!speechJob||!speechJob.queue[0]?.tokens)return
 mapNarration(speechJob);speechJob.marked=null
 paintWord(speechJob,speechJob.lastWord||0)
}
function planWords(job){
 for(let b of job.queue)tokeniseBatch(b)
 mapNarration(job)
}
// Use voiced frames, sentence pauses and nearby energy minima to estimate word starts.
function wordStarts(batch,buffer){
 let {tokens,text}=batch
 if(!tokens.length)return []
 let data=buffer.getChannelData(0),stride=Math.max(1,Math.round(buffer.sampleRate*.01)),energy=[],peak=0
 for(let i=0;i<data.length;i+=stride){
   let sum=0
   for(let j=i;j<Math.min(i+stride,data.length);j+=3)sum+=data[j]*data[j]
   let rms=Math.sqrt(sum*3/stride);energy.push(rms);peak=Math.max(peak,rms)
 }
 let frames=[],gaps=[],silence=0
 for(let i=0;i<energy.length;i++){
   if(energy[i]<peak*.028){silence++;continue}
   if(silence>=10&&frames.length)gaps.push({x:frames.length,len:silence})
   frames.push(i);silence=0
 }
 if(!frames.length)return tokens.map((_,i)=>i*buffer.duration/tokens.length)
 let weights=[0],breaks=[]
 for(let i=0;i<tokens.length;i++){
   let t=tokens[i],s=text.slice(t.at,t.end),syll=(s.match(/[aeiouy]+/gi)||[]).length
   let w=/^[A-Z]{2,5}$/.test(s)?s.length:Math.min(6,.55+s.length*.113+syll*.38)
   weights.push(weights[i]+w)
   let between=text.slice(t.end,tokens[i+1]?.at)
   if(i+1<tokens.length&&/[.!?।\n,:;]/.test(between))breaks.push({idx:i+1,strong:/[.!?।\n]/.test(between)})
 }
 let anchors=[[0,0]],n=tokens.length
 for(let {idx,strong} of breaks){
   let expect=weights[idx]*frames.length/weights[n],last=anchors.at(-1)
   let span=Math.min(170,frames.length*.14,Math.max(34,(expect-last[1])*.48))
   let best=null,score=Infinity
   for(let gap of gaps){
     if(gap.x<=last[1]+(idx-last[0])*4||gap.x>=frames.length-(n-idx)*4||Math.abs(gap.x-expect)>span)continue
     let cost=Math.abs(gap.x-expect)-Math.min(gap.len,50)*(strong?1.2:.3)
     if(cost<score){best=gap;score=cost}
   }
   if(best)anchors.push([idx,best.x])
 }
 anchors.push([n,frames.length])
 let starts=[]
 for(let k=1;k<anchors.length;k++){
   let [a,x]=anchors[k-1],[b,y]=anchors[k]
   for(let i=a;i<b;i++){
     let p=Math.min(frames.length-1,Math.round(x+(y-x)*(weights[i]-weights[a])/(weights[b]-weights[a])))
     let f=frames[p],best=f
     if(i!==a){
       let limit=Math.min(7,Math.floor((y-x)/(b-a)*.28)),score=Infinity
       for(let z=Math.max(0,f-limit);z<=Math.min(energy.length-1,f+limit);z++){
         let cost=energy[z]+Math.abs(z-f)*peak*.014
         if(cost<score){best=z;score=cost}
       }
     }
     starts.push(Math.max((starts.at(-1)??-.01)+.01,best*stride/buffer.sampleRate))
   }
 }
 return starts
}
function beginFollow(j,buffer,times,offset=0,first=0){
 let batch=j.queue[j.i],tokens=batch.tokens
 j.starts=times||tokens.map(t=>t.at/14)
 j.clock=buffer?audioCtx.currentTime:performance.now()/1000
 j.played=offset;j.rate=voiceOptions.rate;j.lastWord=first;j.marked=null
 function tick(){
   if(speechJob!==j||j.queue[j.i]!==batch)return
   updateClock(j)
   if(!j.paused&&!j.nativeBoundaries){
     while(j.lastWord<tokens.length-1&&j.played>=j.starts[j.lastWord+1])j.lastWord++
     paintWord(j,j.lastWord)
   }
   if(!j.paused)keepPosition(j)
   j.raf=requestAnimationFrame(tick)
 }
 j.nativeBoundaries=false
 if(!buffer)j.utter.onboundary=e=>{
   if(j!==speechJob||j.queue[j.i]!==batch||e.name!=='word')return
   let index=tokens.findIndex(t=>t.end>e.charIndex+(j.skip||0))
   if(index>=0){j.nativeBoundaries=true;j.lastWord=index;paintWord(j,index)}
 }
 tick()
}
function updateClock(j){
 if(!j||j.clock==null)return
 let now=j.settings.device?performance.now()/1000:audioCtx.currentTime
 if(!j.paused)j.played+=Math.max(0,now-j.clock)*j.rate
 j.clock=now
}

