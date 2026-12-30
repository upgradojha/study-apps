const paper=$('paper'),ink=$('ink')
let tool='typeTool',stroke,lastRange,ranges=[],followAudio=false
function choose(id){
 tool=id
 for(const k of ['typeTool','penTool','marker'])$(k).classList.toggle('on',id===k)
 ink.classList.toggle('drawing',id!=='typeTool')
 if(id!=='typeTool')window.getSelection().removeAllRanges()
}
for(const id of ['typeTool','penTool','marker'])$(id).onclick=()=>choose(id)
function paintInk(){
 ink.replaceChildren()
 for(const line of note?.settings?.strokes||[]){
  const path=document.createElementNS(ink.namespaceURI,'polyline')
  path.setAttribute('fill','none');path.setAttribute('stroke',/^#[0-9a-f]{6}$/i.test(line.color)?line.color:'#a388ff')
  path.setAttribute('stroke-width',line.marker?18:3);path.setAttribute('opacity',line.marker?.32:1)
  path.setAttribute('stroke-linecap','round');path.setAttribute('stroke-linejoin','round')
  path.setAttribute('points',line.points.map(([x,y])=>[x*ink.clientWidth,y].join(',')).join(' '))
  ink.append(path)
 }
}
new ResizeObserver(paintInk).observe(ink)
function point(e){
 const r=ink.getBoundingClientRect()
 stroke.points.push([Math.round((e.clientX-r.left)/r.width*10000)/10000,Math.round(e.clientY-r.top)])
 ink.lastChild.setAttribute('points',stroke.points.map(([x,y])=>[x*r.width,y].join(',')).join(' '))
}
ink.onpointerdown=e=>{
 if(!e.isPrimary||e.button!==0)return
 e.preventDefault();ink.setPointerCapture(e.pointerId)
 stroke={color:$('shade').value,marker:tool==='marker',points:[]}
 ;(note.settings.strokes??=[]).push(stroke);paintInk();point(e)
}
ink.onpointermove=e=>{if(stroke&&e.isPrimary)point(e)}
ink.onpointerup=ink.onpointercancel=()=>{if(stroke){stroke=null;queue()}}
$('undoInk').onclick=()=>{note.settings.strokes?.pop();paintInk();queue()}
document.addEventListener('selectionchange',()=>{
 const s=getSelection()
 if(s.rangeCount&&paper.contains(s.anchorNode))lastRange=s.getRangeAt(0).cloneRange()
})
function focusPage(){
 choose('typeTool');paper.focus()
 if(lastRange&&paper.contains(lastRange.commonAncestorContainer)){
 const sel=getSelection();sel.removeAllRanges();sel.addRange(lastRange)
 }
}
function insertRich(markdown){
 focusPage()
 const fragment=html(markdown)
 document.execCommand('insertHTML',false,fragment)
 savePage()
 if(fragment.includes('<img'))read().catch(issue)
}
function savePage(){
 if(page!=='all')return
 const copy=paper.cloneNode(true)
 for(const img of copy.querySelectorAll('img[data-source]'))img.setAttribute('src',img.dataset.source)
 for(const el of copy.querySelectorAll('.katex-display,.katex')){
 const sep=el.classList.contains('katex-display')?'$$':'$'
 el.replaceWith(sep+(el.querySelector('annotation')?.textContent||el.textContent)+sep)
 }
 $('notes').value=toMD.turndown(copy)
 window.fromPaper=true
 try{$('notes').oninput()}finally{window.fromPaper=false}
 if($('listen').classList.contains('config'))preview()
 mapAudio()
}
paper.addEventListener('input',savePage)
paper.addEventListener('paste',e=>{
 if(page!=='all')return
 e.preventDefault()
 const image=[...e.clipboardData.files].find(f=>f.type.startsWith('image/'))
 if(image)addImage(image).catch(issue)
 else insertRich(e.clipboardData.getData('text/plain'))
})
paper.addEventListener('drop',e=>{
 if(page!=='all')return
 e.preventDefault()
 const f=e.dataTransfer.files[0]
 if(f?.type.startsWith('image/'))addImage(f).catch(issue)
 else if(f)f.text().then(insertRich)
 else insertRich(e.dataTransfer.getData('text/plain'))
})
for(const id of ['heavy','heading'])$(id).onmousedown=e=>e.preventDefault()
$('heavy').onclick=()=>{focusPage();document.execCommand('bold')}
$('heading').onclick=()=>{focusPage();document.execCommand('formatBlock',false,'h2')}
$('inlineDraw').onclick=()=>$('draw').click()
$('inlineImage').onclick=()=>$('picture').click()
$('track').onclick=()=>{
 followAudio=!followAudio;$('track').classList.toggle('on',followAudio)
 $('track').textContent=followAudio?'Following':'Follow'
 if(followAudio)choose('typeTool')
}
$('track').click()
function mapAudio(){
 ranges=[];CSS.highlights?.delete('spoken')
 if(!window.wordTrack?.length||page!=='all')return
 const tokens=[],walk=document.createTreeWalker(paper,NodeFilter.SHOW_TEXT)
 const clean=s=>s.toLowerCase().normalize('NFKC').replace(/[^\p{L}\p{M}\p{N}]/gu,'')
 let n
 while(n=walk.nextNode()){
  if(n.parentElement.closest('.katex-mathml'))continue
  for(const m of n.data.matchAll(/\S+/gu)){
   const text=clean(m[0]);if(!text)continue
   tokens.push({text,n,start:m.index,end:m.index+m[0].length})
  }
 }
 let cursor=0
 wordTrack.forEach(({word},i)=>{
  const text=clean(word)
  for(let j=cursor;j<Math.min(tokens.length,cursor+14);j++){
   const t=tokens[j];if(text!==t.text)continue
   const r=new Range();r.setStart(t.n,t.start);r.setEnd(t.n,t.end);ranges[i]=r;cursor=j+1;break
  }
 })
}
function markWord(i){
 if(page!=='all')return
 CSS.highlights?.delete('spoken')
 const r=ranges[i];if(!r||!r.startContainer.isConnected)return
 if(CSS.highlights)CSS.highlights.set('spoken',new Highlight(r))
 if(followAudio&&tool==='typeTool'&&document.activeElement!==paper&&!document.querySelector('dialog[open]')){
  const y=r.getBoundingClientRect().top
  if(y<110||y>$('listen').getBoundingClientRect().top-55)window.scrollBy(0,y-innerHeight*.4)
 }
}
paper.addEventListener('click',e=>{
 if(page!=='all'||!followAudio||!window.wordTrack?.length||!getSelection().isCollapsed||e.target.closest('img,a'))return
 const caret=document.caretPositionFromPoint?.(e.clientX,e.clientY)
 const range=caret?null:document.caretRangeFromPoint?.(e.clientX,e.clientY)
 const n=caret?.offsetNode||range?.startContainer,x=caret?.offset??range?.startOffset
 const i=ranges.findIndex(r=>r&&r.startContainer===n&&x>=r.startOffset&&x<=r.endOffset)
 if(i!==-1){
 paper.blur();audioPlayer.currentTime=wordTrack[i].time;audioPlayer.play().catch(issue)
 }
})
$('track').title='Click a word to play from there. Turn off Follow to edit without seeking.'
start().catch(issue)
