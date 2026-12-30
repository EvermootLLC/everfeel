// Run on a clean checkout before generating local screenshots or test reports.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {createHash}=require('node:crypto')
const {kitZip}=require('./zip.mjs')
const root=path.resolve(process.argv[2]||path.join(__dirname,'..'))
const blocked=process.argv.slice(3).map(pattern=>new RegExp(pattern,'i'))
const read=file=>fs.readFileSync(path.join(root,file))
const digest=data=>createHash('sha256').update(data).digest('hex')
const manifest=JSON.parse(read('MANIFEST.json'))
assert.equal(manifest.entry,'EverFeel.html')
assert.equal(manifest.format,'EverFeel release 1')
const files=[]
function walk(parent=''){
 for(const entry of fs.readdirSync(path.join(root,parent),{withFileTypes:true})){
  const name=parent+entry.name
  if(name==='.git'||name==='FEEL-Lab/node_modules')continue
  if(entry.isDirectory())walk(name+'/')
  else{
   assert(entry.isFile(),'Unexpected link or special file '+name)
   if(name!=='MANIFEST.json')files.push(name)
  }
 }
}
walk()
assert.deepEqual(files.sort(),manifest.files.map(file=>file.path),'Inventory changed')
const checked=new Set(files).add('MANIFEST.json')
let links=0
function audit(name,text){
 const normalized=(name+'\n'+text).replace(/%([0-9a-f]{2})/gi,(_,hex)=>String.fromCharCode(parseInt(hex,16))).normalize('NFKC').replace(/[\u200b-\u200d\ufeff]/g,'')
 for(const pattern of blocked)assert(!pattern.test(normalized),'Excluded term in '+name)
 // Namespaces identify markup. Neither is a network destination.
 const content=normalized.replaceAll('\\/','/').replace(/http[:]\/\/www\.w3\.org\/(?:1999\/xhtml|2000\/svg)(?![a-z0-9./_-])/gi,'')
 assert(!/(?:https?|wss?|ftp):(?:\\?\/){2}[\w\[]|(?:href|src)\s*=\s*["']\/\/|www\.[a-z0-9-]+\./i.test(content),'External address in '+name)
 assert(!/(?:[a-z]:[\\/]+Users[\\/]|\/(?:Users|home)\/[^/]+\/|-----BEGIN (?:RSA |OPENSSH |EC )?PRIVATE KEY-----)/i.test(content),'Local path or private key marker in '+name)
}
for(const {path:name,size,sha256} of manifest.files){
 const data=read(name)
 assert(data.length===size&&digest(data)===sha256,'Changed release file '+name)
 if(name.endsWith('.zip'))continue
 let text=new TextDecoder('utf-8',{fatal:true}).decode(data)
 // Verify the three README downloads and check their targets against the local inventory.
 if(name==='README.md'){
  for(const agent of ['Codex','Claude','Grok']){
   const file='EverFeel-'+agent+'.zip'
   const direct='](https:'+'//raw.githubusercontent.com/EvermootLLC/everfeel/main/'+file+')'
   assert(text.includes(direct),'Missing direct download for '+agent)
   text=text.replace(direct,']('+file+')')
  }
 }
 // The repository license contains two Apache attribution URLs.
 audit(name,name==='LICENSE'?text.replace(/^\s*http[:]\/\/www\.apache\.org\/licenses\/(?:LICENSE-2\.0)?\s*$/gm,''):text)
 if(name.endsWith('.md')){
  for(const [,link] of text.matchAll(/\]\(([^)\n]+)\)/g)){
   const file=link.split('#')[0]
   if(file)assert(checked.has(path.posix.join(path.posix.dirname(name),file)),'Broken link in '+name+' to '+link)
   links++
  }
 }
}
for(const [file,folder,source] of [['EverFeel-kit.zip','everfeel','everfeel/'],['EverFeel-Skill.zip','EverFeel-Skill','FEEL-Lab/skill/'],
 ['EverFeel-Codex.zip','everfeel','FEEL-Lab/skill/everfeel/'],['EverFeel-Claude.zip','everfeel','FEEL-Lab/skill/everfeel/'],
 ['EverFeel-Grok.zip','everfeel','FEEL-Lab/skill/everfeel/']]){
 const expected=files.filter(f=>f.startsWith(source)&&!((file==='EverFeel-Claude.zip'||file==='EverFeel-Grok.zip')&&f.startsWith(source+'agents/')))
 const zip=read(file),parts=Object.create(null)
 let offset=0
 while(zip.readUInt32LE(offset)===0x04034b50){
  const size=zip.readUInt32LE(offset+18),n=zip.readUInt16LE(offset+26)
  assert.equal(zip.readUInt16LE(offset+8),0,'Expected stored ZIP members')
  offset+=30
  const entry=zip.subarray(offset,offset+n).toString()
  offset+=n
  const name=entry.slice(folder.length+1)
  assert(entry.startsWith(folder+'/')&&checked.has(source+name)&&!(name in parts),'Unexpected ZIP member '+entry)
  assert(read(source+name).equals(zip.subarray(offset,offset+size)),'ZIP file mismatch '+entry)
  parts[name]=read(source+name).toString()
  offset+=size
 }
 assert.deepEqual(Object.keys(parts).map(f=>source+f).sort(),expected)
 assert(zip.equals(Buffer.from(kitZip(parts,folder))),'ZIP directory or checksum mismatch '+file)
 const instruction=parts['SKILL.md']??parts['everfeel/SKILL.md']??parts['AGENTS.md']
 assert(instruction.includes('No permanent objects or gameplay changes without the player’s explicit permission.'), 'Missing player permission rule in '+file)
 console.log('PASS',file,Object.keys(parts).length,'members')
}
const notice=read('THIRD-PARTY-NOTICES.md').toString()
const license=notice.slice(notice.indexOf('The MIT License')).trim()
assert(license.includes('three.js authors')&&license.includes('Permission is hereby granted'))
const mark=encodeURIComponent(read('FEEL-Lab/infinity.svg').toString().trim())
const video=read('FEEL-Lab/video.js').toString().match(/data:video\/webm[^"]+/)[0]
for(const name of ['EverFeel.html','EverFeel-example.html']){
 const html=read(name).toString()
 assert(html.includes(license)&&html.includes('SPDX-License-Identifier: MIT'),'License missing from '+name)
 assert(html.includes(mark)&&html.includes(video),'Missing embedded asset in '+name)
 // Embedded kit documentation contains code samples, including local script tags.
 const markup=html.replace(/(<script\b[^>]*>)[\s\S]*?<\/script>/gi,'$1</script>')
 assert(!/<(?:script|img|iframe|source|audio|video|embed|track|link)\b[^>]*\b(?:src|href|poster)\s*=\s*["'](?!data:|#)/i.test(markup),'Non-embedded resource in '+name)
 // The inline SVG uses percent-encoded fragment identifiers for its gradients.
 assert(!/@import\s|url\(\s*["']?(?!["']|data:|#|%23)[^)"'\s]/i.test(markup),'Non-embedded stylesheet or image in '+name)
}
const profile=JSON.parse(read('everfeel/game-profile.json'))
assert.deepEqual(profile,{version:1,bindings:{},routes:{}},'Game-specific bindings in public kit')
const preset=JSON.parse(read('FEEL-Lab/Hyper-Swarm.everfeel.json'))
assert.equal(preset.clips.length,72,'Incomplete studio demo preset')
const pkg=JSON.parse(read('FEEL-Lab/package.json'))
for(const script of Object.values(pkg.scripts)){
 for(const [,name] of script.matchAll(/\bnode\s+([\w./-]+\.cjs)\b/g)){
  assert(checked.has('FEEL-Lab/'+name),'Missing script '+name)
 }
}
for(const [name,version] of Object.entries(pkg.devDependencies))assert.equal(manifest.toolchain[name],version)
const catalog=JSON.parse(read('FEEL-Lab/catalog.json'))
assert.equal(catalog.length,205)
assert.equal(new Set(catalog).size,205)
assert.equal(new Set(catalog.map(s=>s.split('/')[0])).size,22)
console.log('PASS',files.length,'file digests,',links,'documentation links, embedded resources and notices')
