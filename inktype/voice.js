
const voices='Kore Firm|Puck Upbeat|Charon Informative|Aoede Breezy|Zephyr Bright|Fenrir Excitable|Leda Youthful|Orus Firm|Callirrhoe Easy-going|Autonoe Bright|Enceladus Breathy|Iapetus Clear|Umbriel Easy-going|Algieba Smooth|Despina Smooth|Erinome Clear|Algenib Gravelly|Rasalgethi Informative|Laomedeia Upbeat|Achernar Soft|Alnilam Firm|Schedar Even|Gacrux Mature|Pulcherrima Forward|Achird Friendly|Zubenelgenubi Casual|Vindemiatrix Gentle|Sadachbia Lively|Sadaltager Knowledgeable|Sulafat Warm'.split('|')
const voiceDialog=el('dialog')
voiceDialog.id='voiceDialog';document.body.append(voiceDialog)
let speechJob=null,audioCtx,voiceOptions,apiKey='',playerMessage=''
function initVoice(){
  voiceOptions=lookup('voice',{voice:'Kore',model:'gemini-3.8-flash-lite-tts',rate:1,device:false})
  clickToRead=lookup('clickToRead',true)
  try{apiKey=sessionStorage.getItem('ink-gemini:'+scope)||''}catch{}
}
function icons(){lucide.createIcons()}
function returnPlayer(){
 $('playerHome').append($('player'));renderPlayer()
}
// Keep transport controls stable while the rest of the player changes with playback.
function closeAudioOptions(restore=false){
 const popup=$('audioOptions')
 if(!popup||popup.hidden)return
 popup.hidden=true
 $('audioMore').setAttribute('aria-expanded','false')
 if(restore)$('audioMore').focus({preventScroll:true})
}
document.addEventListener('pointerdown',e=>{
 if(!e.target.closest('#audioMore,#audioOptions'))closeAudioOptions()
},true)
document.addEventListener('focusin',e=>{
 if(!e.target.closest('#audioMore,#audioOptions'))closeAudioOptions()
})
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&$('audioOptions')&&!$('audioOptions').hidden){
   e.preventDefault();e.stopImmediatePropagation()
   closeAudioOptions(true)
   if(!dialog.open)focusType()
 }
},true)
function arrangePlayer(root,reading,keepOpen,focused){
 const options=el('div','audioMenu')
 options.id='audioOptions';options.hidden=true
 options.setAttribute('role','group');options.setAttribute('aria-label','More audio controls')
 const trigger=btn('',()=>{
   if(!options.hidden){closeAudioOptions();focusType();return}
   options.hidden=false
   trigger.setAttribute('aria-expanded','true')
   options.querySelector('button:not(:disabled)')?.focus({preventScroll:true})
 })
 trigger.id='audioMore';trigger.title='Audio options'
 trigger.innerHTML='<i data-lucide="ellipsis"></i>'
 trigger.setAttribute('aria-label','Audio options');trigger.setAttribute('aria-controls',options.id)
 trigger.setAttribute('aria-expanded','false')
 const transport=el('div','row transport'),batch=el('div','row batchControls')
 for(const node of [...root.children]){
   if(node.matches('.part,.batchStep'))batch.append(node)
   else if(node.matches('.voice,.wordJump,.batchBtn,.jobsButton,.placeBadge,.playAll'))options.append(node)
   else if(!node.matches('.speechMessage,.generate'))transport.append(node)
 }
 if(batch.children.length)options.prepend(batch)
 if(options.querySelector('.busy,.attention'))trigger.classList.add('hasUpdates')
 if(options.querySelector('.busy'))trigger.title=options.querySelector('.busy').textContent+' · Audio options'
 const more=el('div','audioAnchor')
 more.append(trigger,options)
 const readControls=el('div','row viewControls')
 for(const b of transport.querySelectorAll('.lookRead,.focusRead,.readClose'))readControls.append(b)
 transport.append(more)
 root.prepend(transport)
 if(reading)transport.after(readControls)
 if(keepOpen){
   trigger.setAttribute('aria-expanded','true');options.hidden=false
   const next=[...options.querySelectorAll('button')].find(b=>b.getAttribute('aria-label')===focused&&!b.disabled)
   if(focused)(next||trigger).focus({preventScroll:true})
 }
}
function renderPlayer(){
 let root=$('player'),reading=!!$('readTools')&&dialog.open,job=speechJob
 const open=!!root.querySelector('#audioOptions:not([hidden])')
 const focused=root.querySelector('#audioOptions :focus')?.getAttribute('aria-label')
 root.replaceChildren()
 const control=(icon,label,fn,style='')=>{
   let b=btn('',()=>{closeAudioOptions();fn();focusType()},style)
   b.title=label;b.setAttribute('aria-label',label)
   let svg=el('i');svg.dataset.lucide=icon;b.append(svg);root.append(b);return b
 }
 let primary=control(job?(job.paused?'play':'pause'):'audio-waveform',job?(job.paused?'Resume audio':'Pause audio'):'Read aloud',()=>job?toggleSpeech():requestStart(reading),'listen')
 primary.append(el('span','',job?(job.paused?'Resume':'Pause'):'Read aloud'))
 if(!job){
   let mark=positionFor(reading)
   if(mark){
     let resume=control('play','Resume saved audio',()=>resumePoint(reading,mark),'continueAudio')
     resume.append(el('span','',((reading&&selected.length>1||mark.id!==selected[index])?'§'+(mark.id+1)+' · ':'')+timeLabel(mark.at)))
     resume.title='Continue section '+(mark.id+1)+' at '+timeLabel(mark.at)+' in the saved recording'
   }
 }
 if(job){
   control('square','Stop audio',stopSpeech,'stopAudio')
   let label=el('span','part',job.loading?'Loading…':(job.i+1)+' / '+job.queue.length)
   label.title='Audio batch '+(job.i+1)+' of '+job.queue.length
   root.append(label)
   if(job.queue.length>1){
     control('skip-back','Previous batch',()=>seekSpeech(-1),'batchStep').disabled=!job.i
     control('skip-forward','Next batch',()=>seekSpeech(1),'batchStep').disabled=job.i===job.queue.length-1
   }
 }
 let v=control('mic-vocal','Voice settings',()=>voiceSettings(false),'voice')
 let shown=job?.settings||voiceOptions
 v.append('Voice',el('span','push',shown.device?'Device':shown.voice))
 let speed=btn(voiceOptions.rate+'×',()=>{
    let rates=[.75,1,1.25,1.5,1.75,2]
    updateClock(speechJob);voiceOptions.rate=rates[(rates.indexOf(voiceOptions.rate)+1)%rates.length]
    if(speechJob){speechJob.rate=voiceOptions.rate;if(speechJob.node)speechJob.node.playbackRate.value=voiceOptions.rate}
    saveVoice();renderPlayer();focusType()
 },'speed')
 speed.title='Playback speed';root.append(speed)
 let mode=control('mouse-pointer-2','Click a word to read from here',()=>{
   clickToRead=!clickToRead;changePractice({clickToRead});renderPlayer()
 },'wordJump')
 mode.setAttribute('aria-pressed',String(clickToRead))
 mode.append('Click to read',el('span','push',clickToRead?'On':'Off'))
 mode.title=clickToRead?'Click any word to start there. Click this button to disable.':'Enable click-to-read'
 document.body.classList.toggle('wordMode',clickToRead)
 if(offer){
   let play=control('sparkles','Generate missing audio',()=>requestStart(offer.reading,offer.mark,false),'generate')
   play.append('Generate audio')
 }
 if(scope&&current&&(!job||job.paused)&&savedPoint(current.id)&&!savedPoint(current.id).finished){
   let badge=el('small','placeBadge');badge.id='placeBadge';badge.setAttribute('role','status')
   root.append(badge);updatePlaceBadge()
 }
 installPreparation(control,reading)
 installJobs(control)
 if(reading)control('type','Appearance',appearance,'lookRead')
 if(reading)control('x','Close reading view',()=>dialog.close(),'readClose')
 if(playerMessage){let msg=el('div','speechMessage',playerMessage);msg.setAttribute('role','status');root.append(msg)}
 arrangePlayer(root,reading,open,focused)
 icons()
}
function saveVoice(){
 voiceOptions.updated=Date.now();save('voice',voiceOptions);cloudChanged()
}
function voiceSettings(autoplay,mark=null){
 let reading=!!$('readTools')&&dialog.open
 stopSpeech();pause()
 voiceDialog.innerHTML='<div class=row><h2>Read aloud</h2><button id=closeVoice class=push aria-label="Close voice settings"><i data-lucide=x></i></button></div><form id=voiceForm><label>Speech model<select id=ttsModel><option value="gemini-3.8-flash-lite-tts">Gemini 3.8 Flash-Lite TTS</option><option value="gemini-3.8-flash-tts">Gemini 3.8 Flash TTS</option><option value=device>Device speech · no API key</option></select></label><div id=geminiInputs><label>Voice<select id=ttsVoice></select></label><label>Gemini API key<input type=password autocomplete=off id=ttsKey placeholder="Paste your Gemini API key"></label><p><a href="https://aistudio.google.com/apikey" target=_blank rel="noopener noreferrer">Get a Gemini key ↗</a> · <span id=keyHint></span></p><p>InkType sends the text to Google in batches. API charges may apply. Audio is cached on this device and synced privately when signed in.</p></div><div id=keyOptions></div><p id=deviceHelp hidden>Your device reads the text. Device speech is not recorded or synced.</p><div class=row><button type=submit class="primary push" id=saveVoice>Save voice</button></div></form>'
 for(let item of voices){let [name,tone]=item.split(' ');$('ttsVoice').add(new Option(name+' · '+tone,name))}
 $('ttsVoice').value=voiceOptions.voice;setupKeyForm()
 $('ttsModel').value=voiceOptions.device?'device':voiceOptions.model
 $('ttsModel').onchange=()=>{$('geminiInputs').hidden=$('ttsModel').value==='device';$('deviceHelp').hidden=!$('geminiInputs').hidden;$('ttsKey').required=autoplay&&!$('geminiInputs').hidden&&!hasKey&&!apiKey;$('keyOptions').hidden=$('geminiInputs').hidden}
 $('ttsModel').onchange()
 $('closeVoice').onclick=()=>voiceDialog.close()
 if(autoplay)$('saveVoice').textContent='Save & read'
 else if(dialog.open&&$('profileSummary'))$('saveVoice').textContent='Save settings'
 $('voiceForm').onsubmit=async e=>{
   e.preventDefault()
   if($('ttsModel').value!=='device'&&!await saveKeyForm())return
   voiceOptions.voice=$('ttsVoice').value;voiceOptions.device=$('ttsModel').value==='device'
   if(!voiceOptions.device)voiceOptions.model=$('ttsModel').value
   saveVoice();voiceDialog.close();renderPlayer()
   if(autoplay)requestStart(reading,mark)
 }
 voiceDialog.onclose=()=>{voiceDialog.replaceChildren();if(dialog.open&&$('profileSummary'))profilePanel();focusType()}
 icons();voiceDialog.showModal()
}
function speakMath(value){return value.replace(/\^2\b/g,' squared ').replace(/\^3\b/g,' cubed ').replace(/\^/g,' to the power of ').replace(/sqrt\(/g,'square root of (').replace(/\//g,' divided by ').replace(/\*/g,' times ').replace(/=/g,' equals ')}
function transcript(p){
 let b=mdBox(p.head+'\n\n'+p.raw)
 b.querySelectorAll('.math').forEach(n=>n.replaceWith(' '+speakMath(n.dataset.plain)+' '))
 b.querySelectorAll('p,li,br,tr,th,td,pre').forEach(n=>n.after('\n'))
 return b.textContent.split(/\n+/).map(t=>t.replace(/\s+/g,' ').trim()).filter(Boolean).join('\n')
}
function batches(text,max=900){
 let out=[]
 while(text.length>max){
   let slice=text.slice(0,max),cut=Math.max(...['. ','? ','! ','। ','\n'].map(x=>slice.lastIndexOf(x)))
   if(cut<max*.45)cut=slice.lastIndexOf(' ')
   if(cut<=0)cut=max-1
   if(/[\uD800-\uDBFF]/.test(text[cut]))cut--
   out.push(text.slice(0,cut+1).trim());text=text.slice(cut+1).trim()
 }
 if(text)out.push(text)
 return out.filter(Boolean)
}
async function generateSpeech(text,settings,signal){
 let useVault=accountUser&&!apiKey&&hasKey
 let response=useVault?await serverVoice(text,settings,signal):await fetch('https://generativelanguage.googleapis.com/v1beta/interactions',{
   method:'POST',signal,headers:{'Content-Type':'application/json','x-goog-api-key':apiKey},
   body:JSON.stringify({model:settings.model,store:false,input:[{type:'user_input',content:[{type:'text',text,annotations:[{type:'speech_metadata',style:'Clear, steady, natural study narration with short pauses between ideas.'}]}]}],response_format:{type:'audio'},generation_config:{speech_config:[{voice:settings.voice}]}})
 })
 if(!response.ok)throw new Error(({412:'Save your Gemini key in Voice settings.',400:'Check the API key, model and input text.',401:'Check your Gemini API key.',403:'Check your Gemini key and model permissions.',404:'Model unavailable. Choose another speech model.',429:'Gemini quota reached. Wait before retrying.'})[response.status]||'Gemini is unavailable. Try again later.')
 let result=await response.json(),audio=result.steps?.flatMap(s=>s.type==='model_output'?s.content||[]:[]).filter(c=>c.type==='audio').at(-1)
 if(!audio?.data)throw new Error('Gemini returned no audio for this passage.')
 let raw=atob(audio.data),bytes=Uint8Array.from(raw,c=>c.charCodeAt(0))
 return new Blob([bytes],{type:'audio/wav'})
}
const audioDatabases=new Map()
async function audioStore(action,id,data,base=db){
 let name=base.name+'-recordings'
 if(!audioDatabases.has(name))audioDatabases.set(name,new Promise((resolve,reject)=>{
   let req=indexedDB.open(name,1)
   req.onupgradeneeded=()=>req.result.createObjectStore('audio')
   req.onsuccess=()=>resolve(req.result)
   req.onerror=()=>reject(req.error)
 }))
 let audioDB=await audioDatabases.get(name)
 return new Promise((resolve,reject)=>{
   let tx=audioDB.transaction('audio',action==='get'||action==='getAllKeys'?'readonly':'readwrite'),store=tx.objectStore('audio')
   let req=action==='put'?store.put(data,id):action==='getAllKeys'?store.getAllKeys():store[action](id)
   tx.oncomplete=()=>resolve(req.result);tx.onabort=()=>reject(tx.error)
 })
}

function clearSpeech(savePlace=true){
 let j=speechJob
 if(savePlace&&j?.started&&!j.syncedPause){
   if(scope&&!j.settings.device)syncSpeechPlace(j)
   else checkpoint()
 }
 speechJob=null;clearMark()
 if(j){
   cancelAnimationFrame(j.raf)
   if(!j.generating)j.controller.abort()
   if(j.node){j.node.onended=null;try{j.node.stop()}catch{}}
   if(j.utter){j.utter.onend=null;j.utter.onerror=null;speechSynthesis.cancel()}
   if(j.paused&&audioCtx?.state==='suspended')audioCtx.resume().catch(()=>{})
 }
}
function stopSpeech(){clearSpeech();playerMessage='';offer=null;renderPlayer()}
async function playSpeech(reading,queue=null,i=0,mark=null,cacheOnly=false,recordedVoice=null){
 clearSpeech();offer=null;playerMessage=''
 let ids=reading?selected:[selected[index]]
 let settings=recordedVoice||(mark?.path&&mark.voice&&mark.model?{...voiceOptions,voice:mark.voice,model:mark.model,device:false}:{...voiceOptions})
 let requested=queue||makeQueue(ids,parts,settings.device)
 if(!requested.length)return
 let j={queue:requested,i,reading,mark,cacheOnly,doc:current.id,sections:parts,paused:false,loading:true,settings,controller:new AbortController()}
 speechJob=j;renderPlayer()
 try{
   if(!j.settings.device){
     audioCtx??=new AudioContext()
     audioCtx.resume().catch(()=>{})
     if(!queue)j.queue=await reuseRecordings(j,requested)
   }
   if(speechJob!==j)return
   if(j.mark){
     let ix=j.queue.findIndex(b=>b.units.some(u=>u.id===j.mark.id&&u.seq===j.mark.seq))
     if(ix<0)throw Error('This position is outside the selected sections.')
     j.i=ix
   }
   planWords(j);runBatch(j)
 }catch(e){if(j===speechJob){clearSpeech();playerMessage=e.message;renderPlayer()}}
}
function seekSpeech(by){
 let j=speechJob
 if(j.queue[j.i+by])playSpeech(j.reading,j.queue,j.i+by,null,true,j.settings)
}
function toggleSpeech(){
 let j=speechJob
 if(j.paused&&j.syncedPause){
   let latest=savedPoint(j.doc)
   if(latest&&!latest.finished&&latest.time>j.pauseTime){
     let reading=!!$('readTools')&&dialog.open
     clearSpeech(false);resumePoint(reading,latest);return
   }
 }
 updateClock(j);j.paused=!j.paused
 if(!j.paused)j.syncedPause=false
 if(j.utter)j.paused?speechSynthesis.pause():speechSynthesis.resume()
 else if(audioCtx)j.paused?audioCtx.suspend():audioCtx.resume()
 if(j.paused&&scope&&!j.settings.device){
   syncSpeechPlace(j);j.pauseTime=savedPoint(j.doc)?.time
 }else keepPosition(j,true)
 renderPlayer()
}
async function runBatch(j){
 if(j!==speechJob)return
 if(j.i>=j.queue.length){syncSpeechPlace(j,true);stopSpeech();return}
 let batch=j.queue[j.i]
 function fail(message){if(j===speechJob){clearSpeech();playerMessage=message;renderPlayer()}}
 clearMark();cancelAnimationFrame(j.raf)
 try{
   if(j.settings.device){
     if(!window.speechSynthesis)throw Error('Device speech is unavailable. Choose a Gemini voice.')
     let word=targetIndex(batch,j.mark)
     j.skip=batch.tokens[word]?.at||0
     j.utter=new SpeechSynthesisUtterance(batch.text.slice(j.skip))
     j.utter.lang=/[\u0900-\u097f]/.test(batch.text)?'hi-IN':'en-IN'
     j.utter.rate=voiceOptions.rate;j.utter.onend=()=>advanceBatch(j);j.utter.onerror=()=>fail('Device speech unavailable. Choose a Gemini voice.')
     j.loading=false;j.started=true;j.mark=null
     beginFollow(j,null,null,j.skip/14,word);speechSynthesis.speak(j.utter);renderPlayer();return
   }
   j.loading=true;renderPlayer()
   let buffer=await decodedRecording(batch,j)
   if(j!==speechJob)return
   startBuffer(j,buffer);renderPlayer()
 }catch(e){
   if(j!==speechJob)return
   if(e.message==='uncached'){offerGeneration(j,batch);return}
   if(e.message==='key'){voiceSettings(true,j.mark||{id:batch.units[0].id,seq:batch.units[0].seq,word:0});return}
   fail(e instanceof TypeError?'Could not reach the speech service. Check your connection.':e.message)
 }
}

