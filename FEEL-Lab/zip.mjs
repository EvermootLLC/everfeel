// Deterministic stored ZIP. Preserve nested archives byte for byte.
const table=Uint32Array.from({length:256},(_,n)=>{
 for(let i=0;i<8;i++)n=(n>>>1)^((n&1)?0xedb88320:0)
 return n
})
function header(...values){
 const out=new Uint8Array(values.reduce((n,[bytes])=>n+bytes,0)),view=new DataView(out.buffer)
 let offset=0
 for(const [size,n] of values){
  if(size===4)view.setUint32(offset,n,true)
  else view.setUint16(offset,n,true)
  offset+=size
 }
 return out
}
export function forSequence(files,preset,profile){
 const code=files['standalone.js'].split('\nglobalThis.EverFeel.preset=')[0].split('\nglobalThis.EverFeel.profile=')[0]
 const mapping=profile??{version:1,bindings:{},routes:{}}
 const safe=JSON.stringify(preset).replaceAll('<','\\u003c')
 return {...files,'current.everfeel.json':JSON.stringify(preset,null,2)+'\n',
  'standalone.js':code+'\nglobalThis.EverFeel.profile='+JSON.stringify(mapping).replaceAll('<','\\u003c')+';\nglobalThis.EverFeel.preset='+safe+';\n'}
}
export function kitZip(files,folder='everfeel'){
 const encoder=new TextEncoder(),body=[],directory=[]
 let offset=0,length=0
 for(const [name,content] of Object.entries(files)){
  const path=encoder.encode(folder+'/'+name)
  const data=content instanceof Uint8Array?content:encoder.encode(content)
  let crc=-1
  for(const byte of data)crc=(crc>>>8)^table[(crc^byte)&255]
  const fields=[[2,20],[2,2048],[2,0],[2,0],[2,33],[4,~crc],[4,data.length],[4,data.length],[2,path.length],[2,0]]
  const local=header([4,0x04034b50],...fields)
  const central=header([4,0x02014b50],[2,20],...fields,[2,0],[2,0],[2,0],[4,0],[4,offset])
  body.push(local,path,data);directory.push(central,path)
  offset+=local.length+path.length+data.length;length+=central.length+path.length
 }
 const count=directory.length/2
 const end=header([4,0x06054b50],[2,0],[2,0],[2,count],[2,count],[4,length],[4,offset],[2,0])
 const result=new Uint8Array(offset+length+end.length)
 let at=0
 for(const bytes of [...body,...directory,end]){result.set(bytes,at);at+=bytes.length}
 return result
}
