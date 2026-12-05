import citiesDoc from "@/data/nabd/cities.json";

export interface NabdCity {
  slug: string;
  name: string;
  governorate: string;
  governorateId: string;
  lat: number;
  lon: number;
}

/** نسخة مختصرة تُمرَّر للمتصفح (اسم + محافظة + معرف فقط). */
export interface NabdCityOption {
  s: string;
  n: string;
  g: string;
}

export const nabdCities: NabdCity[] = citiesDoc.governorates.flatMap((governorate) =>
  governorate.cities.map((city) => ({
    slug: city.slug,
    name: city.name,
    governorate: governorate.name,
    governorateId: governorate.id,
    lat: city.lat,
    lon: city.lon,
  })),
);

export const nabdDefaultCity = citiesDoc.defaultCity;

export const nabdCityOptions: NabdCityOption[] = nabdCities.map((city) => ({
  s: city.slug,
  n: city.name,
  g: city.governorate,
}));

export function cityBySlug(slug: string | null | undefined): NabdCity | null {
  if (!slug) return null;
  return nabdCities.find((city) => city.slug === slug) ?? null;
}

export { normalizeArabic } from "./time";
