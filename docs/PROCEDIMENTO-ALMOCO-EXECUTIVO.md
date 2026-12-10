# Almoço executivo — atualização semanal

O almoço executivo é servido de **segunda a sexta, das 12h às 15h**, exceto em feriados.
Cada dia tem três opções, sempre nesta ordem:

1. **Menu do Dia**: entrada + prato principal + sobremesa (preço varia por dia);
2. **Executivo**: prato único;
3. **Executivo vegano**: prato único (selo V).

## Onde aparece

| Lugar | O que mostra |
|---|---|
| `/gastronomia/#executivo` | Semana inteira em abas por dia, aberta no dia de serviço |
| Home no computador ("À mesa") | As três opções do dia, com preço |
| Home no celular | As três opções do dia, com preço, e botão para a semana |

O site exibe o executivo cadastrado para **hoje**, de segunda a sexta, das **00h às 14h59** no
fuso `America/Sao_Paulo`. **A partir das 15h** (quando o almoço acaba), de segunda a quinta, a home já mostra o
**próximo almoço**, sinalizado ("Almoço de amanhã" ou, antes de feriado, "Almoço de quarta (09/12)"),
e a página de Gastronomia abre a aba desse dia. Feriados nacionais e dias cadastrados como feriado
são pulados. **No fim de semana (sexta a partir das 15h, sábado e domingo) o destaque é a Sugestão
do Chef**; o almoço de segunda volta à home na segunda à 0h. Se o próximo dia
ainda não tem cardápio cadastrado, a home mostra a Sugestão do Chef e a aba do executivo fica oculta.
No celular, a Sugestão do Chef continua visível enquanto o próximo almoço é exibido.
A troca é automática no navegador, inclusive na virada do dia e no retorno à aba.

O calendário federal reconhece as datas nacionais fixas e a Sexta-feira da Paixão. Pontos
facultativos e feriados locais seguem a regra normal de disponibilidade. Se a casa decidir
suspender o executivo em uma dessas datas, o cadastro sem pratos reflete essa decisão.

## Como atualizar (toda semana, ao receber o PDF)

1. Abra `src/data/almoco-executivo.json`.
2. Acrescente ao fim de `dias` os cinco dias da semana, copiando o PDF **sem reescrever** os pratos:

```json
{
  "data": "2026-11-30",
  "menuDoDia": { "preco": 69, "entrada": "…", "principal": "…", "sobremesa": "…" },
  "executivo": { "prato": "…", "preco": 44 },
  "vegano": { "prato": "…", "preco": 49 }
}
```

3. Feriado na semana: em vez do cardápio, `{ "data": "AAAA-MM-DD", "feriado": "Nome do feriado" }`.
4. Opcional: apague semanas antigas (mais de um mês) para o arquivo não crescer.
5. Rode `npm run build` (inclui `tests/almoco.mjs`, que valida datas, dias úteis, as três opções e os preços).
6. Commit e push na `main`; confira em https://cafecomletras.com.br/gastronomia/#executivo.

Código: `src/lib/almoco.ts` (regras e HTML), `src/client/almoco.ts` (atualização no navegador e abas).

# Sugestões do chef

Formato fixo de cada sugestão do chef (um "conjunto"):

1. **O menu completo**: até quatro etapas, sempre nesta ordem, **Para compartilhar → Entrada → Prato
   principal → Sobremesa** (normalmente entrada, principal e sobremesa), por um preço fechado.
2. **Só o prato principal** (`avulso`, opcional): o prato do menu vendido sozinho, com nome e preço.
3. **Para petiscar** (`petisco`, opcional): um petisco do chef, com nome, descrição curta e preço.

Pode haver mais de um conjunto ao mesmo tempo (ex.: o da casa e o do Circuito Vegano). A seção explica
as formas de pedir uma vez só, no topo, e cada conjunto vira um bloco com cor própria
(terracota; verde com selo Vegano quando `vegano: true`).

- Dados: `src/data/sugestao-do-chef.json`, lista `conjuntos` (nome, contexto, descrição, vegano, preço,
  `inicio`, `fim`, `etapas`, `fotos`, `creditoFotos`, `avulso`, `petisco`).
- Aparece em `/gastronomia/#chef` e na home (computador e celular), abaixo do almoço executivo.
- Cada conjunto só fica no ar entre `inicio` e `fim`; sem `fim`, fica até ser retirado do arquivo.
  Sem nenhum conjunto vigente, a home deixa de mostrar a sugestão e a seção diz
  "Nova sugestão do chef em breve" (recalculado também no navegador, sem novo deploy).
- Para trocar: edite ou substitua o conjunto (etapas, avulso e petisco ausentes são simplesmente omitidos).
  Nomes e preços vêm da casa (fichas técnicas / confirmação do Bruno); nunca inventar.
- Não citar nomes de cozinheiros no texto (orientação do responsável).
- Código: `src/lib/sugestao.ts`; testes em `tests/almoco.mjs`.
