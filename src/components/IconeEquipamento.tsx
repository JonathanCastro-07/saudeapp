import { ArrowDownToLine, ArrowUpToLine, Armchair, Cog, Dumbbell, Minus, RectangleHorizontal, TrendingUp } from 'lucide-react'

/** Ícone de traço para cada equipamento. */
export function IconeEquipamento({ nome }: { nome: string }) {
  const n = nome.toLowerCase()
  const cls = 'size-4 text-texto-2'
  if (n.includes('halter')) return <Dumbbell className={cls} />
  if (n.includes('polia alta')) return <ArrowUpToLine className={cls} />
  if (n.includes('polia baixa')) return <ArrowDownToLine className={cls} />
  if (n.includes('inclinado')) return <TrendingUp className={cls} />
  if (n.includes('banco')) return <RectangleHorizontal className={cls} />
  if (n.includes('barra')) return <Minus className={cls} />
  if (n.includes('cadeira') || n.includes('mesa')) return <Armchair className={cls} />
  return <Cog className={cls} />
}
