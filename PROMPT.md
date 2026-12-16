# Prompt para o Claude no VS Code: app "Em Dia"

> Como usar: abra uma pasta vazia no VS Code, abra o Claude e anexe as 9 imagens da pasta `telas/`, o arquivo `leituras.json` e este arquivo. Depois cole o texto abaixo (a partir de "Quero que você crie…").

---

Quero que você crie um app web chamado **Em Dia**, para eu acompanhar meu treino, minha dieta, minha pressão arterial e minhas medidas pelo celular. Anexei 9 imagens com o design de cada tela (pasta `telas/`). Siga esse visual o mais fielmente possível.

## 1. Stack e requisitos técnicos

- **Vite + React + TypeScript + Tailwind CSS**.
- **Supabase** para banco de dados (Postgres) e login (e-mail com link mágico ou e-mail e senha).
- **PWA**: manifest, ícone e service worker, para instalar na tela inicial do celular. Funcionar bem em telas de 390 px de largura (mobile first).
- Rotas com React Router. Estado do servidor com TanStack Query.
- Gráficos com Recharts.
- Código organizado em `src/pages`, `src/components`, `src/lib` (cliente Supabase, tipos e helpers), `src/hooks`.
- Todo o texto da interface em **português do Brasil**. Datas no formato dd/mm e horário de Fortaleza (America/Fortaleza).
- **Segurança**: todas as tabelas com **RLS** ativada, e cada usuário só lê e escreve as próprias linhas (`user_id = auth.uid()`). São dados de saúde.
- As chaves do Supabase ficam em `.env` (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`), com um `.env.example` no repositório.

## 2. Visual (tema escuro roxo)

| Token | Valor |
| --- | --- |
| Fundo da tela | `#000000` |
| Cards | `#121216`, borda `rgba(255,255,255,0.08)`, cantos de 16 a 20 px |
| Destaque (degradê) | `linear-gradient(90deg, #5145E5, #793AEC)` |
| Roxo sólido | `#793AEC`; roxo claro `#A78BFA` |
| Texto principal | `#FFFFFF` |
| Texto secundário | `#BDC1C6` |
| Sucesso / Normal / Feito | `#4ADE80` sobre `rgba(74,222,128,0.14)` |
| Alerta / Crise / Descanso | `#F87171` (texto `#FCA5A5`) sobre `rgba(248,113,113,0.12)` |
| Refeição livre | `#FBBF24` sobre `rgba(251,191,36,0.12)` |
| Água | `#60A5FA` |
| Fonte | Inter (400, 500, 700, 800) |

- Botão principal: degradê roxo com texto branco, altura de 48 a 56 px. Em cima de um card em degradê, o botão é branco com texto roxo `#5B2BD6`.
- Barra de navegação fixa embaixo, com 5 abas: **Início, Treino, Dieta, Pressão, Plano**. A aba ativa fica roxa.
- Áreas de toque com no mínimo 44 px. Ícones de traço (lucide-react).

## 3. Telas (veja as imagens)

1. **Início** (`01-inicio.png`): saudação com a data, card em degradê com o **treino de hoje** (nome, equipamentos, progresso, botões "Continuar treino" e "Remarcar"), a semana em bolinhas (feito, hoje, pendente, corrida), um card de pressão (média de 7 dias, com atalho para registrar) e um card de peso (com atalho para Peso e medidas).
2. **Treinos da semana** (`02-treinos-semana.png`): lista de segunda a domingo com o status de cada dia (Feito, Hoje, Movido, Novo dia, Corrida). Botão "Remarcar" em cada treino. Arrastar e soltar para trocar o dia. Botão "Editar rotina" para mudar a divisão fixa. Botão para a evolução das cargas. Navegação entre semanas.
3. **Treino do dia** (`03-treino-do-dia.png`): cronômetro do treino, barra de progresso, e para cada exercício: caixa de "feito", chips com os equipamentos e uma tabela de séries (KG, REPS e um check por série). Mostrar a carga da última vez. O descanso de 90 s começa sozinho ao marcar uma série. Botão "Equipamento ocupado? Trocar" mostra exercícios alternativos. A **esteira** tem tempo (min), velocidade (km/h), inclinação (%) e tipo (Caminhada, Alternado ou Trote). Botões "Adicionar exercício" e "Finalizar treino".
4. **Remarcar treino** (`04-remarcar-treino.png`): uma folha que sobe de baixo, com as opções mover para outro dia (dias rápidos, outra data e horário), juntar com outro treino ou pular esta semana. Tem um interruptor "Empurrar os treinos seguintes", que desloca os próximos treinos um dia para frente.
5. **Dieta** (`05-dieta.png`): metas do dia no topo (calorias, proteína e água; a água tem botão +250 ml) e as 6 refeições com horário. A refeição do horário atual fica aberta, com abas A, B e C mostrando os alimentos. **Não há opção de marcar refeição como feita**, só escolher a opção. Mostra também a data da próxima refeição livre (a cada 15 dias).
6. **Pressão** (`06-pressao.png`): **tudo em uma página só**. No topo, o registro rápido: máxima e mínima (aceita "12/8" ou "120/80" e converte para mmHg), pulso ou braço, etiquetas (Crise, Café, Pós-treino, Pós-banho, Álcool, Dormi mal) e Salvar. Abaixo, o gráfico de 30 dias (máxima e mínima, linha da meta 120/80), as médias (7 dias, geral e MAPA 24 h) e as últimas medições com a classificação.
7. **Peso e medidas** (`07-peso-e-medidas.png`): nova medição com data (padrão: hoje), peso, cintura, peito, braço direito e esquerdo, coxa direita e esquerda, panturrilha e quadril. Todos os campos são opcionais. Abaixo, o histórico por data com a diferença para a medição anterior.
8. **Evolução das cargas** (`08-evolucao-cargas.png`): escolha do exercício, gráfico da maior carga por treino com o recorde destacado, cards de recorde, volume (carga × repetições) e meta da próxima vez, e a lista de recordes recentes. Quando eu fizer 12 repetições nas 3 séries, sugerir subir a carga.
9. **Plano** (`09-plano-e-resumo.png`): card "Resumo da semana" (texto gerado a partir dos dados da semana), o checklist do mês atual com barra de progresso, e as datas da próxima corrida e da refeição livre.

## 4. Banco de dados (Supabase)

Crie as migrações SQL em `supabase/migrations/` com estas tabelas, todas com `id uuid`, `user_id uuid references auth.users`, `created_at` e RLS:

- `pressao`: `medido_em timestamptz`, `sistolica int`, `diastolica int null`, `aparelho text check in ('pulso','braco','nao_informado')`, `etiquetas text[]`, `observacao text`.
- `medidas`: `data date`, `peso_kg numeric`, `cintura_cm`, `peito_cm`, `braco_dir_cm`, `braco_esq_cm`, `coxa_dir_cm`, `coxa_esq_cm`, `panturrilha_cm`, `quadril_cm` (todos numeric e opcionais).
- `exercicios`: catálogo com `nome`, `grupo`, `equipamentos text[]` e `alternativas uuid[]`.
- `rotina`: a divisão fixa, com `dia_semana int`, `nome_treino` e `ordem`.
- `rotina_exercicios`: `rotina_id`, `exercicio_id`, `ordem`, `series int default 3`, `reps_min 8`, `reps_max 12`.
- `sessoes_treino`: `data date`, `rotina_id`, `status ('planejado','feito','movido','pulado')`, `movido_de date null`, `inicio`, `fim`.
- `series`: `sessao_id`, `exercicio_id`, `numero`, `carga_kg`, `reps`, `feita bool`.
- `esteira`: `sessao_id`, `minutos`, `velocidade_kmh`, `inclinacao_pct`, `tipo`.
- `corridas`: `data`, `semana_plano int`, `minutos_correndo`, `distancia_km`, `observacao`.
- `dieta_opcoes`: `refeicao`, `horario`, `opcao ('A','B','C')`, `itens text[]`, `kcal`, `proteina_g`.
- `dieta_escolhas`: `data`, `refeicao`, `opcao`.
- `agua`: `data`, `ml`.
- `checklist`: `mes int`, `texto`, `feito bool`, `ordem`.

Crie também um `supabase/seed.sql` com os dados abaixo.

## 5. Dados iniciais (seed)

**Rotina** (3 séries de 8 a 12, 90 s de descanso, esteira de 15 min no fim de cada treino):

- Segunda, Superior A: supino reto com halteres (halteres, banco reto), puxada frontal (polia alta), supino inclinado com halteres (halteres, banco inclinado), remada baixa na polia (polia baixa; alternativa: remada curvada com halteres), abdução de ombro (halteres).
- Terça, Inferior A: leg press, hack, cadeira extensora, mesa flexora, panturrilha.
- Quarta, Superior B: remada unilateral na máquina, supino reto sentado (máquina), puxada frontal, voador, crucifixo invertido.
- Quinta, Inferior B: stiff com halteres, elevação pélvica, cadeira flexora, adutora e abdutora, panturrilha.
- Sexta, Braços e ombros: rosca direta, rosca scott, tríceps corda, tríceps francês, desenvolvimento com halteres.
- Domingo: corrida (e sábado opcional, quando for folga).

**Esteira por mês**: mês 1 caminhada inclinada (3 a 5%); mês 2 alternando 2 min de caminhada e 1 de trote; mês 3 trote leve.

**Corrida (12 semanas)**: 1) 8 × (1 min trote + 2 min andando); 2) 6 × (2 + 2); 3) 5 × (3 + 2); 4) 4 × (5 + 2); 5) 3 × (8 + 2); 6) 2 × (12 + 2); 7) 15 min contínuos; 8) 20 min; 9 e 10) 22 a 25 min; 11 e 12) 28 a 30 min.

