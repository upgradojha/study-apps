function turns(raw){
 const out=[];let labeled=false
 for(const line of raw.split(/\r?\n/)){
  const match=line.match(/^\s*(?:[-•>]\s*)?[*_\[\s]*(sanchit(?:\s*sir)?|sachit(?:\s*sir)?|sir|teacher|professor|speaker\s*1|संचित(?:\s*सर)?|शिक्षक|सर|प्रशांत|प्रशान्त|प्रशात|prashan?t|student|learner|speaker\s*2|विद्यार्थी|छात्र)[*_\s]*(?:\]|[:：–—-])[:*_\s]*/iu)
  if(match)labeled=true
  if(match||!out.length)out.push({speaker:match&&/^(?:प्र|pra|stu|lea|speaker\s*2|विद|छा)/iu.test(match[1])?'Prashant':'Sanchit Sir',text:''})
  const part=line.slice(match?.[0].length||0).replace(/\[(short |long )?pause\]/gi,'<$1pause>')
  out.at(-1).text+='\n'+part
 }
 if(!labeled){
  let lines=raw.split(/\r?\n/).map(s=>s.trim()).filter(Boolean)
  if(lines.length===1)lines=lines[0].split(/(?<=[.!?।])\s+(?!<)/u)
  return lines.map((text,i)=>({speaker:i%2?'Prashant':'Sanchit Sir',text:text.replace(/\[(short |long )?pause\]/gi,'<$1pause>')}))
 }
 return out.map(x=>({...x,text:x.text.trim()})).filter(x=>x.text)
}
