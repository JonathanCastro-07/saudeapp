export type Aparelho = 'pulso' | 'braco' | 'nao_informado'
export type StatusSessao = 'planejado' | 'feito' | 'movido' | 'pulado'
export type Opcao = 'A' | 'B' | 'C'
export type TipoEsteira = 'caminhada' | 'alternado' | 'trote'

export interface Perfil {
  id: string
  user_id: string
  nome: string
  inicio_plano: string
  meta_peso_kg: number
  meta_peso_data: string
  refeicao_livre_inicio: string
  horario_corrida: string
  meta_kcal: number
  meta_proteina_g: number
  meta_agua_ml: number
  meta_sal_g: number
  mapa_24h: string
  mapa_acordado: string
  mapa_dormindo: string
}

export interface Pressao {
  id: string
  medido_em: string
  sistolica: number
  diastolica: number | null
  aparelho: Aparelho
  etiquetas: string[]
  observacao: string | null
}

export interface Medida {
  id: string
  data: string
  peso_kg: number | null
  cintura_cm: number | null
  peito_cm: number | null
  braco_dir_cm: number | null
  braco_esq_cm: number | null
  coxa_dir_cm: number | null
  coxa_esq_cm: number | null
  panturrilha_cm: number | null
  quadril_cm: number | null
}

export interface Exercicio {
  id: string
  nome: string
  grupo: string
  equipamentos: string[]
  alternativas: string[]
}

export interface RotinaExercicio {
  id: string
  rotina_id: string
  exercicio_id: string
  ordem: number
  series: number
  reps_min: number
  reps_max: number
}

export interface Rotina {
  id: string
  dia_semana: number
  nome_treino: string
  ordem: number
  horario: string
  ativo: boolean
  rotina_exercicios: RotinaExercicio[]
}

export interface Sessao {
  id: string
  data: string
  semana: string
  horario: string
  rotina_id: string
  status: StatusSessao
  movido_de: string | null
  juntado_com: string | null
  trocas: Record<string, string>
  extras: string[]
  inicio: string | null
  fim: string | null
}

export interface Serie {
  id: string
  sessao_id: string
  exercicio_id: string
  numero: number
  carga_kg: number | null
  reps: number | null
  feita: boolean
}

export interface Esteira {
  id: string
  sessao_id: string
  minutos: number | null
  velocidade_kmh: number | null
  inclinacao_pct: number | null
  tipo: TipoEsteira
  feita: boolean
}

export interface Corrida {
  id: string
  data: string
  semana_plano: number | null
  minutos_correndo: number | null
  distancia_km: number | null
  observacao: string | null
}

export interface DietaOpcao {
  id: string
  refeicao: string
  horario: string
  opcao: Opcao
  itens: string[]
  kcal: number | null
  proteina_g: number | null
}

export interface DietaEscolha {
  id: string
  data: string
  refeicao: string
  opcao: Opcao
}

export interface Agua {
  id: string
  data: string
  ml: number
  created_at: string
}

export interface ChecklistItem {
  id: string
  mes: number
  texto: string
  feito: boolean
  ordem: number
}