**Dieta** (meta: 3.000 kcal, 150 g de proteína, 3 L de água, até 5 g de sal):

- Café da manhã, 7:30. A: 2 bananas, 1 copo de leite, 2 colheres de aveia com canela, 1 pão integral. B: cuscuz (150 g) com 3 ovos e 30 g de queijo minas frescal, mamão, café com leite sem açúcar. C: vitamina (300 ml de leite, banana, 3 colheres de aveia e 1 de chia) e 1 pão integral com 2 ovos.
- Lanche da manhã, 10:00. A: tapioca ou cuscuz com 2 ovos cozidos e 1 fruta. B: iogurte natural (170 g), banana, granola sem açúcar e castanhas. C: sanduíche integral com 80 g de frango, tomate e alface, e 1 fruta.
- Almoço, 13:00. A: 200 g de arroz, feijão, 150 g de frango ou carne magra, salada com azeite. B: batata-doce ou arroz integral (250 g), feijão ou lentilha, 150 g de peixe e legumes. C: macarrão (150 g) com 150 g de carne moída magra ao molho caseiro, feijão e salada.
- Pré-treino, 17:30. A: iogurte natural, banana, 2 colheres de aveia e 2 ovos mexidos ou cozidos. B: 2 fatias de pão integral com ovos ou frango e 1 fruta. C: vitamina de leite, banana e aveia.
- Jantar, 20:00. A: 150 g de arroz, feijão, 150 g de proteína e legumes. B: cuscuz (200 g) com frango desfiado ou 3 ovos e salada. C: macaxeira, inhame ou batata-doce (250 g), 150 g de carne ou frango e legumes.
- Ceia, 22:30. A: leite com 3 colheres de aveia. B: iogurte com castanhas. C: 2 ovos cozidos e 1 fruta.

