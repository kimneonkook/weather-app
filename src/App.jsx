import {useState, useEffect} from 'react';
import "./App.css";

function getWeather(weather) {
    if (!weather) {

        return {label:"Unknown", theme: "idle" };
    }


    const code = weather.weather_code;
    const isDay = weather.is_day === 1;

    //weather codes
    if (code === 0) {

        return {label: isDay ? "Clear" : "Clear night", theme: isDay ? "day" : "night",};
    }

    if (code >= 1 && code <= 3) {
        return {label: code === 3 ? "Overcast" : "Partly cloudy",theme: isDay ? "cloudy" : "night",};
    }

    if (code >= 45 && code <= 48) return {label:"Fog", theme: "fog" };
    if (code >= 51 && code <= 57) return {label:"Drizzle", theme: "drizzle" };
    if (code >= 61 && code <= 67) return {label:"Rain", theme: "rain" };
    if (code >= 71 && code <= 77) return {label:"Snow", theme: "snow" };
    if (code >= 80 && code <= 82) return {label:"Rain showers", theme: "rain" };
    if (code >= 95 && code <= 99) return {label:"Thunderstorm", theme: "thunderstorm" };

    return {label:"Unknown", theme: "idle" };
}

function loadFavoriteCity() {
  try {
    const saved = JSON.parse(localStorage.getItem("favorites"));
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

function App() {

    const [city, setCity] = useState(""); //vriskei oti thelei o xrhsths
    const [searchCity, setSearchCity] = useState("");
    const [weather, setWeather] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [favorites, setFavorites] = useState(loadFavoriteCity());
    

useEffect(() => {
    if (!searchCity) return;

    async function getData() {
        setLoading(true);
        setError(null);

        try {
            const geoCoordinates = await fetch('https://geocoding-api.open-meteo.com/v1/search?name=' + searchCity);
            const geoData = await geoCoordinates.json();

            if (!geoData.results) {
                throw new Error("City not found");
            }

            const place = geoData.results[0];
            const weatherResponse = await fetch('https://api.open-meteo.com/v1/forecast?latitude=' + place.latitude + '&longitude=' + place.longitude + '&current=temperature_2m,relative_humidity_2m,wind_speed_10m,is_day,weather_code');
            const weatherData = await weatherResponse.json();

            const newWeather = { ...weatherData.current, name: place.name };
            setWeather(newWeather);
            localStorage.setItem("weather-" + searchCity.toLowerCase(), JSON.stringify(newWeather)); //cache bonus
        } catch (err) {
            const saved = localStorage.getItem("weather-" + searchCity.toLowerCase()); 
            if (saved) {
                setWeather(JSON.parse(saved));
                setError("Offline: showing saved data");
            } else {
                setError(err.message);
            }
        } finally {
            setLoading(false);
        }
    }

    getData();
}, [searchCity]);

    useEffect(() => {
        localStorage.setItem("favorites", JSON.stringify(favorites));
    }, [favorites]);

    function handle(e){
        e.preventDefault();
        setSearchCity(city);
    }


    function toggleFavorite() {
        if (favorites.includes(weather.name)) {
            setFavorites(favorites.filter((name) => name !== weather.name));
        } else {
            setFavorites([...favorites, weather.name]);
        }
    }

    const{label,theme} = getWeather(weather);
    const isFavorite = weather && favorites.includes(weather.name);

    return (
    <div className={"app " + theme}>
      <h1>Weather App</h1>

      <form onSubmit={handle}>
        <input
          placeholder="Enter city name"
          value={city}
          onChange={(e) => setCity(e.target.value)}
        />
        <button type="submit">Search</button>
      </form>

      {favorites.length > 0 && (
        <div className="favorites">
          {favorites.map((name) => (
            <button key={name} type="button" onClick={() => setSearchCity(name)}>
              {name}
            </button>
          ))}
        </div>
      )}

      {loading && <p>Loading...</p>}
      {error && <p>{error}</p>}

      {weather && !loading && !error && (
        <div className="card">
          <h2>{weather.name}</h2>
          <p>{Math.round(weather.temperature_2m)}°C — {label}</p>
          <p>Humidity: {weather.relative_humidity_2m}% | Wind: {weather.wind_speed_10m} km/h</p>
          <button type="button" onClick={toggleFavorite}>
            {isFavorite ? "★ Remove" : "☆ Favorite"}
          </button>
        </div>
      )}
    </div>
  );
}

export default App;