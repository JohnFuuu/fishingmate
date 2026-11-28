const COLORS: Record<string, string> = { M: '#d97a58', N: '#237d7a', L: '#6e80a6', A: '#c7954e', S: '#967086', J: '#477b73' }
const SIZES = { sm: 'w-8 h-8 text-xs', md: 'w-10 h-10 text-sm', lg: 'w-16 h-16 text-xl' }

export function Avatar({ name, size = 'md', online = false }: { name: string; size?: keyof typeof SIZES; online?: boolean }) {
  const initials = name.split(' ').map(x => x[0]).slice(0, 2).join('')
  return (
    <div className="relative shrink-0" aria-hidden="true">
      <div className={`${SIZES[size]} rounded-full text-white grid place-items-center font-bold ring-2 ring-white`} style={{ background: COLORS[name[0]] || '#315a70' }}>{initials}</div>
      {online && <i className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full bg-[#5bad83] ring-2 ring-white" />}
    </div>
  )
}
