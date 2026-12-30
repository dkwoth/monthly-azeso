/** "YYYY-MM-DD" → "2026년 2월 11일" (타임존 드리프트 없이) */
export function formatDate(date: string): string {
  const [y, m, d] = date.split('-').map((n) => parseInt(n, 10))
  if (!y || !m || !d) return date
  return `${y}년 ${m}월 ${d}일`
}

/**
 * 위치 문자열에서 번지까지만 남긴다. 뒤에 붙은 건물명·층은 주소 검색을 방해한다.
 * 예: "서울 종로구 대학로 146 혜화동씨티밸리 3층" → "서울 종로구 대학로 146"
 */
export function toSearchAddress(location: string): string {
  return location.match(/^.*?\s\d+(-\d+)?(?=[\s,(]|$)/)?.[0] ?? location
}

/**
 * 후기의 카카오맵 링크. Studio에 카카오맵 링크가 있으면 그 가게로 바로 연결하고,
 * 비어 있거나 다른 지도(네이버 등) 링크면 상호 검색으로 연결한다.
 */
export function toKakaoMapUrl(mapUrl: string | null | undefined, title: string): string {
  if (mapUrl && isKakaoMapUrl(mapUrl)) return mapUrl
  return `https://map.kakao.com/link/search/${encodeURIComponent(title)}`
}

// studio/schemaTypes/post.ts 의 검증과 같은 목록을 유지한다
function isKakaoMapUrl(url: string): boolean {
  if (!URL.canParse(url)) return false
  const host = new URL(url).hostname
  return ['kko.to', 'kko.kakao.com', 'map.kakao.com'].includes(host) || host.endsWith('.map.kakao.com')
}
