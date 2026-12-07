import {cp, readFile, writeFile} from 'node:fs/promises';

const dir = 'institution-logos';
const manifest = JSON.parse(await readFile(`${dir}/manifest.json`, 'utf8'));
for (const logo of manifest) {
  if (!/^[a-z0-9-]+\.png$/.test(logo.file)) throw Error('Arquivo de logo inválido: '+logo.file);
  await cp(`${dir}/${logo.file}`, `dist/${dir}/${logo.file}`);
}
for (const file of ['picker.js', 'picker.css']) await cp(`${dir}/${file}`, `dist/${dir}/${file}`);
const payload = manifest.map(({source,label,name,file}) => ({source,label,name,src: `${dir}/${file}`}));
await writeFile(`dist/${dir}/data.js`, 'window.MONOFY_INSTITUTION_LOGOS = '+JSON.stringify(payload)+';\n');
const index = await readFile('dist/index.html', 'utf8');
if (!index.includes('id="logo-gallery-modal"') || !index.includes('</head>') || !index.includes('</body>')) {
  throw Error('A galeria de logos clássica mudou.');
}
await writeFile('dist/index.html', index
  .replace('</head>', '<link rel="stylesheet" href="institution-logos/picker.css">\n</head>')
  .replace('</body>', '<script src="institution-logos/data.js"></script>\n<script src="institution-logos/picker.js"></script>\n</body>'));
