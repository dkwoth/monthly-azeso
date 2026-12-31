/**
 * 카테고리를 나라(한식·중식…) 기준에서 음식 종류(고기·탕·면…) 기준으로 바꾼다.
 *
 *  - 새 카테고리를 만들고, 국물요리(soup)는 "탕"으로 바꿔 계속 쓴다.
 *  - 후기를 POST_CATEGORIES 대로 다시 연결한다.
 *  - 멤버의 선호 카테고리에서 옛 카테고리를 뺀다. (새 분류로 각자 다시 골라야 한다)
 *  - 옛 카테고리(한식·중식·일식·양식)를 삭제한다.
 *
 * 확인만:  npx sanity exec scripts/migrateCategories.ts --with-user-token
 * 적용:    npx sanity exec scripts/migrateCategories.ts --with-user-token -- --apply
 * (본인 Sanity CLI 로그인 토큰으로 실행됩니다. 토큰 없이 실행하면 초안은 보이지 않습니다)
 */
import {getCliClient} from 'sanity/cli'

// raw: 초안이 옛 카테고리를 참조하면 삭제가 막히므로 초안도 함께 고친다
const client = getCliClient({apiVersion: '2024-01-01', useCdn: false}).withConfig({
  perspective: 'raw',
})
const apply = process.argv.includes('--apply')

const OLD_CATEGORIES = [
  'category-korean',
  'category-chinese',
  'category-japanese',
  'category-western',
]

// 색상은 흰 배경(카드)과 검은 배경(멤버 페이지) 모두에서 명암비 4.5:1 이상
const NEW_CATEGORIES = {
  meat: {label: '고기', color: '#d04255', description: '구이, 수육, 족발, 순대, 닭 요리'},
  soup: {label: '탕', color: '#a155bf', description: '해장국, 곰탕, 순대국, 염소탕'},
  hotpot: {label: '전골', color: '#c6510d', description: '훠궈, 어복쟁반, 만두전골'},
  seafood: {label: '해산물', color: '#1e77d0', description: '회, 숙회, 생선, 조개, 장어 요리'},
  noodle: {label: '면', color: '#996e00', description: '냉면, 국수, 라멘, 파스타'},
  jeon: {label: '전', color: '#0f837f', description: '전, 전병, 부침개'},
  muk: {label: '묵', color: '#2d863c', description: '묵무침, 묵사발 등 묵 요리'},
}

type CategorySlug = keyof typeof NEW_CATEGORIES

/** 후기 슬러그 → 새 카테고리. 곁들이를 뺀, 그날 주문한 메뉴의 종류. */
const POST_CATEGORIES: Record<string, CategorySlug[]> = {
  '2025-12-oldhouse-cow-lung': ['soup'], // 허파탕
  '2026-02-black-goat': ['soup'], // 염소탕
  '2026-03-mixed-raw-fish': ['seafood'], // 막회, 과메기, 문어 숙회
  '2026-04-forest-dotori-village': ['muk', 'jeon'], // 묵무침, 도토리전, 묵전병
  '2026-05-sansookapsan': ['meat', 'soup'], // 순대모듬, 술국
  '2026-06-haidilao': ['hotpot'], // 훠궈
  '2026-07-chicken-soup-and-salad': ['meat'], // 닭찜, 닭무침
  '2026-08-anchovy': ['meat', 'seafood'], // 멸치보쌈, 꼼장어
  '2026-09-jinmi-pyeongyang-naengmyeon': ['noodle', 'hotpot', 'meat'], // 평양냉면, 어복쟁반, 제육
  '2026-10-real-haejangguk': ['soup'], // 해장국
  '2026-11-grandma-jokbal': ['meat'], // 족발
}

type Doc = {_id: string; name?: string; slug?: string; refs: string[]; labels: string[]}

const categoryId = (slug: string) => `category-${slug}`
const toReference = (id: string) => ({_type: 'reference', _key: id, _ref: id})
const isPublished = (id: string) => !id.startsWith('drafts.') && !id.startsWith('versions.')
const publishedId = (id: string) => id.replace(/^(drafts|versions\.[^.]+)\./, '')

const newLabels = new Map<string, string>(
  Object.entries(NEW_CATEGORIES).map(([slug, {label}]) => [categoryId(slug), label]),
)

