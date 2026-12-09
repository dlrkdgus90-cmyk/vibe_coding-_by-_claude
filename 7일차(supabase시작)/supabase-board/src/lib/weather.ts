import "server-only";
import { cacheLife } from "next/cache";

/** 날씨를 보여 줄 위치입니다. (서울시청) */
const PLACE = { name: "서울", latitude: 37.5665, longitude: 126.978 };

export type PrecipKind = "none" | "rain" | "snow";

export type Weather = {
  place: string;
  /** 관측 기준 시각, "18:15" 형태 */
  observedAt: string;
  temperature: number;
  feelsLike: number;
  todayMin: number;
  todayMax: number;
  /** 날씨 상태 이름, 예: "맑음", "비", "눈" */
  condition: string;
  /** 지금 비나 눈이 오는지 */
  precipKind: PrecipKind;
  /** 지금 내리는 양: 비는 mm, 눈은 cm */
  precipAmount: number;
  /** 오늘 비나 눈이 올 확률(%) */
  precipChance: number;
};

type OpenMeteoResponse = {
  current: {
    time: string;
    temperature_2m: number;
    apparent_temperature: number;
    rain: number;
    showers: number;
    snowfall: number;
    weather_code: number;
  };
  daily: {
    temperature_2m_min: number[];
    temperature_2m_max: number[];
    precipitation_probability_max: (number | null)[];
  };
};

/**
 * Open-Meteo(가입·키 없이 쓰는 무료 날씨 API)에서 지금 날씨를 받아 옵니다.
 * 날씨 값은 15분마다 바뀌므로, 받아 온 값을 10분 동안 재사용해 API를 매번 부르지 않습니다.
 */
export async function getWeather(): Promise<Weather> {
  "use cache";
  cacheLife({ stale: 300, revalidate: 600, expire: 3600 });

  const params = new URLSearchParams({
    latitude: String(PLACE.latitude),
    longitude: String(PLACE.longitude),
    current: "temperature_2m,apparent_temperature,rain,showers,snowfall,weather_code",
    daily: "temperature_2m_min,temperature_2m_max,precipitation_probability_max",
    timezone: "Asia/Seoul",
    forecast_days: "1",
  });

  const response = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`);
  if (!response.ok) {
    throw new Error(`날씨 API 응답 오류: ${response.status}`);
  }
  const data = (await response.json()) as OpenMeteoResponse;
  const { current, daily } = data;

  const code = current.weather_code;
  const rainAmount = current.rain + current.showers;

  let precipKind: PrecipKind = "none";
  let precipAmount = 0;
  if (current.snowfall > 0 || isSnowCode(code)) {
    precipKind = "snow";
    precipAmount = current.snowfall;
  } else if (rainAmount > 0 || isRainCode(code)) {
    precipKind = "rain";
    precipAmount = rainAmount;
  }

  return {
    place: PLACE.name,
    observedAt: current.time.slice(11, 16),
    temperature: Math.round(current.temperature_2m * 10) / 10,
    feelsLike: Math.round(current.apparent_temperature),
    todayMin: Math.round(daily.temperature_2m_min[0]),
    todayMax: Math.round(daily.temperature_2m_max[0]),
    condition: conditionName(code),
    precipKind,
    precipAmount: Math.round(precipAmount * 10) / 10,
    precipChance: daily.precipitation_probability_max[0] ?? 0,
  };
}

/** 세계기상기구(WMO) 날씨 코드 중 눈에 해당하는 것 */
function isSnowCode(code: number) {
  return (code >= 71 && code <= 77) || code === 85 || code === 86;
}

/** 세계기상기구(WMO) 날씨 코드 중 비에 해당하는 것 (이슬비·소나기·뇌우 포함) */
function isRainCode(code: number) {
  return (code >= 51 && code <= 67) || (code >= 80 && code <= 82) || code >= 95;
}

/** 날씨 코드를 한국어 이름으로 바꿉니다. */
function conditionName(code: number) {
  if (code === 0) return "맑음";
  if (code === 1) return "대체로 맑음";
  if (code === 2) return "구름 조금";
  if (code === 3) return "흐림";
  if (code === 45 || code === 48) return "안개";
  if (code >= 51 && code <= 57) return "이슬비";
  if (code >= 61 && code <= 67) return "비";
  if (code >= 71 && code <= 75) return "눈";
  if (code === 77) return "싸락눈";
  if (code >= 80 && code <= 82) return "소나기";
  if (code === 85 || code === 86) return "소낙눈";
  if (code >= 95) return "뇌우";
  return "알 수 없음";
}
