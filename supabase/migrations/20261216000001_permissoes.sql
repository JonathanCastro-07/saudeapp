-- Em Dia: permissões de tabela para o usuário logado.
-- Projetos novos do Supabase não liberam as tabelas do schema public para a API sozinhos.
-- O GRANT abre a tabela para o papel "authenticated"; o RLS continua limitando às próprias linhas.
-- O papel "anon" (sem login) continua sem acesso.

grant usage on schema public to authenticated;

grant select, insert, update, delete on table
  public.perfil,
  public.pressao,
  public.medidas,
  public.exercicios,
  public.rotina,
  public.rotina_exercicios,
  public.sessoes_treino,
  public.series,
  public.esteira,
  public.corridas,
  public.dieta_opcoes,
  public.dieta_escolhas,
  public.agua,
  public.checklist
to authenticated;

grant execute on function public.checar_dono() to authenticated;
