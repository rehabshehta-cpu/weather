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

1. ادخل [vercel.com](https://vercel.com) واربطي repo: `rehabshehta-cpu/weather`.
2. Vercel يكتشف `server.js` تلقائياً — الملفات الثابتة في **`public/`** (مطلوب على Vercel).
3. **Settings → Environment Variables** (مهم جداً):
   - الاسم: `OPENWEATHER_API_KEY`
   - القيمة: مفتاحك من [OpenWeather](https://home.openweathermap.org/api_keys)
   - فعّلي: **Production** + **Preview**
4. بعد كل `git push`: **Deployments → Redeploy** (أو انتظري النشر التلقائي).

**الرابط الحالي:** https://weather-iota-blue.vercel.app/

> بدون `OPENWEATHER_API_KEY` على Vercel يظهر خطأ: `OPENWEATHER_API_KEY not configured`

## بديل: Render

1. [render.com](https://render.com) → **New Web Service** → نفس الـ repo.
2. **Build:** `npm install` — **Start:** `npm start`
3. نفس متغير `OPENWEATHER_API_KEY`

## الملفات

- `public/index.html` — الواجهة
- `public/css/styles.css` — التنسيق
- `public/js/app.js` — المنطق
- `server.js` — وسيط API (يخفي المفتاح)
- `.env` — محلي فقط (غير مرفوع على Git)
