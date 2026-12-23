# Mercado Honesto Lab

Repositório **público** de estudo e prévia. Tudo aqui usa **dados fictícios**.

## O que é

Um mercado sem caixa: a pessoa usa a digital (ou QR Code) para entrar nos freezers e na prateleira.
Embaixo de cada fileira há uma balança: se sai 370 g, saiu 1 item; se volta, foi devolvido.

Modos de cobrança:

- **Sugerir e a pessoa confirma** (recomendado): a balança sugere, a pessoa confirma ou corrige.
- **Cobrar sozinho**: só quando o peso bate com um número inteiro de itens.

Peso que não bate sempre vira dúvida e pede confirmação.

## Como ver a prévia

```bash
npm install
npm run serve
```

Abra `http://localhost:4173/web/index.html` no navegador (celular ou computador, tema claro ou escuro).

## Pastas

- `src/` — lógica pura: peso, sessão, cobrança em centavos, fila, sensores, regras.
- `web/` — a prévia clicável (usa a lógica de `src/`).
- `tests/` — testes de unidade, de propriedade, de navegador e de acessibilidade.
- `scripts/` — servidor local e verificações (conteúdo proibido, links).
- `.github/workflows/` — a integração contínua (roda só nas máquinas do GitHub).

## Comandos

| Comando                 | O que faz                                                                       |
| ----------------------- | ------------------------------------------------------------------------------- |
| `npm test`              | Testes de unidade e de propriedade, com cobertura mínima de 95%                 |
| `npm run test:e2e`      | Testes no navegador (precisa instalar os navegadores: `npx playwright install`) |
| `npm run lint`          | Confere erros de código                                                         |
| `npm run format:check`  | Confere a formatação                                                            |
| `npm run check:content` | Procura nomes proibidos, CPF/CNPJ, e-mails reais e chaves                       |
| `npm run check:links`   | Confere links locais                                                            |
| `npm run check:html`    | Valida o HTML da prévia                                                         |
| `npm run mutation`      | Testes de mutação (os testes precisam pegar erros de propósito)                 |

## Dados e privacidade

- Nenhum nome real de empresa, pessoa, marca ou loja parceira entra neste repositório.
- Nunca commite chaves, senhas, CPF ou dados de banco.
- Os nomes proibidos ficam fora do repositório, numa lista local (veja `scripts/check-content.mjs`).

## Em aberto

- Se a pessoa sai sem confirmar, a recomendação é cobrar o que a balança viu e avisar no celular. Ainda é decisão a tomar.
