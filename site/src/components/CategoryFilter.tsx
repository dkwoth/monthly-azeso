'use client'

import {useLayoutEffect, useRef, useState} from 'react'
import Link from 'next/link'

export interface FilterItem {
  /** 카테고리 슬러그. 전체는 null */
  id: string | null
  label: string
  count: number
}

interface Props {
  items: FilterItem[]
  activeId: string | null
}

/** 버튼들이 한 줄에 다 들어가는지 */
function fits(widths: number[], containerWidth: number, gap: number): boolean {
  const total = widths.reduce((sum, width) => sum + width, 0) + gap * (widths.length - 1)
  return total <= containerWidth
}

const buttonClass =
  'py-2 text-xs font-bold tracking-widest uppercase whitespace-nowrap border-2 transition-colors duration-200'
// 접힌 버튼도 너비를 잴 수 있도록 지우지 않고 자리만 차지하지 않게 한다 (포커스도 되지 않는다)
const hiddenClass = 'invisible absolute top-0 left-0'

/** 카테고리 필터. 화면 너비에 맞춰 한 줄만 보이고 나머지는 "더보기"로 접는다. */
export default function CategoryFilter({items, activeId}: Props) {
  const navRef = useRef<HTMLElement>(null)
  const [expanded, setExpanded] = useState(false)
  // 접었을 때 앞에서부터 보여줄 개수. 너비를 재기 전(정적 HTML)에는 null
  const [visibleCount, setVisibleCount] = useState<number | null>(null)

  const activeIndex = items.findIndex((item) => item.id === activeId)

  useLayoutEffect(() => {
    const nav = navRef.current
    if (!nav) return

    const measure = () => {
      const containerWidth = nav.getBoundingClientRect().width
      const gap = parseFloat(getComputedStyle(nav).columnGap) || 0
      const widths = Array.from(nav.children, (child) => child.getBoundingClientRect().width)
      const toggleWidth = widths.pop() ?? 0

      let count = widths.length
      if (!fits(widths, containerWidth, gap)) {
        // 더보기 버튼과, 접힐 뻔한 선택된 카테고리의 자리까지 함께 계산한다
        do {
          count -= 1
        } while (
          count > 1 &&
          !fits(
            [
              ...widths.slice(0, count),
              ...(activeIndex >= count ? [widths[activeIndex]] : []),
              toggleWidth,
            ],
            containerWidth,
            gap,
          )
        )
      }
      setVisibleCount(count)
    }

    // 화면 너비가 바뀌거나, 웹폰트가 늦게 적용돼 버튼 너비가 바뀌면 다시 잰다
    const observer = new ResizeObserver(measure)
    observer.observe(nav)
    for (const child of nav.children) observer.observe(child)
    measure()
    return () => observer.disconnect()
  }, [items, activeIndex, expanded])

  const isHidden = (index: number) =>
    !expanded && visibleCount !== null && index >= visibleCount && index !== activeIndex
  const hiddenCount = items.filter((_, index) => isHidden(index)).length

  return (
    <nav
      ref={navRef}
      aria-label="카테고리"
      // 너비를 재기 전에도 한 줄 높이로 잘라 두어, 접히면서 화면이 밀리지 않게 한다
      className={`relative flex flex-wrap gap-2 mb-8 ${visibleCount === null ? 'max-h-9 overflow-hidden' : ''}`}
    >
      {items.map((item, index) => {
        const active = index === activeIndex
        return (
          <Link
            key={item.id ?? 'all'}
            href={item.id ? `/posts?category=${item.id}` : '/posts'}
            replace
            scroll={false}
            aria-current={active ? 'true' : undefined}
            className={`${buttonClass} px-3 sm:px-5 border-black ${
              active ? 'bg-black text-white' : 'bg-white text-black hover:bg-black hover:text-white'
            } ${isHidden(index) ? hiddenClass : ''}`}
          >
            {item.label} ({item.count})
          </Link>
        )
      })}
      <button
        type="button"
        aria-expanded={expanded}
        onClick={() => setExpanded((value) => !value)}
        className={`${buttonClass} sm:px-3 border-transparent text-gray-600 hover:text-accent ${
          expanded || hiddenCount > 0 ? '' : hiddenClass
        }`}
      >
        {expanded ? (
          '접기'
        ) : (
          <>
            더보기{' '}
            {/* 숫자마다 글자 너비가 다르다. 버튼 너비가 개수에 따라 변하면 접을 개수도 다시 바뀌어 깜빡이므로 고정한다 */}
            <span className="inline-block w-8 text-left">+{hiddenCount}</span>
          </>
        )}
      </button>
    </nav>
  )
}
