async function align(group,audio,offset,duration,precise){
 const words=[]
 for(const turn of group){
  let speaker=turn.annotations[0].speaker
  for(const word of turn.text.replace(/<[^>]+>/g,' ').match(/\S+/gu)||[]) words.push({speaker,word})
 }
 if(!words.length)return []
 const wav=pack(audio)
 const samples=new Int16Array(await wav.slice(44).arrayBuffer())
 const frames=[]
 for(let i=0;i<samples.length;i+=240){
  let power=0
  for(let j=i;j<Math.min(i+240,samples.length);j++)power+=samples[j]**2
  frames.push(Math.sqrt(power/240))
 }
 const threshold=Math.max(35,frames.reduce((a,b)=>Math.max(a,b),0)*.035)
 const voiced=frames.flatMap((v,i)=>v>threshold?[i/100]:[])
 const weights=words.map(w=>Math.sqrt(1+w.word.replace(/\p{M}/gu,'').length))
 let total=weights.reduce((a,b)=>a+b,0),sum=0
 const estimate=weights.map(w=>{let f=sum/total;sum+=w;return voiced[Math.floor(f*voiced.length)]??duration*f})
 const boundaries=words.map((w,i)=>({time:estimate[i],end:estimate[i+1]??((voiced.at(-1)??duration)+.01),fallback:true}))
 if(precise)try{
  const data=await new Promise((resolve,reject)=>{let f=new FileReader();f.onload=()=>resolve(f.result.split(',')[1]);f.onerror=reject;f.readAsDataURL(wav)})
  const result=await api('interactions',{model:'gemini-transcribe-1',store:false,input:[{type:'audio',mime_type:'audio/wav',data}],generation_config:{transcription_config:{mode:{type:'verbatim',timestamp_granularities:['word']}}}})
  const recognized=(result.steps||[]).flatMap(s=>s.content||[]).flatMap(p=>p.annotations||[]).filter(a=>a.type==='word_info').map(a=>({word:a.text,time:parseFloat(a.start_offset),end:parseFloat(a.end_offset)})).filter(a=>a.word&&a.time>=0&&a.end>a.time&&a.end<=duration+.1)
  const clean=x=>x.word.toLowerCase().normalize('NFKC').replace(/[^\p{L}\p{M}\p{N}]/gu,'')
  const a=words.map(clean),b=recognized.map(clean)
  const dp=Array.from({length:a.length+1},()=>new Uint16Array(b.length+1))
  for(let i=a.length-1;i>=0;i--)for(let j=b.length-1;j>=0;j--)dp[i][j]=a[i]&&a[i]===b[j]?1+dp[i+1][j+1]:Math.max(dp[i+1][j],dp[i][j+1])
  let prev=-1,begin=0
  function fill(i,finish){
   for(let k=prev+1;k<i;k++)boundaries[k]={time:begin+(finish-begin)*(k-prev-1)/(i-prev-1),end:begin+(finish-begin)*(k-prev)/(i-prev-1),fallback:true}
  }
  for(let i=0,j=0;i<a.length&&j<b.length;){
   if(a[i]&&a[i]===b[j]){
    let {time,end}=recognized[j]
    if(time>=begin){fill(i,time);boundaries[i]={time,end,fallback:false};prev=i;begin=end}
    i++;j++
   }else if(dp[i+1][j]>=dp[i][j+1])i++;else j++
  }
  if(prev>=0)fill(a.length,duration)
 }catch{}
 return words.map((w,i)=>{
  let {time,end,fallback}=boundaries[i]
  if(fallback&&voiced.length){
   let last=voiced.findLast(t=>t<end)
   if(last>time&&end-last>.18)end=last+.03
  }
  return {...w,time:offset+time,end:offset+Math.min(end,duration),fallback}
 })
}
function renderWords(list){
 window.wordTrack=list;mapAudio()
 const container=$('words'),player=$('player')
 container.replaceChildren()
 $('reader').hidden=false
 $('hint').textContent='Tap a word to play from there. '+(list.some(x=>x.fallback)?'Some timings are estimated from speech and pauses.':'Word timing is approximate.')
 let last,active=-1,frame
 list.forEach((item,i)=>{
  if(last!==item.speaker){
   let name=document.createElement('b');name.textContent=last=item.speaker;container.append(name)
  }
  let b=document.createElement('button');b.textContent=item.word
  b.onclick=()=>{player.currentTime=item.time;paint(i);player.play().catch(()=>{$('msg').textContent='Press play to resume.'})}
  item.node=b;container.append(b,' ')
 })
 function paint(i){
  if(active===i)return
  list[active]?.node.classList.remove('active')
  active=i;markWord(i)
  let b=list[i]?.node;if(!b)return
  b.classList.add('active')
  if($('follow').checked){
   let box=container.getBoundingClientRect(),y=b.getBoundingClientRect().top-box.top
   if(y<0||y>box.height*.65)container.scrollTop+=y-box.height*.28
  }
 }
 function sync(){
  let l=0,r=list.length
  while(l<r){let m=(l+r)>>1;if(list[m].time<=player.currentTime+.001)l=m+1;else r=m}
  paint(player.ended||!l||player.currentTime>=list[l-1].end?-1:l-1)
 }
 function tick(){sync();if(!player.paused)frame=requestAnimationFrame(tick)}
 player.onplay=()=>{cancelAnimationFrame(frame);tick()}
 player.onpause=()=>{cancelAnimationFrame(frame);sync()}
 player.onseeking=player.onseeked=player.ontimeupdate=player.onended=sync
 $('follow').onchange=()=>{paint(-1);sync()}
 container.scrollTop=0
}
