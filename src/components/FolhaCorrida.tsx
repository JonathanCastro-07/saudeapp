import { useState } from 'react'
import { Botao, Campo, Folha } from './ui'
import { useApagarCorrida, useCorridas, useSalvarCorrida } from '@/hooks/useDados'
import { usePerfilPronto } from '@/hooks/usePerfil'
import { DIAS_LONGOS, ddmm, diaSemana } from '@/lib/datas'
import { lerNumero, num } from '@/lib/numeros'
import { PLANO_CORRIDA, planoComecou, semanaCorrida } from '@/lib/plano'

/** Registrar (ou editar) a corrida de um dia. */
export function FolhaCorrida({ dia, onFechar }: { dia: string | null; onFechar: () => void }) {
  if (!dia) return null
  return <Conteudo key={dia} dia={dia} onFechar={onFechar} />
}

function Conteudo({ dia, onFechar }: { dia: string; onFechar: () => void }) {
  const perfil = usePerfilPronto()
  const corridas = useCorridas()
  const salvar = useSalvarCorrida()
  const apagar = useApagarCorrida()
  const existente = corridas.data?.find((c) => c.data === dia)
  const semana = semanaCorrida(perfil.inicio_plano, dia)
  const [min, setMin] = useState(existente?.minutos_correndo != null ? num(existente.minutos_correndo) : '')
  const [km, setKm] = useState(existente?.distancia_km != null ? num(existente.distancia_km) : '')
  const [obs, setObs] = useState(existente?.observacao ?? '')

  return (
    <Folha
      aberta
      onFechar={onFechar}
      titulo={planoComecou(perfil.inicio_plano, dia) ? `Corrida · semana ${semana}` : 'Corrida · prévia'}
      subtitulo={`${DIAS_LONGOS[diaSemana(dia)]}, ${ddmm(dia)} · ${PLANO_CORRIDA[semana - 1].detalhe}`}
    >
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <Campo rotulo="Min correndo" inputMode="decimal" placeholder="—" value={min} onChange={(e) => setMin(e.target.value)} />
          <Campo rotulo="Distância (km)" inputMode="decimal" placeholder="—" value={km} onChange={(e) => setKm(e.target.value)} />
        </div>
        <input
          className="h-12 w-full rounded-2xl border border-borda-forte bg-transparent px-4 outline-none focus:border-roxo"
          placeholder="Observação (opcional)"
          value={obs}
          onChange={(e) => setObs(e.target.value)}
        />
        <Botao
          className="w-full"
          carregando={salvar.isPending}
          onClick={() =>
            salvar.mutate(
              {
                id: existente?.id,
                data: dia,
                semana_plano: planoComecou(perfil.inicio_plano, dia) ? semana : null,
                minutos_correndo: lerNumero(min),
                distancia_km: lerNumero(km),
                observacao: obs.trim() || null,
              },
              { onSuccess: onFechar },
            )
          }
        >
          {existente ? 'Salvar alterações' : 'Registrar corrida'}
        </Botao>
        {existente && (
          <Botao variante="perigo" className="w-full" carregando={apagar.isPending} onClick={() => confirm('Apagar esta corrida?') && apagar.mutate(existente.id, { onSuccess: onFechar })}>
            Apagar registro
          </Botao>
        )}
        {salvar.error && <p className="text-alerta-texto">{salvar.error.message}</p>}
      </div>
    </Folha>
  )
}
