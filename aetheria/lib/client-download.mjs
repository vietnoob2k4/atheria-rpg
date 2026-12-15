import { readFile } from 'node:fs/promises';

export function publicGameUrl(value) {
  if(!value) return '';
  const u=new URL(value);
  const host=u.hostname.replace(/^\[|\]$/g,'');
  if(u.protocol!=='https:' || u.username || u.password || u.search || u.hash || u.pathname!=='/' || host==='localhost' || host==='::1' || /^(127\.|10\.|192\.168\.|169\.254\.|0\.|172\.(1[6-9]|2\d|3[01])\.)/.test(host)) throw Error('A public HTTPS game origin is required');
  return u.origin;
}
function crc32(bytes) {
  let crc=0xffffffff;
  for(const byte of bytes) {
    crc^=byte;
    for(let bit=0;bit<8;bit++) crc=(crc>>>1) ^ (crc&1?0xedb88320:0);
  }
  return (crc^0xffffffff)>>>0;
}
// Standard uncompressed ZIP: no runtime dependency or platform-specific zip command.
export function zipFiles(files) {
  const local=[],central=[];let offset=0;
  for(const [name,content] of files) {
    const filename=Buffer.from(name),data=Buffer.from(content),checksum=crc32(data);
    const h=Buffer.alloc(30);h.writeUInt32LE(0x04034b50);h.writeUInt16LE(20,4);h.writeUInt16LE(0x21,12);
    h.writeUInt32LE(checksum,14);h.writeUInt32LE(data.length,18);h.writeUInt32LE(data.length,22);h.writeUInt16LE(filename.length,26);
    local.push(h,filename,data);
    const c=Buffer.alloc(46);c.writeUInt32LE(0x02014b50);c.writeUInt16LE(20,4);c.writeUInt16LE(20,6);c.writeUInt16LE(0x21,14);
    c.writeUInt32LE(checksum,16);c.writeUInt32LE(data.length,20);c.writeUInt32LE(data.length,24);c.writeUInt16LE(filename.length,28);c.writeUInt32LE(offset,42);
    central.push(c,filename);offset+=h.length+filename.length+data.length;
  }
  const directory=Buffer.concat(central),end=Buffer.alloc(22);end.writeUInt32LE(0x06054b50);end.writeUInt16LE(files.length,8);end.writeUInt16LE(files.length,10);end.writeUInt32LE(directory.length,12);end.writeUInt32LE(offset,16);
  return Buffer.concat([...local,directory,end]);
}
export async function createClientArchive(serverUrl='') {
  const url=publicGameUrl(serverUrl),names=['index.html','launcher.js','play.sh','play.bat','README.txt'];
  const files=await Promise.all(names.map(async name=>[name,await readFile(new URL('../client/'+name,import.meta.url))]));
  files.push(['server-config.js',`window.AETHERIA_SERVER_URL = ${JSON.stringify(url)};\n`]);
  return zipFiles(files);
}
