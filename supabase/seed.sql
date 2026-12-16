-- Em Dia: dados iniciais
--
-- Como todas as linhas pertencem a um usuário (RLS), os dados não podem ser
-- inseridos antes de você criar sua conta. Por isso este arquivo cria a função
-- popular_dados_iniciais(), que o app chama sozinho no seu primeiro login e
-- preenche tudo para a conta que está logada. Rodar de novo não duplica nada.

create or replace function public.popular_dados_iniciais(p_nome text default '')
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  -- exercícios
  e_supino_reto uuid; e_puxada uuid; e_supino_incl uuid; e_remada_baixa uuid; e_remada_curvada uuid;
  e_abducao uuid; e_elev_lat_polia uuid;
  e_leg uuid; e_hack uuid; e_extensora uuid; e_mesa_flexora uuid; e_panturrilha uuid;
  e_remada_unil uuid; e_supino_maq uuid; e_voador uuid; e_cruc_inv uuid; e_crucifixo uuid;
  e_stiff uuid; e_elev_pelvica uuid; e_cad_flexora uuid; e_adut_abdut uuid;
  e_rosca_direta uuid; e_rosca_scott uuid; e_rosca_alt uuid; e_triceps_corda uuid; e_triceps_frances uuid;
  e_desenv uuid; e_desenv_maq uuid;
  -- rotina
  r_seg uuid; r_ter uuid; r_qua uuid; r_qui uuid; r_sex uuid;
