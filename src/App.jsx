import React, { useState, useEffect } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Home, Brain, Radar, Calendar, AlertTriangle, Layers, Menu, X, MapPin, Search, Sparkles, LogOut, User, LogIn, BarChart3 } from 'lucide-react'
import { Button } from '@/components/ui/button.jsx'
import { Input } from '@/components/ui/input.jsx'
import { Badge } from '@/components/ui/badge.jsx'
import './App.css'

// Import page components
import HomePage from './pages/HomePage.jsx'
import AIInsightsPage from './pages/AIInsightsPage.jsx'
import LiveRadarPage from './pages/LiveRadarPage.jsx'
import ForecastPage from './pages/ForecastPage.jsx'
import AlertsPage from './pages/AlertsPage.jsx'
import Atmosphere3DPage from './pages/Atmosphere3DPage.jsx'
import DetailedAnalysisPage from './pages/DetailedAnalysisPage.jsx'
import AuthPage from './pages/AuthPage.jsx'
import WeatherConversationAssistant from './components/WeatherConversationAssistant.jsx'
import SearchAutocomplete from './components/SearchAutocomplete.jsx'
import CityBackground from './components/CityBackground.jsx'

// Supabase Integration
import { SupabaseProvider, useSupabase } from './context/SupabaseContext.jsx'
import { signOutUser } from './lib/authHelpers.js'
import { fetchWeatherByCoordinates as fetchWeatherByCoordinatesApi } from './lib/weatherApi.js'

