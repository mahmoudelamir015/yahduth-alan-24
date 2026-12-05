#!/usr/bin/env node
/**
 * مولّد بيانات «نبض اليوم» — يعمل مرة واحدة عند البناء (أو يدوياً).
 *
 * 1) مواقيت الصلاة: يحسبها هنا في Node لكل مدينة مصرية ولكل يوم في السنة،
 *    ويكتب ملف JSON صغير لكل مدينة/سنة في public/data/nabd/prayer/.
 *    النتيجة: المتصفح بيقرأ ملف جاهز — مفيش أي مكتبة فلك أو تقويم هجري عند الزائر.
 *
 * 2) التواريخ الهجرية: يستخرج بدايات رمضان والأعياد من تقويم أم القرى
 *    (Intl في Node) ويكتبها في src/data/nabd/hijri.json.
 *
 * طريقة الحساب: الهيئة المصرية العامة للمساحة (Fajr 19.5° / Isha 17.5°)
 * زي ما هي في AlAdhan method 5. عصر الجمهور (مذهب الشافعي، factor = 1).
 *
 * التشغيل:
 *   node scripts/nabd/build-data.mjs                 # السنوات الافتراضية
 *   node scripts/nabd/build-data.mjs --years 2026,2027,2028,2029
 *   node scripts/nabd/build-data.mjs --verify        # يطابق عيّنة مع AlAdhan
 */

import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const CITIES_FILE = join(ROOT, "src", "data", "nabd", "cities.json");
const PRAYER_DIR = join(ROOT, "public", "data", "nabd", "prayer");
const HIJRI_FILE = join(ROOT, "src", "data", "nabd", "hijri.json");

const TZ = "Africa/Cairo";
const DEG = Math.PI / 180;
const sin = (d) => Math.sin(d * DEG);
const cos = (d) => Math.cos(d * DEG);
const tan = (d) => Math.tan(d * DEG);
const arcsin = (x) => Math.asin(x) / DEG;
const arccos = (x) => Math.acos(x) / DEG;
const arctan2 = (y, x) => Math.atan2(y, x) / DEG;
const arccot = (x) => Math.atan(1 / x) / DEG;
const fixAngle = (a) => ((a % 360) + 360) % 360;
const fixHour = (h) => ((h % 24) + 24) % 24;

function julianDate(year, month, day) {
  let y = year;
  let m = month;
  if (m <= 2) {
    y -= 1;
    m += 12;
  }
  const a = Math.floor(y / 100);
  const b = 2 - a + Math.floor(a / 4);
  return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + day + b - 1524.5;
}

/** موقع الشمس: الميل (declination) ومعادلة الزمن (equation of time) بالساعات. */
function sunPosition(jd) {
  const d = jd - 2451545.0;
  const g = fixAngle(357.529 + 0.98560028 * d);
  const q = fixAngle(280.459 + 0.98564736 * d);
  const l = fixAngle(q + 1.915 * sin(g) + 0.02 * sin(2 * g));
  const e = 23.439 - 0.00000036 * d;
  const ra = fixHour(arctan2(cos(e) * sin(l), cos(l)) / 15);
  const decl = arcsin(sin(e) * sin(l));
  const eqt = q / 15 - ra;
  return { decl, eqt };
}

function midDay(jd) {
  return fixHour(12 - sunPosition(jd).eqt);
}

/** الزمن الذي تكون فيه الشمس على زاوية معيّنة تحت الأفق (بالساعات، توقيت شمسي). */
function sunAngleTime(jd, angle, lat, direction) {
  const { decl } = sunPosition(jd);
  const cosH = (-sin(angle) - sin(decl) * sin(lat)) / (cos(decl) * cos(lat));
  // عند خطوط العرض العالية قد تكون الزاوية غير قابلة للحساب (شمس لا تغيب).
  // مصر كلها أقل من 32° شمالاً، فالوضع لا يحدث — نرجع null احتياطاً فقط.
  if (cosH > 1 || cosH < -1) return null;
  const t = arccos(cosH) / 15;
  return midDay(jd) + (direction === "ccw" ? -t : t);
}

function asrTime(jd, lat, shadowFactor) {
  const { decl } = sunPosition(jd);
  const angle = -arccot(shadowFactor + tan(Math.abs(lat - decl)));
  return sunAngleTime(jd, angle, lat, "cw");
}

