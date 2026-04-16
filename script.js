// ── CONFIG
let API_KEY = localStorage.getItem('owm_api_key') || '';
let unit = 'metric';
let currentLat = null, currentLon = null;

// Hide banner if key exists
if (API_KEY) document.getElementById('api-banner').style.display = 'none';

function resetKey() {
  localStorage.removeItem('owm_api_key');
  API_KEY = '';
  document.getElementById('api-banner').style.display = 'flex';
  document.getElementById('api-key-input').value = '';
  document.getElementById('api-key-input').focus();
}

async function saveApiKey() {
  const k = document.getElementById('api-key-input').value.trim();
  if (!k) { showMsg('Please paste your API key first.'); return; }
  const btn = document.querySelector('#api-banner button');
  btn.textContent = 'Validating…'; btn.disabled = true;
  try {
    const res = await fetch(`https://api.openweathermap.org/data/2.5/weather?q=London&appid=${k}`);
    const data = await res.json();
    if (data.cod == 401) {
      showMsg('❌ Invalid API key. Copy it exactly from openweathermap.org → API Keys tab.');
      btn.textContent = 'Save Key'; btn.disabled = false;
      return;
    }
    if (String(data.cod) === '200' || data.cod == 200 || data.name) {
      API_KEY = k;
      localStorage.setItem('owm_api_key', k);
      document.getElementById('api-banner').style.display = 'none';
      showMsg('✅ API key verified and saved! Search for any city now.', false);
    } else {
      // Key may be new — save anyway, activation takes up to 30 min
      API_KEY = k;
      localStorage.setItem('owm_api_key', k);
      document.getElementById('api-banner').style.display = 'none';
      showMsg('⚠️ Key saved. If search fails, your key may still be activating (takes ~10–30 min after signup).', false);
    }
  } catch(e) {
    showMsg('Network error while validating. Key saved anyway — check your internet connection.');
    API_KEY = k;
    localStorage.setItem('owm_api_key', k);
  }
  btn.textContent = 'Save Key'; btn.disabled = false;
}

// ── PARTICLES
(function createParticles() {
  const container = document.getElementById('particles');
  for (let i = 0; i < 30; i++) {
    const p = document.createElement('div');
    p.className = 'particle';
    const size = Math.random() * 3 + 1;
    p.style.cssText = `
      width:${size}px; height:${size}px;
      left:${Math.random()*100}%;
      animation-duration:${Math.random()*15+10}s;
      animation-delay:${Math.random()*10}s;
      opacity:${Math.random()*.5+.2};
    `;
    container.appendChild(p);
  }
})();

// ── WEATHER ICONS MAP
const ICONS = {
  '01d':'☀️','01n':'🌙','02d':'⛅','02n':'🌙',
  '03d':'☁️','03n':'☁️','04d':'☁️','04n':'☁️',
  '09d':'🌧️','09n':'🌧️','10d':'🌦️','10n':'🌧️',
  '11d':'⛈️','11n':'⛈️','13d':'❄️','13n':'❄️',
  '50d':'🌫️','50n':'🌫️'
};
const COND_ICONS = { Rain:'🌧️', Drizzle:'🌦️', Thunderstorm:'⛈️', Snow:'❄️', Clear:'☀️', Clouds:'☁️', Mist:'🌫️', Fog:'🌫️', Haze:'🌫️' };

function getIcon(code, main) { return ICONS[code] || COND_ICONS[main] || '🌤️'; }

// ── BG THEME
function setTheme(data) {
  const hour = new Date().getHours();
  const isNight = hour < 6 || hour > 19;
  const main = data.weather[0].main;
  let bg = '';
  if (isNight) bg = 'var(--bg-night)';
  else if (['Rain','Drizzle','Thunderstorm'].includes(main)) bg = 'var(--bg-rain)';
  else if (main === 'Clouds') bg = 'var(--bg-cloudy)';
  else bg = 'var(--bg-day)';
  document.body.style.background = bg;
}

