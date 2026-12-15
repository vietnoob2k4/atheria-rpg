import { writeFile, mkdir } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { createClientArchive } from '../lib/client-download.mjs';
const args=process.argv.slice(2);
const option=name=>{const i=args.indexOf(name);return i<0?undefined:args[i+1];};
const output=resolve(option('--out') || '../releases/aetheria-online-client.zip');
try {
  const archive=await createClientArchive(option('--url') || process.env.PUBLIC_GAME_URL || '');
  await mkdir(dirname(output),{recursive:true});await writeFile(output,archive);
  console.log(`Online client: ${output}`);
  if(!option('--url') && !process.env.PUBLIC_GAME_URL) console.log('Server not configured yet. Players must enter the public HTTPS URL.');
} catch {console.error('Could not build client. Supply a public HTTPS server origin via --url.');process.exitCode=1;}
