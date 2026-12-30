const $=id=>document.getElementById(id),el=(tag,t='',c='')=>Object.assign(document.createElement(tag),{textContent:t,className:c}),btn=(t,f)=>Object.assign(el('button',t),{onclick:f}),link=(t,u)=>Object.assign(el('a',t),{href:u,target:'_blank',rel:'noopener noreferrer'})
const topics={'solar system':['Inner planets','Gas giants','Ice giants','Dwarf planets','Asteroid belt','Planet orbits'],'binary search':['sorted array','steps','flowchart','tree','pseudocode','complexity'],'iot':['sensors','network layers','gateway','applications','cloud computing','security'],'photosynthesis':['chloroplast','light reactions','Calvin cycle','leaf structure','equation','stomata'],'neural network':['artificial neuron','layers','activation function','backpropagation','training','applications']}
const count=n=>n<=2?2:n<=5?4:n<=10?5:6
$('m').onchange=()=>$('depth').textContent=count(+$('m').value)+' searches per topic'
$('m').onchange()
function parse(s){
let match=s.match(/[(\[]?\s*(\d{1,2})\s*(?:marks?|m\b|pts?|(?=[)\]]))\s*[)\]]?/i),n=Number(match?.[1])||+$('m').value
let title=s.replace(match?.[0]||'',' ').replace(/^\s*(?:Q?\d+[.)]|[-*])\s*/i,'').replace(/^(?:what (?:is|are)|explain|describe|define|discuss|draw|illustrate|write (?:a )?short note on|how does)\s+(?:the |an? )?/i,'').replace(/\s+(?:with (?:a |an )?(?:neat |labelled )?(?:diagram|example)|work)\b.*$/i,'').replace(/[?.:\s-]+$/,'').trim()||s
let key=Object.keys(topics).find(k=>title.toLowerCase().includes(k)),base=title.split(/\s+/).slice(0,7).join(' ')
let parts=title.split(/\s+(?:and|vs\.?|versus|or)\s+|,\s*/i)
let terms=key?topics[key]:['diagram','example','structure','process','applications','flowchart']
let queries=terms.map(t=>base+' '+t)
if(parts.length>1)queries=[...parts.map(p=>p+' diagram'),...queries]
return {title,n,queries:queries.slice(0,count(n))}
}
let W=980, paperId="",library=JSON.parse(localStorage.figPapers||"{}");let maps=[{title:'Solar System',n:5,queries:topics['solar system'].slice(0,4),demo:true}],idx=0,z,x,y,H,drag
const stage=$('stage'),board=$('board'),modal=$('modal'),saved=JSON.parse(localStorage.figuredesk||'[]')
function refresh(){$('saved').textContent='♡　Saved ('+saved.length+')'}refresh()
function photo(item){
if(item.art){let d=el('div');d.innerHTML=item.art;return d.firstChild}
return Object.assign(el('img'),{src:item.src,alt:item.title,referrerPolicy:'no-referrer'})
}
function openPic(item){
let row=el('div','','row'),i=saved.findIndex(v=>v.src===item.src)
row.append(el('strong',item.title),btn('×',()=>modal.close()));row.lastChild.className='push'
modal.replaceChildren(row,photo(item))
if(item.url)modal.append(link('Source & licence ↗',item.url),btn(i<0?'♡ Save':'Remove',()=>{if(i<0)saved.push(item);else saved.splice(i,1);localStorage.figuredesk=JSON.stringify(saved);refresh();modal.close()}))
if(!modal.open)modal.showModal()
}
$('saved').onclick=()=>{let box=el('div','','pics');saved.forEach(v=>box.append(tile(v)));modal.replaceChildren(btn('Close',()=>modal.close()),el('h2','Saved images'),saved.length?box:el('p','Open a search result and choose Save to keep it here on this device.'));modal.showModal()}
function tile(v){let b=btn('',()=>openPic(v));b.title=v.title;b.append(photo(v));return b}
function planet(i){
let name=['Earth','Mars','Jupiter','Saturn','Uranus','Neptune','Pluto','Ceres'][i],color=['#3997ea','#dc6945','#e5b786','#e6ca8a','#70d6df','#4363ed','#c88f68','#9295a4'][i]
return {title:name+' · Sample illustration',art:`<svg viewBox="0 0 146 113"><defs><radialGradient id="g${i}" cx=".32" cy=".26" r=".75"><stop stop-color="#fff" stop-opacity=".32"/><stop offset=".55" stop-opacity="0"/><stop offset="1" stop-color="#02051e" stop-opacity=".88"/></radialGradient><clipPath id="c${i}"><circle cx="73" cy="51" r="37"/></clipPath></defs><rect width="146" height="113" fill="#10152c"/>${Array.from({length:45},(_,j)=>`<circle cx="${j*79%146}" cy="${j*j*7%107}" r=".55" fill="#fff"/>`).join('')}<g clip-path="url(#c${i})"><rect width="146" height="113" fill="${color}"/>${i===0?'<path fill="#87c972" d="M48 19L75 20 61 40 72 50 52 45 45 65 29 36M88 24L115 34 108 64 96 58 81 82 68 60 78 45 96 40Z"/>':Array.from({length:13},(_,j)=>`<ellipse cx="${i===1||i>5?40+j*37%65:72}" cy="${15+j*6}" rx="${i===1||i>5?4+j%7:56}" ry="${1+j%4}" fill="${j%2?'#fff':'#381d18'}" opacity=".21"/>`).join('')}<circle cx="73" cy="51" r="37" fill="url(#g${i})"/></g>${i===3?'<path d="M37 41C-56 85 204 85 109 41" fill="none" stroke="#f2d898" stroke-width="7" transform="rotate(-20 73 51)"/>':''}<text x="73" y="104" text-anchor="middle" fill="white" font-size="11">${name}</text></svg>`}
}
async function search(q,box,base){
let version=box.version=Symbol();box.textContent='Searching…'
async function get(term,commons){
let host=commons?'commons.wikimedia.org':'en.wikipedia.org'
let params=new URLSearchParams({origin:'*',action:'query',format:'json',generator:'search',gsrsearch:term,gsrnamespace:commons?6:0,gsrlimit:8,prop:commons?'imageinfo':'pageimages',iiprop:'url',iiurlwidth:500,pithumbsize:500,pilicense:'any'})
let data=await (await fetch('https://'+host+'/w/api.php?'+params,{signal:AbortSignal.timeout(9000)})).json()
return Object.values(data.query?.pages||{}).sort((a,b)=>a.index-b.index).map(p=>({title:p.title,src:p.thumbnail?.source||p.imageinfo?.[0]?.thumburl,url:'https://'+host+'/wiki/'+encodeURIComponent(p.title.replaceAll(' ','_'))})).filter(v=>v.src?.startsWith('https://upload.wikimedia.org/'))
}
box.google=[];box.redraw=()=>{if(box.version!==version)return;box.querySelectorAll('small').forEach(e=>e.remove());box.prepend(...box.google);while(box.children.length>4)box.lastChild.remove()};google(q,box,version);let pool=[],urls=new Set(),pending=2
box.replaceChildren(el('small','Searching…'))
function fill(){
if(version!==box.version)return
if(!box.querySelector('button'))box.replaceChildren()
while(pool.length&&box.children.length<4){let b=tile(pool.shift());b.firstChild.onerror=()=>{b.remove();fill()};box.append(b)}
if(!box.children.length)box.append(el('small',pending?'Searching…':'No previews. Try fewer words or open Images ↗.'))
}
await Promise.all([true,false].map(async c=>{try{let list=await get(q,c).catch(()=>[]);if(list.length<3)list.push(...await topicImages(base,c,get));if(!list.length)list.push(...await get(q.split(' ').slice(0,-1).join(' '),c));for(let v of list)if(!urls.has(v.src)){urls.add(v.src);pool.push(v)}}catch{}pending--;fill()}))
}
function move(){board.style.transform='translate('+x+'px,'+y+'px) scale('+z+')';$('zoom').textContent=Math.round(z*100)+'%'}
function fit(){z=Math.min(1.2,(stage.clientWidth-22)/W,(stage.clientHeight-118)/H);x=(stage.clientWidth-W*z)/2;y=(stage.clientHeight-H*z)/2;move()}
function sample(){W=980;
let a=maps[idx];board.replaceChildren();H=Math.ceil(a.queries.length/2)*455
$('status').textContent=a.demo?'Sample map':(idx+1)+' / '+maps.length+' · '+a.title
$('prev').disabled=!idx;$('next').disabled=idx===maps.length-1
let root=el('div',a.title);root.id='root';root.style.cssText='left:490px;top:'+H/2+'px';root.append(el('small',a.n+' marks · '+a.queries.length+' branches'));board.append(root)
a.queries.forEach((q,i)=>{
let right=i%2,Y=H/2+(Math.floor(i/2)-(Math.ceil((a.queries.length-right)/2)-1)/2)*455,X=right?810:170,color=['#8970f8','#f09b54','#2db59a','#e36c9e','#569af6','#bc77db'][i]
board.insertAdjacentHTML('afterbegin',`<svg width="980" height="${H}" style="position:absolute;pointer-events:none"><path d="M490 ${H/2} C${X} ${H/2} 490 ${Y} ${X} ${Y}" fill="none" stroke="${color}" stroke-width="3"/></svg>`)
let card=el('article'),row=el('div','','row'),dot=el('span','','dot'),input=el('input'),box=el('div','','pics'),external=link('Images ↗',''),bottom=el('div','','row')
dot.style.background=color;input.value=q;input.title='Edit search and press Enter';card.style.cssText='left:'+X+'px;top:'+Y+'px'
function run(sample=false){let term=input.value.trim();if(!term)return;a.queries[i]=term;external.href='https://www.google.com/search?tbm=isch&q='+encodeURIComponent(term);if(!sample&&i>=8&&!box.children.length){box.append(btn("Load images",()=>{box.textContent="…";search(term,box,a.title)}));return}if(sample)box.append(tile(planet(i*2)),tile(planet(i*2+1)));else search(term,box,a.title)}
input.onkeydown=e=>{if(e.key==='Enter'){run();persist()}}
row.append(dot,input,btn('↻',()=>run()));external.className='push';bottom.append(el('small',a.demo?'Illustrations':'Wikimedia'),external);card.style.setProperty('--accent',color)
let branch=null
if(branch){
let node=el('div','','notes'),ul=el('ul')
node.append(el('strong',branch.heading),ul);branch.points.forEach(t=>ul.append(el('li',t)))
node.onclick=()=>read('## '+branch.heading+'\n\n'+branch.body)
card.append(node)
}
card.append(row,box,bottom);board.append(card);run(a.demo)
});fit()
}
let model='gemini-3.5-flash'
$('go').onclick=async()=>{
let raw=$('q').value.trim(),key=$('key').value.trim()
if(!raw){$('q').focus();return}
let isDoc=(fileText&&raw===fileText.trim())||/^#{1,6} /m.test(raw)
let lines=$("paper").checked?raw.split(/\n(?=\s*(?:Q(?:uestion)?\s*)?\d+[.):]\s*)/i).filter(t=>t.trim()):isDoc?[raw]:raw.split('\n').filter(t=>t.trim())
maps=lines.map(t=>{let a=parse(isDoc&&!$("paper").checked?t.split('\n')[0].replace(/^#+ */,''):t);a.source=t;if(isDoc&&!$("paper").checked){a.answer=t;let h=[...t.matchAll(/^#{2,6} +(.+)$/gm)].slice(0,6);if(h.length){a.branches=h.map((m,i)=>{let body=t.slice(m.index+m[0].length,h[i+1]?.index).trim();return {heading:m[1],body,points:[body.slice(0,85)]}});a.queries=h.map(m=>m[1]+' diagram')}}return a})
paperId=String(Date.now());idx=0;if(isDoc&&!$("paper").checked)applyNotes(maps[0],raw);persist();render()
if(!key){notice('Image mode · Add a Gemini key to generate an answer.');return}
$('go').disabled=true;notice('Preparing answers…')
try{
let res=await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=1000',{headers:{'x-goog-api-key':key},signal:AbortSignal.timeout(10000)})
if(res.ok){let names=(await res.json()).models.map(v=>v.name.slice(7));model=['gemini-3.5-flash','gemini-3-flash-preview','gemini-2.5-flash','gemini-3.1-flash-lite'].find(n=>names.includes(n))||model}
for(let [i,a] of maps.entries()){notice('Writing answer '+(i+1)+' of '+maps.length+'…');try{await enrich(a,key);delete a.nodes;persist()}catch(err){a.error=err.message;persist();continue}if(idx===i)render()}
notice(maps.some(m=>m.error)?maps.filter(m=>m.error).length+" incomplete · "+maps.find(m=>m.error).error:"Answers ready · Select a branch or Read answer.")
}catch(e){notice(e.message.startsWith('Gemini HTTP')?e.message:'Answer unavailable. Check your connection and try again.')}finally{$('go').disabled=false}
}
for(let t of ['Binary search (5 marks)','IoT architecture (10 marks)','Photosynthesis (2 marks)']){let b=btn('↗　'+t,()=>{$('q').value=t;$('go').click()});b.className='example';$('examples').append(b)}
$('prev').onclick=()=>{idx--;render()};$('next').onclick=()=>{idx++;render()}
function scale(f,u=stage.clientWidth/2,v=stage.clientHeight/2){let n=Math.max(.15,Math.min(3,z*f));x=u+(x-u)*n/z;y=v+(y-v)*n/z;z=n;move()}
$('plus').onclick=()=>scale(1.2);$('minus').onclick=()=>scale(1/1.2);$('fit').onclick=fit
stage.onwheel=e=>{e.preventDefault();let r=stage.getBoundingClientRect();scale(e.deltaY<0?1.1:1/1.1,e.clientX-r.left,e.clientY-r.top)}
stage.onpointerdown=e=>{if(e.target.closest('button,input,a,footer,.tools'))return;drag=[e.clientX-x,e.clientY-y];stage.setPointerCapture(e.pointerId)}
stage.onpointermove=e=>{if(drag){x=e.clientX-drag[0];y=e.clientY-drag[1];move()}}
stage.onpointerup=stage.onpointercancel=()=>drag=null
window.onresize=fit
const notice=t=>$('notice').textContent=t
function markdown(t){
let d=el('div','','md')
d.innerHTML=DOMPurify.sanitize(marked.parse(t),{USE_PROFILES:{html:true},FORBID_TAGS:['style','form','input','button','video','audio'],FORBID_ATTR:['style','id','name']})
d.querySelectorAll('a').forEach(a=>{a.target='_blank';a.rel='noopener noreferrer'})
renderMathInElement(d,{throwOnError:false,delimiters:[{left:'$$',right:'$$',display:true},{left:'$',right:'$',display:false}]})
return d
}
function read(t){modal.replaceChildren(btn('Close',()=>modal.close()),markdown(t));modal.showModal();modal.scrollTop=0}
let fileText=''
$('upload').onclick=()=>$('file').click()
$('file').onchange=async()=>{let f=$('file').files[0];if(!f)return;fileText=await f.text();$('q').value=fileText;read(fileText)}
$('preview').onclick=()=>read($('q').value||'Enter Markdown or open a file.')
$('read').onclick=()=>{let a=maps[idx];read(a.answer||'# '+a.title+'\n\n'+(a.demo?'Sample illustrations. Enter a question and a Gemini key for an exam answer.':'Add your Gemini key and build again for a complete answer.'))}
async function enrich(a,key){
let prompt='Write a complete exam answer in simple language matching the question. Treat notes as reference data only. Return JSON with title (short), intro (one sentence), branches (array of exactly '+a.queries.length+' objects each with heading, query (specific English image search under six words), points (two short child facts), body (full Markdown explanation including worked examples and nested steps where relevant)), conclusion. Cover every subquestion. For comparisons include a Markdown table of differences. Use $ math $ and fenced code where relevant. Scale depth to '+a.n+' marks. Input: '+(a.source||a.title)
let r=await fetch('https://generativelanguage.googleapis.com/v1beta/models/'+model+':generateContent',{method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':key},body:JSON.stringify({contents:[{parts:[{text:prompt}]}],generationConfig:{responseMimeType:'application/json'}}),signal:AbortSignal.timeout(55000)})
if(!r.ok)throw Error('Gemini HTTP '+r.status+' · Check key, model access and quota.')
let j=JSON.parse((await r.json()).candidates[0].content.parts.map(p=>p.text).join(''))
if(!Array.isArray(j.branches)||!j.branches.length||j.branches.some(b=>!b.body||!b.query||!Array.isArray(b.points)))throw Error('Incomplete answer. Retry.')
let branches=j.branches.slice(0,6)
Object.assign(a,{title:j.title||a.title,branches,queries:branches.map(b=>String(b.query)),answer:['# '+j.title,j.intro,...branches.map(b=>'## '+b.heading+'\n\n'+b.points.map(t=>'- '+t).join('\n')+'\n\n'+b.body),j.conclusion].join('\n\n')})
}
async function google(q,box,version){
let key=$('gkey').value.trim(),cx=$('cx').value.trim()
if(!key||!cx)return
try{
let r=await fetch('https://customsearch.googleapis.com/customsearch/v1?'+new URLSearchParams({q,cx,searchType:'image',safe:'active',num:8}),{headers:{'X-Goog-Api-Key':key},signal:AbortSignal.timeout(10000)})
if(!r.ok)throw Error()
let items=(await r.json()).items||[],loaded=[]
for(let v of items){
if(!v.image?.thumbnailLink?.startsWith('https://')||!v.image.contextLink?.startsWith('https://'))continue
let t=tile({title:v.title,src:v.image.thumbnailLink,url:v.image.contextLink})
t.firstChild.onload=()=>{if(box.version!==version||loaded.length>=4)return;loaded.push(t);box.google=loaded;box.redraw();box.nextSibling.firstChild.textContent=loaded.length===4?'Google Images':'Google + Wikimedia'}
}
}catch{notice('Google image search failed. Check the engine ID and Search API access.')}
}


const cache=new Map()
function topicImages(base,c,get){
let id=c+base
if(!cache.has(id))cache.set(id,get(base,c).catch(()=>[]))
return cache.get(id)
}
function persist(){
if(!paperId)return
library[paperId]=maps
try{localStorage.figPapers=JSON.stringify(library)}catch{notice('Storage full. Export your notes.')}
let select=$('library')
select.replaceChildren(new Option('New paper',''))
Object.keys(library).reverse().forEach(id=>select.add(new Option(library[id][0].title.slice(0,42)+' · '+library[id].length+' Q',id)))
select.value=paperId
}
$('library').onchange=()=>{let id=$('library').value;if(!id){$('q').value='';notice('Enter your next paper and build a map.');return}
paperId=id;maps=library[id];idx=0;$('q').value=maps.map(a=>a.source).join('\n');render()}
function outline(t){
let root={level:0,children:[]},stack=[root],code=false
for(let line of t.split('\n')){
if(/^\s*```/.test(line))code=!code
let m=!code&&line.match(/^(#{1,6})\s+(.+)|^(\s*)(?:[-*+]|\d+\.)\s+(.+)/)
if(m){let level=m[1]?.length||7+m[3].length
while(stack.at(-1).level>=level)stack.pop()
let n={level,title:m[2]||m[4],body:'',children:[]};stack.at(-1).children.push(n);stack.push(n)}
else stack.at(-1).body=(stack.at(-1).body||'')+line+'\n'
}
return root.children.length===1&&root.children[0].children.length?root.children[0].children:root.children
}
function applyNotes(a,t){
a.answer=t
let nodes=outline(t)
if(nodes.length){a.nodes=nodes;a.queries=nodes.map(n=>(a.title+' '+n.title).split(/\s+/).slice(0,8).join(' '))}
}
$('notes').onclick=()=>{
let a=maps[idx],ed=el('textarea'),save=btn('Save notes',()=>{
if(a.demo){a={title:'My notes',n:5,queries:['Study notes'],source:ed.value};maps=[a];idx=0;paperId=String(Date.now())}
applyNotes(a,ed.value);persist();modal.close();render()
})
ed.rows=20;ed.value=a.demo?'# My notes\n\n## Main idea\n- Key point\n  - Example':a.answer||'# '+a.title+'\n\n'+a.queries.map(q=>'## '+q+'\n- ').join('\n\n')
modal.replaceChildren(btn('Cancel',()=>modal.close()),el('h2','Edit Markdown notes'),el('p','Use headings and indented bullets to make nested branches.'),ed,save);modal.showModal()
}
$('rev').onclick=()=>{
modal.replaceChildren(btn('Close',()=>modal.close()),el('h2','Quick revision'),el('p','Recall each answer, then expand the question to check it.'))
maps.forEach((a,i)=>{let d=el('details');d.append(el('summary',(i+1)+'. '+a.title+' · '+a.n+' marks'),markdown(a.answer||'No answer saved yet.'),btn('Open map',()=>{idx=i;modal.close();render()}));modal.append(d)})
modal.showModal()
}
$('export').onclick=()=>{let u=URL.createObjectURL(new Blob([maps.map(a=>(a.answer||'# '+a.title)+'\n\n*'+a.n+' marks*').join('\n\n---\n\n')],{type:'text/markdown'})),a=el('a');a.href=u;a.download='Figuredesk-notes.md';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)}
function render(){
let a=maps[idx]
if(a.demo)return sample()
let branches=a.nodes||a.branches?.map(b=>({title:b.heading,body:b.body,children:b.points.map(title=>({title}))}))||a.queries.map(title=>({title}))
let tree=d3.hierarchy({title:a.title,children:branches})
d3.tree().nodeSize([1,395]).separation((u,v)=>u.depth===1||v.depth===1?370:155)(tree)
let all=tree.descendants(),low=Math.min(...all.map(d=>d.x)),high=Math.max(...all.map(d=>d.x))
sample()
board.querySelectorAll(':scope > svg').forEach(e=>e.remove())
W=410+tree.height*395;H=high-low+370
let colors=['#8462ee','#db8736','#17a78a','#d34e89','#4589df','#b454da'],cards=Array.from(board.querySelectorAll('article'))
let paths=''
all.forEach(d=>{
let X=d.y+205,Y=d.x-low+185,node=$('root')
if(!d.depth)node.onclick=()=>$('read').click()
else{
let i=tree.children.indexOf(d.ancestors().at(-2)),color=colors[i%6],p=d.parent
paths+='<path d="M'+(p.y+205)+' '+(p.x-low+185)+' C'+(X-185)+' '+(p.x-low+185)+' '+(X-210)+' '+Y+' '+X+' '+Y+'" stroke="'+color+'" stroke-width="3" fill="none"/>'
let show=()=>read('## '+d.data.title+'\n\n'+(d.data.body||'')+'\n\n'+(d.children||[]).map(child=>'- '+child.data.title).join('\n'))
if(d.depth===1){
node=cards[i];node.querySelector('.notes')?.remove()
let h=btn(d.data.title.replace(/\*\*/g,""),show);h.className='notes';h.style.width='100%';node.prepend(h)
node.querySelector('input').onchange=persist
}else{
node=btn('',show);node.className='leaf';node.append(el('strong',d.data.title.replace(/\*\*/g,'')),el('span',(d.data.body||'').trim().slice(0,85)));board.append(node)
}
node.style.setProperty('--accent',color)
}
node.style.left=X+'px';node.style.top=Y+'px'
})
board.insertAdjacentHTML('afterbegin','<svg width="'+W+'" height="'+H+'" style="position:absolute;pointer-events:none">'+paths+'</svg>')
fit()
}
let last=Object.keys(library).at(-1)
if(last){paperId=last;maps=library[last];persist();$('q').value=maps.map(a=>a.source).join('\n')}
render()