begin
  if uid is null then
    raise exception 'É preciso estar logado';
  end if;
  if exists (select 1 from public.perfil where user_id = uid) then
    return; -- já populado
  end if;

  insert into public.perfil (user_id, nome) values (uid, coalesce(p_nome, ''));

  -- -------------------------------------------------------------------------
  -- Catálogo de exercícios
  -- -------------------------------------------------------------------------
  insert into public.exercicios (user_id, nome, grupo, equipamentos) values (uid, 'Supino reto com halteres', 'Peito', array['Halteres','Banco reto']) returning id into e_supino_reto;
  insert into public.exercicios (user_id, nome, grupo, equipamentos) values (uid, 'Puxada frontal', 'Costas', array['Polia alta']) returning id into e_puxada;
  insert into public.exercicios (user_id, nome, grupo, equipamentos) values (uid, 'Supino inclinado com halteres', 'Peito', array['Halteres','Banco inclinado']) returning id into e_supino_incl;
  insert into public.exercicios (user_id, nome, grupo, equipamentos) values (uid, 'Remada baixa na polia', 'Costas', array['Polia baixa']) returning id into e_remada_baixa;
  insert into public.exercicios (user_id, nome, grupo, equipamentos) values (uid, 'Remada curvada com halteres', 'Costas', array['Halteres']) returning id into e_remada_curvada;
  insert into public.exercicios (user_id, nome, grupo, equipamentos) values (uid, 'Abdução de ombro', 'Ombros', array['Halteres']) returning id into e_abducao;
  insert into public.exercicios (user_id, nome, grupo, equipamentos) values (uid, 'Elevação lateral na polia', 'Ombros', array['Polia baixa']) returning id into e_elev_lat_polia;
  insert into public.exercicios (user_id, nome, grupo, equipamentos) values (uid, 'Leg press', 'Pernas', array['Leg press']) returning id into e_leg;
  insert into public.exercicios (user_id, nome, grupo, equipamentos) values (uid, 'Hack', 'Pernas', array['Hack']) returning id into e_hack;
  insert into public.exercicios (user_id, nome, grupo, equipamentos) values (uid, 'Cadeira extensora', 'Pernas', array['Cadeira extensora']) returning id into e_extensora;
  insert into public.exercicios (user_id, nome, grupo, equipamentos) values (uid, 'Mesa flexora', 'Pernas', array['Mesa flexora']) returning id into e_mesa_flexora;
  insert into public.exercicios (user_id, nome, grupo, equipamentos) values (uid, 'Panturrilha', 'Pernas', array['Máquina de panturrilha']) returning id into e_panturrilha;
  insert into public.exercicios (user_id, nome, grupo, equipamentos) values (uid, 'Remada unilateral na máquina', 'Costas', array['Máquina']) returning id into e_remada_unil;
  insert into public.exercicios (user_id, nome, grupo, equipamentos) values (uid, 'Supino reto sentado (máquina)', 'Peito', array['Máquina']) returning id into e_supino_maq;
  insert into public.exercicios (user_id, nome, grupo, equipamentos) values (uid, 'Voador', 'Peito', array['Voador']) returning id into e_voador;
  insert into public.exercicios (user_id, nome, grupo, equipamentos) values (uid, 'Crucifixo invertido', 'Ombros', array['Voador']) returning id into e_cruc_inv;
  insert into public.exercicios (user_id, nome, grupo, equipamentos) values (uid, 'Crucifixo com halteres', 'Peito', array['Halteres','Banco reto']) returning id into e_crucifixo;
  insert into public.exercicios (user_id, nome, grupo, equipamentos) values (uid, 'Stiff com halteres', 'Pernas', array['Halteres']) returning id into e_stiff;
  insert into public.exercicios (user_id, nome, grupo, equipamentos) values (uid, 'Elevação pélvica', 'Glúteos', array['Banco reto','Barra']) returning id into e_elev_pelvica;
  insert into public.exercicios (user_id, nome, grupo, equipamentos) values (uid, 'Cadeira flexora', 'Pernas', array['Cadeira flexora']) returning id into e_cad_flexora;
  insert into public.exercicios (user_id, nome, grupo, equipamentos) values (uid, 'Adutora e abdutora', 'Pernas', array['Máquina adutora/abdutora']) returning id into e_adut_abdut;
  insert into public.exercicios (user_id, nome, grupo, equipamentos) values (uid, 'Rosca direta', 'Bíceps', array['Barra']) returning id into e_rosca_direta;
  insert into public.exercicios (user_id, nome, grupo, equipamentos) values (uid, 'Rosca scott', 'Bíceps', array['Banco scott']) returning id into e_rosca_scott;
  insert into public.exercicios (user_id, nome, grupo, equipamentos) values (uid, 'Rosca alternada com halteres', 'Bíceps', array['Halteres']) returning id into e_rosca_alt;
  insert into public.exercicios (user_id, nome, grupo, equipamentos) values (uid, 'Tríceps corda', 'Tríceps', array['Polia alta','Corda']) returning id into e_triceps_corda;
  insert into public.exercicios (user_id, nome, grupo, equipamentos) values (uid, 'Tríceps francês', 'Tríceps', array['Halteres']) returning id into e_triceps_frances;
  insert into public.exercicios (user_id, nome, grupo, equipamentos) values (uid, 'Desenvolvimento com halteres', 'Ombros', array['Halteres','Banco inclinado']) returning id into e_desenv;
  insert into public.exercicios (user_id, nome, grupo, equipamentos) values (uid, 'Desenvolvimento na máquina', 'Ombros', array['Máquina']) returning id into e_desenv_maq;

  -- Alternativas (para "Equipamento ocupado? Trocar")
  update public.exercicios set alternativas = array[e_supino_maq, e_crucifixo] where id = e_supino_reto;
  update public.exercicios set alternativas = array[e_remada_unil] where id = e_puxada;
  update public.exercicios set alternativas = array[e_supino_maq] where id = e_supino_incl;
  update public.exercicios set alternativas = array[e_remada_curvada, e_remada_unil] where id = e_remada_baixa;
  update public.exercicios set alternativas = array[e_remada_baixa] where id = e_remada_curvada;
  update public.exercicios set alternativas = array[e_elev_lat_polia] where id = e_abducao;
  update public.exercicios set alternativas = array[e_hack] where id = e_leg;
  update public.exercicios set alternativas = array[e_leg] where id = e_hack;
  update public.exercicios set alternativas = array[e_cad_flexora] where id = e_mesa_flexora;
  update public.exercicios set alternativas = array[e_mesa_flexora] where id = e_cad_flexora;
  update public.exercicios set alternativas = array[e_remada_baixa, e_remada_curvada] where id = e_remada_unil;
  update public.exercicios set alternativas = array[e_supino_reto] where id = e_supino_maq;
  update public.exercicios set alternativas = array[e_crucifixo] where id = e_voador;
  update public.exercicios set alternativas = array[e_mesa_flexora] where id = e_stiff;
  update public.exercicios set alternativas = array[e_rosca_alt] where id = e_rosca_direta;
  update public.exercicios set alternativas = array[e_rosca_direta, e_rosca_alt] where id = e_rosca_scott;
  update public.exercicios set alternativas = array[e_triceps_frances] where id = e_triceps_corda;
  update public.exercicios set alternativas = array[e_triceps_corda] where id = e_triceps_frances;
  update public.exercicios set alternativas = array[e_desenv_maq] where id = e_desenv;

  -- -------------------------------------------------------------------------
  -- Rotina (3 séries de 8 a 12; esteira de 15 min no fim de cada treino)
  -- -------------------------------------------------------------------------
  insert into public.rotina (user_id, dia_semana, nome_treino, ordem) values (uid, 1, 'Superior A', 1) returning id into r_seg;
  insert into public.rotina (user_id, dia_semana, nome_treino, ordem) values (uid, 2, 'Inferior A', 2) returning id into r_ter;
  insert into public.rotina (user_id, dia_semana, nome_treino, ordem) values (uid, 3, 'Superior B', 3) returning id into r_qua;
  insert into public.rotina (user_id, dia_semana, nome_treino, ordem) values (uid, 4, 'Inferior B', 4) returning id into r_qui;
  insert into public.rotina (user_id, dia_semana, nome_treino, ordem) values (uid, 5, 'Braços e ombros', 5) returning id into r_sex;

  insert into public.rotina_exercicios (user_id, rotina_id, exercicio_id, ordem) values
    (uid, r_seg, e_supino_reto, 1), (uid, r_seg, e_puxada, 2), (uid, r_seg, e_supino_incl, 3), (uid, r_seg, e_remada_baixa, 4), (uid, r_seg, e_abducao, 5),
    (uid, r_ter, e_leg, 1), (uid, r_ter, e_hack, 2), (uid, r_ter, e_extensora, 3), (uid, r_ter, e_mesa_flexora, 4), (uid, r_ter, e_panturrilha, 5),
    (uid, r_qua, e_remada_unil, 1), (uid, r_qua, e_supino_maq, 2), (uid, r_qua, e_puxada, 3), (uid, r_qua, e_voador, 4), (uid, r_qua, e_cruc_inv, 5),
    (uid, r_qui, e_stiff, 1), (uid, r_qui, e_elev_pelvica, 2), (uid, r_qui, e_cad_flexora, 3), (uid, r_qui, e_adut_abdut, 4), (uid, r_qui, e_panturrilha, 5),
    (uid, r_sex, e_rosca_direta, 1), (uid, r_sex, e_rosca_scott, 2), (uid, r_sex, e_triceps_corda, 3), (uid, r_sex, e_triceps_frances, 4), (uid, r_sex, e_desenv, 5);

  -- -------------------------------------------------------------------------
  -- Dieta (meta 3.000 kcal, 150 g de proteína, 3 L de água, até 5 g de sal)
  -- kcal e proteína são estimativas aproximadas de cada opção.
  -- -------------------------------------------------------------------------
  insert into public.dieta_opcoes (user_id, refeicao, horario, opcao, itens, kcal, proteina_g) values
    (uid, 'Café da manhã', '07:30', 'A', array['2 bananas','1 copo de leite','2 colheres de aveia com canela','1 pão integral'], 490, 15),
    (uid, 'Café da manhã', '07:30', 'B', array['Cuscuz (150 g)','3 ovos','30 g de queijo minas frescal','Mamão','Café com leite sem açúcar'], 580, 32),
    (uid, 'Café da manhã', '07:30', 'C', array['Vitamina: 300 ml de leite, banana, 3 colheres de aveia e 1 de chia','1 pão integral com 2 ovos'], 640, 30),
    (uid, 'Lanche da manhã', '10:00', 'A', array['Tapioca ou cuscuz','2 ovos cozidos','1 fruta'], 410, 15),
    (uid, 'Lanche da manhã', '10:00', 'B', array['Iogurte natural (170 g)','Banana','Granola sem açúcar','Castanhas'], 470, 14),
    (uid, 'Lanche da manhã', '10:00', 'C', array['Sanduíche integral com 80 g de frango, tomate e alface','1 fruta'], 350, 30),
    (uid, 'Almoço', '13:00', 'A', array['200 g de arroz','Feijão','150 g de frango ou carne magra','Salada com azeite'], 710, 55),
    (uid, 'Almoço', '13:00', 'B', array['Batata-doce ou arroz integral (250 g)','Feijão ou lentilha','150 g de peixe','Legumes'], 560, 45),
    (uid, 'Almoço', '13:00', 'C', array['Macarrão (150 g)','150 g de carne moída magra ao molho caseiro','Feijão','Salada'], 710, 52),
    (uid, 'Pré-treino', '17:30', 'A', array['Iogurte natural (170 g)','1 banana','2 colheres de aveia','2 ovos mexidos ou cozidos'], 400, 22),
    (uid, 'Pré-treino', '17:30', 'B', array['2 fatias de pão integral com ovos ou frango','1 fruta'], 350, 22),
    (uid, 'Pré-treino', '17:30', 'C', array['Vitamina de leite, banana e aveia'], 350, 14),
    (uid, 'Jantar', '20:00', 'A', array['150 g de arroz','Feijão','150 g de proteína','Legumes'], 600, 50),
    (uid, 'Jantar', '20:00', 'B', array['Cuscuz (200 g)','Frango desfiado ou 3 ovos','Salada'], 470, 35),
    (uid, 'Jantar', '20:00', 'C', array['Macaxeira, inhame ou batata-doce (250 g)','150 g de carne ou frango','Legumes'], 620, 45),
    (uid, 'Ceia', '22:30', 'A', array['Leite com 3 colheres de aveia'], 240, 11),
    (uid, 'Ceia', '22:30', 'B', array['Iogurte com castanhas'], 240, 9),
    (uid, 'Ceia', '22:30', 'C', array['2 ovos cozidos','1 fruta'], 210, 13);

  -- -------------------------------------------------------------------------
  -- Medidas
  -- -------------------------------------------------------------------------
  insert into public.medidas (user_id, data, peso_kg) values
    (uid, '2026-12-06', 78),
    (uid, '2026-12-11', 76.5);

  -- -------------------------------------------------------------------------
  -- Checklist do mês 1
  -- -------------------------------------------------------------------------
  insert into public.checklist (user_id, mes, texto, ordem) values
    (uid, 1, 'Consulta com MAPA e exames', 1),
    (uid, 1, 'Pedir vitamina D e ferro sérico', 2),
    (uid, 1, 'Medir peso e cintura', 3),
    (uid, 1, 'Começar a nova alimentação', 4),
    (uid, 1, 'Mobilidade todos os dias', 5),
    (uid, 1, 'Procurar psicólogo', 6),
    (uid, 1, 'Respiração lenta 2 vezes por dia', 7);

  -- -------------------------------------------------------------------------
  -- Pressão (importada de leituras.json; valores em mmHg)
  -- -------------------------------------------------------------------------
  -- INICIO PRESSAO (gerado por scripts/gerar-seed-pressao.mjs a partir de leituras.json)
  insert into public.pressao (user_id, medido_em, sistolica, diastolica, aparelho, etiquetas, observacao) values
    (uid, '2026-11-29 07:30:00-03'::timestamptz, 173, null, 'nao_informado', '{}'::text[], null),
    (uid, '2026-11-29 12:30:00-03'::timestamptz, 162, 99, 'nao_informado', '{}'::text[], null),
    (uid, '2026-11-29 18:00:00-03'::timestamptz, 140, 80, 'pulso', '{}'::text[], null),
    (uid, '2026-11-29 21:00:00-03'::timestamptz, 130, 110, 'pulso', '{}'::text[], null),
    (uid, '2026-11-29 22:30:00-03'::timestamptz, 150, 110, 'pulso', '{}'::text[], null),
    (uid, '2026-11-30 07:30:00-03'::timestamptz, 130, 70, 'braco', '{}'::text[], null),
    (uid, '2026-11-30 12:30:00-03'::timestamptz, 140, 80, 'pulso', '{}'::text[], null),
    (uid, '2026-11-30 18:00:00-03'::timestamptz, 140, 80, 'pulso', '{}'::text[], null),
    (uid, '2026-12-01 07:30:00-03'::timestamptz, 140, 90, 'nao_informado', '{}'::text[], null),
    (uid, '2026-12-02 07:30:00-03'::timestamptz, 120, 80, 'nao_informado', '{}'::text[], null),
    (uid, '2026-12-03 07:30:00-03'::timestamptz, 110, 70, 'nao_informado', '{}'::text[], null),
    (uid, '2026-12-03 12:30:00-03'::timestamptz, 130, 70, 'braco', '{}'::text[], null),
    (uid, '2026-12-03 18:00:00-03'::timestamptz, 150, 80, 'pulso', '{}'::text[], null),
    (uid, '2026-12-03 21:00:00-03'::timestamptz, 100, 70, 'pulso', '{}'::text[], null),
    (uid, '2026-12-04 07:30:00-03'::timestamptz, 140, 70, 'pulso', '{}'::text[], null),
    (uid, '2026-12-04 12:30:00-03'::timestamptz, 130, 80, 'braco', '{}'::text[], null),
    (uid, '2026-12-04 18:00:00-03'::timestamptz, 130, 70, 'pulso', '{}'::text[], null),
    (uid, '2026-12-05 07:30:00-03'::timestamptz, 130, 90, 'pulso', '{}'::text[], null),
    (uid, '2026-12-06 07:30:00-03'::timestamptz, 160, 70, 'pulso', '{}'::text[], null),
    (uid, '2026-12-06 12:30:00-03'::timestamptz, 120, 90, 'pulso', '{}'::text[], null),
    (uid, '2026-12-06 18:00:00-03'::timestamptz, 120, 70, 'nao_informado', '{}'::text[], null),
    (uid, '2026-12-06 21:00:00-03'::timestamptz, 130, 80, 'nao_informado', '{}'::text[], null),
    (uid, '2026-12-07 07:30:00-03'::timestamptz, 120, 80, 'pulso', '{}'::text[], null),
    (uid, '2026-12-10 07:30:00-03'::timestamptz, 120, 70, 'pulso', '{}'::text[], null),
    (uid, '2026-12-11 07:30:00-03'::timestamptz, 110, 70, 'pulso', '{}'::text[], null),
    (uid, '2026-12-11 12:30:00-03'::timestamptz, 110, 80, 'pulso', '{}'::text[], null),
    (uid, '2026-12-12 07:30:00-03'::timestamptz, 130, 70, 'pulso', array['pos_banho'], 'Logo após o banho, agitado'),
    (uid, '2026-12-12 12:30:00-03'::timestamptz, 120, 70, 'pulso', '{}'::text[], null),
    (uid, '2026-12-13 07:30:00-03'::timestamptz, 110, 70, 'pulso', '{}'::text[], null),
    (uid, '2026-12-13 12:30:00-03'::timestamptz, 130, 60, 'pulso', array['pos_banho'], 'Logo após o banho'),
    (uid, '2026-12-13 18:00:00-03'::timestamptz, 110, 70, 'pulso', array['pos_banho'], 'Repetida após descanso, depois do banho'),
    (uid, '2026-12-14 07:30:00-03'::timestamptz, 140, 88, 'braco', '{}'::text[], 'No trabalho'),
    (uid, '2026-12-15 07:30:00-03'::timestamptz, 130, 80, 'pulso', '{}'::text[], null);
  -- FIM PRESSAO
end;
$$;

revoke all on function public.popular_dados_iniciais(text) from public, anon;
grant execute on function public.popular_dados_iniciais(text) to authenticated;
