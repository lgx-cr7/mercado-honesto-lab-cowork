// Confere o repositório público: nomes proibidos, CPF/CNPJ, e-mails reais e chaves.
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const RULES = [
  { rule: 'cpf', re: /\b\d{3}\.\d{3}\.\d{3}-\d{2}\b/g },
  { rule: 'cnpj', re: /\b\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}\b/g },
  { rule: 'numero_de_11_digitos', re: /(?<![\d.])\d{11}(?![\d.])/g },
  {
    rule: 'email',
    re: /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}/g,
    allow: /@example\.(com|org|net)$/,
  },
  { rule: 'chave_secreta', re: /\b(?:sk|pk|rk)_(?:live|test)_[A-Za-z0-9]{8,}\b/g },
  { rule: 'chave_secreta', re: /\bAKIA[0-9A-Z]{16}\b/g },
  { rule: 'chave_secreta', re: /\bgh[pousr]_[A-Za-z0-9]{20,}\b/g },
  { rule: 'chave_secreta', re: /\bxox[baprs]-[A-Za-z0-9-]{10,}/g },
  { rule: 'chave_secreta', re: /-----BEGIN [A-Z ]*PRIVATE KEY-----/g },
  {
    rule: 'chave_secreta',
    re: /(?:api[_-]?key|secret|token|password|senha)\s*[:=]\s*["'][^"'\s]{8,}["']/gi,
  },
];

// Nomes de empresas e pessoas reais NÃO ficam no repositório. A lista vive só na máquina de quem roda o teste,
// em um arquivo apontado pela variável FORBIDDEN_TERMS_FILE (uma palavra por linha).
export function loadForbiddenTerms(path) {
  if (!path || !existsSync(path)) return [];
  return readFileSync(path, 'utf8')
    .split('\n')
    .map((t) => t.trim())
    .filter((t) => t && !t.startsWith('#'));
}

export function findProblems(file, text, forbiddenTerms = []) {
  const problems = [];
  const lines = text.split('\n');
  lines.forEach((lineText, index) => {
    for (const { rule, re, allow } of RULES) {
      re.lastIndex = 0;
      for (const match of lineText.matchAll(re)) {
        if (allow && allow.test(match[0])) continue;
        problems.push({ file, line: index + 1, rule, sample: '[ocultado]' });
      }
    }
    for (const term of forbiddenTerms) {
      if (lineText.toLowerCase().includes(term.toLowerCase())) {
        problems.push({ file, line: index + 1, rule: 'nome_proibido', sample: '[ocultado]' });
      }
    }
  });
  return problems;
}

const SKIP = new Set([
  '.git',
  'node_modules',
  'coverage',
  'test-results',
  'playwright-report',
  'reports',
]);
const SKIP_FILES = new Set(['package-lock.json']);

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    if (SKIP.has(name)) continue;
    const full = join(dir, name);
    if (statSync(full).isDirectory()) walk(full, out);
    else if (!SKIP_FILES.has(name)) out.push(full);
  }
  return out;
}

function main() {
  const root = fileURLToPath(new URL('..', import.meta.url));
  const terms = loadForbiddenTerms(process.env.FORBIDDEN_TERMS_FILE);
  const problems = [];
  for (const file of walk(root)) {
    const buf = readFileSync(file);
    if (buf.includes(0)) continue; // binário
    problems.push(...findProblems(relative(root, file), buf.toString('utf8'), terms));
  }
  if (problems.length > 0) {
    for (const p of problems) console.error(`${p.file}:${p.line} regra=${p.rule}`);
    console.error(`\n${problems.length} problema(s) encontrado(s).`);
    process.exit(1);
  }
  console.log(`Conteúdo ok. Termos proibidos carregados: ${terms.length}.`);
}

if (import.meta.url === `file://${process.argv[1]}`) main();
