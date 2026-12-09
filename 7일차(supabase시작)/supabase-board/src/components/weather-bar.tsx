import { getWeather, type Weather } from "@/lib/weather";
import styles from "./weather-bar.module.css";

/** 게시판 맨 위에 지금 기온과 비·눈 소식을 한 줄로 보여 줍니다. */
export async function WeatherBar() {
  let weather: Weather;
  try {
    weather = await getWeather();
  } catch {
    // 날씨를 못 받아 와도 게시판은 그대로 쓸 수 있게 안내만 합니다.
    return <p className={styles.bar}>날씨 정보를 불러오지 못했어요.</p>;
  }

  return (
    <section className={styles.bar} aria-label={`${weather.place} 현재 날씨`}>
      <div className={styles.main}>
        <span className={styles.icon} aria-hidden="true">
          {weatherIcon(weather)}
        </span>
        <div>
          <p className={styles.temperature}>
            {weather.place} {weather.temperature}°C
            <span className={styles.condition}>{weather.condition}</span>
          </p>
          <p className={styles.sub}>
            체감 {weather.feelsLike}° · 최저 {weather.todayMin}° / 최고 {weather.todayMax}°
          </p>
        </div>
      </div>
      <div className={styles.precip}>
        <p className={weather.precipKind === "none" ? styles.precipNone : styles.precipNow}>
          {precipText(weather)}
        </p>
        <p className={styles.sub}>
          오늘 비·눈 확률 {weather.precipChance}% · {weather.observedAt} 기준
        </p>
      </div>
    </section>
  );
}

function precipText({ precipKind, precipAmount }: Weather) {
  if (precipKind === "snow") {
    return precipAmount > 0 ? `지금 눈이 와요 (${precipAmount}cm)` : "지금 눈이 와요";
  }
  if (precipKind === "rain") {
    return precipAmount > 0 ? `지금 비가 와요 (${precipAmount}mm)` : "지금 비가 와요";
  }
  return "지금 비·눈 없음";
}

function weatherIcon({ precipKind, condition }: Weather) {
  if (precipKind === "snow") return "🌨️";
  if (precipKind === "rain") return condition === "뇌우" ? "⛈️" : "🌧️";
  if (condition === "맑음" || condition === "대체로 맑음") return "☀️";
  if (condition === "구름 조금") return "⛅";
  if (condition === "안개") return "🌫️";
  return "☁️";
}
