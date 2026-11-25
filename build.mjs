import { build } from 'esbuild';
import { readFile, writeFile, mkdir } from 'node:fs/promises';

await mkdir('dist',{recursive:true});
await build({entryPoints:['src/main.js'],bundle:true,format:'iife',target:'es2020',outfile:'dist/app.js',minify:true,legalComments:'inline'});
const typeface=JSON.parse(await readFile('node_modules/three/examples/fonts/gentilis_regular.typeface.json','utf8'));
const notices=[await readFile('node_modules/three/LICENSE','utf8'),typeface.original_font_information.license_description].join('\n\n');
const template=(await readFile('src/index.html','utf8')).replace('</head>',`<!-- Third-party notices\n${notices.replace(/--/g,'–')} -->\n</head>`);
const script=await readFile('dist/app.js','utf8');
const favicon=await readFile('src/favicon.svg');
await writeFile('dist/favicon.svg',favicon);
await writeFile('dist/social-preview.png',await readFile('src/social-preview.png'));
await writeFile('dist/index.html',template.replace('<!-- APP -->','<script src="./app.js"></script>'));
await writeFile('dist/tec-caal.html',template.replace('./favicon.svg',`data:image/svg+xml;base64,${favicon.toString('base64')}`).replace('<!-- APP -->',()=>`<script>${script.replace(/<\/script/gi,'<\\/script')}</script>`));
console.log('Built dist/index.html and standalone dist/tec-caal.html');
