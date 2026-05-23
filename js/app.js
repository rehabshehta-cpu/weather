const SKY_CLASSES = ['clear-sky', 'rainy-sky', 'cloudy-sky', 'night-sky'];
let currentCityGlobal = 'Cairo';
let myChartInstance = null;
let favoritesList = JSON.parse(localStorage.getItem('weather_favs')) || ['Cairo', 'London', 'Riyadh'];
let isAudioPlaying = false;
let suggestDebounce = null;

setInterval(() => {
    document.getElementById('live-clock').innerText = new Date().toLocaleTimeString('ar-EG');
}, 1000);

function applySavedTheme() {
    if (localStorage.getItem('weather_theme') === 'light') {
        document.documentElement.setAttribute('data-theme', 'light');
    }
    updateThemeIcon();
}

function updateThemeIcon() {
    const isLight = document.documentElement.getAttribute('data-theme') === 'light';
    const icon = document.querySelector('#themeBtn i');
    if (icon) icon.className = isLight ? 'fas fa-sun' : 'fas fa-moon';
}

function getChartColors() {
    const text = getComputedStyle(document.documentElement).getPropertyValue('--chart-text').trim() || '#fff';
    return { text, grid: 'rgba(128,128,128,0.15)' };
}

async function apiGet(endpoint, params) {
    const q = new URLSearchParams(params);
    const res = await fetch(`/api/${endpoint}?${q}`);
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.message || 'فشل الاتصال بالخادم');
    return data;
}

function bindUiEvents() {
    document.getElementById('audioToggle').addEventListener('click', toggleAudio);
    document.getElementById('geoBtn').addEventListener('click', useGeolocation);
    document.getElementById('themeBtn').addEventListener('click', toggleTheme);
    document.getElementById('searchBtn').addEventListener('click', () => executeMainSearch());
    document.getElementById('compareBtn').addEventListener('click', runAdvancedComparison);

    const star = document.getElementById('lblStar');
    star.addEventListener('click', toggleFavoriteCurrent);
    star.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            toggleFavoriteCurrent();
        }
    });

    const searchInput = document.getElementById('mainSearchInput');
    searchInput.addEventListener('input', handleSuggestions);
    searchInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            document.getElementById('suggestBox').style.display = 'none';
            executeMainSearch();
        }
    });

    document.addEventListener('click', (e) => {
        if (!e.target.closest('.search-container')) {
            document.getElementById('suggestBox').style.display = 'none';
        }
    });
}

window.addEventListener('DOMContentLoaded', () => {
    applySavedTheme();
    bindUiEvents();
    renderFavoritesBar();
    executeMainSearch(currentCityGlobal);
    createWeatherParticles('clear');
});

function toggleTheme() {
    const isLight = document.documentElement.getAttribute('data-theme') === 'light';
    if (isLight) {
        document.documentElement.removeAttribute('data-theme');
        localStorage.setItem('weather_theme', 'dark');
    } else {
        document.documentElement.setAttribute('data-theme', 'light');
        localStorage.setItem('weather_theme', 'light');
    }
    updateThemeIcon();
    refreshChartTheme();
}

function refreshChartTheme() {
    if (!myChartInstance) return;
    const colors = getChartColors();
    myChartInstance.options.plugins.legend.labels.color = colors.text;
    myChartInstance.options.scales.x.ticks.color = colors.text;
    myChartInstance.options.scales.x.grid.color = colors.grid;
    myChartInstance.options.scales.y.grid.color = colors.grid;
    myChartInstance.update();
}

function setLoader(show) {
    document.getElementById('loadingScreen').style.display = show ? 'flex' : 'none';
}

function showError(msg) {
    const toast = document.getElementById('errorPopup');
    document.getElementById('errorMsg').innerText = msg;
    toast.classList.add('active');
    setTimeout(() => toast.classList.remove('active'), 4000);
}

function createWeatherParticles(type) {
    const container = document.getElementById('weather-particles');
    container.innerHTML = '';
    const pCount = type === 'rain' || type === 'snow' ? 60 : (type === 'cloud' ? 25 : 15);

    for (let i = 0; i < pCount; i++) {
        const p = document.createElement('div');
        p.className = 'particle';
        p.style.left = Math.random() * 100 + 'vw';
        p.style.top = Math.random() * -20 + 'px';
        p.style.width = type === 'rain' ? '2px' : (type === 'snow' ? '8px' : '4px');
        p.style.height = type === 'rain' ? '25px' : (type === 'snow' ? '8px' : '4px');
        p.style.animationDuration = (Math.random() * 2 + (type === 'rain' ? 1 : 3)) + 's';
        p.style.animationDelay = Math.random() * 5 + 's';
        if (type === 'clear') p.style.background = 'rgba(255, 215, 0, 0.4)';
        container.appendChild(p);
    }
}

