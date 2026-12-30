
lucide.createIcons()
const $=id=>document.getElementById(id), dialog=document.querySelector('dialog'), sink=$('sink'), words=$('words')
function landscape(){
 let c=document.querySelector('canvas'),g=c.getContext('2d'),w=c.width=innerWidth*2,h=c.height=innerHeight*.5,seed=24,r=()=> (seed=seed*16807%2147483647)/2147483647
 let sky=g.createLinearGradient(0,0,0,h)
 const cs=getComputedStyle(document.body),shade=k=>cs.getPropertyValue('--'+k).trim()
 ;[shade('bg'),shade('sky'),shade('horizon')].forEach((a,i)=>sky.addColorStop(i/2,a))
 g.fillStyle=sky;g.fillRect(0,0,w,h)
 for(let i=0;i<170;i++){g.fillStyle='rgba(230,203,255,'+r()*.7+')';g.fillRect(w*r(),h*r(),3,3)}
 g.save();g.shadowColor=shade('a');g.shadowBlur=34;g.fillStyle='#fff1df';g.beginPath();let x=w*.83,y=h*.19,R=h*.066
 g.arc(x,y,R,-.5,4.2);g.arc(x+R*.36,y-R*.55,R*.89,3.52,.08,true);g.fill();g.restore()
 ;['#59417a','#413060','#302449','#201a34','#14121f'].forEach((color,i)=>{
 let pts=[[.45,.29,.51,.36,.59,.61,.43,.58,.46,.57,.29,.45,.33],[.38,.57,.43,.62,.53,.69,.61,.67,.62,.48,.6,.47,.41],[.49,.44,.61,.64,.74,.71,.79,.69,.68,.63,.58,.48,.59],[.5,.61,.68,.79,.78,.87,.86,.83,.79,.71,.66,.59,.47],[.67,.71,.83,.89,.95,.98,.98,.94,.91,.84,.81,.7,.66]][i]
 const tint=shade('sky').slice(1).match(/../g).map(x=>parseInt(x,16))
   g.fillStyle='rgb('+tint.map((n,j)=>Math.round(n*[.89,.69,.48,.31,.17][i]+[3,4,9][j])).join(',')+')';g.beginPath();g.moveTo(0,h)
 for(let j=0;j<=w;j+=3){let t=j/w*12,k=Math.min(11,Math.floor(t)),v=h*(pts[k]+(pts[k+1]-pts[k])*(t-k)+.009*Math.sin(j/23)+.005*Math.cos(j/9)+.009*r())
 g.lineTo(j,v)
 if(i>=3&&r()<.19){let z=h*(.03+r()**3*(.07+.31*Math.abs(j/w-.5)))*(i==3?.52:1)
 for(let l=3;l>=0;l--){g.lineTo(j-z*(.06+l*.027),v-z*(.51-l*.17));g.lineTo(j,v-z*(1-l*.19))}
 for(let l=0;l<4;l++){g.lineTo(j+z*(.06+l*.027),v-z*(.51-l*.17));g.lineTo(j,v-z*(.51-l*.17))}g.lineTo(j,v)}
 }g.lineTo(w,h);g.fill()
 })
}
onresize=()=>{landscape();scrollLine()};landscape()
const sample='**1d. Define Breadth-First Search (BFS).**\n\n- An uninformed search algorithm that explores a graph or tree **level by level**, visiting all neighbors at the current depth before moving deeper.\n- Uses a **FIFO (First-In, First-Out) Queue**.\n- **Properties:** Complete and optimal (when step costs are equal), but requires high memory ($O(b^d)$).\n\n## Depth-First Search (DFS)\nDepth-first search follows one branch as far as possible before backtracking. A stack keeps track of the path.\n\n## Pythagorean theorem\nIn a right triangle, the square of the hypotenuse equals the sum of the squares of the other two sides.\n\n$$a^2 + b^2 = c^2$$'
// Accept normal TeX delimiters and the doubled escapes introduced by some Markdown copy paths.
const math=/\$\$([\s\S]+?)\$\$|(\\{1,2})\[([\s\S]+?)\\{1,2}\]|(\\{1,2})\(([\s\S]+?)\\{1,2}\)|\$([^$\n]+?)\$/g
function copiedTex(tex,escaped){
 // Only collapse doubled backslashes when the delimiters themselves were escaped.
 // A normal TeX array can legitimately contain double-backslash row separators.
 return escaped?tex.replace(/\\\\/g,'\\'):tex
}
function ascii(s){
 let prev
 do{prev=s;s=s.replace(/\\[dt]?frac\s*\{([^{}]*)\}\s*\{([^{}]*)\}/g,(_,a,b)=>[a,b].map(v=>/^\w+$/.test(v)?v:'('+v+')').join('/')).replace(/\\sqrt\{([^{}]+)\}/g,'sqrt($1)').replace(/([_^])\{([^{}]+)\}/g,(_,a,b)=>a+(b.length==1?b:'('+b+')')).replace(/\\(?:text|mathrm|mathbf|mathit|operatorname|mathcal)\{([^{}]+)\}/g,'$1')}while(prev!==s)
 return s.replace(/\\([a-zA-Z]+)/g,(_,v)=>({left:'',right:'',cdot:'*',times:'*',div:'/',leq:'<=',geq:'>=',neq:'!=',infty:'infinity',to:'->',pm:'+/-',quad:' ',log:'log'}[v]??v)).replace(/\\[,;! ]/g,' ').replace(/[{}\\]/g,'').trim()
}

