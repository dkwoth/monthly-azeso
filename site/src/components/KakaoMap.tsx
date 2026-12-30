'use client'

import {useEffect, useRef, useState} from 'react'
import {toSearchAddress} from '@/lib/format'
import {loadKakaoMaps, type KakaoMapInstance} from '@/lib/kakaoMaps'

interface Props {
  appKey: string
  /** 후기의 위치 (번지까지 포함한 주소) */
  location: string
}

// 사이트 강조색(--color-accent) 핀. 끝점이 좌표에 닿도록 offset을 아래 가운데로 둔다.
const PIN = {width: 30, height: 40}
const PIN_SRC = `data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="${PIN.width}" height="${PIN.height}" viewBox="0 0 30 40"><path d="M15 39C15 39 28 24 28 14.5a13 13 0 1 0-26 0C2 24 15 39 15 39Z" fill="#c0392b" stroke="#fff" stroke-width="2"/><circle cx="15" cy="14.5" r="5" fill="#fff"/></svg>`,
)}`

/**
 * 위치 주소를 좌표로 바꿔 핀을 찍는 카카오맵 카드.
 * 좌표는 저장하지 않고 페이지를 열 때마다 변환한다 (카카오 운영정책상 API 결과 저장 불가).
 * SDK 로드나 주소 변환에 실패하면 카드째로 숨긴다.
 */
export default function KakaoMap({appKey, location}: Props) {
  const address = toSearchAddress(location)
  const containerRef = useRef<HTMLDivElement>(null)
  const [map, setMap] = useState<KakaoMapInstance | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const container = containerRef.current
    if (!container) return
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
          // 페이지를 스크롤하다 지도가 확대/축소되지 않도록 휠·핀치 줌은 끄고 버튼만 둔다
          const instance = new maps.Map(container, {center, level: 3, scrollwheel: false})
          new maps.Marker({
            map: instance,
            position: center,
            image: new maps.MarkerImage(PIN_SRC, new maps.Size(PIN.width, PIN.height), {
              offset: new maps.Point(PIN.width / 2, PIN.height - 1),
            }),
          })
          setMap(instance)
        })
      })
      .catch(fail)

    return () => {
      cancelled = true
      setMap(null)
      container.replaceChildren()
    }
  }, [appKey, address])

  if (failed) return null

  const zoom = (delta: number) => map?.setLevel(map.getLevel() + delta, {animate: true})
  const zoomButton =
    'w-8 h-8 bg-white text-black hover:bg-black hover:text-white flex items-center justify-center transition-colors duration-200'

  return (
    <div className="mt-5 border border-gray-200 bg-gray-50 p-5">
      <p className="text-[10px] text-gray-400 uppercase tracking-widest mb-1">위치</p>
      <p className="text-sm font-semibold mb-3">{location}</p>
      <div className="relative h-52 md:h-72 bg-gray-100 border border-gray-200">
        <div ref={containerRef} role="region" aria-label={`지도: ${address}`} className="h-full" />
        {map && (
          <div className="absolute top-3 right-3 z-10 flex flex-col border border-black divide-y divide-black">
            <button type="button" onClick={() => zoom(-1)} className={zoomButton} aria-label="지도 확대">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                <path d="M12 5v14M5 12h14" />
              </svg>
            </button>
            <button type="button" onClick={() => zoom(1)} className={zoomButton} aria-label="지도 축소">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                <path d="M5 12h14" />
              </svg>
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
