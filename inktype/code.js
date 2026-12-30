// Prism supplies grammar tokens only. Build each line with text nodes so source
// never becomes HTML, including when the lesson itself is about HTML or scripts.
const codeFiles={
 py:'python',pyw:'python',js:'javascript',mjs:'javascript',cjs:'javascript',jsx:'jsx',ts:'typescript',tsx:'tsx',
 c:'c',h:'c',cpp:'cpp',cc:'cpp',cxx:'cpp',hpp:'cpp',cs:'csharp',java:'java',kt:'kotlin',scala:'scala',go:'go',rs:'rust',swift:'swift',
 sql:'sql',plsql:'plsql',rb:'ruby',php:'php',sh:'bash',bash:'bash',ps1:'powershell',html:'html',htm:'html',xml:'xml',
 css:'css',scss:'scss',json:'json',yml:'yaml',yaml:'yaml',lua:'lua',r:'r',pl:'perl',dart:'dart',hs:'haskell',m:'matlab',
 jl:'julia',gd:'gdscript',asm:'nasm',toml:'toml',ini:'ini',graphql:'graphql',ex:'elixir',sol:'solidity',groovy:'groovy',vb:'vbnet'
}
const languageNames={cpp:'C++',csharp:'C#',javascript:'JavaScript',typescript:'TypeScript',bash:'Shell',sql:'SQL',html:'HTML',css:'CSS',php:'PHP',json:'JSON',xml:'XML',jsx:'JSX',tsx:'TSX',yaml:'YAML',plsql:'PL/SQL',clike:'Code',powershell:'PowerShell',nasm:'Assembly',vbnet:'VB.NET',graphql:'GraphQL'}
function languageName(lang){return languageNames[lang]||lang[0].toUpperCase()+lang.slice(1)}
function fencedSource(source,lang){
 let longest=2
 for(const m of source.matchAll(/^[ \t]*(`+)/gm))longest=Math.max(longest,m[1].length)
 const fence='`'.repeat(longest+1)
 return fence+lang+'\n'+source.replace(/\r\n?/g,'\n')+'\n'+fence
}
function sourceFile(name,raw){
 const ext=name.split('.').pop().toLowerCase()
 return Object.hasOwn(codeFiles,ext)?fencedSource(raw,codeFiles[ext]):raw
}
let codeOverrides={}
function languagePicker(lang,block){
 const picker=el('select','codeLanguage')
 picker.setAttribute('aria-label','Language for code block '+block)
 const langs=[...new Set(['python','c','cpp','java','javascript','sql',...Object.values(codeFiles).sort((a,b)=>languageName(a).localeCompare(languageName(b))),lang])]
 for(const name of langs)picker.add(new Option(languageName(name),name))
 picker.value=lang
 picker.onchange=()=>{
   pause()
   const id=selected[index]
   book.languages??={}
   book.languages[id]={...codeOverrides,[block]:picker.value}
   go(index)
 }
 return picker
}
function codeLanguage(hint){
 const lang=(hint||'').trim().split(/\s+/)[0].toLowerCase().replace(/^\{?\.?language-|^\{\./,'').replace(/\}$/,'')
 const aliases={'c++':'cpp','c#':'csharp',cs:'csharp',shell:'bash',zsh:'bash',postgres:'sql',postgresql:'sql',mysql:'sql',sqlite:'sql',tsql:'sql',python3:'python',py3:'python',node:'javascript',nodejs:'javascript',jsonc:'json','objective-c':'objectivec',dockerfile:'docker',text:'plain',plaintext:'plain',txt:'plain'}
 const name=Object.hasOwn(aliases,lang)?aliases[lang]:Object.hasOwn(codeFiles,lang)?codeFiles[lang]:lang
 return Object.hasOwn(Prism.languages,name)&&typeof Prism.languages[name]==='object'?name:'python'
}
function syntaxLines(text,lang){
 const lines=[[]]
 function push(value,kind=''){
   if(Array.isArray(value)){for(const token of value)push(token,kind);return}
   if(typeof value!=='string'){
     const type=value.type
     let style=kind
     if(kind!=='comment'){
       if(/^(?:comment|doc-comment|block-comment|line-comment|prolog-comment)$/.test(type))style='comment'
       else if(/^(?:string|char|regex|triple-quoted-string|template-string|attr-value|heredoc-string|url)$/.test(type))style='str'
       else if(/^(?:keyword|atrule|directive|macro|tag|doctype|important)$/.test(type))style='kw'
       else if(/^(?:number|boolean|constant|symbol|null)$/.test(type))style='num'
       else if(/^(?:function|method|function-variable|property|selector|attr-name)$/.test(type))style='fn'
       else if(/^(?:class-name|builtin|type|decorator|variable|namespace)$/.test(type))style='type'
       else if(type==='operator')style='op'
       else if(type==='punctuation')style='punct'
     }
     push(value.content,style);return
   }
   value.split('\n').forEach((part,i)=>{
     if(i)lines.push([])
     if(part)lines.at(-1).push({part,kind})
   })
 }
 let tokens
 try{
   tokens=Prism.tokenize(text,Prism.languages[lang])
 }catch{tokens=[text]}
 push(tokens)
 return lines
}
function paintCode(pre,handlers,override){
 const code=pre.querySelector('code')||pre
 const raw=code.textContent.replace(/\n$/,'')
 const lang=codeLanguage(override||pre.codeHint),lines=syntaxLines(raw,lang)
 const editing=!!handlers&&handlers.enabled
 pre.classList.add('sourceBlock')
 pre.dataset.language=languageName(lang)
 pre.dataset.tip=!handlers?'':editing?'↵ Next line · Auto-indent':'Reading only'
 if(handlers&&!editing)pre.classList.add('referenceCode')
 code.replaceChildren()
 if(handlers)pre.prepend(languagePicker(lang,handlers.block))
 const width=lines.reduce((step,line)=>{
   let n=line[0]?.part.match(/^ +/)?.[0].length
   return n>0?Math.min(step,n):step
 },4)
 const digits=String(lines.length).length
 pre.style.setProperty('--digits',Math.max(2,digits)+'ch')
 let lastLine=null
 for(let i=0;i<lines.length;i++){
   const row=el('span','sourceLine')
   row.dataset.line=i+1
   const line=lines[i]
   let start=true,pendingSpace=null,typedLine=false
   function emit(ch,where){
     if(!typedLine){
       if(lastLine){
         const br=el('span','codeBreak')
         lastLine.append(br);handlers.add(' ',br)
       }else handlers.begin()
       typedLine=true
       lastLine=row
     }
     if(pendingSpace){handlers.add(' ',pendingSpace);pendingSpace=null}
     handlers.add(ch,where)
   }
   for(let {part,kind} of line){
     if(start){
       const indent=part.match(/^[ \t]*/)[0]
       part=part.slice(indent.length)
       let depth=row.childElementCount
       for(let j=0;j<indent.length;){
         const chunk=indent[j]==='\t'?'\t':indent.slice(j,j+width).split('\t')[0]
         const band=el('span','indentBand',chunk)
         band.style.setProperty('--guide','var(--level'+depth++%6+')')
         row.append(band);j+=chunk.length
       }
       if(!part)continue
       start=false
     }
     const run=el('span',kind?'syn-'+kind:'syn-text')
     row.append(run)
     if(!editing||kind==='comment'){run.textContent=part;continue}
     for(const ch of part){
       if(/\s/u.test(ch)){
         if(!typedLine||pendingSpace)run.append(ch)
         else{pendingSpace=el('span','spaceSlot');run.append(pendingSpace)}
       }else if(handlers.skip(ch)){
         run.append(el('span','skipPunct',ch))
       }else emit(ch,run)
     }
   }
   if(pendingSpace)pendingSpace.textContent=' '
   code.append(row)
   if(i+1<lines.length)code.append(el('span','codeNewline','\n'))
 }
 if(lastLine)handlers.end(lastLine)
}
