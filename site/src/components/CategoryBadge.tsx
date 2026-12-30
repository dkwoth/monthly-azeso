interface Props {
  label: string
  color?: string
  size?: 'sm' | 'md'
}

export default function CategoryBadge({label, color, size = 'sm'}: Props) {
  return (
    <span
      className={`inline-block ${size === 'md' ? 'text-xs' : 'text-[10px]'} font-bold tracking-widest uppercase px-2 py-0.5 border border-current`}
      style={color ? {color, borderColor: color} : undefined}
    >
      {label}
    </span>
  )
}
