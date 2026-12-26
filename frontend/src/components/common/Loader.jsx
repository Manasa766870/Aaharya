export default function Loader({ label = 'Loading…' }) {
  return (
    <div className="flex items-center justify-center gap-3 py-12 text-sm text-[#788078]">
      <span className="h-5 w-5 animate-spin rounded-full border-2 border-[#A9BFA5] border-t-[#234B36]" />
      <span>{label}</span>
    </div>
  )
}