function AppContent() {
  const { currentUser, loadingUser, setAppUserId, setCurrentUser } = useSupabase()

  const [currentPage, setCurrentPage] = useState('home')
  const [menuOpen, setMenuOpen] = useState(false)
  const [location, setLocation] = useState('London')
  const [searchInput, setSearchInput] = useState('')
  const [geolocationEnabled, setGeolocationEnabled] = useState(false)
  const [geolocationLoading, setGeolocationLoading] = useState(false)
  const [geolocationError, setGeolocationError] = useState(null)
  const [weatherData, setWeatherData] = useState(null)
  const [loadingWeather, setLoadingWeather] = useState(true)
  const [pageParams, setPageParams] = useState({})
  const [showAuthPage, setShowAuthPage] = useState(false)
  const [manualLocationSelected, setManualLocationSelected] = useState(false)
  const [locationInitialized, setLocationInitialized] = useState(false)

  const pages = [
    { id: 'home', name: 'Home', icon: Home, component: HomePage },
    { id: 'detailed-analysis', name: 'Detailed Analysis', icon: BarChart3, component: DetailedAnalysisPage },
    { id: 'ai-insights', name: 'AI Insights', icon: Brain, component: AIInsightsPage },
    { id: 'live-radar', name: 'Live Radar', icon: Radar, component: LiveRadarPage },
    { id: 'forecast', name: 'Forecast', icon: Calendar, component: ForecastPage },
    { id: 'alerts', name: 'Alerts', icon: AlertTriangle, component: AlertsPage },
    { id: '3d-atmosphere', name: '3D Atmosphere', icon: Layers, component: Atmosphere3DPage }
  ]

  const CurrentPageComponent = pages.find(p => p.id === currentPage)?.component || HomePage

  // Fetch weather data
  const fetchWeather = async (city) => {
    setLoadingWeather(true)
    try {
      // Geocoding
      const geoResponse = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`
      )
      const geoData = await geoResponse.json()
      
      if (!geoData.results || geoData.results.length === 0) {
        throw new Error("Location not found")
      }

      const { latitude, longitude, name, country } = geoData.results[0]

      // Weather data with comprehensive parameters
      const weatherResponse = await fetch(
        `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,rain,showers,snowfall,weather_code,cloud_cover,pressure_msl,surface_pressure,wind_speed_10m,wind_direction_10m,wind_gusts_10m&hourly=temperature_2m,relative_humidity_2m,dew_point_2m,apparent_temperature,precipitation_probability,precipitation,rain,showers,snowfall,weather_code,cloud_cover,visibility,wind_speed_10m,wind_direction_10m,uv_index&daily=weather_code,temperature_2m_max,temperature_2m_min,apparent_temperature_max,apparent_temperature_min,sunrise,sunset,daylight_duration,sunshine_duration,uv_index_max,precipitation_sum,rain_sum,showers_sum,snowfall_sum,precipitation_hours,precipitation_probability_max,wind_speed_10m_max,wind_gusts_10m_max,wind_direction_10m_dominant&timezone=auto&forecast_days=14`
      )
      const weather = await weatherResponse.json()

      const locationString = `${name}, ${country}`
      setWeatherData({
        location: locationString,
        latitude,
        longitude,
        current: weather.current,
        hourly: weather.hourly,
        daily: weather.daily,
        timezone: weather.timezone
      })
      setLocation(locationString)
    } catch (error) {
      console.error("Error fetching weather:", error)
      setWeatherData(null)
    } finally {
      setLoadingWeather(false)
    }
  }

  const fetchWeatherByCoordinates = async (latitude, longitude) => {
    setGeolocationLoading(true)
    try {
      const weather = await fetchWeatherByCoordinatesApi(latitude, longitude)
      setWeatherData({
        location: weather.locationName,
        latitude,
        longitude,
        current: weather.current,
        hourly: weather.hourly,
        daily: weather.daily,
        timezone: weather.timezone
      })
      setLocation(weather.locationName)
    } catch (error) {
      console.error("Error fetching weather by coordinates:", error)
      setWeatherData(null)
      setGeolocationError("Could not fetch weather for your current location.")
    } finally {
      setGeolocationLoading(false)
    }
  }

  // Automatic location request on first load
  useEffect(() => {
    const initializeLocation = async () => {
      // Wait for user loading to complete
      if (loadingUser) return
      
      // Only initialize once
      if (locationInitialized) return
      
      // Don't override manual location selection
      if (manualLocationSelected) return
      
      // If user has a default location, use it
      if (currentUser?.default_location) {
        setLocation(currentUser.default_location)
        await fetchWeather(currentUser.default_location)
        setLocationInitialized(true)
        return
      }
      
      // Try automatic geolocation first
      if ("geolocation" in navigator && !geolocationLoading && !geolocationEnabled && !geolocationError) {
        requestLocationPermission()
        // Don't set locationInitialized here - wait for geolocation to complete
        return
      }
      
      // If geolocation failed or is not available, fall back to London
      if (geolocationError || !("geolocation" in navigator)) {
        if (!locationInitialized) {
          setLocation("London")
          await fetchWeather("London")
          setLocationInitialized(true)
        }
      }
    }
    
    initializeLocation()
  }, [loadingUser, currentUser, manualLocationSelected, geolocationEnabled, geolocationError, geolocationLoading, locationInitialized])

  const requestLocationPermission = async () => {
    if ("geolocation" in navigator) {
      setGeolocationLoading(true)
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          const { latitude, longitude } = position.coords
          setGeolocationEnabled(true)
          setGeolocationLoading(false)
          setGeolocationError(null)
          // Fetch weather based on coordinates
          await fetchWeatherByCoordinates(latitude, longitude)
          setLocationInitialized(true)
        },
        (error) => {
          console.error("Geolocation error:", error)
          setGeolocationEnabled(false)
          setGeolocationLoading(false)
          setGeolocationError(error.message)
          // Location initialization will fall back to London via useEffect
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
      )
    } else {
      setGeolocationEnabled(false)
      setGeolocationError("Geolocation is not supported by your browser.")
    }
  } // Run only once on component mount


  const handleSearch = (e) => {
    e.preventDefault()
    if (searchInput.trim()) {
      setManualLocationSelected(true)
      setLocationInitialized(true)
      fetchWeather(searchInput.trim())
      setSearchInput("")
      setMenuOpen(false)
    }
  }

  const navigateTo = (pageId, params = {}) => {
    setCurrentPage(pageId)
    setMenuOpen(false)
    setPageParams(params)
  }

  const handleLogout = async () => {
    try {
      await signOutUser()
      setCurrentUser(null)
      setAppUserId(null)
      setShowAuthPage(false)
    } catch (error) {
      console.error("Error logging out:", error)
    }
  }

  const handleLoginSuccess = (user) => {
    setCurrentUser(user)
    setAppUserId(user.id)
    setShowAuthPage(false)
    setMenuOpen(false)
  }

  // Show loading screen
  if (loadingUser) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
        <div className="flex flex-col items-center gap-4">
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
          >
            <Sparkles className="w-12 h-12 text-primary" />
          </motion.div>
          <p className="text-muted-foreground">Loading Aether...</p>
        </div>
      </div>
    )
  }

  // Show auth page if requested
  if (showAuthPage) {
    return <AuthPage setCurrentUser={handleLoginSuccess} setAppUserId={setAppUserId} onClose={() => setShowAuthPage(false)} />
  }

  return (
    <div className="min-h-screen relative overflow-hidden">
          <div className="fixed inset-0 -z-10 bg-background">
            {/* Layered transparent overlays for depth and color play */}
            <motion.div
              className="absolute inset-0"
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.2 }}
              transition={{ duration: 2 }}
              style={{ backgroundColor: "var(--primary)" }}
            />
            <motion.div
              className="absolute inset-0"
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.1 }}
              transition={{ duration: 3, delay: 0.5 }}
              style={{ backgroundColor: "var(--accent)" }}
            />
          </div>

      <header className="sticky top-0 z-40 backdrop-blur-xl bg-background/80 border-b border-primary/30 relative">
        {/* City Background */}
        <div className="absolute inset-0 overflow-hidden z-0">
          <CityBackground location={location} className="z-0" />
        </div>
        <div className="container mx-auto px-4 py-3 relative z-10">
          <div className="flex items-center justify-between gap-4">
            {/* Logo */}
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              className="flex items-center gap-2 cursor-pointer"
              onClick={() => navigateTo('home')}
            >
              <div className="relative">
                <motion.div
                  animate={{
                    rotate: 360,
                  }}
                  transition={{
                    duration: 20,
                    repeat: Infinity,
                    ease: "linear",
                  }}
                >
                  <div className="w-10 h-10 rounded-full bg-primary/80 p-0.5">
                    <div className="w-full h-full rounded-full bg-background flex items-center justify-center">
                      <Sparkles className="w-5 h-5 text-primary" />
                    </div>
                  </div>
                </motion.div>
              </div>
              <div>
                <h1 className="text-xl font-bold text-primary">
                  Aether
                </h1>
                <p className="text-[10px] text-muted-foreground">by NeoDalsi AI</p>
              </div>
            </motion.div>

            {/* Search - Desktop */}
            <div className="hidden md:block flex-1 max-w-md">
              <SearchAutocomplete 
                onLocationSelect={(city) => {
                  setManualLocationSelected(true)
                  setLocationInitialized(true)
                  fetchWeather(city)
                  setMenuOpen(false)
                }} 
              />
            </div>

            {/* Location Button */}
            <Button
              variant="outline"
              size="icon"
              onClick={requestLocationPermission}
              disabled={geolocationLoading}
              className="border-purple-500/30 hover:bg-purple-500/20"
              title="Use my location"
            >
              {geolocationLoading ? (
                <motion.div animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: "linear" }}>
                  <MapPin className="w-5 h-5" />
                </motion.div>
              ) : (
                <MapPin className="w-5 h-5" />
              )}
            </Button>

            {/* Quick Menu Button */}
            <Button
              variant="outline"
              size="icon"
              onClick={() => setMenuOpen(!menuOpen)}
              className="border-purple-500/30 hover:bg-purple-500/20"
            >
              {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </Button>
          </div>

          {/* Search - Mobile */}
          <div className="md:hidden mt-3">
            <SearchAutocomplete 
              onLocationSelect={(city) => {
                setManualLocationSelected(true)
                setLocationInitialized(true)
                fetchWeather(city)
                setMenuOpen(false)
              }} 
            />
          </div>
        </div>
      </header>

      {/* Quick Menu Overlay */}
      <AnimatePresence>
        {menuOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40"
              onClick={() => setMenuOpen(false)}
            />
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 200 }}
              className="fixed right-0 top-0 bottom-0 w-80 bg-card border-l border-primary/30 z-50 overflow-y-auto"
            >
              <div className="p-6">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-xl font-bold">Quick Menu</h2>
                  <Button variant="ghost" size="icon" onClick={() => setMenuOpen(false)}>
                    <X className="w-5 h-5" />
                  </Button>
                </div>

                {/* User Profile Section or Login Button */}
                {currentUser ? (
                  <div className="mb-6 p-4 rounded-lg bg-primary/10 border border-primary/30">
                    <div className="flex items-center gap-3 mb-3">
                      <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center">
                        <User className="w-5 h-5 text-primary" />
                      </div>
                      <div className="flex-1">
                        <p className="font-semibold text-sm">{currentUser.full_name || "User"}</p>
                        <p className="text-xs text-muted-foreground">{currentUser.email}</p>
                        {!currentUser.email_verified && (
                          <Badge variant="outline" className="mt-1 text-[10px] border-yellow-500/50 text-yellow-500">
                            Email not verified
                          </Badge>
                        )}
                      </div>
                    </div>
                    <Button
                      onClick={handleLogout}
                      variant="outline"
                      size="sm"
                      className="w-full border-primary/30 hover:bg-primary/20"
                    >
                      <LogOut className="w-4 h-4 mr-2" />
                      Sign Out
                    </Button>
                  </div>
                ) : (
                  <div className="mb-6">
                    <Button
                      onClick={() => setShowAuthPage(true)}
                      className="w-full bg-primary hover:bg-primary/80"
                    >
                      <LogIn className="w-4 h-4 mr-2" />
                      Sign In / Sign Up
                    </Button>
                    <p className="text-xs text-center text-muted-foreground mt-2">
                      Sign in to save preferences and access personalized features
                    </p>
                  </div>
                )}

                <div className="space-y-2">
                  {pages.map((page, index) => {
                    const Icon = page.icon
                    const isActive = currentPage === page.id
                    
                    return (
                      <motion.button
                        key={page.id}
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: index * 0.05 }}
                        onClick={() => navigateTo(page.id)}
                        className={`w-full flex items-center gap-3 p-4 rounded-lg transition-all ${
                          isActive
                            ? "bg-primary/20 text-primary"
                            : "hover:bg-primary/10"
                        }`}
                      >
                        <Icon className="w-5 h-5" />
                        <span>{page.name}</span>
                      </motion.button>
                    )
                  })}
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <main className="container mx-auto px-4 py-8">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentPage}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.3 }}
          >
            <CurrentPageComponent weatherData={weatherData} loading={loadingWeather} navigateTo={navigateTo} pageParams={pageParams} location={location} />
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Weather Conversation Assistant */}
      <WeatherConversationAssistant 
        weatherData={weatherData}
        currentUser={currentUser}
        location={location}
      />
    </div>
  )
}

export default function App() {
  return (
    <SupabaseProvider>
      <AppContent />
    </SupabaseProvider>
  )
}

