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

/** 카카오맵 검색 결과 주소. 가게를 하나로 특정하지 못했을 때 쓴다. */
export function toKakaoSearchUrl(title: string): string {
  return `https://map.kakao.com/link/search/${encodeURIComponent(title)}`
}
