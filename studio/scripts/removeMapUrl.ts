/**
 * 더 이상 쓰지 않는 지도 링크(mapUrl) 값을 모든 후기에서 제거한다.
 * 사이트는 위치(주소)와 제목으로 카카오맵 가게를 찾는다.
 *
 * 확인만:  npx sanity exec scripts/removeMapUrl.ts --with-user-token
 * 제거:    npx sanity exec scripts/removeMapUrl.ts --with-user-token -- --apply
 * (본인 Sanity CLI 로그인 토큰으로 실행됩니다. 새 사이트와 Studio가 배포된 뒤에 실행하세요)
 */
import {getCliClient} from 'sanity/cli'

const client = getCliClient({apiVersion: '2024-01-01'})
const apply = process.argv.includes('--apply')

async function run() {
  const posts = await client.fetch<{_id: string; title?: string; mapUrl: string}[]>(
    `*[_type == "post" && defined(mapUrl)] | order(date asc) {_id, title, mapUrl}`,
  )

  // 되돌릴 수 있도록 지우기 전 값을 항상 출력한다
  for (const post of posts) console.log(`${post.title ?? post._id}\t${post._id}\t${post.mapUrl}`)

  if (!apply) {
    console.log(`후기 ${posts.length}개에 지도 링크가 있습니다. 지우려면 -- --apply 를 붙여 실행하세요.`)
    return
  }

  const transaction = client.transaction()
  for (const post of posts) transaction.patch(post._id, (patch) => patch.unset(['mapUrl']))
  if (posts.length > 0) await transaction.commit()
  console.log(`완료. 후기 ${posts.length}개에서 지도 링크를 제거했습니다.`)
}

run().catch((err) => {
  console.error(err)
  process.exit(1)
})
