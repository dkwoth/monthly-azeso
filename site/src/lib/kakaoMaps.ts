/** 이 사이트에서 쓰는 만큼만 선언한 카카오맵 Web SDK 타입 */
type LatLng = object
type Size = object
type Point = object
type MarkerImage = object
type KakaoMapInstance = object

interface AddressResult {
  /** 경도 */
  x: string
  /** 위도 */
  y: string
  /** REGION(지명) | ROAD(도로명) | REGION_ADDR(지번 주소) | ROAD_ADDR(도로명 주소) */
  address_type: string
}

interface PlaceResult {
  /** 장소 ID */
  id: string
  place_name: string
}

interface KakaoMaps {
  load(callback: () => void): void
  LatLng: new (lat: number, lng: number) => LatLng
  Map: new (
    container: HTMLElement,
    options: {center: LatLng; level?: number; draggable?: boolean; scrollwheel?: boolean},
  ) => KakaoMapInstance
  Marker: new (options: {
    map: KakaoMapInstance
    position: LatLng
    image?: MarkerImage
  }) => object
  MarkerImage: new (src: string, size: Size, options?: {offset?: Point}) => MarkerImage
  Size: new (width: number, height: number) => Size
  Point: new (x: number, y: number) => Point
  services: {
    Geocoder: new () => {
      addressSearch(
        address: string,
        callback: (results: AddressResult[], status: string) => void,
      ): void
    }
    Places: new () => {
      keywordSearch(
        keyword: string,
        callback: (results: PlaceResult[], status: string) => void,
        /** radius: location에서 떨어진 거리 (m) */
        options: {location: LatLng; radius: number},
      ): void
    }
    Status: {OK: string}
  }
}

declare global {
  interface Window {
    kakao?: {maps: KakaoMaps}
  }
}

let sdk: Promise<KakaoMaps> | null = null

/** 카카오맵 SDK를 한 번만 불러온다. 등록되지 않은 도메인이나 잘못된 키면 실패한다. */
export function loadKakaoMaps(appKey: string): Promise<KakaoMaps> {
  sdk ??= new Promise<KakaoMaps>((resolve, reject) => {
    const script = document.createElement('script')
    script.src = `https://dapi.kakao.com/v2/maps/sdk.js?appkey=${encodeURIComponent(appKey)}&libraries=services&autoload=false`
    script.async = true
    script.onload = () => {
      const maps = window.kakao?.maps
      if (maps) maps.load(() => resolve(maps))
      else reject(new Error('SDK 초기화 실패'))
    }
    script.onerror = () => {
      script.remove()
      sdk = null // 다음 페이지에서 다시 시도할 수 있도록
      reject(new Error('SDK 로드 실패 (키 또는 등록 도메인 확인)'))
    }
    document.head.appendChild(script)
  })
  return sdk
}

const PLACE_SEARCH_RADIUS = 200

/**
 * 주소 좌표 근처에서 이름이 맞는 가게를 찾아 카카오맵 장소 주소를 돌려준다.
 * 주소 근처로 한정하므로 이름이 같은 다른 동네 가게와 섞이지 않는다. 못 찾으면 null.
 */
export function findPlaceUrl(
  maps: KakaoMaps,
  title: string,
  center: LatLng,
): Promise<string | null> {
  const normalize = (name: string) => name.replace(/\s/g, '').toLowerCase()
  const target = normalize(title)

  return new Promise((resolve) => {
    new maps.services.Places().keywordSearch(
      title,
      (results, status) => {
        if (status !== maps.services.Status.OK) return resolve(null)
        // 지점명이 붙거나("하이디라오 대학로점") 한쪽 이름이 더 짧은 경우까지 같은 가게로 본다
        const place =
          results.find((r) => normalize(r.place_name) === target) ??
          results.find((r) => {
            const name = normalize(r.place_name)
            return name.includes(target) || target.includes(name)
          })
        resolve(place ? `https://map.kakao.com/link/map/${place.id}` : null)
      },
      {location: center, radius: PLACE_SEARCH_RADIUS},
    )
  })
}
