// One cumulative counter per device. Only a confirmed finish adds it to a
// sync batch. Re-sending that batch never counts the same typing twice.
function counterId(){
 let id=lookup('counterId','')
 if(!id){id='typed:'+crypto.randomUUID();save('counterId',id)}
 return id
}
function totalCharacters(){
 let legacy=0
 for(const d of [...docs,sampleDoc]){
   for(const s of Object.values(record(d).sections))legacy+=s.legacyChars??s.pos??0
 }
 const counts=lookup('charTotals',{})
 const key=lookup('counterId','')
 if(key)counts[key]=Math.max(counts[key]||0,lookup('typedHere',0))
 return legacy+Object.values(counts).reduce((sum,n)=>sum+n,0)
}
function countCharacter(){
 if(!lookup('counterId',''))counterId()
 save('typedHere',lookup('typedHere',0)+1)
}
function queueCount(key=counterId(),count=lookup('typedHere',0)){
 if(!scope||!count||!key)return
 const queue=lookup('countQueue',{}),counts=lookup('charTotals',{})
 if(count<=(counts[key]||0))return
 counts[key]=count;save('charTotals',counts)
 queue[key]=count;save('countQueue',queue)
}
function mergeCount(row){
 const n=row.state?.characters
 if(!Number.isSafeInteger(n)||n<0)return
 const counts=lookup('charTotals',{})
 counts[row.doc_id]=Math.max(n,counts[row.doc_id]||0);save('charTotals',counts)
 if(row.doc_id===lookup('counterId',''))save('typedHere',Math.max(n,lookup('typedHere',0)))
}
function formatChars(n){return n.toLocaleString('en-US')}
function pendingFinish(){return !done&&target.length>0&&typed.length===target.length}
function confirmedSection(section){
 return !!section?.completed&&section.confirmed!==false&&section.pos===section.total
}
function resultFigures(){
 const grid=el('div','figures')
 for(const [value,label] of [[$('wpm').textContent,'WPM'],[$('acc').textContent+'%','Accuracy'],[formatChars(typed.length),'Characters'],[errors,'Mistakes']]){
   const cell=el('div')
   cell.append(el('b','',value),el('small','',label));grid.append(cell)
 }
 return grid
}
function reviewFinish(){
 const f=$('finished')
 f.hidden=false
 const again=btn('Edit last character',()=>{key('Backspace');focusType()},'editResult')
 const next=btn(index+1<selected.length?'Finish & next':'Finish section',confirmSection,'primary')
 next.id='finishSection';next.append(el('kbd','','Enter ↵'))
 next.setAttribute('aria-keyshortcuts','Enter')
 const actions=el('div','row reviewActions')
 actions.append(again,next)
 const panel=el('div','reviewPane')
 const top=el('div','row resultHead')
 top.append(el('strong','','Ready to finish?'),el('small','push','Section '+(index+1)+' of '+selected.length))
 panel.append(top,resultFigures(),actions);f.replaceChildren(panel)
 requestAnimationFrame(()=>{if(panel.isConnected&&pendingFinish()&&panel.getBoundingClientRect().bottom>innerHeight)panel.scrollIntoView({block:'nearest'})})
}
function confirmSection(){
 if(!pendingFinish()||document.querySelector('dialog[open]'))return
 done=true;tab=false
 snapshot();showFinish()
 if(index+1<selected.length){
   const message='Section '+(index+1)+' complete · '+$('acc').textContent+'% accuracy'
   advanceSection()
   const notice=$('finishNotice')
   notice.textContent=message;notice.hidden=false
   clearTimeout(notice.timeout);notice.timeout=setTimeout(()=>notice.hidden=true,2100)
   return
 }
 modal('Section complete','<div id="resultPanel"><div class="seal"><i data-lucide="check"></i></div><h3></h3><p></p><div id="resultTotal"></div><div class="row"><button id="again"><i data-lucide="rotate-ccw"></i>Try again</button><button class="primary push" id="continue">Choose sections <kbd>↵</kbd></button></div></div>')
 const panel=$('resultPanel')
 panel.querySelector('h3').textContent=parts[selected[index]].title
 panel.querySelector('p').textContent=$('summary').textContent+' · '+timeLabel(elapsed/1000)
 $('resultTotal').before(resultFigures())
 $('resultTotal').textContent=formatChars(totalCharacters())+' characters typed in total'
 $('again').onclick=()=>go(index,true)
 $('continue').onclick=()=>$('sections').click()
 icons();$('continue').focus({preventScroll:true})
}
