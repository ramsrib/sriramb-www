// What's falling from the sky near the reader, right now. Vercel guesses where a
// visitor is from their address; that is rounded to an area about 30 miles across
// before Open-Meteo is asked about it, and nothing is stored. Weather.astro falls
// back to the season when this has no answer.
type Weather = {
  kind: "rain" | "snow" | "wind";
  /** How much of it: 1 is an ordinary shower, or a light breeze (15 km/h). */
  amount: number;
  /** What can be seen of the sun or moon. */
  sky: "clear" | "cloudy" | "covered";
};

/** From the WMO weather codes: https://open-meteo.com/en/docs */
function readWeather(code: number, celsius: number, wind: number): Weather {
  const kind =
    (code >= 71 && code <= 77) || code === 85 || code === 86
      ? "snow"
      : code >= 51
        ? "rain"
        : "wind";
  const sky = code <= 1 ? "clear" : code <= 3 ? "cloudy" : "covered";
  if (kind === "wind")
    // Cold and dry still gets a few flakes, so winter looks like winter.
    return celsius <= 1
      ? { kind: "snow", amount: 0.15, sky }
      : { kind, amount: Math.min(1.6, Math.max(0.6, wind / 15)), sky };
  const light = [51, 53, 55, 56, 57, 61, 66, 71, 77, 80, 85].includes(code);
  const heavy = [65, 67, 75, 82, 86, 99].includes(code);
  return { kind, amount: light ? 0.5 : heavy ? 1.6 : 1, sky };
}

const area = (header: string | null) => {
  const degrees = header ? Number(header) : NaN;
  return Number.isFinite(degrees) ? Math.round(degrees * 2) / 2 : null;
};

const none = (status: number) =>
  new Response(null, { status, headers: { "Cache-Control": "no-store" } });

export async function GET(request: Request): Promise<Response> {
  const latitude = area(request.headers.get("x-vercel-ip-latitude"));
  const longitude = area(request.headers.get("x-vercel-ip-longitude"));
  if (latitude === null || longitude === null) return none(404);
  try {
    const answer = await fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=weather_code,temperature_2m,wind_speed_10m`,
      { signal: AbortSignal.timeout(2500) }
    );
    if (!answer.ok) return none(502);
    const { current } = await answer.json();
    const { weather_code, temperature_2m, wind_speed_10m } = current;
    if (![weather_code, temperature_2m, wind_speed_10m].every(Number.isFinite))
      return none(502);
    // Each reader's own browser keeps it for half an hour; nothing shared does.
    return Response.json(
      readWeather(weather_code, temperature_2m, wind_speed_10m),
      { headers: { "Cache-Control": "private, max-age=1800" } }
    );
  } catch {
    return none(502);
  }
}
