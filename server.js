const fs = require('fs');
const path = require('path');
const express = require('express');

function loadEnv() {
    const envPath = path.join(__dirname, '.env');
    if (!fs.existsSync(envPath)) return;
    fs.readFileSync(envPath, 'utf8').split(/\r?\n/).forEach((line) => {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith('#')) return;
        const eq = trimmed.indexOf('=');
        if (eq === -1) return;
        const key = trimmed.slice(0, eq).trim();
        const value = trimmed.slice(eq + 1).trim();
        if (key && !process.env[key]) process.env[key] = value;
    });
}

loadEnv();

const PORT = process.env.PORT || 3000;
const BASE = 'https://api.openweathermap.org';

function getApiKey() {
    return process.env.OPENWEATHER_API_KEY;
}

const app = express();

async function proxyOpenWeather(urlPath, searchParams) {
    const apiKey = getApiKey();
    if (!apiKey) {
        const err = new Error('OPENWEATHER_API_KEY not configured');
        err.status = 500;
        throw err;
    }
    const url = new URL(BASE + urlPath);
    url.searchParams.set('appid', apiKey);
    for (const [key, value] of Object.entries(searchParams)) {
        if (value != null && value !== '') url.searchParams.set(key, value);
    }
    const res = await fetch(url);
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
        const message = data.message || 'OpenWeather request failed';
        const err = new Error(message);
        err.status = res.status;
        throw err;
    }
    return data;
}

app.get('/api/weather', async (req, res) => {
    try {
        const { q, lat, lon, units = 'metric', lang = 'ar' } = req.query;
        const data = lat && lon
            ? await proxyOpenWeather('/data/2.5/weather', { lat, lon, units, lang })
            : await proxyOpenWeather('/data/2.5/weather', { q, units, lang });
        res.json(data);
    } catch (err) {
        res.status(err.status || 500).json({ message: err.message });
    }
});

app.get('/api/forecast', async (req, res) => {
    try {
        const { q, units = 'metric', lang = 'ar' } = req.query;
        const data = await proxyOpenWeather('/data/2.5/forecast', { q, units, lang });
        res.json(data);
    } catch (err) {
        res.status(err.status || 500).json({ message: err.message });
    }
});

app.get('/api/geocode', async (req, res) => {
    try {
        const { q, limit = '5' } = req.query;
        const data = await proxyOpenWeather('/geo/1.0/direct', { q, limit });
        res.json(data);
    } catch (err) {
        res.status(err.status || 500).json({ message: err.message });
    }
});

const publicDir = path.join(__dirname, 'public');
app.use(express.static(publicDir));

module.exports = app;

if (require.main === module) {
    if (!getApiKey()) {
        console.error('Missing OPENWEATHER_API_KEY. Set it in .env locally or in hosting env vars.');
        process.exit(1);
    }
    app.listen(PORT, () => {
        console.log(`Weather app: http://localhost:${PORT}`);
    });
}