/** يحوّل ساعة شمسية (UTC فعلياً بعد خصم خط الطول) إلى دقائق على ساعة القاهرة. */
function toCairoMinutes(year, month, day, solarHours, lon) {
  const utcHours = solarHours - lon / 15;
  const ms = Date.UTC(year, month - 1, day) + Math.round(utcHours * 3600) * 1000;
  const rounded = Math.round(ms / 60000) * 60000;
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: TZ,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).formatToParts(new Date(rounded));
  const get = (type) => Number(parts.find((p) => p.type === type)?.value ?? "0");
  return get("hour") * 60 + get("minute");
}

/** مواقيت يوم واحد: [فجر، شروق، ظهر، عصر، مغرب، عشاء] بالدقائق. */
function prayerTimesForDay(year, month, day, lat, lon) {
  const jd = julianDate(year, month, day);
  // نكرّر الحساب مرتين: الزمن النهائي بيعيد حساب موضع الشمس في نفس اللحظة.
  const refine = (fn) => {
    let guess = 0;
    for (let i = 0; i < 3; i += 1) {
      const value = fn(jd + guess / 24);
      if (value == null) return null;
      guess = value;
    }
    return guess;
  };
  const fajr = refine((j) => sunAngleTime(j, 19.5, lat, "ccw"));
  const sunrise = refine((j) => sunAngleTime(j, 0.833, lat, "ccw"));
  const dhuhr = midDay(jd) + 0;
  const asr = refine((j) => asrTime(j, lat, 1));
  const sunset = refine((j) => sunAngleTime(j, 0.833, lat, "cw"));
  const isha = refine((j) => sunAngleTime(j, 17.5, lat, "cw"));
  const values = [fajr, sunrise, dhuhr, asr, sunset, isha];
  if (values.some((value) => value == null)) return null;
  return values.map((value) => toCairoMinutes(year, month, day, value, lon));
}

function daysInYear(year) {
  return new Date(Date.UTC(year, 1, 29)).getUTCDate() === 29 ? 366 : 365;
}

function parseArgs(argv) {
  const args = { years: null, verify: false };
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === "--verify") args.verify = true;
    else if (argv[i] === "--years") args.years = String(argv[i + 1] ?? "").split(",").map(Number).filter(Boolean);
  }
  return args;
}

const citiesDoc = JSON.parse(readFileSync(CITIES_FILE, "utf8"));
const allCities = citiesDoc.governorates.flatMap((gov) =>
  gov.cities.map((city) => ({ ...city, governorate: gov.name, governorateId: gov.id })),
);

function defaultYears() {
  const now = new Date();
  const current = Number(new Intl.DateTimeFormat("en-GB", { timeZone: TZ, year: "numeric" }).format(now));
  return [current, current + 1, current + 2, current + 3];
}

function buildPrayerFiles(years) {
  mkdirSync(PRAYER_DIR, { recursive: true });
  let files = 0;
  let bytes = 0;
  for (const city of allCities) {
    for (const year of years) {
      const total = daysInYear(year);
      const flat = [];
      for (let index = 0; index < total; index += 1) {
        const date = new Date(Date.UTC(year, 0, 1 + index));
        const times = prayerTimesForDay(
          date.getUTCFullYear(),
          date.getUTCMonth() + 1,
          date.getUTCDate(),
          city.lat,
          city.lon,
        );
        if (!times) throw new Error(`تعذّر حساب المواقيت: ${city.slug} ${date.toISOString()}`);
        flat.push(...times);
      }
      const payload = { v: 1, city: city.slug, year, tz: TZ, method: "egas", t: flat };
      const body = JSON.stringify(payload);
      writeFileSync(join(PRAYER_DIR, `${city.slug}-${year}.json`), body);
      files += 1;
      bytes += Buffer.byteLength(body);
    }
  }
  return { files, bytes };
}

/** تقويم هجري (أم القرى) لاستخراج رمضان والأعياد. */
function hijriParts(date) {
  const parts = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura", {
    timeZone: TZ,
    year: "numeric",
    month: "numeric",
    day: "numeric",
  }).formatToParts(date);
  const get = (type) => Number(String(parts.find((p) => p.type === type)?.value ?? "0").replace(/\D/g, ""));
  return { year: get("year"), month: get("month"), day: get("day") };
}

function isoDate(date) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
}

