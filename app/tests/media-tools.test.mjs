import test from 'node:test';
import assert from 'node:assert/strict';
import {parseMediaLink,selectXMedia,safeVideoUrl} from '../src/media-source.js';
import {isNcm,unpackNcm,identifyAudio} from '../src/ncm.js';
import {fixture} from './media-tools.fixture.mjs';

test('official platform share links with text and direct file allowlist',()=>{
 assert.deepEqual(parseMediaLink('原文 https://x.com/kazusawqgg/status/2137094912646537616/video/1').id,'2137094912646537616');
 assert.equal(parseMediaLink('复制打开抖音 https://v.douyin.com/ABcd34/').platform,'douyin');
 assert.equal(parseMediaLink('https://www.bilibili.com/video/BV1XXa3c4/').platform,'bilibili');
 assert.equal(parseMediaLink('https://video.twimg.com/tweet_video/test.mp4').kind,'direct');
 assert.throws(()=>parseMediaLink('https://x.com.evil.example/name/status/2137094912646537616'));
 assert.throws(()=>parseMediaLink('https://abc:x@x.com/foo/status/2137094912646537616'));
 assert.throws(()=>parseMediaLink('https://127.0.0.1/file.mp4'));
 assert.equal(safeVideoUrl('https://video.twimg.com.evil.test/video.mp4'),null);
});
test('select X validates status, creator visibility and video protocol',()=>{
 const link=parseMediaLink('https://x.com/kazusawqgg/status/2137094912646537616/video/1');
 const m={type:'gif',id:'4',width:240,height:470,url:'https://video.twimg.com/tweet_video/example.mp4',formats:[{url:'https://video.twimg.com/tweet_video/example.mp4',bitrate:0}]};
 const data={code:200,tweet:{id:link.id,author:{protected:false},media:{all:[m]}}};
 assert.equal(selectXMedia(data,link)[0].formats.length,1);
 assert.throws(()=>selectXMedia({...data,tweet:{...data.tweet,author:{protected:true}}},link));
 assert.deepEqual(selectXMedia({...data,tweet:{...data.tweet,media:{all:[{type:'gif',url:'https://evil.test/video.mp4'}]}}},link),[]);
});
test('local standard NCM, exact MP3 and FLAC bytes and corrupt header rejection',()=>{
 const rawMp3=Buffer.from([0x49,0x44,0x33,4,0,0,0,0,0,0,1,2,3]);
 const rawFlac=Buffer.from([0x66,0x4c,0x61,0x43,0,0,0,0,5,4,3]);
 for(const [raw,format] of [[rawMp3,'mp3'],[rawFlac,'flac']]){
  const f=fixture(raw);assert.equal(isNcm(f),true);
  let out=unpackNcm(f);assert.equal(out.format,format);assert.deepEqual(Buffer.from(out.bytes),raw);
 }
 assert.deepEqual(Buffer.from(unpackNcm(fixture(rawFlac,{coverFrame:7680,coverSize:0})).bytes),rawFlac);
 assert.deepEqual(Buffer.from(unpackNcm(fixture(rawMp3,{coverFrame:1024,coverSize:200})).bytes),rawMp3);
 assert.throws(()=>unpackNcm(fixture(rawFlac,{coverFrame:20,coverSize:21})));
 assert.throws(()=>unpackNcm(Buffer.from('CTENFDAM')));
 assert.throws(()=>unpackNcm(Buffer.from('other')));
 assert.equal(identifyAudio(Buffer.from('not audio')),'');
});
