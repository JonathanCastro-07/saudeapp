import { useState } from 'react'
import { Trash2 } from 'lucide-react'
import { useApagarMedida, useMedidas, useSalvarMedida } from '@/hooks/useDados'
import { usePerfilPronto } from '@/hooks/usePerfil'
import { Botao, Cabecalho, Campo, Card, Carregando, Erro, cx } from '@/components/ui'
import { ddmm, hojeISO, nomeMes, paraISO } from '@/lib/datas'
import { lerNumero, num, sinal } from '@/lib/numeros'
import type { Medida } from '@/lib/tipos'

type Chave = Exclude<keyof Medida, 'id' | 'data' | 'peso_kg'>
const CAMPOS: { chave: Chave; rotulo: string; curto: string }[] = [
  { chave: 'cintura_cm', rotulo: 'Cintura (cm)', curto: 'cintura' },
  { chave: 'peito_cm', rotulo: 'Peito (cm)', curto: 'peito' },
  { chave: 'braco_dir_cm', rotulo: 'Braço direito (cm)', curto: 'braço D' },
  { chave: 'braco_esq_cm', rotulo: 'Braço esquerdo (cm)', curto: 'braço E' },
  { chave: 'coxa_dir_cm', rotulo: 'Coxa direita (cm)', curto: 'coxa D' },
  { chave: 'coxa_esq_cm', rotulo: 'Coxa esquerda (cm)', curto: 'coxa E' },
  { chave: 'panturrilha_cm', rotulo: 'Panturrilha (cm)', curto: 'panturrilha' },
  { chave: 'quadril_cm', rotulo: 'Quadril (cm)', curto: 'quadril' },
]

const vazio = () => Object.fromEntries([['peso_kg', ''], ...CAMPOS.map((c) => [c.chave, ''])]) as Record<Chave | 'peso_kg', string>

export default function Medidas() {
  const hoje = hojeISO()
  const perfil = usePerfilPronto()
  const lista = useMedidas()
  const salvar = useSalvarMedida()
  const apagar = useApagarMedida()
  const [data, setData] = useState(hoje)
  const [valores, setValores] = useState(vazio)
  const [msg, setMsg] = useState<{ erro: boolean; texto: string } | null>(null)
  const [aberta, setAberta] = useState<string | null>(null)

  function enviar() {
    setMsg(null)
    const iso = paraISO(data)
    if (!iso) return setMsg({ erro: true, texto: 'Data inválida.' })
    const numeros = Object.fromEntries(Object.entries(valores).map(([k, v]) => [k, lerNumero(v)])) as Record<Chave | 'peso_kg', number | null>
    if (Object.values(numeros).every((v) => v == null)) return setMsg({ erro: true, texto: 'Preencha pelo menos um campo.' })
    if (Object.entries(valores).some(([, v]) => v.trim() !== '' && lerNumero(v) == null)) return setMsg({ erro: true, texto: 'Algum número está inválido.' })
    salvar.mutate(
      { data: iso, ...numeros },
      {
        onSuccess: () => {
          setValores(vazio())
          setMsg({ erro: false, texto: 'Medidas salvas.' })
        },
        onError: (e) => setMsg({ erro: true, texto: e.message }),
      },
    )
  }

  const historico = lista.data ?? []
  return (
    <>
      <Cabecalho titulo="Peso e medidas" voltar />
      <div className="space-y-4">
        <Card className="!p-5">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="text-[19px] font-bold">Nova medição</h2>
            <label className="flex items-center gap-2">
              <span className="text-[16px] text-texto-2">Data</span>
              <input
                type="date"
                max={hoje}
                value={data}
                onChange={(e) => setData(e.target.value)}
                className="h-12 rounded-2xl border border-borda-forte bg-transparent px-3 text-[17px] font-bold outline-none focus:border-roxo"
              />
            </label>
          </div>
          <Campo rotulo="Peso (kg)" grande inputMode="decimal" placeholder="—" value={valores.peso_kg} onChange={(e) => setValores({ ...valores, peso_kg: e.target.value })} />
          <div className="mt-4 grid grid-cols-2 gap-x-3 gap-y-4">
            {CAMPOS.map((c) => (
              <Campo key={c.chave} rotulo={c.rotulo} inputMode="decimal" placeholder="—" value={valores[c.chave]} onChange={(e) => setValores({ ...valores, [c.chave]: e.target.value })} />
            ))}
          </div>
          {msg && <p className={cx('mt-3 text-[15px] font-bold', msg.erro ? 'text-alerta-texto' : 'text-sucesso')}>{msg.texto}</p>}
          <Botao className="mt-4 w-full" onClick={enviar} carregando={salvar.isPending}>
            Salvar medidas
          </Botao>
        </Card>

        <Card className="!pb-1">
          <div className="flex items-center justify-between border-b border-borda pb-3">
            <h2 className="text-[19px] font-bold">Histórico</h2>
            <span className="text-[16px] text-texto-2">
              meta: {num(perfil.meta_peso_kg)} kg em {nomeMes(perfil.meta_peso_data)}
            </span>
          </div>
          <Erro erro={lista.error} />
          {lista.isPending && <Carregando />}
          {!lista.isPending && historico.length === 0 && <p className="py-4 text-texto-2">Nenhuma medição ainda.</p>}
          {historico.map((m, i) => {
            const anterior = historico.slice(i + 1).find((x) => x.peso_kg != null)
            const diff = m.peso_kg != null && anterior?.peso_kg != null ? Number(m.peso_kg) - Number(anterior.peso_kg) : null
            const outras = CAMPOS.filter((c) => m[c.chave] != null)
            return (
              <div key={m.id} className="border-b border-borda last:border-0">
                <button className="flex min-h-[64px] w-full items-center gap-4 py-2 text-left" onClick={() => setAberta(aberta === m.id ? null : m.id)}>
                  <span className="w-14 shrink-0 text-[19px] font-bold">{ddmm(m.data)}</span>
                  <span className="min-w-0 flex-1 text-[17px] text-texto-2">
                    {m.peso_kg != null ? `Peso ${num(m.peso_kg)} kg` : 'Sem peso'}
                    {outras.length > 0 && <span className="block truncate text-[14px]">{outras.map((c) => `${c.curto} ${num(m[c.chave])}`).join(' · ')}</span>}
                  </span>
                  <span className={cx('text-[17px]', diff == null ? 'text-texto-2' : 'font-bold text-white')}>
                    {diff == null ? (m.peso_kg != null && !anterior ? 'primeira' : '') : `${sinal(diff)} kg`}
                  </span>
                </button>
                {aberta === m.id && (
                  <div className="flex justify-end pb-3">
                    <button
                      className="flex min-h-[44px] items-center gap-1 rounded-full bg-alerta-fundo px-4 text-[15px] font-bold text-alerta-texto"
                      onClick={() => confirm('Apagar esta medição?') && apagar.mutate(m.id)}
                    >
                      <Trash2 className="size-4" /> Apagar
                    </button>
                  </div>
                )}
              </div>
            )
          })}
        </Card>
        <p className="text-center text-[16px] text-texto-2">
          Meça a cada 15 dias, em jejum, sempre no mesmo ponto. Braço relaxado, no meio entre ombro e cotovelo.
        </p>
      </div>
    </>
  )
}
