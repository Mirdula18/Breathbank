import * as z from 'zod/mini';

const values = z.array(z.nullable(z.number()));

const equalLengths = (hourly: Record<string, unknown[]>): boolean => {
  const lengths = Object.values(hourly).map((v) => v.length);
  return lengths.every((l) => l === lengths[0]);
};

const sameLength = z.refine<Record<string, unknown[]>>(equalLengths, {
  error: 'hourly arrays differ in length',
});

export const AirQualityResponseSchema = z.object({
  timezone: z.string(),
  hourly: z
    .object({
      time: z.array(z.string()),
      pm2_5: values,
      pm10: values,
      nitrogen_dioxide: values,
      ozone: values,
      sulphur_dioxide: values,
      carbon_monoxide: values,
      us_aqi: values,
    })
    .check(sameLength),
});
export type AirQualityResponse = z.infer<typeof AirQualityResponseSchema>;

export const WeatherResponseSchema = z.object({
  timezone: z.string(),
  hourly: z
    .object({
      time: z.array(z.string()),
      temperature_2m: values,
      relative_humidity_2m: values,
      wind_speed_10m: values,
      boundary_layer_height: values,
    })
    .check(sameLength),
});

export const GeocodingResponseSchema = z.object({
  results: z.optional(
    z.array(
      z.object({
        id: z.number(),
        name: z.string(),
        latitude: z.number(),
        longitude: z.number(),
        admin1: z.optional(z.string()),
        country_code: z.optional(z.string()),
      }),
    ),
  ),
});
