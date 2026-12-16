// Converte leituras.json no bloco de INSERT da pressão dentro de supabase/seed.sql.
// O arquivo só traz a data; cada medição do dia recebe um horário sequencial
// (07:30, 12:30, 18:00, 21:00, 22:30) para manter a ordem original. Fuso: Fortaleza (-03:00).
// Uso: npm run gerar-seed-pressao
import { readFileSync, writeFileSync } from 'node:fs'

const leituras = JSON.parse(readFileSync('leituras.json', 'utf8'))
const horarios = ['07:30', '12:30', '18:00', '21:00', '22:30', '23:30']
const aparelho = { 'Pulso': 'pulso', 'Braço': 'braco', 'Não informado': 'nao_informado' }
const q = (s) => `'${String(s).replace(/'/g, "''")}'`

const porDia = {}
const linhas = leituras
  .sort((a, b) => a.n - b.n)
  .map((l) => {
    const i = (porDia[l.data] = (porDia[l.data] ?? -1) + 1)
    const etiquetas = /banho/i.test(l.obs ?? '') ? "array['pos_banho']" : "'{}'::text[]"
    const ap = aparelho[l.local]
    if (!ap) throw new Error(`local desconhecido: ${l.local}`)
    return `    (uid, ${q(`${l.data} ${horarios[i]}:00-03`)}::timestamptz, ${l.sistolica}, ${l.diastolica ?? 'null'}, ${q(ap)}, ${etiquetas}, ${l.obs ? q(l.obs) : 'null'})`
  })

const bloco = `  -- INICIO PRESSAO (gerado por scripts/gerar-seed-pressao.mjs a partir de leituras.json)
  insert into public.pressao (user_id, medido_em, sistolica, diastolica, aparelho, etiquetas, observacao) values
${linhas.join(',\n')};
  -- FIM PRESSAO`

const arq = 'supabase/seed.sql'
const sql = readFileSync(arq, 'utf8')
const novo = sql.replace(/  -- INICIO PRESSAO[\s\S]*?-- FIM PRESSAO/, bloco)
if (novo === sql && !sql.includes(bloco)) throw new Error('marcadores não encontrados em seed.sql')
writeFileSync(arq, novo)
console.log(`${linhas.length} medições gravadas em ${arq}`)
