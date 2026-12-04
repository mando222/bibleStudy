import { expect, it } from 'vitest'
import { publisherClosingPunctuation, quotedAlignments } from '../data-pipeline/quotedAlignments'

const noun = 'Noun - masculine plural'
function row(id: number, english: string, opening = '', form = 'אֱלֹהִים', alternate = form) {
  const cells = Array<string>(23).fill('')
  Object.assign(cells, { 0: String(id), 4: 'Hebrew', 5: form, 6: alternate, 7: '’ĕ·lō·hîm',
    9: noun, 10: '430', 17: opening, 18: english })
  return cells
}
function tsv(source: string[][]) {
  source[0][12] = 'Genesis 1:1'
  return ['header', ...source.map(r => r.join('\t'))].join('\n')
}
function recover(source: string[][], surfaces: string[], occupied: number[] = []) {
  return quotedAlignments(tsv(source), () => ({
    tokens: surfaces.map((text, i) => [1, 1, i, text, ' ', 'H430', 'אֱלֹהִים', '’ĕ·lō·hîm', noun]),
    alignments: occupied.map(i => [1, 1, i, i])
  })).get('Gen')!
}

it('uses exact source order to distinguish repetitions and preserves an existing alignment', () => {
  expect(recover([row(91, 'God', '‘'), row(92, 'God', '‘')], ['‘God', '‘God'], [0]))
    .toEqual([[1, 1, 1, 1, 1, '92', 'Hebrew', '‘God', 'אֱלֹהִים', '’ĕ·lō·hîm', 'H430', noun, 0, 0]])
})

it('accepts only unique matches in reordered text, with matching marks, form and alternate reading', () => {
  const surfaces = ['said', '‘God']
  expect(recover([row(91, 'God', '‘'), row(92, 'said')], surfaces).map(r => r[5])).toEqual(['91'])
  expect(recover([row(91, 'God', '‘'), row(92, 'God')], ['God', 'said', '‘God'])).toEqual([])
  expect(recover([row(91, 'God', '‘')], ['“God'])).toEqual([])
  expect(recover([row(91, 'God', '‘', 'אֱלֹהִים', 'אֵל')], ['‘God'])).toEqual([])
  expect(recover([row(91, '[God]', '‘')], ['‘God'])).toEqual([])
})

it('records punctuation separately and never treats a lexical possessive as a closing mark', () => {
  const close = row(91, 'God', '‘')
  close[19] = '’'
  close[20] = '?'
  const possessive = row(92, 'God’s')
  const quotes = publisherClosingPunctuation(tsv([close, possessive]))
  expect([...quotes]).toEqual([['Genesis 1:1/Hebrew/91', { english: '‘God', punctuation: '’?' }]])
})
