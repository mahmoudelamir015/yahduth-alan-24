# نبض اليوم + تثبيت التطبيق — الملفات الجديدة والمعدّلة

الشريط مواقيت صلاة بس: الصلاة الجاية والعداد، ورمضان لما ييجي، وتغيير المدينة.
مفيش مناسبات ولا إجازات ولا تصدير تقويم في النسخة دي.

## جديد
- scripts/nabd/build-data.mjs — مولّد مواقيت الصلاة (بيتولّد مرة في السنة)
- src/data/nabd/cities.json — 27 محافظة / 44 مدينة بإحداثياتها
- src/data/nabd/hijri.json — تواريخ رمضان والعيد (مولّد)
- public/data/nabd/prayer/*.json — مواقيت 2026 و2027 و2028 و2029 لكل مدينة (176 ملف)
- public/icons/icon-192.png, icon-512.png, icon-maskable-512.png, apple-touch-icon.png — أيقونات التطبيق من اللوجو
- public/icons/install-logo.png — نسخة صغيرة من اللوجو لبطاقة التثبيت
- src/lib/nabd/ramadan.ts — حالة رمضان
- src/lib/nabd/{time,cities,prayer-data,settings}.ts — منطق الشريط
- src/components/nabd/{nabd-bar,nabd-client}.tsx — الشريط
- src/components/pwa/{install-button,service-worker-register}.tsx — بطاقة التثبيت (أندرويد فقط) + تسجيل الـ Service Worker
- src/app/manifest.ts, src/app/sw.js/route.ts, src/app/offline/page.tsx — PWA
- supabase/migrations/0034_nabd_settings.sql — عمود إعدادات الشريط (اختياري)

## معدّل
- src/app/layout.tsx — تركيب الشريط + بطاقة التثبيت + الـ SW + بيانات PWA
- src/app/globals.css — تنسيق الشريط والبطاقة والحركات الخفيفة
- src/components/layout/site-footer.tsx — شيل رابط RSS
- next.config.ts — كاش ملفات المواقيت

## لو كنت ركّبت نسخة أقدم من الزيب قبل كده
امسح الملفين دول (مش موجودين في النسخة الجديدة):
- src/lib/nabd/events.ts
- src/data/nabd/occasions.json

## تشغيل/إيقاف الشريط بدون نشر
في Supabase → Table editor → site_settings → الخلية `nabd`:

{"enabled": true, "prayers": true, "cityPicker": true, "install": true, "defaultCity": "kom-ombo"}

- enabled: الشريط كله
- prayers: قسم المواقيت
- cityPicker: زر «تغيير المدينة»
- install: بطاقة تثبيت التطبيق على أندرويد. true = تظهر لما المتصفح يسمح بالتثبيت، false = متظهرش خالص على أي جهاز. الافتراضي true لو المفتاح مش موجود.
- defaultCity: المدينة الافتراضية (cairo, giza, alexandria, aswan, kom-ombo, luxor, ...)

أي تغيير في الخلية دي بيظهر على الموقع خلال 5 دقايق كحد أقصى (كاش الإعدادات)، من غير أي نشر.

لو العمود مش موجود، الشريط بيشتغل بالإعدادات الافتراضية دي بالظبط.

## تحديث المواقيت لسنوات جديدة
node scripts/nabd/build-data.mjs --years 2030,2031,2032
