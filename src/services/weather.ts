export type TemperatureUnit = "celsius" | "fahrenheit";

export type CurrentWeather = {
  temperature: number;
  unit: TemperatureUnit;
  weatherCode: number;
  description: string;
};

export type DailyForecast = {
  date: string;
  high: number;
  low: number;
  weatherCode: number;
  description: string;
};

export type HourlyForecast = {
  time: string;
  temperature: number;
  weatherCode: number;
  description: string;
  precipitationProbability: number;
};

export type WeatherSnapshot = {
  current: CurrentWeather;
  daily: DailyForecast[];
  hourly: HourlyForecast[];
};

export type WeatherLocation = {
  name: string;
  latitude: number;
  longitude: number;
};

type OpenMeteoGeocodingResult = {
  name?: string;
  admin1?: string;
  country?: string;
  country_code?: string;
  latitude?: number;
  longitude?: number;
};

export async function searchWeatherCities(
  query: string
): Promise<WeatherLocation[]> {
  const trimmed = query.trim();
  if (!trimmed) {
    return [];
  }

  const params = new URLSearchParams({
    name: trimmed,
    count: "5",
    language: "en",
    format: "json",
  });

  const response = await fetch(
    `https://geocoding-api.open-meteo.com/v1/search?${params}`
  );
  if (!response.ok) {
    throw new Error("Could not search for cities");
  }

  const data = (await response.json()) as {
    results?: OpenMeteoGeocodingResult[];
  };

  if (!Array.isArray(data.results)) {
    return [];
  }

  return data.results
    .filter(
      (item): item is Required<Pick<OpenMeteoGeocodingResult, "name" | "latitude" | "longitude">> & OpenMeteoGeocodingResult =>
        typeof item.name === "string" &&
        typeof item.latitude === "number" &&
        Number.isFinite(item.latitude) &&
        typeof item.longitude === "number" &&
        Number.isFinite(item.longitude)
    )
    .map((item) => {
      const parts = [
        item.name,
        item.admin1 && item.admin1 !== item.name ? item.admin1 : null,
        item.country_code ?? item.country ?? null,
      ].filter(Boolean);

      return {
        name: parts.join(", "),
        latitude: item.latitude,
        longitude: item.longitude,
      };
    });
}

export function hoursForDate(
  hourly: HourlyForecast[],
  date: string
): HourlyForecast[] {
  return hourly.filter((hour) => hour.time.startsWith(date));
}

export function getBrowserPosition(): Promise<GeolocationPosition> {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error("Geolocation is not supported"));
      return;
    }

    navigator.geolocation.getCurrentPosition(resolve, reject, {
      enableHighAccuracy: false,
      timeout: 10_000,
      maximumAge: 15 * 60 * 1000,
    });
  });
}

export async function getWeather(
  latitude: number,
  longitude: number,
  unit: TemperatureUnit,
  options?: { refresh?: boolean }
): Promise<WeatherSnapshot> {
  const params = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    unit,
  });
  if (options?.refresh) {
    params.set("refresh", "1");
  }

  const response = await fetch(
    `/.netlify/functions/weather-forecast?${params}`
  );
  const contentType = response.headers.get("content-type") ?? "";

  if (!contentType.includes("application/json")) {
    throw new Error(
      "Weather endpoint returned HTML instead of JSON. Run the app with `npm run dev:netlify` so Netlify functions are available."
    );
  }

  const data = (await response.json()) as
    | WeatherSnapshot
    | { error?: string; message?: string };

  if (!response.ok) {
    const message =
      "message" in data && data.message
        ? data.message
        : "Failed to load weather";
    throw new Error(message);
  }

  if (
    !("current" in data) ||
    !data.current ||
    !Array.isArray(data.daily) ||
    !Array.isArray(data.hourly)
  ) {
    throw new Error("Failed to load weather");
  }

  return {
    current: data.current,
    daily: data.daily,
    hourly: data.hourly.map((hour) => ({
      ...hour,
      precipitationProbability: hour.precipitationProbability ?? 0,
    })),
  };
}
