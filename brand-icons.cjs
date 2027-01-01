const Jimp=require('jimp-compact')
const fs=require('fs')
const icons=require('./node_modules/expo/node_modules/@expo/cli/node_modules/@expo/prebuild-config/build/plugins/icons/withAndroidIcons.js')
async function build(){
const logo=await Jimp.read('logo.png')
function render(n,ratio,background){
 const img=logo.clone().resize(Math.round(n*ratio),Jimp.AUTO)
 return new Jimp(n,n,background).composite(img,Math.round((n-img.bitmap.width)/2),Math.round((n-img.bitmap.height)/2))
}
fs.mkdirSync('branding',{recursive:true})
for (const [name,n,ratio,fill] of [['icon',1024,.84,0xffffffff],['adaptive',1024,.55,0],['favicon',64,.94,0xffffffff]]){
 const img=render(n,ratio,fill)

 fs.writeFileSync('branding/'+name+'.png',fill?opaque(img):await img.getBufferAsync(Jimp.MIME_PNG))
}
for (const [dpi,n] of Object.entries({mdpi:160,hdpi:240,xhdpi:320,xxhdpi:480,xxxhdpi:640})){
 fs.writeFileSync('android/app/src/main/res/drawable-'+dpi+'/splashscreen_logo.png',await render(n,.9,0).getBufferAsync(Jimp.MIME_PNG))
}
await icons.setIconAsync(process.cwd(),{icon:'./branding/icon.png',backgroundColor:'#ffffff',isAdaptive:true})
await icons.configureAdaptiveIconAsync(process.cwd(),'./branding/adaptive.png',null,null,true)
}
build().catch(e=>{console.error(e.message);process.exitCode=1})
const zlib=require('node:zlib')
function opaque({bitmap:{width:n,data}}){
 function chunk(type,bytes){
  const b=Buffer.alloc(12+bytes.length)
  b.writeUInt32BE(bytes.length);b.write(type,4);bytes.copy(b,8)
  b.writeUInt32BE(zlib.crc32(b.subarray(4,-4)),b.length-4)
  return b
 }
 const header=Buffer.alloc(13)
 header.writeUInt32BE(n);header.writeUInt32BE(n,4);header[8]=8;header[9]=2
 const rows=Buffer.alloc(n*(3*n+1))
 for(let i=0;i<n*n;i++)data.copy(rows,1+3*i+Math.floor(i/n),4*i,4*i+3)
 return Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',header),chunk('IDAT',zlib.deflateSync(rows)),chunk('IEND',Buffer.alloc(0))])
}

