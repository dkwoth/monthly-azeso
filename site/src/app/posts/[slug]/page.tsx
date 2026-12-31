import type {Metadata} from 'next'
import {notFound} from 'next/navigation'
import Link from 'next/link'
import Header from '@/components/Header'
import CategoryBadge from '@/components/CategoryBadge'
import PostCard from '@/components/PostCard'
import AuthorCard from '@/components/AuthorCard'
import PostInfoCard from '@/components/PostInfoCard'
import PostImageGallery from '@/components/PostImageGallery'
import KakaoMap from '@/components/KakaoMap'
import PortableTextBody from '@/components/PortableTextBody'
import {getAllPostCards, getPostBySlug, getPostSlugs} from '@/lib/data'
import {urlFor} from '@/lib/image'

const kakaoMapKey = process.env.NEXT_PUBLIC_KAKAO_MAP_KEY

export async function generateStaticParams() {
  const slugs = await getPostSlugs()
  return slugs.map((slug) => ({slug}))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{slug: string}>
}): Promise<Metadata> {
  const {slug} = await params
  const post = await getPostBySlug(slug)
  if (!post) return {}
  return {title: post.title, description: post.excerpt}
}

export default async function PostPage({params}: {params: Promise<{slug: string}>}) {
  const {slug} = await params
  const post = await getPostBySlug(slug)
  if (!post) notFound()

  const galleryUrls = (post.gallery ?? []).map((img) =>
    urlFor(img).width(1600).auto('format').url(),
  )

  // 관련 후기 (겹치는 카테고리가 많은 순, 같으면 최신순, 최대 3개)
  const allPosts = await getAllPostCards() // 최신순 정렬됨
  const currentCatIds = post.categories.map((c) => c.id)
  const related = allPosts
    .filter((p) => p.slug !== post.slug)
    .map((p) => ({
      post: p,
      overlap: p.categories.filter((c) => currentCatIds.includes(c.id)).length,
    }))
    .filter(({overlap}) => overlap > 0)
    .sort((a, b) => b.overlap - a.overlap)
    .slice(0, 3)
    .map(({post}) => post)

  return (
    <>
      <Header />
      <main className="max-w-6xl mx-auto px-6">
        <div className="max-w-3xl mx-auto py-10">
          {/* Categories */}
          <div className="flex flex-wrap gap-2 mb-4">
            {post.categories.map((cat) => (
              <CategoryBadge
                key={cat.id}
                label={cat.label}
                color={cat.color}
                size="md"
                href={`/posts?category=${cat.id}`}
              />
            ))}
          </div>

          {/* Title */}
          <h1 className="text-3xl md:text-5xl font-black leading-tight mb-6">{post.title}</h1>

          {/* Excerpt */}
          <p className="text-lg text-gray-600 italic leading-relaxed border-l-4 border-black pl-4 mb-8">
            {post.excerpt}
          </p>

          {/* Image */}
          {galleryUrls.length > 0 && <PostImageGallery images={galleryUrls} alt={post.title} />}

          {/* Info */}
          <PostInfoCard
            rating={post.rating}
            date={post.date}
            members={(post.members ?? []).filter(Boolean)}
            authorId={post.author?.id}
            location={post.location}
          />

          {/* Content */}
          {post.body && post.body.length > 0 && <PortableTextBody value={post.body} />}

          {/* Author + Map: 작성자마다 글 구성이 다르므로 지도는 본문과 작성자 사이에 끼워 넣지 않는다 */}
          <div className="mt-12 border-2 border-black">
            {post.author && (
              <AuthorCard
                slug={post.author.slug}
                name={post.author.name}
                bio={post.author.bio}
                image={
                  post.author.image
                    ? urlFor(post.author.image).width(400).height(400).fit('crop').auto('format').url()
                    : undefined
                }
                favoriteCategories={post.author.favoriteCategories ?? []}
              />
            )}
            <KakaoMap appKey={kakaoMapKey} location={post.location} title={post.title} />
          </div>

          {/* Back */}
          <div className="mt-10 pt-8 border-t-2 border-black">
            <Link
              href="/posts"
              className="inline-flex items-center gap-2 text-sm font-bold uppercase tracking-widest hover:text-accent transition-colors duration-200"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5 3 12m0 0 7.5-7.5M3 12h18" />
              </svg>
              모든 후기로
            </Link>
          </div>
        </div>

        {/* Related posts */}
        {related.length > 0 && (
          <div className="mt-16 py-10">
            <h2 className="text-xl font-black uppercase tracking-widest border-b-2 border-black pb-3 mb-8">
              관련 후기
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {related.map((p) => (
                <PostCard key={p.slug} {...p} />
              ))}
            </div>
          </div>
        )}
      </main>
    </>
  )
}
