'use client'

import Link from 'next/link'
import {useSearchParams} from 'next/navigation'
import {formatDate} from '@/lib/format'
import type {Category, PostCardData} from '@/lib/types'
import CategoryFilter, {type FilterItem} from './CategoryFilter'
import SojuGlassIcon from './SojuGlassIcon'

interface Props {
  posts: PostCardData[]
  allCategories: Category[]
  activeCategory?: string | null
}

function RatingIcon({filled}: {filled: boolean}) {
  return <SojuGlassIcon filled={filled} className={filled ? 'text-[#c0392b]' : 'text-gray-300'} />
}

function PostCard({post}: {post: PostCardData}) {
  return (
    <article className="group border-2 border-black bg-white hover:-translate-y-1 hover:shadow-xl transition-all duration-300">
      <Link href={`/posts/${post.slug}`} className="block">
        <div className="overflow-hidden h-52 bg-gray-100">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={post.image}
            alt={post.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            loading="lazy"
          />
        </div>
        <div className="p-5">
          <div className="flex flex-wrap gap-1.5 mb-3">
            {post.categories.map((cat) => (
              <span
                key={cat.id}
                className="inline-block text-[10px] font-bold tracking-widest uppercase px-2 py-0.5 border border-current"
                style={cat.color ? {color: cat.color, borderColor: cat.color} : undefined}
              >
                {cat.label}
              </span>
            ))}
          </div>
          <h3 className="text-xl font-bold leading-snug mb-2 group-hover:text-[#c0392b] transition-colors duration-200">
            {post.title}
          </h3>
          <p className="text-sm text-gray-600 leading-relaxed mb-4 line-clamp-2">{post.excerpt}</p>
          <div className="flex items-center justify-between text-xs text-gray-500">
            <span className="flex gap-0.5">
              {Array.from({length: 3}, (_, i) => (
                <RatingIcon key={i} filled={i < post.rating} />
              ))}
            </span>
            <time dateTime={post.date}>{formatDate(post.date)}</time>
          </div>
          <div className="mt-3 pt-3 border-t border-gray-100 flex items-center gap-1.5 text-xs text-gray-500">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="shrink-0">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1 1 15 0Z" />
            </svg>
            <span className="truncate">{post.location}</span>
          </div>
          {post.memberNames.length > 0 && (
            <div className="mt-2 flex items-center gap-1.5 text-xs text-gray-500">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="shrink-0">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 0 0 2.625.372 9.337 9.337 0 0 0 4.121-.952 4.125 4.125 0 0 0-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 0 1 8.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0 1 11.964-3.07M12 6.375a3.375 3.375 0 1 1-6.75 0 3.375 3.375 0 0 1 6.75 0Zm8.25 2.25a2.625 2.625 0 1 1-5.25 0 2.625 2.625 0 0 1 5.25 0Z" />
              </svg>
              <span>{post.memberNames.join(', ')}</span>
            </div>
          )}
        </div>
      </Link>
    </article>
  )
}

export default function PostGrid({posts, allCategories, activeCategory}: Props) {
  // 후기가 있는 카테고리만, 후기가 많은 순으로
  const filters: FilterItem[] = allCategories
    .map((cat) => ({
      id: cat.id,
      label: cat.label,
      count: posts.filter((p) => p.categories.some((c) => c.id === cat.id)).length,
    }))
    .filter((cat) => cat.count > 0)
    .sort((a, b) => b.count - a.count)

  // 없는 카테고리가 URL에 들어오면 전체를 보여준다
  const active = filters.find((cat) => cat.id === activeCategory)
  const visible = active
    ? posts.filter((p) => p.categories.some((c) => c.id === active.id))
    : posts

  return (
    <div>
      <CategoryFilter
        items={[{id: null, label: '전체', count: posts.length}, ...filters]}
        activeId={active?.id ?? null}
      />

      {/* Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {visible.map((post) => (
          <PostCard key={post.slug} post={post} />
        ))}
      </div>
    </div>
  )
}

/** URL의 ?category= 값으로 거른 목록. useSearchParams 때문에 Suspense 안에서 써야 한다. */
export function FilteredPostGrid(props: Omit<Props, 'activeCategory'>) {
  const activeCategory = useSearchParams().get('category')
  return <PostGrid {...props} activeCategory={activeCategory} />
}
