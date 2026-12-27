import { textScales, useAppStore } from '@/store/useAppStore'

const step = 'rounded border border-line px-2 py-0.5 leading-tight text-ink hover:bg-elevated disabled:opacity-35'

/** Scripture size in the reader and interlinear. The controls around the text keep their size. */
export default function TextSize({ className }: { className?: string }) {
  const scale = useAppStore(s => s.textScale)
  const setScale = useAppStore(s => s.setTextScale)
  const index = textScales.findIndex(size => size === scale)
  return <div role="group" aria-label="Text size" className={className}>
    <span>Text size</span>
    <span className="flex items-center gap-1.5">
      <button type="button" aria-label="Smaller text" title="Smaller text" className={step + ' text-xs'}
        disabled={index === 0} onClick={() => setScale(textScales[index - 1])}>A</button>
      <span role="status" className="w-10 text-center tabular-nums">{Math.round(scale * 100)}%</span>
      <button type="button" aria-label="Larger text" title="Larger text" className={step + ' text-base'}
        disabled={index === textScales.length - 1} onClick={() => setScale(textScales[index + 1])}>A</button>
    </span>
  </div>
}
