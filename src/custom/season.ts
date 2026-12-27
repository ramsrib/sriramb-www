// What's usually in the air where the reader is, guessed from their clock: the
// month, and the time zone for the part of the world. Nothing is looked up or sent
// anywhere. Weather.astro uses it when it can't find out today's weather, and to
// know whether the wind carries leaves or petals.
export const KINDS = ["snow", "rain", "leaves", "petals", "wind"] as const;
export type Kind = (typeof KINDS)[number];

export const SOUTH =
  /^(Australia|Antarctica)\/|^Pacific\/(Auckland|Chatham)|^America\/(Argentina|Buenos_Aires|Sao_Paulo|Santiago|Montevideo|Asuncion|Punta_Arenas)|^Africa\/(Johannesburg|Maseru|Mbabane|Windhoek|Gaborone)/;

// Warm all year, with a rainy season.
const TROPICS =
  /^Asia\/(Kolkata|Calcutta|Colombo|Dhaka|Yangon|Rangoon|Bangkok|Phnom_Penh|Vientiane|Ho_Chi_Minh|Saigon|Kuala_Lumpur|Singapore|Jakarta|Makassar|Manila|Brunei)|^Australia\/Darwin|^Africa\/(Lagos|Accra|Abidjan|Dakar|Nairobi|Kampala|Addis_Ababa|Dar_es_Salaam|Kinshasa|Luanda|Lusaka|Harare|Maputo)|^America\/(Bogota|Caracas|Guayaquil|Lima|Panama|Costa_Rica|Guatemala|Managua|El_Salvador|Tegucigalpa|Mexico_City|Cancun|Merida|Puerto_Rico|Santo_Domingo|Jamaica|Havana|Manaus|Fortaleza|Recife|Bahia|Belem)|^Pacific\/(Honolulu|Fiji|Guam)/;

// Winters that are wet more often than white.
const MILD =
  /^America\/(Los_Angeles|Tijuana|Phoenix|Vancouver)|^Europe\/(London|Dublin|Lisbon|Madrid|Paris|Brussels|Amsterdam|Rome|Malta|Athens)|^Atlantic\/|^Africa\/|^Asia\/(Jerusalem|Beirut|Nicosia|Dubai|Riyadh|Karachi|Hong_Kong|Macau|Taipei)|^Australia\/|^Pacific\/Auckland|^America\/(Argentina|Buenos_Aires|Sao_Paulo|Santiago|Montevideo|Asuncion)/;

/** `month` is 0 to 11, as in Date. */
export function weatherFor(month: number, zone: string): Kind {
  const south = SOUTH.test(zone);
  if (TROPICS.test(zone)) {
    const wet = south || /Harare|Lusaka|Maputo|Lima|Fiji/.test(zone);
    const m = wet ? (month + 6) % 12 : month;
    return m >= 5 && m <= 9 ? "rain" : "petals";
  }
  const m = south ? (month + 6) % 12 : month;
  if (m === 11 || m <= 1) return MILD.test(zone) ? "rain" : "snow";
  return m >= 8 ? "leaves" : "petals";
}