async function run() {
  const {categories, posts, members} = await client.fetch<{
    categories: {_id: string}[]
    posts: Doc[]
    members: Doc[]
  }>(`{
    "categories": *[_type == "category"]{_id},
    "posts": *[_type == "post"] | order(date asc) {
      _id, "name": title, "slug": slug.current,
      "refs": coalesce(categories[]._ref, []), "labels": coalesce(categories[]->label, [])
    },
    "members": *[_type == "member" && count(favoriteCategories) > 0] | order(name asc) {
      _id, name,
      "refs": coalesce(favoriteCategories[]._ref, []), "labels": coalesce(favoriteCategories[]->label, [])
    }
  }`)

  const oldCategoryDocs = categories.filter((c) => OLD_CATEGORIES.includes(publishedId(c._id)))
  // 이전이 끝난 뒤 다시 실행하면 그 사이 Studio에서 고친 분류를 덮어쓰게 되므로 멈춘다
  if (oldCategoryDocs.length === 0) {
    console.log('옛 카테고리가 없습니다. 이미 이전이 끝난 것으로 보고 아무것도 바꾸지 않습니다.')
    return
  }

  const usesOld = (doc: Doc) => doc.refs.some((ref) => OLD_CATEGORIES.includes(ref))
  const withoutOld = (doc: Doc) => doc.refs.filter((ref) => !OLD_CATEGORIES.includes(ref))
  const isMapped = (doc: Doc) => !!doc.slug && Object.hasOwn(POST_CATEGORIES, doc.slug)

  const unmapped = posts.filter((p) => isPublished(p._id) && usesOld(p) && !isMapped(p))
  if (unmapped.length > 0) {
    for (const post of unmapped)
      console.error(`분류가 정해지지 않은 후기: ${post.name} (${post.slug})`)
    throw new Error('위 후기의 새 카테고리를 POST_CATEGORIES에 추가한 뒤 다시 실행하세요.')
  }

  const transaction = client.transaction()

  for (const [slug, fields] of Object.entries(NEW_CATEGORIES)) {
    const id = categoryId(slug)
    const existing = categories.filter((c) => publishedId(c._id) === id)
    for (const doc of existing) transaction.patch(doc._id, (patch) => patch.set({...fields}))
    if (!existing.some((c) => isPublished(c._id))) {
      transaction.create({
        _id: id,
        _type: 'category',
        slug: {_type: 'slug', current: slug},
        ...fields,
      })
    }
  }

  // 되돌릴 수 있도록 바꾸기 전 값을 항상 함께 출력한다
  const relink = (doc: Doc, field: string, refs: string[]) => {
    transaction.patch(doc._id, (patch) =>
      refs.length > 0 ? patch.set({[field]: refs.map(toReference)}) : patch.unset([field]),
    )
    const after = refs.map((ref) => newLabels.get(ref) ?? ref).join(', ') || '(비움)'
    console.log(`${doc.name ?? '(제목 없음)'}\t${doc._id}\t${doc.labels.join(', ')} → ${after}`)
  }

  console.log('[후기]')
  for (const post of posts) {
    if (post.slug && isMapped(post)) {
      relink(post, 'categories', POST_CATEGORIES[post.slug].map(categoryId))
    } else if (usesOld(post)) {
      // 아직 발행하지 않은 글: 옛 카테고리만 빼면, 발행 전에 작성자가 새로 고르게 된다
      relink(post, 'categories', withoutOld(post))
    }
  }

  console.log('\n[멤버 선호 카테고리]')
  for (const member of members.filter(usesOld)) {
    relink(member, 'favoriteCategories', withoutOld(member))
  }

  for (const doc of oldCategoryDocs) transaction.delete(doc._id)
  console.log(`\n[삭제할 카테고리] ${oldCategoryDocs.map((c) => c._id).join(', ')}`)

  if (!apply) {
    console.log('\n아직 아무것도 바꾸지 않았습니다. 적용하려면 -- --apply 를 붙여 실행하세요.')
    return
  }

  await transaction.commit()
  console.log('\n완료. 사이트에 반영하려면 다시 빌드하세요.')
}

run().catch((err) => {
  console.error(err)
  process.exit(1)
})