function toggleAudio() {
    const audio = document.getElementById('weatherSound');
    const icon = document.getElementById('audioToggle').querySelector('i');
    if (!isAudioPlaying) {
        audio.play().then(() => {
            isAudioPlaying = true;
            icon.className = 'fas fa-volume-up';
        }).catch(() => showError('قم بالتفاعل أولاً لتفعيل تشغيل الصوت'));
    } else {
        audio.pause();
        isAudioPlaying = false;
        icon.className = 'fas fa-volume-mute';
    }
}

function updateAmbientSound(status) {
    const audio = document.getElementById('weatherSound');
    let src = '';
    if (status === 'Rain' || status === 'Thunderstorm') {
        src = 'https://assets.mixkit.co/active_storage/sfx/2505/2505-84.wav';
    } else if (status === 'Clouds') {
        src = 'https://assets.mixkit.co/active_storage/sfx/2458/2458-84.wav';
    } else {
        src = 'https://assets.mixkit.co/active_storage/sfx/2568/2568-84.wav';
    }
    audio.src = src;
    if (isAudioPlaying) audio.play();
}

function getAnimatedIconHTML(status) {
    switch (status) {
        case 'Clear': return '<i class="fas fa-sun anim-sun"></i>';
        case 'Clouds': return '<i class="fas fa-cloud anim-cloud"></i>';
        case 'Rain':
        case 'Drizzle': return '<i class="fas fa-cloud-showers-heavy anim-rain"></i>';
        case 'Thunderstorm': return '<i class="fas fa-cloud-bolt anim-rain"></i>';
        case 'Snow': return '<i class="fas fa-snowflake anim-cloud"></i>';
        default: return '<i class="fas fa-smog anim-cloud"></i>';
    }
}

function getSkyClass(status, data) {
    const now = Math.floor(Date.now() / 1000);
    const isNight = data?.sys && (now < data.sys.sunrise || now > data.sys.sunset);
    if (status === 'Rain' || status === 'Drizzle' || status === 'Thunderstorm') return 'rainy-sky';
    if (status === 'Clouds') return 'cloudy-sky';
    if (status === 'Clear') return isNight ? 'night-sky' : 'clear-sky';
    return isNight ? 'night-sky' : 'cloudy-sky';
}

function setSkyClass(className) {
    SKY_CLASSES.forEach((c) => document.body.classList.remove(c));
    if (className) document.body.classList.add(className);
}

function particleTypeFromStatus(status) {
    const s = status.toLowerCase();
    if (s === 'rain' || s === 'drizzle' || s === 'thunderstorm') return 'rain';
    if (s === 'snow') return 'snow';
    if (s === 'clear') return 'clear';
    return 'cloud';
}

function handleSuggestions() {
    clearTimeout(suggestDebounce);
    const inp = document.getElementById('mainSearchInput').value.trim();
    const box = document.getElementById('suggestBox');
    if (inp.length < 2) {
        box.style.display = 'none';
        return;
    }
    suggestDebounce = setTimeout(() => fetchSuggestions(inp), 350);
}

async function fetchSuggestions(query) {
    const box = document.getElementById('suggestBox');
    try {
        const results = await apiGet('geocode', { q: query });
        if (!Array.isArray(results) || results.length === 0) {
            box.style.display = 'none';
            return;
        }
        renderSuggestions(results);
        box.style.display = 'block';
    } catch {
        box.style.display = 'none';
    }
}

function renderSuggestions(cities) {
    const box = document.getElementById('suggestBox');
    box.innerHTML = '';
    cities.forEach((c) => {
        const item = document.createElement('div');
        item.className = 'suggestion-item';
        const label = [c.name, c.state, c.country].filter(Boolean).join(', ');
        item.textContent = label;
        item.addEventListener('click', () => selectSuggestion(c.name));
        box.appendChild(item);
    });
}

function selectSuggestion(city) {
    document.getElementById('mainSearchInput').value = city;
    document.getElementById('suggestBox').style.display = 'none';
    executeMainSearch(city);
}

