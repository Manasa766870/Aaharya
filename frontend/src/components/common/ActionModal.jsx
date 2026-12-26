import { useEffect, useState } from 'react'
import { X } from 'lucide-react'

export default function ActionModal({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'primary',
  showInput = false,
  inputLabel = 'Reason',
  inputPlaceholder = 'Enter details…',
  inputRequired = false,
  selectOptions = null,
  selectLabel = 'Category',
  loading = false,
  onConfirm,
  onClose,
}) {
  const [text, setText] = useState('')
  const [selected, setSelected] = useState(selectOptions?.[0] || '')
  const [error, setError] = useState('')

  useEffect(() => {
    if (open) {
      setText('')
      setSelected(selectOptions?.[0] || '')
      setError('')
    }
  }, [open, selectOptions])

  if (!open) return null

  const submit = (e) => {
    e.preventDefault()
    if (showInput && inputRequired && !text.trim()) {
      setError(`${inputLabel} is required.`)
      return
    }
    onConfirm({ text: text.trim(), selected })
  }

  const confirmClass = variant === 'danger'
    ? 'inline-flex items-center justify-center rounded-lg bg-[#9a3f2b] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#7d3221] disabled:opacity-60 cursor-pointer'
    : 'btn-primary text-sm py-2 px-4'

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#234B36]/40 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="action-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-[#e4e1d5] bg-white p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 id="action-modal-title" className="font-display text-lg font-bold text-[#234B36]">
              {title}
            </h3>
            {description && <p className="mt-1 text-sm text-[#788078]">{description}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#788078] hover:bg-[#F8F6EF] hover:text-[#234B36] cursor-pointer"
            aria-label="Close modal"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={submit} className="mt-4 space-y-4">
          {selectOptions && selectOptions.length > 0 && (
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#29332C]">{selectLabel}</label>
              <select
                className="input-field"
                value={selected}
                onChange={(e) => setSelected(e.target.value)}
              >
                {selectOptions.map((opt) => (
                  <option key={opt} value={opt}>{opt}</option>
                ))}
              </select>
            </div>
          )}

          {showInput && (
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#29332C]">{inputLabel}</label>
              <textarea
                rows={3}
                className="input-field resize-none"
                placeholder={inputPlaceholder}
                value={text}
                onChange={(e) => {
                  setText(e.target.value)
                  if (error) setError('')
                }}
              />
              {error && <p className="mt-1 text-xs font-medium text-[#9a3f2b]">{error}</p>}
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-1">
            <button type="button" onClick={onClose} disabled={loading} className="btn-secondary text-sm py-2 px-4">
              {cancelLabel}
            </button>
            <button type="submit" disabled={loading} className={confirmClass}>
              {loading ? 'Processing…' : confirmLabel}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
