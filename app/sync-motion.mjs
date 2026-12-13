// Local import of reviewed, standalone Motion Atlas modules. Never read the vault at runtime.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { dress } from './motion-art.mjs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
const here = fileURLToPath(new URL('./public/motion/', import.meta.url));
const source = process.argv[2] ?? process.env.MOTION_ATLAS_DIR;
const base = source ? join(source, 'dist') : here;
const ids = [
  'harmonic',
  'mist',
  'fusion',
  'spring',
  'edge',
  'dock',
  'flip',
  'indicator',
  'orbit',
  'reveal',
  'counter',
  'scramble',
];
const registry = JSON.parse(await readFile(join(base, 'registry.json'), 'utf8'));
if (registry.schemaVersion !== 1) throw Error('Unsupported Motion Atlas format');
const items = ids.map((id) => {
  const row = registry.items.find((item) => item.id === id);
  if (!row || row.module !== `modules/${id}.mjs`) throw Error('Invalid module: ' + id);
  const { note, ...item } = row;
  return { ...item, preview: '../#/interfaces?effect=' + id };
});
const files = await Promise.all(
  items.map(async (item) => {
    const bytes = await readFile(join(base, item.module));
    if (
      createHash('sha256').update(bytes).digest('hex') !== item.sha256 ||
      !bytes.includes('const defaults = ' + JSON.stringify(item.defaults))
    )
      throw Error('Mismatched source: ' + item.id);
    if (!source) return [item.module, bytes];
    const themed = dress(item.id, bytes.toString('utf8'));
    item.upstreamSha256 = item.sha256;
    item.sha256 = createHash('sha256').update(themed).digest('hex');
    return [item.module, themed];
  }),
);
if (source) {
  const { schemaVersion, origin, dependencies, environment, usage } = registry;
  await mkdir(join(here, 'modules'), { recursive: true });
  for (const [file, bytes] of files) await writeFile(join(here, file), bytes);
  await writeFile(
    join(here, 'registry.json'),
    JSON.stringify(
      { schemaVersion, origin: origin + ' / NLQH Lab adaptations', dependencies, environment, usage, items },
      null,
      2,
    ) + '\n',
  );
}
console.log('Verified ' + items.length + ' Motion Atlas modules');