// In skip mode, share one rule between rendering, typing, headings and saved cursors.
// Keep letters, numbers and combining marks (including Indic vowel signs) intact.
const skipPattern=/[\p{P}\p{S}\p{Cf}\uFE0E\uFE0F\u20E3]/u
const skipSplit=new RegExp('('+skipPattern.source+')','u')
const isSkipped=ch=>skipPattern.test(ch)
const practiceOperators={
 times:'×',cdot:'⋅',cdotp:'·',ast:'∗',star:'⋆',otimes:'⊗',circ:'∘',bullet:'•',div:'÷',
 to:'→',gets:'←',rightarrow:'→',leftarrow:'←',leftrightarrow:'↔',Rightarrow:'⇒',Leftarrow:'⇐',Leftrightarrow:'⇔',
 longrightarrow:'⟶',longleftarrow:'⟵',longleftrightarrow:'⟷',Longrightarrow:'⟹',Longleftarrow:'⟸',Longleftrightarrow:'⟺',
 mapsto:'↦',longmapsto:'⟼',implies:'⇒',impliedby:'⇐',iff:'⇔',uparrow:'↑',downarrow:'↓',updownarrow:'↕',
 le:'≤',leq:'≤',ge:'≥',geq:'≥',neq:'≠',ne:'≠',approx:'≈',equiv:'≡',pm:'±',mp:'∓'
}
function practiceSymbols(s){
 return s.replace(/\\([a-zA-Z]+)/g,(full,name)=>Object.hasOwn(practiceOperators,name)?practiceOperators[name]:full)
}

