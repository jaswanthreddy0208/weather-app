# 🌤️ WeatherLens — Weather App

A real-time weather app using the OpenWeatherMap API.

## 📁 File Structure

```
weather-app/
├── index.html   ← Main HTML structure
├── style.css    ← All styles (themes, cards, animations)
├── script.js    ← API calls, rendering, geolocation logic
└── README.md    ← This file
```

## 🚀 How to Open in VS Code

1. Open the `weather-app` folder in VS Code
2. Install the **Live Server** extension (by Ritwick Dey)
3. Right-click `index.html` → **"Open with Live Server"**
4. The app opens at `http://127.0.0.1:5500`

## 🔑 API Key Setup

1. Go to https://openweathermap.org/api and create a free account
2. Copy your API key from the **API Keys** tab
3. Open the app → click the **🔑 API Key** button in the top-right
4. Paste your key and click **Save Key**

> ⚠️ New API keys take 10–30 minutes to activate after signup.

## 🛠️ Built With

- HTML5
- CSS3 (custom properties, glassmorphism, animations)
- JavaScript (Fetch API, async/await, localStorage)
- OpenWeatherMap API (Current Weather + Forecast + Air Quality)
- Bootstrap Icons
- Google Fonts (Outfit + Space Grotesk)

## ✨ Features

- Real-time weather by city name
- Auto-detect your location (geolocation)
- °C / °F unit toggle
- 24-hour hourly forecast (scrollable)
- 5-day daily forecast
- Air Quality Index (AQI) with color indicator
- Sunrise & sunset with animated progress bar
- Dynamic sky background (changes with weather)
- Floating particle animation
- Recent city search history
- API key validator with clear error messages
