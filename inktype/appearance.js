// Each palette controls the entire surface, including the layered illustration.
const themes={
 Twilight:['#12111e','#242237','#c0a2ff','#a9a4c2','#7160bf','#b47caf'],
 Midnight:['#080f20','#17253f','#8fbeff','#9fb3ce','#345fbd','#609bce'],
 Lagoon:['#071718','#152f31','#63e4cf','#99bdb9','#126960','#3e9d9d'],
 Rosewood:['#1a101a','#372234','#ff9ec5','#c4a4bb','#87365c','#cc7d9a'],
 Ember:['#1b120f','#362922','#ffb580','#c2ad9d','#9c4631','#e1975a'],
 Forest:['#0d1713','#20302a','#a4df97','#a5bda8','#34704f','#82a562'],
 Graphite:['#101113','#232529','#ced5de','#a9aeb8','#4e576b','#929caa'],
 Eclipse:['#030304','#151519','#d4b4ff','#a8a5ac','#362a53','#706683'],
 Indigo:['#101028','#24274b','#9eaaff','#abaed8','#403a9b','#8970ce']
}
const fontGroups={
 'Monospace':['JetBrains Mono','Fira Code','Roboto Mono','IBM Plex Mono','Source Code Pro'],
 'Sans serif':['Manrope','Inter','Roboto','Open Sans','Poppins','Lato','Montserrat','Nunito','Atkinson Hyperlegible','Noto Sans Devanagari'],
 'Serif':['Merriweather','Lora']
}
const localFonts=Object.values(fontGroups).flat()
const defaultStyle={theme:'Twilight',family:'JetBrains Mono',fontSize:20,compact:true}
const validFamily=s=>typeof s==='string'&&/^[\p{L}\p{M}\p{N}][\p{L}\p{M}\p{N} .&'-]{0,79}$/u.test(s)
function visualSettings(v={}){
 return {
   theme:Object.hasOwn(themes,v.theme)?v.theme:defaultStyle.theme,
   family:validFamily(v.family)?v.family:defaultStyle.family,
   fontSize:Number.isFinite(v.fontSize)?Math.min(40,Math.max(12,Math.round(v.fontSize))):defaultStyle.fontSize,
   compact:v.compact!==false
 }
}
const downloaded=new Map()
function loadFamily(name){
 if(localFonts.includes(name))return Promise.resolve()
 if(downloaded.has(name))return downloaded.get(name)
 const load=new Promise((resolve,reject)=>{
   const sheet=el('link')
   sheet.rel='stylesheet'
   sheet.href='https://fonts.googleapis.com/css2?'+new URLSearchParams({family:name,display:'swap'})
   const error=()=>{clearTimeout(timer);sheet.remove();downloaded.delete(name);reject(new Error('Unavailable font'))}
   const timer=setTimeout(error,10000)
   sheet.onerror=error
   sheet.onload=async()=>{
     try{
       const fonts=await document.fonts.load('20px "'+name+'"','InkType नमस्ते 0123')
       if(!fonts.length&&![...document.fonts].some(face=>face.family.replace(/["']/g,'')===name))return error()
       clearTimeout(timer);resolve()
     }catch{error()}
   }
   document.head.append(sheet)
 })
 downloaded.set(name,load)
 return load
}
let activeLook={}
function displayLook(raw){
 const look=visualSettings(raw),style=document.body.style
 const [bg,panel,accent,muted,sky,horizon]=themes[look.theme]
 for(const [k,v] of Object.entries({bg,panel,a:accent,t:muted,sky,horizon}))style.setProperty('--'+k,v)
 document.body.classList.toggle('compact',look.compact)
 document.body.dataset.theme=look.theme
 const family=look.family==='JetBrains Mono'?'m':look.family==='Manrope'?'s':'"'+look.family+'"'
 style.setProperty('--prose',family+',"Noto Sans Devanagari",sans-serif')
 style.setProperty('--codefont',fontGroups.Monospace.includes(look.family)?family+',m,monospace':'m,monospace')
 style.setProperty('--size',look.fontSize+'px')
 if(look.theme!==activeLook.theme)landscape()
 activeLook=look
 loadFamily(look.family).then(()=>document.fonts.ready).then(()=>{if(ready)scrollLine()}).catch(()=>{
   if(activeLook.family===look.family)style.setProperty('--prose','m,"Noto Sans Devanagari",sans-serif')
 })
}
const looks=el('dialog')
looks.id='looks'
looks.setAttribute('aria-labelledby','lookTitle')
document.body.append(looks)
let catalog
function appearance(){
 pause()
 const draft=visualSettings(practice||{})
 looks.innerHTML=`<div class="row"><h2 id="lookTitle">Appearance</h2><button class="push" aria-label="Close appearance" id="dismissLook"><i data-lucide="x"></i></button></div>
 <div id="lookPreview"><div>Practice makes progress.</div><small id="previewName"></small></div>
 <div class="fieldRow"><label for="fontFamily">Font</label><select id="fontFamily"></select></div>
 <div id="googleRow" hidden><div class="row"><input type="search" id="familyQuery" list="familyList" autocomplete="off" aria-label="Google Fonts family" placeholder="Search Google Fonts"><datalist id="familyList"></datalist><button id="loadFamily">Preview</button></div><small id="familyStatus" role="status"></small></div>
 <div class="fieldRow"><label for="textSize">Size</label><div class="row sizeRow"><button aria-label="Smaller text" id="smaller"><i data-lucide="minus"></i></button><input id="textSize" type="range" min="12" max="40"><button aria-label="Larger text" id="larger"><i data-lucide="plus"></i></button><output id="sizeValue" for="textSize"></output></div></div>
 <div class="fieldRow"><span>Layout</span><div class="row density"><button id="compact">Compact</button><button id="roomy">Relaxed</button></div></div>
 <h3>Dark theme</h3><div id="palette"></div>
 <div class="row bottomLook"><button id="resetLook">Reset</button><button class="primary push" id="saveLook">Apply</button></div>`
 const select=$('fontFamily'),google=$('familyQuery'),status=$('familyStatus'),saveBtn=$('saveLook')
 for(const [group,fonts] of Object.entries(fontGroups)){
   let cat=el('optgroup');cat.label=group
   for(const name of fonts)cat.append(new Option(name,name))
   select.append(cat)
 }
 select.add(new Option('More Google Fonts…','google'))
 function fillCatalog(){
   if(!catalog)catalog=fetch('faces/families.json').then(r=>r.json()).catch(()=>[])
   catalog.then(names=>{
     if(!google.isConnected)return
     function choices(){
       const q=google.value.trim().toLowerCase()
       $('familyList').replaceChildren(...names.filter(n=>n.toLowerCase().includes(q)).slice(0,60).map(n=>new Option(n,n)))
     }
     google.oninput=()=>{run++;saveBtn.disabled=false;choices();status.textContent='Press Enter or Preview to load this font.'}
     choices()
   })
 }
 function preview(){
   displayLook(draft)
   $('previewName').textContent=draft.family+' · '+draft.fontSize+' px'
   $('sizeValue').textContent=draft.fontSize+' px'
   $('textSize').value=draft.fontSize
   $('compact').setAttribute('aria-pressed',String(draft.compact))
   $('roomy').setAttribute('aria-pressed',String(!draft.compact))
   for(let b of $('palette').children)b.setAttribute('aria-pressed',String(b.title===draft.theme))
 }
 for(const [name,[bg,panel,accent,,sky]] of Object.entries(themes)){
   const swatch=btn(name,()=>{draft.theme=name;preview()})
   swatch.title=name
   const dot=el('i','swatch')
   dot.style.background='linear-gradient(130deg,'+accent+' 0 35%,'+sky+' 36% 62%,'+bg+' 63%)'
   swatch.prepend(dot);$('palette').append(swatch)
 }
 function syncFamily(){
   const bundled=localFonts.includes(draft.family)
   select.value=bundled?draft.family:'google'
   google.value=bundled?'':draft.family
   $('googleRow').hidden=bundled
   if(!bundled)fillCatalog()
   status.textContent='Online fonts load from Google.'
 }
 let run=0
 async function tryFont(){
   const id=++run
   let name=google.value.trim().replace(/\s+/g,' ')
   saveBtn.disabled=false
   if(!validFamily(name)){status.textContent='Enter a font family, such as Quicksand.';return false}
   saveBtn.disabled=true
   status.textContent='Loading font…'
   try{
     if(catalog)name=(await catalog).find(n=>n.toLowerCase()===name.toLowerCase())||name
     await loadFamily(name)
     if(id!==run||!google.isConnected||!looks.open)return false
     draft.family=name;google.value=name;preview();status.textContent='Ready to use'
     return true
   }catch{if(id===run)status.textContent='Could not load that font. Check the name or choose a built-in font.';return false}
   finally{if(id===run)saveBtn.disabled=false}
 }
 select.onchange=()=>{
   run++;saveBtn.disabled=false
   if(select.value==='google'){
     $('googleRow').hidden=false;fillCatalog();google.focus()
   }else{draft.family=select.value;syncFamily();preview()}
 }
 $('loadFamily').onclick=tryFont
 google.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();tryFont()}}
 $('textSize').oninput=e=>{draft.fontSize=+e.target.value;preview()}
 $('larger').onclick=()=>{draft.fontSize=Math.min(40,draft.fontSize+1);preview()}
 $('smaller').onclick=()=>{draft.fontSize=Math.max(12,draft.fontSize-1);preview()}
 $('compact').onclick=()=>{draft.compact=true;preview()}
 $('roomy').onclick=()=>{draft.compact=false;preview()}
 $('resetLook').onclick=()=>{run++;saveBtn.disabled=false;Object.assign(draft,defaultStyle);syncFamily();preview()}
 $('dismissLook').onclick=()=>looks.close()
 saveBtn.onclick=async()=>{
   if(select.value==='google'&&google.value.trim()!==draft.family&&!await tryFont())return
   changePractice(draft);looks.close()
 }
 looks.onclose=()=>{run++;displayLook(practice||{});refreshFollow();focusType()}
 syncFamily();preview();icons();looks.showModal()
}
$('appearance').onclick=appearance
