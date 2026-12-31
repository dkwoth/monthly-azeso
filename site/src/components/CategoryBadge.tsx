import Link from 'next/link'

interface Props {
  label: string
  color?: string
  size?: 'sm' | 'md'
  /** 지정하면 배지가 링크가 된다. 이미 링크인 카드 안에서는 쓰지 않는다. */
  href?: string
}

export default function CategoryBadge({label, color, size = 'sm', href}: Props) {
  const className = `inline-block ${size === 'md' ? 'text-xs' : 'text-[10px]'} font-bold tracking-widest uppercase px-2 py-0.5 border border-current`
  const style = color ? {color, borderColor: color} : undefined

  if (href) {
    return (
      <Link
        href={href}
        // 색상이 인라인 스타일이라 hover 색은 !important 로 덮는다
        className={`${className} hover:bg-black! hover:border-black! hover:text-white! transition-colors duration-200`}
        style={style}
      >
        {label}
      </Link>
    )
  }

  return (
    <span className={className} style={style}>
      {label}
    </span>
  )
}