async function executeMainSearch(overrideCity = null) {
    const targetCity = overrideCity || document.getElementById('mainSearchInput').value.trim();
    if (!targetCity) return;

    setLoader(true);
    try {
        const [currentData, forecastData] = await Promise.all([
            apiGet('weather', { q: targetCity }),
            apiGet('forecast', { q: targetCity })
        ]);

        currentCityGlobal = currentData.name;
        updateMainUI(currentData);
        updateForecastUI(forecastData);
        buildAnalyticsChart(forecastData);
    } catch (err) {
        showError(err.message || 'اسم المدينة غير دقيق أو شبكة الإنترنت ضعيفة');
    } finally {
        setLoader(false);
    }
}

function updateMainUI(data) {
    document.getElementById('lblCity').innerText = data.name;
    document.getElementById('lblTemp').innerText = `${Math.round(data.main.temp)}°`;
    document.getElementById('lblCondition').innerText = data.weather[0].description;
    document.getElementById('valFeels').innerText = `${Math.round(data.main.feels_like)}°`;
    document.getElementById('valHum').innerText = `${data.main.humidity}%`;
    document.getElementById('valWind').innerText = `${Math.round(data.wind.speed * 3.6)} كم/س`;
    document.getElementById('valVis').innerText = `${(data.visibility / 1000).toFixed(1)} كم`;

    const mainStatus = data.weather[0].main;
    document.getElementById('lblIcon').innerHTML = getAnimatedIconHTML(mainStatus);

    setSkyClass(getSkyClass(mainStatus, data));
    createWeatherParticles(particleTypeFromStatus(mainStatus));
    updateAmbientSound(mainStatus);
    updateFavoriteStar();
}

function updateFavoriteStar() {
    const star = document.getElementById('lblStar');
    const active = favoritesList.includes(currentCityGlobal);
    star.className = active ? 'fas fa-star fav-star active' : 'far fa-star fav-star';
}

function getDailyForecast(list, timezoneOffsetSec) {
    const offset = timezoneOffsetSec || 0;
    const byDate = new Map();

    for (const item of list) {
        const local = new Date((item.dt + offset) * 1000);
        const key = `${local.getUTCFullYear()}-${String(local.getUTCMonth() + 1).padStart(2, '0')}-${String(local.getUTCDate()).padStart(2, '0')}`;
        const hour = local.getUTCHours();
        const prev = byDate.get(key);
        if (!prev || Math.abs(hour - 12) < Math.abs(prev.hour - 12)) {
            byDate.set(key, { item, hour });
        }
    }

    return Array.from(byDate.values()).map((v) => v.item).slice(0, 5);
}

function updateForecastUI(data) {
    const wrapper = document.getElementById('forecastWrapper');
    wrapper.innerHTML = '';
    const dailyArr = getDailyForecast(data.list, data.city?.timezone);

    dailyArr.forEach((day) => {
        const dateObj = new Date((day.dt + (data.city?.timezone || 0)) * 1000);
        const dayName = dateObj.toLocaleDateString('ar-EG', { weekday: 'long', timeZone: 'UTC' });
        const dateString = dateObj.toLocaleDateString('ar-EG', { month: 'short', day: 'numeric', timeZone: 'UTC' });

        const card = document.createElement('div');
        card.className = 'forecast-mini-card';
        card.innerHTML = `
            <div style="font-weight: 700; font-size:15px;">${dayName}</div>
            <div style="font-size:12px; color:var(--text-sub); margin-bottom:10px;">${dateString}</div>
            <div style="font-size:40px; margin:10px 0;">${getAnimatedIconHTML(day.weather[0].main)}</div>
            <div style="font-size:22px; font-weight:800;">${Math.round(day.main.temp)}°</div>
            <div style="font-size:12px; color:var(--accent); margin-top:8px;">💧 ${day.main.humidity}%</div>
        `;
        wrapper.appendChild(card);
    });
}

