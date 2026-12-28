import {createCipheriv} from 'node:crypto';
function len(n){let b=Buffer.alloc(4);b.writeUInt32LE(n);return b;}
function fixture(raw, {coverFrame=0, coverSize=0}={}) {
  const secret=Buffer.from('local-synthetic-fixture-key');
  const cipher=createCipheriv('aes-128-ecb',Buffer.from('687a4852416d736f356b496e62617857','hex'),null);
  const encrypted=Buffer.concat([cipher.update(Buffer.concat([Buffer.from('neteasecloudmusic'),secret])),cipher.final()]).map(v=>v^100);
  const box=Array.from({length:256},(_,i)=>i);let j=0;
  for(let i=0;i<256;i++){j=(j+box[i]+secret[i%secret.length])%256;const t=box[j];box[j]=box[i];box[i]=t;}
  const payload=Buffer.from(raw.map((v,i)=>{let t=(i+1)%256;return v^box[(box[t]+box[(box[t]+t)%256])%256];}));
  return Buffer.concat([Buffer.from('CTENFDAM'),Buffer.alloc(2),len(encrypted.length),encrypted,len(0),Buffer.alloc(5),len(coverFrame),len(coverSize),Buffer.alloc(coverFrame),payload]);
}
export {fixture};