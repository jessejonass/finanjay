# Finanjay

Controle mensal para quem empresta o cartão a outras pessoas e precisa saber, no fim do mês, quanto da fatura é seu.

**[Abrir a demonstração](https://finanjay.vercel.app)**: dados fictícios, sem login, e nada é salvo.

![Tela do mês, com o resumo da fatura, as pessoas e os recebimentos](docs/images/month-light.png)

O app substitui uma planilha. Ele soma as faturas, desconta o que cada pessoa comprou e o que já foi separado, e mostra quanto sobra de cada recebimento depois de pagar tudo.

## Rodar a demonstração na sua máquina

Não precisa de conta nem de banco.

```bash
npm install
echo "DEMO_MODE=true" > .env.local
npm run dev
```

Abra http://localhost:3000.

## O que ele faz

- **Pessoas:** compras avulsas, parceladas ou mensais, por cartão. Cada fatura pode ficar paga, não paga ou paga em parte, e o que faltou passa para o mês seguinte.
- **Recebimentos:** cada valor pago reduz o disponível da linha seguinte, até chegar à sobra.
- **Meses:** cada mês é independente. Um mês novo copia só os valores fixos e o que se repete, e um mês fechado não aceita mudanças.
- **Cadastros e anotações:** cartões, bancos e tabelas livres que não entram nos cálculos.
- **Tema claro e escuro**, no computador e no celular.

| Escuro | Celular |
|---|---|
| ![Tela do mês no tema escuro](docs/images/month-dark.png) | <img src="docs/images/month-mobile.png" alt="Tela do mês no celular" width="260"> |

A conta principal:

```
minha fatura = faturas e fixos - pessoas - já separado + o que cobri de outras pessoas
```

## Como foi feito

Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, Supabase (Postgres e Auth), Zod, Vitest e Playwright.

- **Regras sem framework:** os cálculos ficam em `src/domain`, em funções puras e valores em centavos inteiros. Os totais nunca são gravados, são sempre recalculados.
- **O banco também protege:** cada linha só é visível para o dono (RLS), um trigger bloqueia mudanças em mês fechado, e alterações em várias tabelas são funções SQL, para não salvar pela metade.
- **Servidor por padrão:** leitura em Server Components e escrita em Server Actions, todas pelo mesmo caminho de sessão, validação e erro.
- **Demonstração com as regras reais:** só os dados são trocados. As telas e os cálculos são os mesmos do app com banco.

| Pasta | Conteúdo |
|---|---|
| `src/domain` | regras e cálculos |
| `src/data` | leitura do banco e montagem das telas |
| `src/actions` | escrita |
| `src/features`, `src/components` | interface |
| `src/demo` | dados fictícios da demonstração |
| `supabase/migrations` | tabelas, permissões e funções SQL |

## Usar com o seu banco

1. Crie um projeto no [Supabase](https://supabase.com) e copie `.env.example` para `.env.local`.
2. Preencha as variáveis e deixe `DEMO_MODE` vazio.
3. Aplique as migrations, com a URL de conexão do banco: `npx supabase db push --remote="<SUPABASE_DB_URL>"`.
4. Crie seu usuário em Authentication > Users e desligue o cadastro público em Sign In / Providers.

| Variável | Uso |
|---|---|
| `DEMO_MODE` | `true` liga a demonstração e dispensa as outras |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | app |
| `SUPABASE_DB_URL` | migrations, só na sua máquina |
| `E2E_EMAIL`, `E2E_PASSWORD` | conta de teste, **apagada a cada execução dos testes** |

Ao mudar uma tabela ou função, atualize também `src/data/database.types.ts`.

## Testes

```bash
npm test              # regras e banco (Postgres em memória)
npm run typecheck
npm run lint
npm run test:demo     # demonstração no navegador, sem banco
npm run test:e2e      # app completo no navegador, com a conta de teste
```

Na primeira vez no navegador: `npx playwright install --with-deps chromium`.

## Licença

[MIT](LICENSE)