**Pressão**: importe as medições do arquivo `leituras.json` anexado. Os valores já estão em mmHg, e `local` vira `aparelho`. **MAPA de referência**: 24 h 125/85, acordado 127/88, dormindo 115/73.

**Medidas**: 06/12/2026 com 78 kg; 11/12/2026 com 76,5 kg. **Meta de peso**: 81 kg até 14/03/2027.

**Checklist do mês 1**: consulta com MAPA e exames; pedir vitamina D e ferro sérico; medir peso e cintura; começar a nova alimentação; mobilidade todos os dias; procurar psicólogo; respiração lenta 2 vezes por dia.

## 6. Regras de negócio

- **Classificação da pressão** (Diretriz Brasileira 2020), sempre pela pior entre máxima e mínima: ótima abaixo de 120/80; normal até 129/84; pré-hipertensão até 139/89; estágio 1 a partir de 140/90; estágio 2 a partir de 160/100; estágio 3 a partir de 180/110.
- Se alguma medição for **igual ou maior que 180/110**, mostrar um aviso em destaque recomendando procurar atendimento (SAMU 192).
- Média de 7 dias = média das medições dos últimos 7 dias corridos. Ignorar valores vazios na diastólica.
- **Remarcar**: mover um treino muda a `data` da sessão e grava `movido_de`. Com "empurrar os seguintes" ligado, os treinos seguintes da semana andam um dia, sem passar de domingo.
- **Sugestão de carga**: se todas as séries do último treino daquele exercício tiveram 12 repetições, sugerir +2 kg (halteres) ou +5 kg (máquinas).
- Refeição livre a cada 15 dias, contados a partir de 20/12/2026.

## 7. Ordem de trabalho

1. Crie o projeto, o Tailwind com os tokens acima, o cliente Supabase, o login e o layout com a barra de navegação.
2. Escreva as migrações, o RLS e o seed. Me explique como rodar no Supabase (CLI ou SQL Editor).
3. Construa as telas na ordem: Treino do dia, Treinos da semana, Remarcar, Início, Pressão, Dieta, Medidas, Cargas e Plano.
4. Configure o PWA e o deploy na Vercel (com as variáveis de ambiente).
5. No fim, me mostre como testar no celular.

Antes de começar, confirme se entendeu e me faça só as perguntas essenciais.