const number=/^(?:Q(?:uestion)?\.?\s*)?\(?\d+(?:\.\d+)*[.):~-]+\s+|^\(?\d+[a-z][.):~-]+\s+|^\(?[a-z][).]\s+/i
let source,parts,selected,index=0,target=[],letters=[],typed=[],attempts=0,errors=0,start=0,elapsed=0,done=false,plain=false,lower=false
let current,book,docs=[],db,storageProblem=false,activeMath=null,ready=false
const sampleDoc={id:'example',name:'Search algorithms & maths',md:sample}
function el(tag,cls='',text=''){
 let e=document.createElement(tag);e.className=cls;e.textContent=text;return e
}
function btn(text,fn,cls=''){
 let b=el('button',cls,text);b.onclick=fn;return b
}
function mdBox(md,practice=false){
 let formulas=[],box=el('div'),blocks=[]
 let marker='INKFORMULA'
 while(md.includes(marker))marker+='X'
 // Keep TeX parsing out of code fences, including shell variables and template strings.
 const fence=/^([ \t]*(?:>[ \t]*)*)(`{3,}|~{3,})[^\n]*$/gm
 let inside='',at=0,rendered=''
 function mask(chunk){return chunk.replace(math,(_,dollar,bracket,block,paren,inline,single)=>{
   let tex=copiedTex((dollar??block??inline??single).trim(),(bracket??paren)?.length===2)
   formulas.push({literal:_,tex,display:dollar!==undefined||block!==undefined})
   return marker+formulas.length+'END'
 })}
 for(const m of md.matchAll(fence)){
   if(!inside){rendered+=mask(md.slice(at,m.index));inside=m[2];at=m.index}
   else if(m[2][0]===inside[0]&&m[2].length>=inside.length&&!m[0].slice(m[1].length+m[2].length).trim()){
     rendered+=md.slice(at,m.index+m[0].length);at=m.index+m[0].length;inside=''
   }
 }
 md=rendered+(inside?md.slice(at):mask(md.slice(at)))
 const renderer=new marked.Renderer()
 renderer.code=token=>{
   // Store the language separately. No Markdown attributes are allowed through sanitization.
   blocks.push(token)
   return '<pre><code>'+marker+'BLOCK'+blocks.length+'</code></pre>\n'
 }
 box.innerHTML=DOMPurify.sanitize(marked.parse(md,{renderer}),{ALLOWED_TAGS:'p strong em del ul ol li blockquote code pre table thead tbody th td tr hr br h1 h2 h3 h4 h5 h6'.split(' '),ALLOWED_ATTR:[]})
 const restore=str=>str.replace(new RegExp(marker+'(\\d+)END','g'),(m,i)=>formulas[i-1]?.literal??m)
 for(const pre of box.querySelectorAll('pre')){
   const tag=pre.textContent.match(new RegExp('^'+marker+'BLOCK(\\d+)$'))
   if(!tag)continue
   const token=blocks[tag[1]-1]
   pre.codeHint=token.lang
   pre.firstChild.textContent=restore(token.text).replace(/\n$/,'')+'\n'
 }
 let walk=document.createTreeWalker(box,4),nodes=[]
 while(walk.nextNode())nodes.push(walk.currentNode)
 let split=new RegExp('('+marker+'\\d+END)')
 for(let n of nodes){
   if(!n.data.includes(marker))continue
   if(n.parentElement.closest('code,pre')){n.data=restore(n.data);continue}
   n.replaceWith(...n.data.split(split).map(v=>{
     if(!v.startsWith(marker))return v
     let {tex,display}=formulas[+v.slice(marker.length,-3)-1]
     let f=el('span','math'+(display?' display':''))
     f.dataset.plain=ascii(tex).replace(/\s+/g,' ').trim()
     // Keep the narration transcript and recording cache keys independent of typing settings.
     if(practice&&plain)f.practiceText=ascii(practiceSymbols(tex)).replace(/\s+/g,' ').trim()
     f.title=f.dataset.plain
     try{katex.render(tex,f,{displayMode:display,throwOnError:true,maxSize:10,maxExpand:500})}
     catch{f.textContent=f.dataset.plain}
     return f
   }))
 }
 if(practice)box.querySelectorAll('input').forEach(x=>x.remove())
 return box
}
function parse(md){
 md=md.replace(/^(?:[ \t]*\r?\n)+|\s+$/g,'').replace(/^```(?:md|markdown)\s*\n([\s\S]*)\n```$/i,'$1')

 let list=[],lines=[],head='Notes',prefix='',depth=2,parents=[],fence='',display=false
 function flush(){
   let raw=lines.join('\n').replace(/^(?:[ \t]*\n)+|\s+$/g,'');lines=[]
   if(!raw||!raw.replace(/^(?:[-_*]\s*){3,}$/gm,'').trim())return
   let box=mdBox(raw)
   if(!box.textContent.trim())return
   let titleBox=mdBox(head)
   for(let f of titleBox.querySelectorAll('.math'))f.textContent=f.dataset.plain
   list.push({head,prefix,depth,hasCode:!!box.querySelector('pre'),title:titleBox.textContent.trim(),parents:[...parents],raw})
 }
 for(let line of md.replace(/\r/g,'').replace(/^---\n[\s\S]*?\n---\n/,'').split('\n')){
   let s=line.trim(),code=s.match(/^(?:>\s*)*(~{3,}|\x60{3,})(.*)$/)
   if(code||fence){
     if(!fence)fence=code[1]
     else if(code&&fence[0]===code[1][0]&&code[1].length>=fence.length&&!code[2].trim())fence=''
     lines.push(line);continue
   }
   if(/^(?: {4}|\t)/.test(line)){lines.push(line);continue}
   if((s.match(/\$\$/g)||[]).length%2||/^\\{1,2}[\[\]]$/.test(s))display=!display
   let m=s.match(/^(#{1,6})\s+(.+)/),h=(m?m[2]:s).replace(/\s+#+$/,'').replace(/^(\*\*|__)(.+)\1$/,'$2')
   let question=/^(\*\*|__).+\1$/.test(s)&&(!h.endsWith(':')||number.test(h))||number.test(h)&&h.endsWith('?')
   if(!display&&(m||question)){
     flush()
     let level=m?m[1].length:3
     if(depth<level&&head!=='Notes')parents.push({head,prefix,depth})
     parents=parents.filter(p=>p.depth<level)
     prefix=h.match(number)?.[0]||'';head=h.replace(number,'')||'Notes';depth=level;continue
   }
   lines.push(line.replace(/^(\s*)[•▪◦]\s+/,'$1- '))
 }
 flush()
 return list
}
function heading(p){
 let h=el('h'+p.depth),box=mdBox(p.head)
 let content=box.querySelector('p')||box
 h.append(p.prefix||'',...content.childNodes);return h
}
function buildPassage(p,legacy=false,codeMode=codeTyping,overrides=codeOverrides){
 const skip=legacy?ch=>/\p{P}/u.test(ch):isSkipped
 target=[];letters=[];activeMath=null
 $('formula').hidden=true;$('formula').replaceChildren()
 let box=mdBox(p.raw,true),pending=null,blockIndex=0,zone=0
 function add(ch,where,mathNode=null){
   let letter=el('span','char',ch)
   where.append(letter);letters.push({letter,mathNode,zone:where.practiceZone??zone});target.push(ch)
 }
 function muted(ch,where){
   if(!plain||!skip(ch))return false
   if(pending&&!pending.classList.contains('spaceSlot')){
     let slot=el('span','spaceSlot');pending.append(slot);pending=slot
   }
   where.append(el('span','skipPunct',ch))
   return true
 }
 function space(){
   if(pending&&target.length)add(' ',pending)
   pending=null
 }
 function visit(node){
   if(node.nodeType===3){
     let s=plain?node.data:node.data.replace(/[“”]/g,'"').replace(/[‘’]/g,"'").replace(/[–—]/g,'-').replace(/…/g,'...')
     if(!node.parentElement.closest('pre,code')&&(!node.previousSibling||node.previousSibling.nodeName==='BR')){
       s=s.replace(/^(?:\s*)(?:\[[xX ]\]\s+|(?:\(?\d+[a-z]?\)|[a-z][.)]|\d+[a-z]\.)\s+)/i,'')
       if(node.parentElement.matches('strong')&&/^\s*\d+[.)]\s*$/.test(s)){node.remove();return}
     }
     if(!node.previousSibling && node.parentElement.matches('p,strong,li'))s=s.replace(/^\s*(?:Q\.?\s*)?\d+[a-z][.):]\s+/i,'')
     if(plain&&!legacy)s=practiceSymbols(s)
     if(lower)s=s.toLowerCase()
     let span=el('span','run')
     node.replaceWith(span)
     for(let ch of s){
       if(/\s/.test(ch)){
         if(!pending&&target.length)pending=span
         else if(pending?.classList.contains('spaceSlot')&&span.lastChild?.classList?.contains('skipPunct'))span.append(el('span','punctGap',' '))
         continue
       }
       if(muted(ch,span))continue
       space();add(ch,span)
     }
     return
   }
   if(node.nodeType!==1)return
   if(node.matches('pre')&&codeMode===null)zone++
   if(node.matches('pre')&&codeMode!==null){
     const block=++blockIndex
     paintCode(node,{
       block,enabled:codeMode,
       skip:ch=>plain&&isSkipped(ch),
       begin(){space();zone=block*2-1},
       add(ch,where){add(ch,where);letters.at(-1).codeBlock=block},
       end(line){
         pending=el('span','codeBreak')
         pending.practiceZone=block*2-1;line.append(pending)
       }
     },overrides[block])
     zone=block*2
     return
   }
   if(node.classList.contains('math')){
     let str=plain&&!legacy?node.practiceText:node.dataset.plain
     if(lower)str=str.toLowerCase()
     node.hint=el('span','hint')
     const filter=plain&&!legacy
     // An isolated operator like A $\times$ B must not consume the pending word break.
     if(filter&&![...str].some(ch=>!skip(ch)&&!/\s/u.test(ch))){
       node.firstIndex=node.endIndex=target.length
       return
     }
     space()
     node.firstIndex=target.length
     let gap=null
     for(let ch of str){
       if(filter&&/\s/u.test(ch)){
         if(!gap&&target.length>node.firstIndex){
           gap=el('span','spaceSlot');node.hint.append(gap)
         }else node.hint.append(el('span','punctGap',' '))
         continue
       }
       if(muted(ch,node.hint))continue
       if(gap){add(' ',gap,node);gap=null}
       add(ch,node.hint,node)
     }
     node.endIndex=target.length
     return
   }
   let block=node.matches('li,p,br,tr,td,th,blockquote,pre,hr,h1,h2,h3,h4,h5,h6')
   if(block&&target.length&&!pending){pending=el('span','gap');node.before(pending)}
   for(let child of [...node.childNodes])visit(child)
   if(block&&target.length&&!pending){
     pending=el('span','gap');pending.practiceZone=zone
     if(node.matches('br,hr'))node.after(pending)
     else node.append(pending)
   }
   if(node.matches('pre'))zone++
 }
 visit(box)
 if(!target.length&&!plain&&!p.hasCode){let fallback=el('span');box.append(fallback);for(let ch of p.title||'Notes')add(ch,fallback)}
 words.replaceChildren(box)
}
function refreshMath(node){
 if(!node)return
 let state=typed.length>=node.endIndex?(node.hint.querySelector('.bad')?'missed':'solved'):''
 node.classList.remove('current','solved','missed')
 if(state)node.classList.add(state)
}
function scrollLine(){
 if(!current)return
 let item=letters[typed.length],next=item?.mathNode||null
 if(next!==activeMath){
   refreshMath(activeMath);activeMath=next
   $('formula').hidden=!next
   if(next){refreshMath(next);next.classList.add('current');$('formula').replaceChildren(next.hint)}
 }
 if(!item||speechJob&&!speechJob.paused)return
 let focus=next||item.letter,box=words.getBoundingClientRect(),rect=focus.getBoundingClientRect()
 if(rect.bottom>box.bottom-3||rect.top<box.top-1)words.scrollTop+=rect.top-box.top-words.clientHeight*.28
}
function status(message,error=false){
 $('saved').textContent=message;$('saved').classList.toggle('warn',error)
}
function storageWarning(){
 storageProblem=true;status('Not saved · check browser storage',true)
}
function openDB(){
 return new Promise((resolve,reject)=>{
   let request=indexedDB.open('inktype-notes'+scope)
   request.onupgradeneeded=()=>{
     if(!request.result.objectStoreNames.contains('files'))request.result.createObjectStore('files',{keyPath:'id'})

   }
   request.onsuccess=()=>{request.result.onversionchange=()=>request.result.close();resolve(request.result)}
   request.onerror=()=>reject(request.error)
 })
}
function fileStore(action,value){
 return new Promise((resolve,reject)=>{
   let tx=db.transaction('files',action==='getAll'?'readonly':'readwrite')
   let request=tx.objectStore('files')[action](value)
   tx.oncomplete=()=>resolve(request.result)
   tx.onabort=()=>reject(tx.error)
 })
}
function lookup(key,fallback){
 try{return JSON.parse(localStorage.getItem('inktype:'+scope+key))??fallback}catch{return fallback}
}
function save(key,value){
 try{localStorage.setItem('inktype:'+scope+key,JSON.stringify(value))}catch{storageWarning()}
}
function record(doc){return lookup(doc.id,{sections:{},index:0})}
function completed(b){return Object.values(b.sections).filter(s=>s.completed).length}
function updateSummary(){
 $('summary').textContent=completed(book)+' of '+parts.length+' complete'
 $('docname').textContent=current.name
 $('docname').title=current.name+' · Open library'
}
function persist(){
 if(!current||current.temporary)return
 book.index=index;book.selected=selected;book.updated=Date.now()
 book.stop=$('stop').checked;book.plain=plain;book.lower=lower
 save(current.id,book)
 if(!storageProblem)status(scope&&typed.length&&!done?'Saved locally · sync on completion':'✓ Saved on this device')
}
function snapshot(){
 if(!current)return
 let id=selected[index],old=book.sections[id]||{}
 book.sections[id]={changed:Date.now(),legacyChars:old.legacyChars??old.pos??0,confirmed:done&&target.length>0,completed:(done&&target.length>0)||!!old.completed,pos:typed.length,total:target.length,symbolSkip:true,codeTyping,codeOverrides,
    wrong:mistakes,attempts,errors,elapsed:elapsed+(start?Date.now()-start:0),plain,lower}
 persist()
 if(done&&target.length){updateSummary();queueCompletion(current.id,id,book)}
}
let mistakes=[]
function pause(){if(start){elapsed+=Date.now()-start;start=0;snapshot()}}
function openDoc(doc,parsed){
 let list=parsed||parse(doc.md)
 if(!list.length){alert('No practice text found. Add text below a heading.');return}
 pause();current=doc;source=doc.md;parts=list;book=record(doc)
 selected=book.selected?.filter(i=>list[i])||[]
 if(!selected.length)selected=list.map((_,i)=>i)
 index=Math.min(book.index||0,selected.length-1)
 if(!doc.temporary)save('last',doc.id)
 else storageWarning()
 dialog.close();reset(true)
}
async function importNotes(md,name){
 let parsed=parse(md)
 if(!parsed.length){alert('No practice text found. Add text below a heading.');return}
 let same=docs.find(d=>d.md===md&&(!name||d.name===name))
 if(same)return same
 name=name||parsed[0].parents[0]?.head.slice(0,80)||parsed[0].title.slice(0,80)||'My notes'
 let doc={id:crypto.randomUUID(),name,md,total:parsed.length,created:Date.now()}
 try{await fileStore('put',doc)}catch{doc.temporary=true;storageWarning()}
 docs.push(doc);cloudChanged();return doc
}
function focusType(){if(!looks.open&&!$('voiceDialog')?.open&&!$('prepDialog')?.open&&!$('jobsDialog')?.open&&ready&&!dialog.open&&!done)sink.focus({preventScroll:true})}
function advanceSection(){
 if(index+1>=selected.length){$('sections').click();return}
 const saved=book.sections[selected[index+1]]
 // Resume unfinished work. A finished section is ready for another practice pass.
 go(index+1,confirmedSection(saved))
}
function showFinish(){
 let f=$('finished');f.replaceChildren();f.hidden=!done
 if(pendingFinish()){reviewFinish();return}
 if(!done)return
 if(target.length)f.replaceChildren('✓ Section complete ',btn('Retry',()=>go(index,true)))
 else if(parts[selected[index]].hasCode&&!codeTyping)f.replaceChildren('This section contains only code. ',btn('Turn on code typing',()=>setCodeTyping(true)))
 else f.replaceChildren('No text to type with these settings. ')
 f.append(btn(index+1<selected.length?'Next section ↵':'Choose sections ↵',advanceSection))
}
function reset(resume=false){
 applyPractice()
 stopSpeech()
 let id=selected[index],p=parts[id],old=resume===true?book.sections[id]:null
 codeOverrides=book.languages?.[id]||book.sections[id]?.codeOverrides||{}
 old=rebuildWithCursor(p,old)
 applyPunctuationDisplay()
 if(old?.total!==target.length)old=null
 typed=target.slice(0,old?.pos||0);mistakes=old?.wrong||[]
 attempts=old?.attempts||0;errors=old?.errors||0;elapsed=old?.elapsed||0;start=0;done=!target.length||(typed.length===target.length&&confirmedSection(old))
 let wrong=new Set(mistakes)
 for(let i=0;i<typed.length;i++)letters[i].letter.classList.add(wrong.has(i)?'bad':'good')
 words.querySelectorAll('.math').forEach(refreshMath)
 if(!done&&!pendingFinish())letters[typed.length].letter.classList.add('caret')
 let title=$('title');title.replaceChildren()
 if(p.parents.length){let trail=el('div','trail');for(let a of p.parents){if(trail.childNodes.length)trail.append('  /  ');let node=heading(a);trail.append(...node.childNodes)}title.append(trail)}
 title.append(heading(p))
 if(plain){
   const walk=document.createTreeWalker(title,NodeFilter.SHOW_TEXT),nodes=[]
   while(walk.nextNode())if(!walk.currentNode.parentElement.closest('.math'))nodes.push(walk.currentNode)
   for(let n of nodes)if(isSkipped(n.data))n.replaceWith(...n.data.split(skipSplit).map((piece,i)=>i%2?el('span','skipPunct',piece):piece))
 }
 const position=(index+1)+'/'+selected.length
 $('count').replaceChildren(el('span','sectionLabel','Sections '),position)
 $('sections').setAttribute('aria-label','Sections '+position)
 $('prev').disabled=!index;$('next').disabled=index===selected.length-1
 words.scrollTop=0;scrollLine();stats();updateSummary()
 if(!resume&&target.length)snapshot();else if(!restoring)persist();else if(!storageProblem)status(scope?(canPush?(typed.length&&!done?'Saved locally · sync on completion':'✓ Account connected'):'Local copy · sync pending'):'✓ Saved on this device')
 showFinish()
 focusType()
}
function go(i,restart=false){
 pause();tab=false;index=i;dialog.close();reset(!restart)
 const item=letters[typed.length]
 if(item){
   const cursor=item.mathNode||item.letter
   const rect=cursor.getBoundingClientRect()
   if(rect.top<0||rect.bottom>innerHeight)cursor.scrollIntoView({block:'center',behavior:'instant'})
 }
}
function stats(){
 let time=elapsed+(start?Date.now()-start:0)
 $('wpm').textContent=Math.round((typed.length-mistakes.length)*12000/Math.max(time,1000))
 $('acc').textContent=attempts?Math.round(100*(1-errors/attempts)):100
 $('progress').textContent=typed.length+' / '+target.length+' chars'
 $('bar').style.width=(target.length?100*typed.length/target.length:100)+'%'
}
function key(ch){
 if(!ready||done||looks.open||dialog.open||voiceDialog.open||$('prepDialog')?.open||$('jobsDialog')?.open)return
 if(plain&&ch!=='Backspace'&&isSkipped(ch))return
 if(pendingFinish()&&ch!=='Backspace')return
 let i=typed.length,n=letters[i]?.letter
 if(ch==='Backspace'){
   if(!i)return
   if(n)n.className='char'
   typed.pop();showFinish()
   if(mistakes.at(-1)===i-1)mistakes.pop()
   letters[i-1].letter.className='char caret'
 }else{
   if(!start)start=Date.now()
   attempts++
   const ok=target[i]===ch||((book.ignoreCase||lower&&letters[i].codeBlock)&&target[i].toLowerCase()===ch.toLowerCase())
   if(!ok){
     errors++
     if($('stop').checked){n.className='char bad caret';stats();snapshot();return}
     mistakes.push(i)
   }
   countCharacter();typed.push(ch);n.className=ok?'char good':'char bad'
   if(letters[i+1])letters[i+1].letter.classList.add('caret')
   else{
     pause();stats();scrollLine();showFinish()
     return
   }
 }
 scrollLine();stats();snapshot()
}

setInterval(()=>{if(start)stats()},400)
sink.onblur=pause;sink.oninput=e=>{if(e.isComposing)return;for(let ch of sink.value)key(ch);sink.value=''}
sink.onbeforeinput=e=>{if(e.inputType==='insertLineBreak'||e.inputType==='insertParagraph'){e.preventDefault();if(pendingFinish())confirmSection();else key(' ');return}if(e.inputType==='deleteContentBackward'){e.preventDefault();key('Backspace')}}
words.onclick=e=>{if(!e.target.closest('select'))focusType()}
function setCodeTyping(enabled){
 if(!ready)return
 changePractice({codeTyping:enabled})
 if(parts[selected[index]].hasCode)go(index)
 else{applyPractice();focusType()}
}
$('codeTyping').onchange=()=>setCodeTyping($('codeTyping').checked)
$('file').accept+=','+Object.keys(codeFiles).map(ext=>'.'+ext).join(',')
$('upload').title='Upload Markdown, text or source code'

$('restart').onclick=()=>go(index,true);$('prev').onclick=()=>{go(index-1)};$('next').onclick=advanceSection
$('typing').onclick=focusType;$('stop').onchange=()=>{persist();changePractice({stop:$('stop').checked});focusType()}
function modal(title,html){pause();if(dialog.contains($('player')))returnPlayer();dialog.querySelector('h2').textContent=title;$('body').innerHTML=html;if(!dialog.open)dialog.showModal();dialog.scrollTop=0}
$('close').onclick=()=>dialog.close();dialog.onclose=()=>{if(dialog.contains($('player')))returnPlayer();refreshFollow();focusType()}
let tab=false
document.onkeydown=e=>{
 if(looks.open||e.target.closest?.('.codeLanguage,#audioOptions,#audioMore'))return
 if(e.isComposing)return
 if(e.key==='Enter'&&e.repeat&&(e.target===sink||e.target===$('continue'))){e.preventDefault();return}
 if($('voiceDialog')?.open||$('prepDialog')?.open||$('jobsDialog')?.open||!ready||dialog.open||e.ctrlKey||e.metaKey||e.altKey)return
 if(e.key==='Enter'&&!e.isComposing&&pendingFinish()&&(e.target===sink||e.target===document.body)){e.preventDefault();confirmSection();return}
 if(done&&e.key==='Enter'&&!e.isComposing&&(e.target===sink||e.target===document.body)){
   e.preventDefault();advanceSection();return
 }
 if(e.key==='Enter'&&tab){e.preventDefault();go(index,true);tab=false;return}
 tab=e.key==='Tab'
 if(e.key==='Escape'){e.preventDefault();modal('Practice paused','<p>Press Esc to resume.</p><button class=primary id=resume>Resume</button>');$('resume').onclick=()=>dialog.close();return}
 if(e.target!==sink&&e.key===' '&&!e.target.matches('body'))return
 if(e.key==='Backspace'||e.key==='Enter'&&e.target===sink){e.preventDefault();key(e.key==='Enter'?' ':'Backspace')}
 else if(e.key.length===1&&!e.isComposing)focusType()
}

window.addEventListener('pagehide',pause)
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
$('paste').onclick=()=>{
 modal('Paste Markdown','<input id=name placeholder="Note name (optional)" aria-label="Note name"><textarea placeholder="Paste your notes here…" aria-label="Markdown"></textarea><label class=plainSource><input type=checkbox id=plainSource>Paste as plain code</label><div class=row><button id=current>Load current notes</button><button class="push primary" id=apply>Save & practice</button></div>')
 let area=document.querySelector('textarea');area.focus()
 const format=$('plainSource')
 $('current').onclick=()=>{format.checked=false;area.value=source;$('name').value=current.name}
 $('apply').onclick=async()=>{
   let doc=await importNotes(format.checked&&!/^(?:`{3,}|~{3,})/m.test(area.value)?fencedSource(area.value,'python'):area.value,$('name').value.trim())
   if(doc)openDoc(doc)
 }
}
document.onpaste=e=>{if(!looks.open&&!dialog.open&&!$('voiceDialog')?.open&&!$('jobsDialog')?.open&&!$('prepDialog')?.open){e.preventDefault();$('paste').click();document.querySelector('textarea').value=e.clipboardData.getData('text/plain')}}
$('upload').onclick=()=>$('file').click()
$('file').onchange=async e=>{
 let files=[...e.target.files],first
 e.target.value=''
 for(let file of files){
   try{let doc=await importNotes(sourceFile(file.name,await file.text()),file.name);if(doc&&!first)first=doc}
   catch{alert('Could not open '+file.name)}
 }
 if(first)openDoc(first)
 if(files.length>1)library()
}
function library(){
 modal('My library','<p id=libraryInfo></p><div class="row tools"><button id=add class=primary>Upload .md</button><button id=newnote>Paste Markdown</button></div><div id=notes></div>')
 $('libraryInfo').textContent=scope?'Notes and completed sections sync to your account. Unfinished typing stays on this device.':'Saved in this browser. Sign in to sync your notes and progress.'; $('add').onclick=()=>{dialog.close();$('file').click()}
 $('newnote').onclick=$('paste').onclick
 let files=docs.map(d=>({d,b:record(d)})).sort((x,y)=>(y.b.updated||y.d.created)-(x.b.updated||x.d.created))
 files.push({d:sampleDoc,b:record(sampleDoc)})
 for(let {d,b} of files){
   let row=el('div','row entry'),info=el('div','info',d.name),count=completed(b),last=b.selected?.[b.index],state=b.sections[last]
   info.append(el('small',count===d.total?'complete':'',count+' of '+d.total+' complete'+(d===sampleDoc?' · Example':d.temporary?' · Not saved':' · '+new Date(b.updated||d.created).toLocaleDateString())))
   if(state?.pos&&!confirmedSection(state))info.append(el('small','partial','Section '+(last+1)+' · '+state.pos+' / '+state.total+' characters'))
   let point=scope&&savedPoint(d.id)
   if(point&&!point.finished&&point.path){
     let audioResume=btn('▷ Resume audio · §'+(point.id+1)+' · '+timeLabel(point.at),()=>{
       openDoc(d)
       resumePoint(false,point)
     },'resumeFromLibrary')
     audioResume.title='Play the saved recording from section '+(point.id+1)
     info.append(audioResume)
   }
   row.append(info,btn(count===d.total?'Review':b.updated?'Resume':'Open',()=>{openDoc(d);if(count===d.total)$('sections').click()},'active'))
   if(d!==sampleDoc){
     let remove=btn('Remove',()=>{
       if(activeRun(d.id)){alert('Pause this note’s audio job and let the current batch finish before removing it.');return}
       if(prep?.running&&prep.doc===d.id){alert('Stop audio preparation and wait for the current batch to finish before removing this note.');return}
       modal('Remove saved notes?','<p></p><div class=row><button id=cancel>Cancel</button><button class="primary push" id=confirm>Remove</button></div>')
       $('body').querySelector('p').textContent='Remove “'+d.name+'” and its progress '+(scope?'from this account and its synced storage?':'from this browser?')+' Your original file will stay on your device.'
       $('cancel').onclick=library
       $('confirm').onclick=async()=>{
         try{
           if(!d.temporary)await fileStore('delete',d.id);markRemoved(d.id)
           docs=docs.filter(x=>x.id!==d.id)
           if(current.id===d.id)openDoc(docs[0]||sampleDoc)
           localStorage.removeItem('inktype:'+scope+d.id)
           library()
         }catch{alert('Unable to remove the saved note.')}
       }
     },'remove')
     row.append(remove)
   }
   $('notes').append(row)
 }
}
$('library').onclick=library;$('docname').onclick=library
$('sections').onclick=()=>{
 modal('Choose sections','<div class="row sectionStatus"><span>'+$('summary').textContent+'</span><span id=selectionSize role=status></span></div><div class="row tools"><button id=all>Select all</button><button id=none>Clear</button><button class=push id=prepareChecked>Prepare audio</button><button class=primary id=apply>Practice selected</button></div><div id=list></div>')
 let boxes=parts.map((p,i)=>{
   let row=el('div','row entry'),label=el('label'),box=el('input'),info=el('div','info'),s=book.sections[i]
   box.type='checkbox';box.checked=selected.includes(i)
   if(i===selected[index])row.classList.add('currentSection')
   let title=heading(p);info.append((i+1)+'. ',...title.childNodes)
   let partial=s&&s.pos>0&&!confirmedSection(s)
   let note=(s?.completed?'✓ Completed':'')+(partial?(s.completed?' · ':'')+(s.pos===s.total?'Press Enter to finish':s.pos+' / '+s.total+' characters'):s?.completed?'':'Not started')
   info.append(el('small',s?.completed?'complete':partial?'partial':'',note+(i===selected[index]?' · Current':'')))
   label.append(box,info)
   row.append(label,btn(partial?'Resume':s?.completed?'Retry':'Start',()=>{
     pause();selected=parts.map((_,j)=>j);go(i,!!s?.completed&&!partial)
   },'active'))
   $('list').append(row);return box
 })
 function updateSelection(){
   const n=boxes.filter(b=>b.checked).length
   $('selectionSize').textContent=n+' selected'
   $('apply').disabled=$('prepareChecked').disabled=!n
   $('all').disabled=n===boxes.length
   $('none').disabled=!n
 }
 $('list').onchange=updateSelection
 for(const id of ['all','none'])$(id).onclick=()=>{boxes.forEach(b=>b.checked=id==='all');updateSelection()}
 updateSelection()
 $('prepareChecked').onclick=()=>{
   let ids=boxes.flatMap((b,i)=>b.checked?[i]:[])
   if(!ids.length)return alert('Choose at least one section.')
   let old=selected[index];pause();selected=ids
   go(Math.max(0,ids.indexOf(old)))
   showPreparation()
 }
 $('apply').onclick=()=>{
   let ids=boxes.flatMap((b,i)=>b.checked?[i]:[])
   if(!ids.length)return alert('Choose at least one section.')
   let old=selected[index];pause();selected=ids
   let incomplete=i=>{let s=book.sections[i];return !confirmedSection(s)}
   let next=ids.includes(old)&&incomplete(old)?old:ids.find(incomplete)
   go(next==null?0:ids.indexOf(next),next==null)
 }
}
$('summary').onclick=$('sections').onclick
$('read').onclick=()=>{
 modal('Reading view','<div id=readTools><h2>Reading view</h2></div><article></article>');$('readTools').append($('player'));renderPlayer()
 let article=document.querySelector('article'),prior=[]
 for(let i of selected){
   let p=parts[i]
   p.parents.forEach((parent,j)=>{if(prior[j]!==parent)article.append(heading(parent))})
   let section=el('section');section.dataset.section=i
   const view=mdBox(p.raw)
   view.querySelectorAll('pre').forEach((pre,j)=>paintCode(pre,null,(book.languages?.[i]||book.sections[i]?.codeOverrides)?.[j+1]))
   section.append(heading(p),view);article.append(section);prior=p.parents
 }
 refreshFollow()
}
function applyPunctuationDisplay(){
 document.body.classList.toggle('hidePunctuation',!!(plain&&book.hidePunctuation))
}
$('settings').onclick=()=>{
 modal('Practice settings',`
   <button id=looksFromSettings><b>Aa</b> Font, size &amp; theme <span class=push>›</span></button>
   <p>Headings and bullets are skipped. Follow the plain-text prompt for equations.</p>
   <label><input type=checkbox id=pun aria-controls=punDisplay>Skip punctuation</label>
   <fieldset id=punDisplay>
     <legend>Show skipped punctuation and symbols</legend>
     <div class=punChoices>
       <label><input type=radio name=punView id=punDim aria-label=Dim><span>Dim</span><samp aria-hidden=true>A <i>→</i> B <i>×</i> C</samp></label>
       <label><input type=radio name=punView id=punHide aria-label=Hide><span>Hide</span><samp aria-hidden=true>A B C</samp></label>
     </div>
     <small>Arrows and math signs like →, × and ÷ are skipped. Dim and Hide keep your place.</small>
   </fieldset>

   <small class=codeHelp>In code, comments and indentation are skipped. Use Enter or Space at ↵.</small>

   <label><input type=checkbox id=ignoreCase aria-describedby=caseHelp>Ignore case</label>
   <small id=caseHelp>Keep the original capitals. Type <samp>fifo</samp> or <samp>FIFO</samp> for <samp>FIFO</samp>.</small>
   <label><input type=checkbox id=low aria-describedby=lowerHelp>Lowercase only</label>
   <small id=lowerHelp>Show the passage in lowercase and require lowercase input.</small>
   <p class=practiceScope>${scope?'These settings and Stop on letter are saved to your account for all files.':'These settings apply to all files on this device. Sign in to sync across devices.'}</p>
   <button class=primary id=apply>Apply settings</button>`)
 $('looksFromSettings').onclick=appearance
 $('pun').checked=plain;$('low').checked=lower
 $('ignoreCase').checked=!!book.ignoreCase
 $('ignoreCase').onchange=()=>{if($('ignoreCase').checked)$('low').checked=false}
 $('low').onchange=()=>{if($('low').checked)$('ignoreCase').checked=false}
 $('punHide').checked=!!book.hidePunctuation
 $('punDim').checked=!book.hidePunctuation
 $('pun').onchange=()=>{$('punDisplay').hidden=!$('pun').checked}
 $('pun').onchange()
 $('apply').onclick=()=>{
   const punctuationChanged=plain!==$('pun').checked
   const lowerChanged=lower!==$('low').checked
   const caseChanged=!!book.ignoreCase!==$('ignoreCase').checked
   const displayChanged=!!book.hidePunctuation!==$('punHide').checked
   plain=$('pun').checked;lower=$('low').checked
   book.hidePunctuation=$('punHide').checked
   book.ignoreCase=$('ignoreCase').checked
   changePractice({plain,lower,ignoreCase:book.ignoreCase,hidePunctuation:book.hidePunctuation})
   if(punctuationChanged||lowerChanged){go(index);return}
   dialog.close()
   if(displayChanged||caseChanged)persist()
   if(displayChanged){
     applyPunctuationDisplay()
     requestAnimationFrame(()=>{scrollLine();refreshFollow()})
   }
 }
}
async function boot(){
 sampleDoc.total=parse(sample).length
 try{db=await openDB();docs=await fileStore('getAll')}catch{storageWarning()}
 await cloudStart();loadPractice();if(scope)refreshJobs();let last=lookup('last','example')
 ready=true;restoring=true;openDoc(docs.find(d=>d.id===last)||sampleDoc);restoring=false
 document.fonts.ready.then(scrollLine)
}
