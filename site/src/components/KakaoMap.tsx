'use client'

import {useEffect, useRef, useState} from 'react'
import {toKakaoSearchUrl, toSearchAddress} from '@/lib/format'
import {findPlaceUrl, loadKakaoMaps} from '@/lib/kakaoMaps'

interface Props {
  /** 없으면 지도 없이 링크만 보여 준다 */
  appKey?: string
  /** 후기의 위치 (번지까지 포함한 주소) */
  location: string
  /** 가게 이름. 주소 근처에서 이 이름의 가게를 찾아 연결한다 */
  title: string
}

// 사이트 강조색(--color-accent) 핀. 끝점이 좌표에 닿도록 offset을 아래 가운데로 둔다.
const PIN = {width: 30, height: 40}
const PIN_SRC = `data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="${PIN.width}" height="${PIN.height}" viewBox="0 0 30 40"><path d="M15 39C15 39 28 24 28 14.5a13 13 0 1 0-26 0C2 24 15 39 15 39Z" fill="#c0392b" stroke="#fff" stroke-width="2"/><circle cx="15" cy="14.5" r="5" fill="#fff"/></svg>`,
)}`

/**
 * 위치 주소를 좌표로 바꿔 핀을 찍는 카카오맵. 후기 하단 카드 안에서 작성자 아래에 놓인다.
 * 좌표는 저장하지 않고 페이지를 열 때마다 변환한다 (카카오 운영정책상 API 결과 저장 불가).
 * 지도는 조작할 수 없고, 누르면 카카오맵의 그 가게가 새 창으로 열린다. 가게를 못 찾으면 이름 검색으로 연결한다.
 * 키가 없거나 SDK 로드·주소 변환에 실패하면 지도 자리에 이름 검색 링크만 남긴다.
 */
export default function KakaoMap({appKey, location, title}: Props) {
  const address = toSearchAddress(location)
  const containerRef = useRef<HTMLDivElement>(null)
  const [failed, setFailed] = useState(!appKey)
  const [placeUrl, setPlaceUrl] = useState<string | null>(null)

  useEffect(() => {
    const container = containerRef.current
    if (!appKey || !container) return
    let cancelled = false

    const fail = (reason: unknown) => {
      if (cancelled) return
      console.warn('카카오맵을 표시할 수 없습니다:', reason)
      setFailed(true)
    }

    loadKakaoMaps(appKey)
      .then((maps) => {
        if (cancelled) return
        new maps.services.Geocoder().addressSearch(address, (results, status) => {
          if (cancelled) return
          // 동/도로 이름만 맞은 결과는 엉뚱한 곳에 핀이 찍히므로 번지까지 맞은 것만 쓴다
          const match =
            status === maps.services.Status.OK
              ? results.find((r) => r.address_type.endsWith('_ADDR'))
              : undefined
          if (!match) return fail(`주소를 찾지 못함 (${address})`)

          const center = new maps.LatLng(Number(match.y), Number(match.x))
          const map = new maps.Map(container, {
            center,
            level: 3,
            draggable: false,
            scrollwheel: false,
          })
          new maps.Marker({
            map,
            position: center,
            image: new maps.MarkerImage(PIN_SRC, new maps.Size(PIN.width, PIN.height), {
              offset: new maps.Point(PIN.width / 2, PIN.height - 1),
            }),
          })
          findPlaceUrl(maps, title, center).then((url) => {
            if (!cancelled) setPlaceUrl(url)
          })
        })
      })
      .catch(fail)

    return () => {
      cancelled = true
      setPlaceUrl(null)
      container.replaceChildren()
    }
  }, [appKey, address, title])

  const link = {href: placeUrl ?? toKakaoSearchUrl(title), target: '_blank', rel: 'noopener noreferrer'}

  if (failed) {
    return (
      <a
        {...link}
        className="flex items-center justify-between px-4 sm:px-5 py-4 text-sm font-bold border-black not-first:border-t-2 hover:bg-black hover:text-white transition-colors duration-200"
      >
        카카오맵에서 보기 <span aria-hidden="true">→</span>
      </a>
    )
  }

  return (
    <div className="relative h-52 md:h-72 bg-gray-100 border-black not-first:border-t-2">
      {/* SDK가 넣는 로고 링크 등이 키보드로도 잡히지 않게 inert로 막고, 위에 링크 한 장을 덮는다 */}
      <div ref={containerRef} inert className="h-full" />
      <a
        {...link}
        aria-label={`카카오맵에서 ${title} 보기 (새 창)`}
        className="absolute inset-0 z-10 hover:bg-black/10 focus-visible:outline-4 focus-visible:-outline-offset-4 focus-visible:outline-accent transition-colors duration-200"
      />
    </div>
  )
}
