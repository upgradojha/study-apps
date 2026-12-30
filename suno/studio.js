const paths={
key:'M14 13a6 6 0 1 0-3-3L3 18v4h4v-3h3v-2z M17 7h.1',
note:'M6 3h9l5 5v13H5V3h1M14 3v6h6M9 13h7M9 17h5',
upload:'M12 16V3m-5 5 5-5 5 5M4 15v5h16v-5',
download:'M12 3v13m-5-5 5 5 5-5M4 15v6h16v-6',
expand:'M9 4H4v5m11-5h5v5M4 15v5h5m6 0h5v-5',
spark:'M10 4Q10 12 2 13Q10 14 10 22Q11 14 18 13Q11 12 10 4M19 2v7m-3.5-3.5h7',
tune:'M3 6h4m4 0h10M3 17h10m4 0h4M7 6a2 2 0 1 0 4 0a2 2 0 1 0-4 0M13 17a2 2 0 1 0 4 0a2 2 0 1 0-4 0',
globe:'M2 12a10 10 0 1 0 20 0a10 10 0 1 0-20 0M2 12h20M12 2q-9 10 0 20q9-10 0-20',
wave:'M3 10v4m4-8v12m5-16v20m5-15v10m4-7v4',
headset:'M3 16v-4a9 9 0 0 1 18 0v5M3 13h5v8H5q-2 0-2-2zM21 13h-5v8h3q2 0 2-2z',
play:'M7 4L20 12L7 20Z',pause:'M7 5h3v14H7zM15 5h3v14h-3z',
back:'M5 4v5h5M5 9a9 9 0 1 1 0 9',next:'M19 4v5h-5m5 0a9 9 0 1 0 0 9'}
function icon(i){return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="'+(['play','pause'].includes(i)?'currentColor':'none')+'" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"><path d="'+paths[i]+'"/>'+(['back','next'].includes(i)?'<text x="12" y="16" fill="currentColor" stroke="none" text-anchor="middle" font-size="9">10</text>':'')+'</svg>'}
document.querySelectorAll('u[data-i]').forEach(e=>e.innerHTML=icon(e.dataset.i))
const audioPlayer=$('player'),bars=[...$('wave').querySelectorAll('i')]
function clock(t){return Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')}
function update(){
let t=audioPlayer.currentTime,d=audioPlayer.duration,ready=Number.isFinite(d)&&d>0&&!$('download').hidden
for(let id of ['back','play','next','scrub'])$(id).disabled=!ready
$('elapsed').textContent=clock(ready?t:0);$('end').textContent=clock(ready?d:0)
$('scrub').value=ready?t/d*1000:0
bars.forEach((b,i)=>b.classList.toggle('past',ready&&i/bars.length<t/d))
let name=audioPlayer.paused?'play':'pause'
if($('play').dataset.state!==name){$('play').innerHTML=icon(name);$('play').dataset.state=name;$('play').ariaLabel=name}
}
for(let event of ['timeupdate','play','pause','loadedmetadata','ended','durationchange'])audioPlayer.addEventListener(event,update)
$('back').onclick=()=>audioPlayer.currentTime=Math.max(0,audioPlayer.currentTime-10)
$('next').onclick=()=>audioPlayer.currentTime=Math.min(audioPlayer.duration,audioPlayer.currentTime+10)
$('play').onclick=()=>audioPlayer.paused?audioPlayer.play():audioPlayer.pause()
$('scrub').oninput=()=>audioPlayer.currentTime=audioPlayer.duration*$('scrub').value/1000
$('speed').onclick=()=>{let rates=[1,1.25,1.5,1.75,2,.75],r=rates[(rates.indexOf(audioPlayer.playbackRate)+1)%rates.length];audioPlayer.defaultPlaybackRate=audioPlayer.playbackRate=r;$('speed').textContent=r+'×'}
new MutationObserver(update).observe($('download'),{attributes:true,attributeFilter:['hidden']})
