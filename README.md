# Finanjay

Controle mensal de faturas emprestadas, reservas e recebimentos. App privado, com um único usuário.

- Cálculos: `src/domain`, em funções puras e valores em centavos

## Rodar

```bash
npm install
cp .env.example .env.local   # preencher com os dados do Supabase
npm run dev
```

| Variável | Uso |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | app (as únicas que vão para a hospedagem) |
| `SUPABASE_SECRET_KEY`, `SUPABASE_DB_URL` | scripts e migrations |
| `SEED_EMAIL` | conta que recebe a carga de dezembro |
| `E2E_EMAIL`, `E2E_PASSWORD` | conta de teste, **apagada a cada execução dos testes** |

No Supabase, deixe o cadastro público desligado (Authentication > Sign In / Providers).

## Banco

As migrations ficam em `supabase/migrations`. Para aplicar:

```bash
npx supabase db push --remote="$SUPABASE_DB_URL"
```

Ao mudar uma tabela ou função, atualize também `src/data/database.types.ts`.

## Testes

```bash
npm test              # regras e banco (Postgres em memória)
npm run typecheck
npm run lint
npm run test:e2e      # navegador; na primeira vez: npx playwright install --with-deps chromium
```
