// Practice defaults are account-scoped. A document snapshot describes its old cursor,
// never the settings to use when opening the next document.
let practice=null,codeTyping=true
function practiceValues(source={}){
 return {
   ...visualSettings(source),
   codeTyping:source.codeTyping!==false,
   stop:source.stop!==false,plain:!!source.plain,hidePunctuation:!!source.hidePunctuation,
   ignoreCase:!!source.ignoreCase,lower:!!source.lower&&!source.ignoreCase,
   clickToRead:source.clickToRead!==false
 }
}
function loadPractice(){
 let local=lookup('practice',null)
 if(!local){
   const legacy=[...docs,sampleDoc].map(record)
     .filter(b=>typeof b.plain==='boolean'||typeof b.stop==='boolean')
     .sort((a,b)=>(b.updated||0)-(a.updated||0))[0]
   const seed=lookup('guestPractice',null)
   const values=legacy?{...legacy,...seed,clickToRead:seed?.clickToRead??lookup('clickToRead',true)}:seed||{clickToRead:lookup('clickToRead',true)}
   local={...practiceValues(values),updated:1}
   // Never let a first offline visit overwrite a saved account setting.
   if(!scope||canPush)save('practice',local)
 }
 practice={...practiceValues(local),updated:local.updated}
 clickToRead=practice.clickToRead
 if(scope&&canPush&&practice.updated>(sent.practice||0))cloudChanged(true)
}
function applyPractice(){
 if(!practice)return
 const stored=lookup('practice',null)
 if(stored?.updated>practice.updated)practice={...practiceValues(stored),updated:stored.updated}
 displayLook(practice)
 plain=practice.plain;lower=practice.lower
 book.ignoreCase=practice.ignoreCase
 book.hidePunctuation=practice.hidePunctuation
 codeTyping=practice.codeTyping!==false
 $('codeTyping').checked=codeTyping
 $('stop').checked=practice.stop
 clickToRead=practice.clickToRead
}
function changePractice(patch){
 let prev=lookup('practice',practice)
 const next=practiceValues({...prev,...patch})
 if(Object.keys(next).every(k=>next[k]===prev[k]))return
 practice={...next,updated:Math.max(Date.now(),(prev.updated||0)+1)}
 save('practice',practice)
 if(scope)cloudChanged(true)
}
function receivePractice(row){
 sent.practice=Math.max(sent.practice||0,row.updated)
 const existing=lookup('practice',null)
 if(!existing||row.updated>existing.updated)save('practice',{...practiceValues(row.state),updated:row.updated})
}
function restorePractice(){
 if(!ready||!current||looks.open||dialog.open||voiceDialog.open||prepDialog.open||jobsDialog.open)return
 const stored=lookup('practice',null)
 if(!stored||stored.updated<=(practice?.updated||0))return
 const rebuild=stored.plain!==plain||stored.lower!==lower||(stored.codeTyping!==false)!==codeTyping
 if(rebuild&&(start||speechJob))return
 applyPractice()
 if(rebuild)reset(true)
 else{applyPunctuationDisplay();renderPlayer();scrollLine()}
}
async function refreshPractice(){
 if(!ready||document.hidden)return
 restorePractice()
 if(!scope||!canPush||!navigator.onLine)return
 try{
   const rows=checked(await client.from('inktype_progress').select('doc_id,state,updated')
     .eq('owner_id',accountUser.id).eq('doc_id','practice'))
   if(rows?.length){receivePractice(rows[0]);restorePractice()}
 }catch{/* Cached settings stay in effect until the next account refresh. */}
}
window.addEventListener('storage',e=>{if(e.key==='inktype:'+scope+'practice')restorePractice()})
document.addEventListener('visibilitychange',refreshPractice)
window.addEventListener('online',refreshPractice)

// Older snapshots counted operators and sometimes two spaces around them.
// Match typed letters and numbers across both layouts, preserving their error markers.
function rebuildWithCursor(p,old){
 const desired=plain,desiredLower=lower,legacy=old?.plain&&!old.symbolSkip
 const codeChanged=p.hasCode&&(old?.codeTyping!==codeTyping||JSON.stringify(old?.codeOverrides||{})!==JSON.stringify(codeOverrides))
 if(!old?.pos||(!legacy&&!codeChanged&&!!old.plain===desired&&!!old.lower===desiredLower)){
   buildPassage(p);return old
 }
 plain=!!old.plain;lower=!!old.lower
 buildPassage(p,legacy,old.codeTyping??null,old.codeOverrides||{})
 const before=target,prior=letters
 plain=desired;lower=desiredLower
 buildPassage(p)
 if(before.length!==old.total)return old
 let pos=0,wrong=[],mistaken=new Set(old.wrong||[])
 const separator=ch=>ch===' '||isSkipped(ch)
 for(let i=0;i<old.pos&&pos<target.length;i++){
   // Match prose only to the same part of the note when a block is toggled.
   const zone=prior[i].zone
   while(pos<target.length&&letters[pos].zone<zone)pos++
   if(pos===target.length)break
   if(letters[pos].zone>zone)continue
   const ch=before[i]
   if(separator(ch)){
     if(target[pos]!==ch)continue
   }else{
     while(pos<target.length&&letters[pos].zone===zone&&separator(target[pos]))pos++
     if(letters[pos]?.zone!==zone)continue
     if(pos===target.length)break
     // TeX commands such as rightarrow used to appear as words.
     if(ch.toLowerCase()!==target[pos].toLowerCase()&&desired)continue
   }
   if(mistaken.has(i))wrong.push(pos)
   pos++
 }
 if(old.pos===old.total&&!(codeChanged&&codeTyping&&old.codeTyping===false))pos=target.length
 return {...old,total:target.length,pos,wrong,plain,lower,symbolSkip:true,codeTyping,codeOverrides}
}