// ── UNIT TOGGLE
function setUnit(u) {
  unit = u;
  document.getElementById('btn-c').classList.toggle('active', u === 'metric');
  document.getElementById('btn-f').classList.toggle('active', u === 'imperial');
  if (currentLat) fetchByCoords(currentLat, currentLon);
}

// ── HELPERS
function mpsToKmh(ms) { return Math.round(ms * 3.6); }
function kmhToMph(kmh) { return Math.round(kmh * 0.621371); }
function formatTime(unix, offset = 0) {
  const d = new Date((unix + offset) * 1000);
  return d.toUTCString().slice(17, 22);
}
function getDay(unix) {
  const days = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
  return days[new Date(unix * 1000).getDay()];
}
function capitalize(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

// ── QUICK SEARCH
function quickSearch(city) {
  document.getElementById('search-input').value = city;
  fetchWeather();
}

// ── HANDLE KEY
function handleKey(e) {
  if (e.key === 'Enter') fetchWeather();
}

// ── SUGGESTIONS (recent searches)
const recentCities = JSON.parse(localStorage.getItem('recent_cities') || '[]');
function showSuggestions(val) {
  const el = document.getElementById('suggestions');
  if (!val.trim()) { el.style.display = 'none'; return; }
  const filtered = recentCities.filter(c => c.toLowerCase().includes(val.toLowerCase())).slice(0, 5);
  if (!filtered.length) { el.style.display = 'none'; return; }
  el.innerHTML = filtered.map(c =>
    `<div class="suggestion-item" onclick="quickSearch('${c}')">
      <i class="bi bi-clock-history" style="font-size:.8rem;"></i> ${c}
    </div>`
  ).join('');
  el.style.display = 'block';
}
document.addEventListener('click', e => {
  if (!e.target.closest('.search-wrap')) document.getElementById('suggestions').style.display = 'none';
});

function addRecent(city) {
  if (!recentCities.includes(city)) {
    recentCities.unshift(city);
    if (recentCities.length > 8) recentCities.pop();
    localStorage.setItem('recent_cities', JSON.stringify(recentCities));
  }
}

// ── ERROR / MSG
function showMsg(msg, isError = true) {
  const el = document.getElementById('error-msg');
  el.textContent = msg;
  el.style.display = 'block';
  el.style.color = isError ? '#ff7b7b' : '#68d391';
  el.style.background = isError ? 'rgba(255,100,100,0.1)' : 'rgba(104,211,145,0.1)';
  el.style.borderColor = isError ? 'rgba(255,100,100,0.2)' : 'rgba(104,211,145,0.2)';
  setTimeout(() => el.style.display = 'none', 4000);
}

// ── MAIN FETCH
async function fetchWeather() {
  const city = document.getElementById('search-input').value.trim();
  if (!city) { showMsg('Please enter a city name.'); return; }
  if (!API_KEY) {
    showMsg('Please enter your OpenWeatherMap API key above first.');
    document.getElementById('api-banner').style.display = 'flex';
    return;
  }

  // Show loading state
  const btn = document.querySelector('.search-btn');
  btn.innerHTML = '<i class="bi bi-hourglass-split"></i>';
  btn.disabled = true;

  try {
    // Use direct city-name endpoint (works even before Geocoding API activates)
    const testRes = await fetch(
      `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(city)}&appid=${API_KEY}&units=${unit}`
    );
    const testData = await testRes.json();

    // Diagnose the response code clearly
    if (testData.cod == 401) {
      showMsg('❌ Invalid API key. Please check you copied it correctly from openweathermap.org.');
      document.getElementById('api-banner').style.display = 'flex';
      btn.innerHTML = '<i class="bi bi-search"></i>'; btn.disabled = false;
      return;
    }
    if (testData.cod == 404) {
      showMsg(`City "${city}" not found. Try adding the country, e.g. "London,UK" or "Chennai,IN".`);
      btn.innerHTML = '<i class="bi bi-search"></i>'; btn.disabled = false;
      return;
    }
    if (testData.cod == 429) {
      showMsg('API rate limit reached. Please wait a minute and try again.');
      btn.innerHTML = '<i class="bi bi-search"></i>'; btn.disabled = false;
      return;
    }
    if (testData.cod !== 200) {
      showMsg(`Error: ${testData.message || 'Unknown error. Try again.'}`);
      btn.innerHTML = '<i class="bi bi-search"></i>'; btn.disabled = false;
      return;
    }

    // Success — use lat/lon from the current weather response
    const { lat, lon } = testData.coord;
    currentLat = lat; currentLon = lon;
    addRecent(city);
    await fetchByCoords(lat, lon, testData);
  } catch(err) {
    showMsg('Network error. Are you connected to the internet?');
  }
  btn.innerHTML = '<i class="bi bi-search"></i>'; btn.disabled = false;
}

async function fetchByCoords(lat, lon, prefetchedCurrent = null) {
  if (!API_KEY) return;
  try {
    const fetches = [
      prefetchedCurrent
        ? Promise.resolve(prefetchedCurrent)
        : fetch(`https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${API_KEY}&units=${unit}`).then(r => r.json()),
      fetch(`https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lon}&appid=${API_KEY}&units=${unit}&cnt=40`).then(r => r.json()),
      fetch(`https://api.openweathermap.org/data/2.5/air_pollution?lat=${lat}&lon=${lon}&appid=${API_KEY}`).then(r => r.json())
    ];
    const [cur, fc, aqi] = await Promise.all(fetches);
    if (cur.cod !== 200) { showMsg(cur.message || 'Error fetching data.'); return; }
    renderCurrent(cur);
    renderForecast(fc);
    renderAQI(aqi);
    document.getElementById('empty-state').style.display = 'none';
  } catch(err) {
    showMsg('Failed to load weather data. Please check your API key.');
  }
}

// ── RENDER CURRENT
function renderCurrent(d) {
  setTheme(d);
  const offset = d.timezone;
  const localMs = (Date.now() / 1000 + offset - (new Date().getTimezoneOffset() * 60));
  const localDate = new Date(localMs * 1000);
  const dateStr = localDate.toLocaleDateString('en-US', { weekday:'long', day:'numeric', month:'long' });
  const isMetric = unit === 'metric';

  document.getElementById('city-name').textContent = `${d.name}, ${d.sys.country}`;
  document.getElementById('country-date').textContent = dateStr;
  document.getElementById('main-temp').innerHTML = `${Math.round(d.main.temp)}<sup id="temp-unit">${isMetric ? '°C' : '°F'}</sup>`;
  document.getElementById('feels-like').textContent = `Feels like ${Math.round(d.main.feels_like)}°`;
  document.getElementById('w-icon').textContent = getIcon(d.weather[0].icon, d.weather[0].main);
  document.getElementById('w-desc').textContent = capitalize(d.weather[0].description);
  document.getElementById('w-range').textContent = `H: ${Math.round(d.main.temp_max)}° · L: ${Math.round(d.main.temp_min)}°`;
  document.getElementById('humidity').textContent = d.main.humidity;
  const wspeed = isMetric ? mpsToKmh(d.wind.speed) : Math.round(d.wind.speed);
  document.getElementById('wind').textContent = wspeed;
  document.getElementById('wind-unit').textContent = isMetric ? 'km/h' : 'mph';
  document.getElementById('visibility').textContent = (d.visibility / 1000).toFixed(1);
  document.getElementById('pressure').textContent = d.main.pressure;
  document.getElementById('clouds').textContent = d.clouds.all;
  document.getElementById('uvi').textContent = d.uvi ?? '—';
  document.getElementById('sunrise').textContent = formatTime(d.sys.sunrise, offset - new Date().getTimezoneOffset()*60);
  document.getElementById('sunset').textContent  = formatTime(d.sys.sunset,  offset - new Date().getTimezoneOffset()*60);

  // Sun progress
  const now = Date.now() / 1000;
  const rise = d.sys.sunrise, set = d.sys.sunset;
  const pct = Math.max(0, Math.min(100, ((now - rise) / (set - rise)) * 100));
  setTimeout(() => { document.getElementById('sun-fill').style.width = pct + '%'; }, 300);

  document.getElementById('weather-main').style.display = 'block';
}

// ── RENDER FORECAST + HOURLY
function renderForecast(fc) {
  const hourlyEl = document.getElementById('hourly-row');
  const fcEl = document.getElementById('forecast-row');
  const isMetric = unit === 'metric';

  // Hourly — next 8 slots = 24h
  hourlyEl.innerHTML = '';
  fc.list.slice(0, 8).forEach(h => {
    const t = new Date(h.dt * 1000);
    const hr = t.getHours();
    const label = hr === 0 ? '12am' : hr < 12 ? `${hr}am` : hr === 12 ? '12pm' : `${hr-12}pm`;
    const wsp = isMetric ? mpsToKmh(h.wind.speed) : Math.round(h.wind.speed);
    hourlyEl.innerHTML += `
      <div class="hour-card">
        <div class="h-time">${label}</div>
        <span class="h-icon">${getIcon(h.weather[0].icon, h.weather[0].main)}</span>
        <div class="h-temp">${Math.round(h.main.temp)}°</div>
        <div class="h-wind">${wsp} ${isMetric?'km/h':'mph'}</div>
      </div>`;
  });

  // 5-day — group by day
  const days = {};
  fc.list.forEach(item => {
    const d = new Date(item.dt * 1000);
    const key = d.toDateString();
    if (!days[key]) days[key] = { items: [], dt: item.dt };
    days[key].items.push(item);
  });
  fcEl.innerHTML = '';
  Object.values(days).slice(0, 5).forEach(({ items, dt }) => {
    const temps = items.map(i => i.main.temp);
    const high = Math.round(Math.max(...temps));
    const low  = Math.round(Math.min(...temps));
    const mid  = items[Math.floor(items.length / 2)];
    const rain = items.reduce((s, i) => s + (i.pop || 0), 0) / items.length;
    const icon = getIcon(mid.weather[0].icon, mid.weather[0].main);
    const today = new Date().toDateString() === new Date(dt * 1000).toDateString();
    fcEl.innerHTML += `
      <div class="forecast-card">
        <div class="fc-day">${today ? 'Today' : getDay(dt)}</div>
        <span class="fc-icon">${icon}</span>
        <div class="fc-high">${high}°</div>
        <div class="fc-low">${low}°</div>
        ${rain > 0.1 ? `<div class="fc-rain"><i class="bi bi-droplet-fill" style="font-size:.7rem;"></i>${Math.round(rain*100)}%</div>` : ''}
      </div>`;
  });

  document.getElementById('hourly-section').style.display = 'block';
  document.getElementById('forecast-section').style.display = 'block';
}

// ── RENDER AQI
function renderAQI(data) {
  const aqiCard = document.getElementById('aqi-card');
  if (!data.list || !data.list.length) { aqiCard.style.display = 'none'; return; }
  const aqi = data.list[0].main.aqi;
  const labels = ['', 'Good', 'Fair', 'Moderate', 'Poor', 'Very Poor'];
  const descs  = ['', 'Air quality is great. Enjoy outdoor activities.', 'Air quality is acceptable.', 'Sensitive groups may be affected.', 'Everyone may be affected.', 'Hazardous — stay indoors!'];
  const colors = ['', '#68d391', '#f6e05e', '#f6ad55', '#fc8181', '#e53e3e'];
  const pct = ((aqi - 1) / 4) * 100;
  document.getElementById('aqi-num').textContent = aqi;
  document.getElementById('aqi-num').style.color = colors[aqi] || '#fff';
  document.getElementById('aqi-label').textContent = labels[aqi] || '—';
  document.getElementById('aqi-desc').textContent = descs[aqi] || '—';
  setTimeout(() => { document.getElementById('aqi-pointer').style.left = pct + '%'; }, 500);
  aqiCard.style.display = 'block';
}

// ── GEOLOCATION auto-detect on load
window.addEventListener('load', () => {
  if (API_KEY && navigator.geolocation) {
    navigator.geolocation.getCurrentPosition(pos => {
      currentLat = pos.coords.latitude;
      currentLon = pos.coords.longitude;
      fetchByCoords(currentLat, currentLon);
      document.getElementById('empty-state').style.display = 'none';
    });
  }
});