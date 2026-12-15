import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import { publicGameUrl,createClientArchive } from '../lib/client-download.mjs';

export function readStoredZip(bytes) {
 const files=new Map();let offset=0;
 while(bytes.readUInt32LE(offset)===0x04034b50) {
   const size=bytes.readUInt32LE(offset+18),nameLength=bytes.readUInt16LE(offset+26),extra=bytes.readUInt16LE(offset+28);
   const name=bytes.subarray(offset+30,offset+30+nameLength).toString();
   const start=offset+30+nameLength+extra;files.set(name,bytes.subarray(start,start+size).toString());offset=start+size;
 }
 assert.equal(bytes.readUInt32LE(offset),0x02014b50);assert.equal(bytes.readUInt32LE(bytes.length-22),0x06054b50);
 return files;
}
test('download contains only portable launcher files and public URL, no credentials or server data',async()=>{
 const files=readStoredZip(await createClientArchive('https://game.example.com'));
 assert.deepEqual([...files.keys()].sort(),['README.txt','index.html','launcher.js','play.bat','play.sh','server-config.js']);
 assert.equal(files.get('server-config.js'),'window.AETHERIA_SERVER_URL = "https://game.example.com";\n');
 assert.ok(files.get('play.bat').includes('index.html'));assert.ok(files.get('play.sh').includes('index.html'));
 const generic=readStoredZip(await createClientArchive());assert.match(generic.get('server-config.js'),/""/);
});
test('download URL must be public HTTPS without embedded secrets',()=>{
 for(const url of ['http://example.com','https://localhost','https://127.0.0.1','https://192.168.1.80','https://10.0.0.1','https://172.16.0.5','https://name:secret@example.com','https://example.com/?token=secret','https://example.com/path','file:///tmp/game']) assert.throws(()=>publicGameUrl(url));
 assert.equal(publicGameUrl('https://game.example.com/'),'https://game.example.com');
});
test('downloaded launcher opens shared HTTPS server and blocks LAN URLs or offline launch',async()=>{
 const code=await readFile(new URL('../client/launcher.js',import.meta.url),'utf8');
 const nodes=new Map(['server-url','message','connect','configured-note'].map(id=>[id,{value:'',textContent:'',addEventListener(type,handler){this.submit=handler;}}]));
 const visits=[],saved=new Map(),navigator={onLine:true};
 vm.runInNewContext(code,{URL,document:{getElementById:id=>nodes.get(id)},localStorage:{getItem:k=>saved.get(k),setItem:(k,v)=>saved.set(k,v)},navigator,window:{AETHERIA_SERVER_URL:'https://game.example.com',location:{assign:url=>visits.push(url)}}});
 const submit=()=>nodes.get('connect').submit({preventDefault(){}});
 assert.equal(nodes.get('server-url').value,'https://game.example.com');submit();assert.deepEqual(visits,['https://game.example.com/']);
 for(const url of ['http://192.168.1.80:4173','https://localhost','javascript:alert(1)']) {nodes.get('server-url').value=url;submit();}
 assert.equal(visits.length,1);navigator.onLine=false;nodes.get('server-url').value='https://game.example.com';submit();assert.equal(visits.length,1);assert.match(nodes.get('message').textContent,/mất mạng/);
});
