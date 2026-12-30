import type {ReactNode} from 'react'
import {formatDate} from '@/lib/format'
import RatingIcon from './RatingIcon'

interface Props {
  rating: number
  date: string
  members: {id: string; name: string}[]
  authorId?: string
  location: string
}

function Item({
  label,
  className = '',
  children,
}: {
  label: string
  className?: string
  children: ReactNode
}) {
  return (
    <div className={`flex items-center gap-4 min-h-14 px-4 sm:px-5 py-3 border-gray-300 ${className}`}>
      <dt className="shrink-0 text-[13px] font-bold text-gray-600">{label}</dt>
      <dd className="min-w-0 flex-1 font-semibold">{children}</dd>
    </div>
  )
}

/** 후기 상세 페이지의 요약 카드 (평점·날짜·멤버·위치) */
export default function PostInfoCard({rating, date, members, authorId, location}: Props) {
  // 작성자를 맨 앞에 두고 밑줄로 표시한다
  const isAuthor = (m: {id: string}) => m.id === authorId
  const sortedMembers = [...members.filter(isAuthor), ...members.filter((m) => !isAuthor(m))]

  return (
    <dl className="grid grid-cols-1 sm:grid-cols-2 mb-10 border-2 border-black">
      <Item label="평점">
        <div className="flex">
          <RatingIcon rating={rating} width={24} height={26} emptyClassName="text-gray-500" />
        </div>
      </Item>
      <Item label="날짜" className="border-t sm:border-t-0 sm:border-l">
        <time dateTime={date}>{formatDate(date)}</time>
      </Item>
      <Item label="멤버" className="border-t sm:col-span-2">
        <ul className="flex flex-wrap gap-x-3.5 gap-y-1">
          {sortedMembers.map((m) => (
            <li key={m.id} className="relative whitespace-nowrap">
              {isAuthor(m) ? (
                <>
                  <span className="underline decoration-2 underline-offset-4">{m.name}</span>
                  <span className="sr-only"> (작성자)</span>
                </>
              ) : (
                m.name
              )}
            </li>
          ))}
        </ul>
      </Item>
      <Item label="위치" className="border-t sm:col-span-2">
        <span className="break-keep">{location}</span>
      </Item>
    </dl>
  )
}
