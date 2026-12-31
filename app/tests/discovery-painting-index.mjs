// Rebuild the compact in-place detail index from the canonical gallery manifest.
import {readFile,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {paintings} from '../src/discovery-paintings.js';
const contents=JSON.parse(await readFile(new URL('../public/exhibitions/art-wall/manifest.json',import.meta.url),'utf8'));
const works=new Map(contents.works.map(w=>[w.id,w]));
const periods=new Map(contents.periods.map(p=>[p.id,p.label||p.id]));
const index=Object.fromEntries(paintings.map(card=>{
 const w=works.get(card.id);assert.ok(w,w?.id||card.id);
 const i=w.image;assert.equal(i.status,'verified');assert.ok(['CC0','Public domain'].includes(i.license));assert.ok(!i.rightsRestriction);
 const path=i.detailUrl||i.url||i.thumbnailUrl;assert.ok(path);
 assert.equal(card.image,'/exhibitions/art-wall/'+i.thumbnailUrl);
 assert.ok(w.museumUrl||w.textSourceUrl);
 return [w.id,{title:w.title,artist:w.artist,date:w.date,periodLabel:periods.get(w.period)||w.period,medium:w.medium||'',museum:w.museum,detail:'/exhibitions/art-wall/'+path,license:i.license,credit:i.credit||'',museumUrl:w.museumUrl||w.textSourceUrl,sourceUrl:i.sourceUrl,licenseUrl:i.licenseUrl}];
}));
const target=new URL('../src/discovery-painting-index.js',import.meta.url);
const generated='// Generated from gallery manifest by tests/discovery-painting-index.mjs. Do not hand-edit.\nexport const paintingIndex = '+JSON.stringify(index,null,2)+';\n';
if(process.argv.includes('--write'))await writeFile(target,generated);
else assert.equal(await readFile(target,'utf8'),generated,'Gallery data changed. Run node tests/discovery-painting-index.mjs --write');
console.log('Canonical gallery index verified:',Object.keys(index).length,'paintings;',Buffer.byteLength(generated),'bytes');