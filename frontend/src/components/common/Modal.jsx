import { X } from 'lucide-react'

export default function Modal({ open, title, onClose, children, maxWidth = 'max-w-lg' }) {
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-[2px]">
      <div className={`w-full ${maxWidth} rounded-2xl bg-white border border-[#e4e1d5] shadow-2xl overflow-hidden`}>
        <div className="flex items-center justify-between border-b border-[#e4e1d5] px-6 py-4 bg-[#F8F6EF]">
          <h3 className="font-display text-lg font-bold text-[#234B36]">{title}</h3>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#788078] hover:bg-[#EFEBDD] hover:text-[#234B36] cursor-pointer"
            aria-label="Close modal"
          >
            <X size={18} />
          </button>
        </div>
        <div className="p-6 max-h-[80vh] overflow-y-auto">{children}</div>
      </div>
    </div>
  )
}
