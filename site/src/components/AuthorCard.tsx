import Link from 'next/link'
import type {Category} from '@/lib/types'
import CategoryBadge from './CategoryBadge'

interface Props {
  slug?: string | null
  name: string
  bio?: string
  image?: string
  favoriteCategories?: Category[]
}

/** 후기 하단 카드의 작성자 영역. 테두리는 지도와 함께 감싸는 바깥 카드가 그린다. */
export default function AuthorCard({slug, name, bio, image, favoriteCategories = []}: Props) {
  return (
    <div className="flex">
      <div className="relative shrink-0 w-28 sm:w-36 min-h-36 overflow-hidden bg-gray-100 border-r-2 border-black">
        {image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={image}
            alt={name}
            className="absolute inset-0 w-full h-full object-cover"
            loading="lazy"
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center">
            <svg
              width="36"
              height="36"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1"
              className="text-gray-500"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M15.75 6a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0ZM4.501 20.118a7.5 7.5 0 0 1 14.998 0A17.933 17.933 0 0 1 12 21.75c-2.676 0-5.216-.584-7.499-1.632Z"
              />
            </svg>
          </div>
        )}
      </div>
      <div className="min-w-0 flex-1 p-4 sm:px-5">
        <p className="text-[13px] font-bold text-gray-600">작성자</p>
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
          <p className="text-xl font-black">{name}</p>
          {slug && (
            <Link
              href={`/members/${slug}`}
              className="text-[13px] font-bold whitespace-nowrap border-b-2 border-black hover:text-accent hover:border-accent transition-colors duration-200"
            >
              다른 후기 보기 →
            </Link>
          )}
        </div>
        {bio && <p className="mt-1 text-[15px] text-gray-600 break-keep">{bio}</p>}
        {favoriteCategories.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 mt-3">
            <span className="mr-1 text-[13px] font-bold text-gray-600">선호 카테고리</span>
            {favoriteCategories.map((cat) => (
              <CategoryBadge key={cat.id} label={cat.label} color={cat.color} size="md" />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
