# Em Dia

App pessoal para acompanhar treino, dieta, pressão arterial e medidas pelo celular.
Vite + React + TypeScript + Tailwind, Supabase (Postgres + login), PWA, deploy na Vercel.

## Rodar no computador

```bash
npm install
cp .env.example .env   # preencha com os dados do Supabase (passo 1 abaixo)
npm run dev            # abre em http://localhost:5173
npm test               # regras de negócio (pressão, remarcar, sugestão de carga…)
```

## 1. Supabase

1. Crie um projeto em <https://supabase.com> (região São Paulo).
2. **Project Settings → API**: copie a *Project URL* e a chave *anon public* para o `.env`.
3. **SQL Editor → New query**: cole e rode, nesta ordem:
   1. `supabase/migrations/20261216000000_esquema_inicial.sql` (tabelas + RLS)
   2. `supabase/seed.sql` (cria a função que preenche os dados iniciais)
4. **Authentication → URL Configuration**: em *Site URL* coloque a URL da Vercel
   (ou `http://localhost:5173` enquanto testa) e adicione as duas em *Redirect URLs*.
5. (Opcional) **Authentication → Providers → Email**: desligue *Confirm email* se não
   quiser confirmar o e-mail ao criar a conta.

Crie sua conta pelo próprio app. No primeiro login o app chama
`popular_dados_iniciais()`, que preenche rotina, catálogo de exercícios, dieta, as 33
medições de pressão do `leituras.json`, as medidas e o checklist do mês 1 **para a sua
conta**. Rodar de novo não duplica nada.

Com a Supabase CLI, o equivalente é `supabase link` + `supabase db push` e depois rodar o
`seed.sql` no SQL Editor (ou `psql`).

Se mudar o `leituras.json`, regenere o bloco da pressão no seed com
`npm run gerar-seed-pressao`.

## 2. Vercel

1. Suba o repositório para o GitHub.
2. Em <https://vercel.com/new> importe o repositório (framework: Vite, detectado sozinho).
3. Em **Settings → Environment Variables** cadastre `VITE_SUPABASE_URL` e
   `VITE_SUPABASE_ANON_KEY` e faça *Redeploy*.
4. Volte ao Supabase (passo 1.4) e coloque a URL da Vercel em *Site URL*.

O `vercel.json` já faz as rotas do React funcionarem ao recarregar a página.

## 3. No celular

- **iPhone (Safari)**: abra a URL da Vercel → botão Compartilhar → *Adicionar à Tela de Início*.
- **Android (Chrome)**: abra a URL → menu ⋮ → *Instalar app* (ou *Adicionar à tela inicial*).

Para testar no celular antes do deploy, com o PC e o celular no mesmo Wi-Fi:
`npm run dev` mostra um endereço *Network* (ex.: `http://192.168.0.10:5173`); abra-o no
celular. A instalação como app só funciona em HTTPS, ou seja, pela URL da Vercel.

## Decisões e regras

- **Segurança**: todas as tabelas têm RLS (`user_id = auth.uid()`), o papel anônimo não
  acessa nada, e um gatilho impede apontar para linhas de outro usuário. O service worker
  não guarda dados de saúde em cache.
- **Plano**: começa em 04/01/2027 (tabela `perfil`, coluna `inicio_plano`). Meses são
  blocos de 4 semanas; antes do início, vale o mês 1 e a semana 1 da corrida como prévia.
- **Pressão**: classificação pela Diretriz Brasileira 2020, pela pior entre máxima e mínima;
  a partir de 180/110 aparece o aviso com o SAMU 192. O `leituras.json` não tem horário,
  então as medições de cada dia receberam 07:30, 12:30, 18:00, 21:00 e 22:30, na ordem original.
- **Treinos**: as sessões da semana atual e das futuras são criadas sozinhas a partir da
  rotina. Remarcar grava `movido_de`; "empurrar os seguintes" anda um dia sem passar de
  domingo; "juntar" faz a versão curta (2 séries) no dia do outro treino.
- **Carga**: com 12 repetições em todas as séries, sugere +2 kg (halteres e barra) ou +5 kg
  (máquinas e polias).
- **Dieta**: kcal e proteína de cada opção são estimativas (tabela `dieta_opcoes`).
- Colunas além das pedidas: `perfil` (nome, metas, MAPA, início do plano),
  `sessoes_treino.semana/horario/juntado_com/trocas/extras`, `rotina.horario/ativo`
  e `esteira.feita`.
