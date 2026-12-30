const fs=require('node:fs')
function saveWav(dir,name,pcm){
 const size=pcm.length*2,b=Buffer.alloc(size+44)
 b.write('RIFF');b.writeUInt32LE(size+36,4);b.write('WAVEfmt ',8)
 b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(2,22)
 b.writeUInt32LE(24000,24);b.writeUInt32LE(96000,28);b.writeUInt16LE(4,32)
 b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(size,40)
 pcm.forEach((q,i)=>b.writeInt16LE(q,44+i*2))
 fs.writeFileSync(dir+'/'+name+'.wav',b)
}
module.exports={saveWav}
