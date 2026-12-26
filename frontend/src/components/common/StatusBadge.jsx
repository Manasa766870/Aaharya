const STYLES = {
  POSTED: 'bg-[#e7f1e8] text-[#234B36] border-[#A9BFA5]',
  AVAILABLE: 'bg-[#e7f1e8] text-[#234B36] border-[#A9BFA5]',
  REQUESTED: 'bg-[#fef3e6] text-[#9a5526] border-[#e7c5a1]',
  PENDING: 'bg-[#fef3e6] text-[#9a5526] border-[#e7c5a1]',
  ACCEPTED: 'bg-[#e5f0ea] text-[#2b5c42] border-[#9ec2ad]',
  ASSIGNED: 'bg-[#e6edf5] text-[#2b4d70] border-[#b4c8de]',
  VOLUNTEER_ASSIGNED: 'bg-[#e6edf5] text-[#2b4d70] border-[#b4c8de]',
  PICKED_UP: 'bg-[#ede9f7] text-[#4b3878] border-[#c8bee3]',
  DELIVERED: 'bg-[#e3f2ed] text-[#1d5e48] border-[#9cccb9]',
  COMPLETED: 'bg-[#234B36] text-white border-[#234B36]',
  RESOLVED: 'bg-[#234B36] text-white border-[#234B36]',
  REJECTED: 'bg-[#fbeae6] text-[#9a3f2b] border-[#e8bfb6]',
  CANCELLED: 'bg-[#efefef] text-[#666] border-[#d6d6d6]',
  EXPIRED: 'bg-[#f4ece8] text-[#78513c] border-[#d9c1b5]',
  OPEN: 'bg-[#fbeae6] text-[#9a3f2b] border-[#e8bfb6]',
  URGENT: 'bg-[#C97952] text-white border-[#C97952]',
}

export default function StatusBadge({ status }) {
  const key = (status || '').toUpperCase()
  const cls = STYLES[key] || 'bg-[#EFEBDD] text-[#29332C] border-[#d8d3c1]'
  const label = key.replaceAll('_', ' ')
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-wide whitespace-nowrap ${cls}`}>
      {label || 'UNKNOWN'}
    </span>
  )
}
