// Spojí appku do jedného súboru dist/kikin-klavir.html, ktorý funguje aj bez internetu.
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..'), rd = f => fs.readFileSync(path.join(root, f), 'utf8');
const html = rd('index.html').replace('<link rel="stylesheet" href="style.css">', () => `<style>\n${rd('style.css')}</style>`)
  .replace(/<script src="([^"]+)"><\/script>/g, (_, f) => `<script>\n${rd(f)}</script>`);
fs.mkdirSync(path.join(root, 'dist'), { recursive: true }); fs.writeFileSync(path.join(root, 'dist/kikin-klavir.html'), html);
