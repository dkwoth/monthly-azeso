import type {Metadata} from 'next'
import {Suspense} from 'react'
import Header from '@/components/Header'
import PostGrid, {FilteredPostGrid} from '@/components/PostGrid'
import {getAllCategories, getAllPostCards} from '@/lib/data'

export const metadata: Metadata = {title: '후기'}

export default async function PostsPage() {
  const [posts, allCategories] = await Promise.all([getAllPostCards(), getAllCategories()])

  return (
    <>
      <Header />
      <div className="bg-black text-white">
        <div className="max-w-6xl mx-auto px-6 py-10 md:py-16">
          <h1 className="text-4xl md:text-7xl font-black uppercase tracking-widest">REVIEWS</h1>
          <p className="mt-3 text-gray-400 text-lg">우리가 탐방한 모든 맛집</p>
        </div>
      </div>
      <main className="max-w-6xl mx-auto px-6 py-10">
        {/* 쿼리 문자열은 브라우저에서만 알 수 있으므로, 정적 HTML에는 전체 목록을 담아 둔다 */}
        <Suspense fallback={<PostGrid posts={posts} allCategories={allCategories} />}>
          <FilteredPostGrid posts={posts} allCategories={allCategories} />
        </Suspense>
      </main>
    </>
  )
}
