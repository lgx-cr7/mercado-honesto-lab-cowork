import { describe, expect, it } from 'vitest';
import { findProblems } from '../../scripts/check-content.mjs';

// Os exemplos são montados em tempo de execução para que este arquivo não contenha padrões reais.
const cpf = ['123', '456', '789'].join('.') + '-' + '09';
const cnpj = ['12', '345', '678'].join('.') + '/0001-' + '95';
const key = 'sk' + '_live_' + 'a1b2c3d4e5f6g7h8';

describe('findProblems', () => {
  it('accepts plain fictional text', () => {
    expect(findProblems('a.js', 'Mercado Honesto Lab, loja parceira, ana@example.com')).toEqual([]);
  });

  it('flags a CPF-shaped number', () => {
    expect(findProblems('a.md', `cpf ${cpf}`).map((p) => p.rule)).toContain('cpf');
  });

  it('flags a CNPJ-shaped number', () => {
    expect(findProblems('a.md', `cnpj ${cnpj}`).map((p) => p.rule)).toContain('cnpj');
  });

  it('flags a secret-like key', () => {
    expect(findProblems('a.js', `const x = "${key}";`).map((p) => p.rule)).toContain(
      'chave_secreta',
    );
  });

  it('flags a real-looking email address but not example domains', () => {
    const real = ['pessoa', 'exemplo', 'com'].join('@').replace('exemplo', 'empresa') + '.br';
    expect(findProblems('a.md', real).map((p) => p.rule)).toContain('email');
    expect(findProblems('a.md', 'x@example.com').map((p) => p.rule)).toEqual([]);
  });

  it('reports the line number', () => {
    const problems = findProblems('a.md', `ok\n${cpf}`);
    expect(problems[0].line).toBe(2);
  });
});
