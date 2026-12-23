// Confere links locais (arquivos e imagens) da página e dos documentos. Links externos ficam de fora para não depender da rede.
import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));
const FILES = ['README.md', 'CLAUDE.md', 'web/index.html'];
const EXTERNAL = /^(?:[a-z]+:|\/\/|#)/i;

export function localTargets(text, isHtml) {
  const re = isHtml ? /\b(?:href|src)="([^"]+)"/g : /\]\(([^)\s]+)\)/g;
  return [...text.matchAll(re)].map((m) => m[1]).filter((t) => !EXTERNAL.test(t));
}

export function brokenTargets(file, text, exists = existsSync) {
  const isHtml = file.endsWith('.html');
  return localTargets(text, isHtml)
    .map((t) => t.split('#')[0].split('?')[0])
    .filter((t) => t !== '')
    .filter((t) => !exists(resolve(ROOT, dirname(file), t)))
    .map((t) => ({ file, target: t }));
}

function main() {
  const broken = [];
  for (const file of FILES) {
    if (!existsSync(resolve(ROOT, file))) continue;
    broken.push(...brokenTargets(file, readFileSync(resolve(ROOT, file), 'utf8')));
  }
  if (broken.length > 0) {
    for (const b of broken) console.error(`${b.file}: link quebrado -> ${b.target}`);
    process.exit(1);
  }
  console.log('Links locais ok.');
}

if (import.meta.url === `file://${process.argv[1]}`) main();
