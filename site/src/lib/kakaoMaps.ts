/** 이 사이트에서 쓰는 만큼만 선언한 카카오맵 Web SDK 타입 */
type LatLng = object
type Size = object
type Point = object
type MarkerImage = object

export interface KakaoMapInstance {
  /** 확대 레벨 (1이 가장 가까움) */
  getLevel(): number
  setLevel(level: number, options?: {animate?: boolean}): void
}

interface AddressResult {
  /** 경도 */
  x: string
  /** 위도 */
  y: string
  /** REGION(지명) | ROAD(도로명) | REGION_ADDR(지번 주소) | ROAD_ADDR(도로명 주소) */
  address_type: string
}

interface KakaoMaps {
  load(callback: () => void): void
  LatLng: new (lat: number, lng: number) => LatLng
  Map: new (
    container: HTMLElement,
    options: {center: LatLng; level?: number; scrollwheel?: boolean},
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