function buildAnalyticsChart(forecastData) {
    const ctx = document.getElementById('weatherAnalyticsChart').getContext('2d');
    const nextHours = forecastData.list.slice(0, 8);
    const labels = nextHours.map((item) => item.dt_txt.split(' ')[1].substring(0, 5));
    const temps = nextHours.map((item) => Math.round(item.main.temp));
    const humidities = nextHours.map((item) => item.main.humidity);

    if (myChartInstance) myChartInstance.destroy();

    const colors = getChartColors();
    myChartInstance = new Chart(ctx, {
        type: 'line',
        data: {
            labels,
            datasets: [
                {
                    label: 'درجة الحرارة المتوقعة (°م)',
                    data: temps,
                    borderColor: '#ffca28',
                    backgroundColor: 'rgba(255, 202, 40, 0.15)',
                    tension: 0.4,
                    fill: true,
                    yAxisID: 'y'
                },
                {
                    label: 'معدلات الرطوبة (%)',
                    data: humidities,
                    borderColor: '#00b4d8',
                    backgroundColor: 'rgba(0, 180, 216, 0.1)',
                    tension: 0.4,
                    fill: true,
                    yAxisID: 'y1'
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { labels: { color: colors.text } } },
            scales: {
                x: { grid: { color: colors.grid }, ticks: { color: colors.text } },
                y: { type: 'linear', display: true, position: 'left', ticks: { color: '#ffca28' }, grid: { color: colors.grid } },
                y1: { type: 'linear', display: true, position: 'right', grid: { drawOnChartArea: false }, ticks: { color: '#00b4d8' } }
            }
        }
    });
}

async function runAdvancedComparison() {
    const c1 = document.getElementById('compCity1').value.trim();
    const c2 = document.getElementById('compCity2').value.trim();

    if (!c1 || !c2) return showError('أدخل أسماء المدينتين لتفعيل لوحة المقارنة');

    setLoader(true);
    try {
        const [d1, d2] = await Promise.all([
            apiGet('weather', { q: c1 }),
            apiGet('weather', { q: c2 })
        ]);

        const row = document.getElementById('compareOutputRow');
        row.hidden = false;
        row.style.display = 'grid';

        document.getElementById('c1Title').innerText = d1.name;
        document.getElementById('c1Temp').innerText = `${Math.round(d1.main.temp)}°`;
        document.getElementById('c1Icon').innerHTML = getAnimatedIconHTML(d1.weather[0].main);
        document.getElementById('c1Hum').innerText = `💧 رطوبة: ${d1.main.humidity}%`;
        document.getElementById('c1Wind').innerText = `💨 رياح: ${Math.round(d1.wind.speed * 3.6)} كم/س`;

        document.getElementById('c2Title').innerText = d2.name;
        document.getElementById('c2Temp').innerText = `${Math.round(d2.main.temp)}°`;
        document.getElementById('c2Icon').innerHTML = getAnimatedIconHTML(d2.weather[0].main);
        document.getElementById('c2Hum').innerText = `💧 رطوبة: ${d2.main.humidity}%`;
        document.getElementById('c2Wind').innerText = `💨 رياح: ${Math.round(d2.wind.speed * 3.6)} كم/س`;

        row.scrollIntoView({ behavior: 'smooth' });
    } catch (err) {
        showError(err.message);
    } finally {
        setLoader(false);
    }
}

function useGeolocation() {
    if (!navigator.geolocation) return showError('خاصية تحديد الموقع غير مدعومة في متصفحك');

    setLoader(true);
    navigator.geolocation.getCurrentPosition(async (pos) => {
        const { latitude, longitude } = pos.coords;
        try {
            const data = await apiGet('weather', { lat: latitude, lon: longitude });
            executeMainSearch(data.name);
        } catch (err) {
            showError(err.message);
        } finally {
            setLoader(false);
        }
    }, () => {
        setLoader(false);
        showError('تم رفض الإذن لتحديد الموقع الجغرافي');
    });
}

function toggleFavoriteCurrent() {
    if (favoritesList.includes(currentCityGlobal)) {
        favoritesList = favoritesList.filter((c) => c !== currentCityGlobal);
    } else {
        favoritesList.push(currentCityGlobal);
    }
    localStorage.setItem('weather_favs', JSON.stringify(favoritesList));
    updateFavoriteStar();
    renderFavoritesBar();
}

function renderFavoritesBar() {
    const bar = document.getElementById('favBar');
    bar.innerHTML = '';
    favoritesList.forEach((city) => {
        const chip = document.createElement('div');
        chip.className = 'fav-chip';
        chip.innerHTML = '<i class="fas fa-star" style="color:#f1c40f; margin-left:5px;"></i>';
        chip.appendChild(document.createTextNode(city));
        chip.addEventListener('click', () => executeMainSearch(city));
        bar.appendChild(chip);
    });
}
