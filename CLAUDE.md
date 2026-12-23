# Regras deste repositório

Este repositório é **público**. Tudo deve ser fictício.

## Dados

- Nunca escreva nomes reais de empresas, coworkings, lojas parceiras, sistemas, marcas de produto, pessoas reais, números de tickets, endereços, chaves, CPF, CNPJ ou dados bancários.
- Use nomes genéricos: "Mercado Honesto Lab", "loja parceira", "Refrigerante de cola", "Ana Exemplo".
- E-mails só em domínios de exemplo (`example.com`).

## Mercado

- Três pontos: freezer de bebida, freezer de comida e prateleira de snacks.
- Identificação por digital (um leitor por ponto) ou QR Code. A digital nunca sai do sistema que identifica.
- Freezer: a digital destrava a porta. Prateleira: só identifica.
- Balança embaixo de cada fileira, com um produto por fileira. Não existe balança de caixa.
- Modo padrão: "sugerir e a pessoa confirma". O modo "cobrar sozinho" é opcional.
- Peso que não bate vira dúvida e sempre pede confirmação.
- Sensor de temperatura em cada freezer: freezer quente não abre e avisa a equipe. Também há temperatura ambiente e umidade.
- Pessoas de exemplo: uma com tudo certo, uma sem forma de pagamento (não libera), um visitante sem digital (usa QR Code).
- Loja parceira: eventos com número de sessão (não cobra duas vezes) e fila quando a loja está fora do ar.
- Em aberto: o que fazer quando a pessoa sai sem confirmar.

## Código

- Lógica pura em `src/`, sem acesso a DOM ou rede. A prévia em `web/` só liga a tela a essa lógica.
- Dinheiro sempre em centavos (inteiros).
- Antes de mudar comportamento: escreva o teste primeiro e veja falhar.
- Nunca desligue, pule ou afrouxe um teste para passar.

## Integração contínua

- Workflows só rodam nas máquinas do GitHub.
- `permissions` só de leitura (o mínimo); a exceção é o CodeQL, que precisa de `security-events: write` para enviar resultados.
- Nunca use `pull_request_target`. Nunca use segredos.
- Ações fixadas por SHA de commit.
- O teste de conteúdo reprova nomes proibidos, CPF/CNPJ, e-mails reais e chaves.

## Idioma

- Documentos e interface em português do Brasil. Nomes técnicos no código podem ser em inglês.