function buildHijri(years) {
  const start = Date.UTC(years[0], 0, 1) - 40 * 86400000;
  const end = Date.UTC(years[years.length - 1] + 1, 0, 1) + 5 * 86400000;
  const ramadan = [];
  let open = null;
  for (let ms = start; ms <= end; ms += 86400000) {
    const date = new Date(ms);
    const h = hijriParts(date);
    const iso = isoDate(date);
    if (h.month === 9 && h.day === 1) open = { start: iso, year: h.year, eid: null };
    if (h.month === 10 && h.day === 1) {
      if (open) {
        open.eid = iso;
        const endDate = new Date(ms - 86400000);
        open.end = isoDate(endDate);
        ramadan.push(open);
        open = null;
      }
    }
  }
  const min = `${years[0]}-01-01`;
  const max = `${years[years.length - 1]}-12-31`;
  const ramadanFiltered = ramadan.filter((item) => item.end >= min && item.start <= max);
  return {
    generatedFor: years,
    source: "تقويم أم القرى (حسابي — يحتاج تأكيد دار الإفتاء)",
    ramadan: ramadanFiltered,
  };
}

/** مطابقة عيّنة مع AlAdhan (method 5) — للتأكد من صحة الحساب قبل الاعتماد. */
async function verifyAgainstAlAdhan() {
  const samples = ["cairo", "alexandria", "kom-ombo", "luxor", "matrouh", "sharm", "assiut", "siwa"];
  const dates = ["2026-01-15", "2026-03-21", "2026-06-21", "2026-09-10", "2026-12-05", "2027-07-04"];
  const names = ["Fajr", "Sunrise", "Dhuhr", "Asr", "Maghrib", "Isha"];
  let worst = 0;
  let checks = 0;
  const problems = [];
  for (const slug of samples) {
    const city = allCities.find((item) => item.slug === slug);
    if (!city) continue;
    for (const iso of dates) {
      const [y, m, d] = iso.split("-").map(Number);
      const mine = prayerTimesForDay(y, m, d, city.lat, city.lon);
      const url = `https://api.aladhan.com/v1/timings/${String(d).padStart(2, "0")}-${String(m).padStart(2, "0")}-${y}?latitude=${city.lat}&longitude=${city.lon}&method=5`;
      const response = await fetch(url);
      if (!response.ok) throw new Error(`AlAdhan ${response.status} ${url}`);
      const json = await response.json();
      const timings = json.data.timings;
      names.forEach((name, index) => {
        const [hh, mm] = String(timings[name]).split(":").map(Number);
        const theirs = hh * 60 + mm;
        const diff = Math.abs(theirs - mine[index]);
        checks += 1;
        if (diff > worst) worst = diff;
        if (diff > 1) problems.push(`${city.slug} ${iso} ${name}: لنا ${mine[index]} لهم ${theirs} (فرق ${diff} د)`);
      });
      await new Promise((resolve) => setTimeout(resolve, 120));
    }
  }
  return { worst, checks, problems };
}

const args = parseArgs(process.argv.slice(2));
const years = args.years && args.years.length > 0 ? args.years : defaultYears();

const built = buildPrayerFiles(years);
const hijri = buildHijri(years);
writeFileSync(HIJRI_FILE, `${JSON.stringify(hijri, null, 2)}\n`);

console.log(`✔ مواقيت الصلاة: ${built.files} ملف (${allCities.length} مدينة × ${years.length} سنة) — ${(built.bytes / 1024 / 1024).toFixed(2)} ميجا إجمالي`);
console.log(`  متوسط حجم الملف: ${(built.bytes / built.files / 1024).toFixed(1)} كيلوبايت`);
console.log(`✔ رمضان: ${hijri.ramadan.length} سنة — ${hijri.ramadan.map((r) => `${r.start}→${r.end}`).join(" | ")}`);

if (args.verify) {
  const result = await verifyAgainstAlAdhan();
  console.log(`\nمطابقة AlAdhan: ${result.checks} وقت — أقصى فرق ${result.worst} دقيقة`);
  if (result.problems.length > 0) {
    console.log(`فروق أكبر من دقيقة (${result.problems.length}):`);
    result.problems.slice(0, 20).forEach((line) => console.log(`  - ${line}`));
  } else {
    console.log("كل الأوقات مطابقة بالدقيقة.");
  }
}
