// Standard local NCM container format. Reference: publicly documented
// dragonbreaker233/ncm-converter (MIT), taurusxin/ncmdump; independently written JS.
// Never accesses network, account credentials, subscription or external media.
import CryptoJS from 'crypto-js';
const decoder = new TextDecoder();
const LIMIT = 128 * 1024 * 1024;
const core = CryptoJS.enc.Hex.parse('687a4852416d736f356b496e62617857');
function requireFormat(condition) {
  if (!condition) throw new Error('NCM 文件损坏、版本不支持，或需要额外授权。');
}
export function identifyAudio(bytes) {
  if (bytes.length < 4) return '';
  if (decoder.decode(bytes.subarray(0,4)) === 'fLaC') return 'flac';
  if (decoder.decode(bytes.subarray(0,3)) === 'ID3' || (bytes[0] === 255 && (bytes[1] & 0xe0) === 0xe0 && (bytes[1] & 6) === 2)) return 'mp3';
  if (decoder.decode(bytes.subarray(0,4)) === 'RIFF' && decoder.decode(bytes.subarray(8,12)) === 'WAVE') return 'wav';
  if (decoder.decode(bytes.subarray(0,4)) === 'OggS') return 'ogg';
  if (decoder.decode(bytes.subarray(4,8)) === 'ftyp') return 'm4a';
  return '';
}
export function isNcm(bytes) { return decoder.decode(bytes.subarray(0,8)) === 'CTENFDAM'; }
export function unpackNcm(buffer) {
  const bytes = new Uint8Array(buffer);
  requireFormat(isNcm(bytes) && bytes.length < LIMIT);
  const view = new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  let cursor = 10;
  function take(n) {
    requireFormat(Number.isSafeInteger(n) && n >= 0 && cursor+n <= bytes.length);
    const result = bytes.subarray(cursor,cursor+n); cursor += n; return result;
  }
  function readLength() { const start=cursor; take(4); return view.getUint32(start,true); }
  const keySize=readLength();
  requireFormat(keySize > 16 && keySize <= 65536 && keySize % 16 === 0);
  const encoded=take(keySize).map(v=>v^100);
  const result=CryptoJS.AES.decrypt(CryptoJS.lib.CipherParams.create({ciphertext:CryptoJS.lib.WordArray.create(encoded)}), core, {mode:CryptoJS.mode.ECB,padding:CryptoJS.pad.Pkcs7});
  requireFormat(result.sigBytes>17 && result.sigBytes<=65536);
  const keyBytes=new Uint8Array(result.sigBytes);
  for(let i=0;i<keyBytes.length;i++) keyBytes[i]=result.words[i>>>2] >>> (24-(i%4)*8) & 255;
  requireFormat(decoder.decode(keyBytes.subarray(0,17))==='neteasecloudmusic');
  const key=keyBytes.subarray(17);
  const metaSize=readLength(); requireFormat(metaSize <= 16*1024*1024); take(metaSize);
  take(5); // CRC32 + flag; the following field is the reserved cover frame length.
  const coverFrame=readLength(); const coverSize=readLength(); requireFormat(coverSize <= coverFrame && coverFrame <= 32*1024*1024); take(coverFrame);
  requireFormat(cursor < bytes.length);
  const box=Uint8Array.from({length:256},(_,i)=>i);
  let j=0;
  for(let i=0;i<256;i++) { j=(j+box[i]+key[i%key.length])&255; [box[i],box[j]]=[box[j],box[i]]; }
  const mask=Uint8Array.from({length:256},(_,i)=>{const a=(i+1)&255;return box[(box[a]+box[(a+box[a])&255])&255];});
  const out=bytes.slice(cursor);
  for(let i=0;i<out.length;i++) out[i]^=mask[i&255];
  const format=identifyAudio(out);
  requireFormat(['mp3','flac','wav','ogg','m4a'].includes(format));
  return {bytes:out,format};
}
