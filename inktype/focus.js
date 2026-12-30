function isFocus(){return document.body.classList.contains('focus')}
function applyFocus(enabled){
 document.body.classList.toggle('focus',enabled)
 $('fullscreen').setAttribute('aria-label',enabled?'Exit fullscreen':'Fullscreen')
 $('fullscreen').title=enabled?'Exit fullscreen':'Fullscreen practice'
 $('fullscreen').innerHTML=enabled?'<i data-lucide="shrink"></i>':'<i data-lucide="expand"></i>'
 if(ready)renderPlayer()
 icons();focusType()
 requestAnimationFrame(()=>{if(!dialog.open)scrollLine();else if(speechJob)refreshFollow()})
}
function toggleFocus(){
 if(isFocus()){
   if(document.fullscreenElement)document.exitFullscreen().catch(()=>{})
   applyFocus(false)
 }else{
   // The same uncluttered layout works in embedded browsers without native fullscreen.
   if(document.fullscreenEnabled)document.documentElement.requestFullscreen().catch(()=>{})
   applyFocus(true)
 }
}
$('fullscreen').onclick=toggleFocus
document.addEventListener('fullscreenchange',()=>applyFocus(!!document.fullscreenElement))
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&!looks.open&&isFocus()&&!jobsDialog.open&&!prepDialog.open&&!voiceDialog.open&&(!dialog.open||$('readTools'))){
   e.preventDefault();e.stopImmediatePropagation();toggleFocus()
 }
},true)
