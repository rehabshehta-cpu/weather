# مستكشف الطقس | Weather Dashboard

تطبيق طقس عربي (RTL) مع توقعات، رسم بياني، ومقارنة مدن.

## التشغيل محلياً

```bash
npm install
copy .env.example .env
# ضع مفتاح OpenWeather في .env
npm start
```

افتح: http://localhost:3000

## لماذا GitHub Pages يعطي 404؟

**GitHub Pages** ينشر ملفات ثابتة فقط (`html`, `css`, `js`).

المشروع يحتاج **سيرفر Node** (`server.js`) لمسارات:

- `/api/weather`
- `/api/forecast`
- `/api/geocode`

هذه المسارات **لا تعمل على Pages** → المتصفح يظهر: `Failed to load resource: 404` عند طلب `/api/...`.

| الاستضافة | هل يشتغل التطبيق كاملاً؟ |
|-----------|-------------------------|
| GitHub Pages | ❌ واجهة فقط، بدون طقس |
| Vercel / Render / Railway | ✅ نعم |

## النشر على Vercel (موصى به)

1. ادخل [vercel.com](https://vercel.com) وسجّل بحساب GitHub.
2. **Add New → Project** واختر repo: `rehabshehta-cpu/weather`.
3. الإعدادات الافتراضية كافية (Vercel يكتشف `server.js` تلقائياً).
4. **Environment Variables** → أضف:
   - `OPENWEATHER_API_KEY` = مفتاحك من [OpenWeather](https://home.openweathermap.org/api_keys)
5. اضغط **Deploy**.

بعد النشر ستحصلين على رابط مثل: `https://weather-xxxx.vercel.app` — ضعيه في البوست والـ portfolio.

> GitHub يبقى للكود؛ Vercel للنسخة الحية التي يفتحها الزوار.

## بديل: Render

1. [render.com](https://render.com) → **New Web Service** → نفس الـ repo.
2. **Build:** `npm install` — **Start:** `npm start`
3. نفس متغير `OPENWEATHER_API_KEY`

## الملفات

- `public/index.html` — الواجهة (Vercel يخدمها من CDN)
- `public/css/styles.css` — التنسيق
- `public/js/app.js` — المنطق
- `server.js` — وسيط API (يخفي المفتاح)
- `.env` — محلي فقط (غير مرفوع على Git)

> على Vercel: الملفات الثابتة لازم تكون في `public/` — `express.static()` لا يعمل هناك.
