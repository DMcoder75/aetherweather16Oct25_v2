import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { TrendingUp, Wind, Droplets, Gauge, Eye, CloudRain, Thermometer, Activity, BarChart3, Clock, AlertCircle } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card.jsx'
import { Badge } from '@/components/ui/badge.jsx'
import { Button } from '@/components/ui/button.jsx'
import SynopticChart from '@/components/SynopticChart.jsx'
import AnimatedWeatherMap from '@/components/AnimatedWeatherMap.jsx'
import DetailedCountryMap from '@/components/DetailedCountryMap.jsx'
import GeographicWeatherMap from '@/components/GeographicWeatherMap.jsx'
import { 
  generatePressureAnalysis, 
  generateWindAnalysis, 
  generateTemperatureAnalysis,
  generateHumidityAnalysis,
  generatePrecipitationAnalysis,
  generateSynopticAnalysis,
  detectWeatherPhenomena
} from '@/lib/aiWeatherAnalysis.js'

const DURATION_OPTIONS = [
  { id: '24h', label: '24 Hours', hours: 24 },
  { id: '2d', label: '2 Days', hours: 48 },
  { id: '1w', label: 'This Week', hours: 168 }
]

export default function DetailedAnalysisPage({ weatherData, loading, location }) {
  const [selectedDuration, setSelectedDuration] = useState('24h')
  const [analysisData, setAnalysisData] = useState(null)
  const [aiInsights, setAiInsights] = useState({
    pressure: null,
    wind: null,
    temperature: null,
    humidity: null,
    precipitation: null,
    synoptic: null,
    phenomena: []
  })
  const [loadingAI, setLoadingAI] = useState(false)

  useEffect(() => {
    if (weatherData) {
      analyzeWeatherData()
    }
  }, [weatherData, selectedDuration])

  const analyzeWeatherData = () => {
    if (!weatherData) return

    const duration = DURATION_OPTIONS.find(d => d.id === selectedDuration)
    const hours = Math.min(duration.hours, weatherData.hourly.time.length)
    
    // Extract data for selected duration
    const tempData = weatherData.hourly.temperature_2m.slice(0, hours)
    const humidityData = weatherData.hourly.relative_humidity_2m.slice(0, hours)
    const windData = weatherData.hourly.wind_speed_10m.slice(0, hours)
    const precipData = weatherData.hourly.precipitation.slice(0, hours)
    const cloudData = weatherData.hourly.cloud_cover.slice(0, hours)
    const visibilityData = weatherData.hourly.visibility ? weatherData.hourly.visibility.slice(0, hours) : []

    // Calculate statistics
    const analysis = {
      temperature: {
        current: weatherData.current.temperature_2m,
        avg: tempData.reduce((a, b) => a + b, 0) / tempData.length,
        min: Math.min(...tempData),
        max: Math.max(...tempData),
        trend: tempData[hours - 1] - tempData[0],
        volatility: calculateVolatility(tempData)
      },
      humidity: {
        current: weatherData.current.relative_humidity_2m,
        avg: humidityData.reduce((a, b) => a + b, 0) / humidityData.length,
        min: Math.min(...humidityData),
        max: Math.max(...humidityData),
        trend: humidityData[hours - 1] - humidityData[0]
      },
      wind: {
        current: weatherData.current.wind_speed_10m,
        avg: windData.reduce((a, b) => a + b, 0) / windData.length,
        max: Math.max(...windData),
        gusts: weatherData.current.wind_gusts_10m,
        direction: weatherData.current.wind_direction_10m
      },
      precipitation: {
        total: precipData.reduce((a, b) => a + b, 0),
        max: Math.max(...precipData),
        probability: weatherData.hourly.precipitation_probability ? 
          Math.max(...weatherData.hourly.precipitation_probability.slice(0, hours)) : 0
      },
      pressure: {
        current: weatherData.current.pressure_msl,
        trend: detectPressureTrend(weatherData)
      },
      cloudCover: {
        current: weatherData.current.cloud_cover,
        avg: cloudData.reduce((a, b) => a + b, 0) / cloudData.length
      },
      visibility: visibilityData.length > 0 ? {
        current: visibilityData[0],
        avg: visibilityData.reduce((a, b) => a + b, 0) / visibilityData.length,
        min: Math.min(...visibilityData)
      } : null
    }

    setAnalysisData(analysis)
    
    // Generate AI insights
    generateAIInsights(analysis)
  }
  
  const generateAIInsights = async (analysis) => {
    if (!weatherData || !analysis) return
    
    setLoadingAI(true)
    const duration = DURATION_OPTIONS.find(d => d.id === selectedDuration)
    
    try {
      // Generate all AI analyses in parallel
      const [pressure, wind, temperature, humidity, precipitation, synoptic, phenomena] = await Promise.all([
        generatePressureAnalysis(analysis.pressure, weatherData),
        generateWindAnalysis(analysis.wind, weatherData),
        generateTemperatureAnalysis(analysis.temperature, weatherData),
        generateHumidityAnalysis(analysis.humidity, weatherData),
        generatePrecipitationAnalysis(analysis.precipitation, weatherData),
        generateSynopticAnalysis(weatherData, duration.label),
        detectWeatherPhenomena(weatherData)
      ])
      
      setAiInsights({
        pressure,
        wind,
        temperature,
        humidity,
        precipitation,
        synoptic,
        phenomena
      })
    } catch (error) {
      console.error('Error generating AI insights:', error)
    } finally {
      setLoadingAI(false)
    }
  }

  const calculateVolatility = (data) => {
    const changes = []
    for (let i = 1; i < data.length; i++) {
      changes.push(Math.abs(data[i] - data[i - 1]))
    }
    return changes.reduce((a, b) => a + b, 0) / changes.length
  }

  const detectPressureTrend = (data) => {
    // Simple pressure trend detection
    const current = data.current.pressure_msl
    if (current > 1020) return 'rising'
    if (current < 1000) return 'falling'
    return 'stable'
  }

  const getWindDirection = (degrees) => {
    const directions = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW']
    const index = Math.round(degrees / 45) % 8
    return directions[index]
  }

  const getPressureStatus = (pressure) => {
    if (pressure > 1020) return { status: 'High', color: 'text-green-400', desc: 'Stable weather expected' }
    if (pressure < 1000) return { status: 'Low', color: 'text-red-400', desc: 'Unsettled weather possible' }
    return { status: 'Normal', color: 'text-blue-400', desc: 'Moderate conditions' }
  }

  if (loading || !analysisData) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
          className="w-16 h-16 border-4 border-purple-500 border-t-transparent rounded-full"
        />
      </div>
    )
  }

  const pressureInfo = getPressureStatus(analysisData.pressure.current)

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="space-y-6"
    >
      {/* Page Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-lg bg-gradient-to-br from-purple-600 to-pink-600">
            <BarChart3 className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-3xl font-bold bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
              Detailed Analysis
            </h1>
            <p className="text-base font-semibold text-primary/90 mt-1">{location}</p>
          </div>
        </div>

        {/* Duration Selector */}
        <div className="flex gap-2">
          {DURATION_OPTIONS.map((option) => (
            <Button
              key={option.id}
              variant={selectedDuration === option.id ? 'default' : 'outline'}
              size="sm"
              onClick={() => setSelectedDuration(option.id)}
              className={selectedDuration === option.id ? 'bg-purple-600 hover:bg-purple-700' : 'border-purple-500/30'}
            >
              <Clock className="w-4 h-4 mr-2" />
              {option.label}
            </Button>
          ))}
        </div>
      </div>

      {/* Synoptic Overview */}
      {aiInsights.synoptic && (
        <Card className="border-purple-500/30 bg-gradient-to-br from-purple-950/50 to-indigo-950/50">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Activity className="w-5 h-5 text-purple-400" />
              <CardTitle>Synoptic Analysis</CardTitle>
              <Badge variant="outline" className="ml-auto border-purple-400/50 text-purple-300">
                AI-Enhanced
              </Badge>
            </div>
            <CardDescription>Professional meteorological overview</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="p-4 rounded-lg bg-purple-900/20 border border-purple-500/20">
              <p className="text-sm leading-relaxed text-gray-200">{aiInsights.synoptic}</p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Weather Phenomena Detection */}
      {aiInsights.phenomena && aiInsights.phenomena.length > 0 && (
        <Card className="border-yellow-500/30 bg-gradient-to-br from-yellow-950/30 to-orange-950/30">
          <CardHeader>
            <div className="flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-yellow-400" />
              <CardTitle>Detected Weather Phenomena</CardTitle>
              <Badge variant="outline" className="ml-auto border-yellow-400/50 text-yellow-300">
                {aiInsights.phenomena.length} Detected
              </Badge>
            </div>
            <CardDescription>AI-identified atmospheric features</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-3">
              {aiInsights.phenomena.map((phenomenon, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.1 }}
                  className="p-4 rounded-lg bg-yellow-900/20 border border-yellow-500/20"
                >
                  <h4 className="font-semibold text-yellow-300 mb-1">{phenomenon.phenomenon}</h4>
                  <p className="text-sm text-gray-300 mb-2">{phenomenon.explanation}</p>
                  <p className="text-xs text-yellow-400/80">Impact: {phenomenon.impact}</p>
                </motion.div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Temperature Analysis */}
      <Card className="border-purple-500/30 overflow-hidden">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Thermometer className="w-5 h-5 text-purple-400" />
              <CardTitle>Temperature Dynamics</CardTitle>
            </div>
            <Badge variant="outline" className="border-purple-500/30">
              {analysisData.temperature.trend > 0 ? '↑' : '↓'} {Math.abs(analysisData.temperature.trend).toFixed(1)}°C
            </Badge>
          </div>
          <CardDescription>Thermal behavior and variations</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <MetricCard
              label="Current"
              value={`${analysisData.temperature.current.toFixed(1)}°C`}
              icon={<Thermometer className="w-4 h-4" />}
              color="text-purple-400"
            />
            <MetricCard
              label="Average"
              value={`${analysisData.temperature.avg.toFixed(1)}°C`}
              icon={<Activity className="w-4 h-4" />}
              color="text-blue-400"
            />
            <MetricCard
              label="Range"
              value={`${analysisData.temperature.min.toFixed(1)}° - ${analysisData.temperature.max.toFixed(1)}°C`}
              icon={<TrendingUp className="w-4 h-4" />}
              color="text-green-400"
            />
            <MetricCard
              label="Volatility"
              value={`${analysisData.temperature.volatility.toFixed(2)}°C/h`}
              icon={<Activity className="w-4 h-4" />}
              color="text-orange-400"
            />
          </div>
          
          <AnimatedProgressBar
            label="Temperature Trend"
            value={analysisData.temperature.current}
            min={analysisData.temperature.min}
            max={analysisData.temperature.max}
            color="from-blue-500 via-purple-500 to-red-500"
          />
          
          {/* AI Analysis */}
          {aiInsights.temperature && (
            <div className="p-4 rounded-lg bg-gradient-to-r from-purple-900/30 to-pink-900/30 border border-purple-500/30">
              <div className="flex items-center gap-2 mb-2">
                <Activity className="w-4 h-4 text-purple-400" />
                <span className="text-xs font-semibold text-purple-300">AI Meteorological Analysis</span>
              </div>
              <p className="text-sm text-gray-200 leading-relaxed">{aiInsights.temperature}</p>
            </div>
          )}
          
          {/* Temperature Map with Data */}
          <div className="mt-4">
            <h4 className="text-sm font-medium text-muted-foreground mb-3">Temperature Distribution Map Animation</h4>
            <GeographicWeatherMap 
              weatherData={weatherData}
              location={location}
              mapType="temperature"
            />
          </div>
        </CardContent>
      </Card>

      {/* Wind Analysis */}
      <Card className="border-purple-500/30 overflow-hidden">
        <CardHeader>
          <div className="flex items-center gap-2">
            <Wind className="w-5 h-5 text-cyan-400" />
            <CardTitle>Wind Patterns</CardTitle>
          </div>
          <CardDescription>Air movement and direction</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <MetricCard
              label="Current Speed"
              value={`${analysisData.wind.current.toFixed(1)} km/h`}
              icon={<Wind className="w-4 h-4" />}
              color="text-cyan-400"
            />
            <MetricCard
              label="Average"
              value={`${analysisData.wind.avg.toFixed(1)} km/h`}
              icon={<Activity className="w-4 h-4" />}
              color="text-blue-400"
            />
            <MetricCard
              label="Gusts"
              value={`${analysisData.wind.gusts.toFixed(1)} km/h`}
              icon={<Wind className="w-4 h-4" />}
              color="text-red-400"
            />
            <MetricCard
              label="Direction"
              value={getWindDirection(analysisData.wind.direction)}
              icon={<div className="w-4 h-4 flex items-center justify-center text-xs font-bold">↑</div>}
              color="text-purple-400"
              rotation={analysisData.wind.direction}
            />
          </div>

          <AnimatedProgressBar
            label="Wind Intensity"
            value={analysisData.wind.current}
            min={0}
            max={analysisData.wind.max}
            color="from-cyan-500 to-blue-600"
          />
          
          {/* AI Analysis */}
          {aiInsights.wind && (
            <div className="p-4 rounded-lg bg-gradient-to-r from-cyan-900/30 to-blue-900/30 border border-cyan-500/30">
              <div className="flex items-center gap-2 mb-2">
                <Wind className="w-4 h-4 text-cyan-400" />
                <span className="text-xs font-semibold text-cyan-300">AI Meteorological Analysis</span>
              </div>
              <p className="text-sm text-gray-200 leading-relaxed">{aiInsights.wind}</p>
            </div>
          )}
          
          {/* Wind Map with Data */}
          <div className="mt-4">
            <h4 className="text-sm font-medium text-muted-foreground mb-3">Wind Flow Pattern Map Animation</h4>
            <GeographicWeatherMap 
              weatherData={weatherData}
              location={location}
              mapType="wind"
            />
          </div>
        </CardContent>
      </Card>

      {/* Humidity & Precipitation */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="border-purple-500/30">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Droplets className="w-5 h-5 text-blue-400" />
              <CardTitle>Humidity Levels</CardTitle>
            </div>
            <CardDescription>Atmospheric moisture content</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <MetricCard
                label="Current"
                value={`${analysisData.humidity.current}%`}
                icon={<Droplets className="w-4 h-4" />}
                color="text-blue-400"
              />
              <MetricCard
                label="Average"
                value={`${analysisData.humidity.avg.toFixed(1)}%`}
                icon={<Activity className="w-4 h-4" />}
                color="text-cyan-400"
              />
            </div>
            <AnimatedProgressBar
              label="Humidity Level"
              value={analysisData.humidity.current}
              min={0}
              max={100}
              color="from-blue-400 to-cyan-600"
            />
            
            {/* AI Analysis */}
            {aiInsights.humidity && (
              <div className="p-4 rounded-lg bg-gradient-to-r from-blue-900/30 to-cyan-900/30 border border-blue-500/30">
                <div className="flex items-center gap-2 mb-2">
                  <Droplets className="w-4 h-4 text-blue-400" />
                  <span className="text-xs font-semibold text-blue-300">AI Analysis</span>
                </div>
                <p className="text-sm text-gray-200 leading-relaxed">{aiInsights.humidity}</p>
              </div>
            )}
            
            {/* Synoptic Humidity Chart */}
            <div className="mt-4">
              <h4 className="text-sm font-medium text-muted-foreground mb-3">Humidity Distribution</h4>
              <SynopticChart 
                type="humidity" 
                data={analysisData.humidity}
                width={400}
                height={250}
              />
            </div>
          </CardContent>
        </Card>

        <Card className="border-purple-500/30">
          <CardHeader>
            <div className="flex items-center gap-2">
              <CloudRain className="w-5 h-5 text-indigo-400" />
              <CardTitle>Precipitation</CardTitle>
            </div>
            <CardDescription>Rainfall analysis</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <MetricCard
                label="Total"
                value={`${analysisData.precipitation.total.toFixed(1)} mm`}
                icon={<CloudRain className="w-4 h-4" />}
                color="text-indigo-400"
              />
              <MetricCard
                label="Probability"
                value={`${analysisData.precipitation.probability}%`}
                icon={<Activity className="w-4 h-4" />}
                color="text-purple-400"
              />
            </div>
            <AnimatedProgressBar
              label="Rain Probability"
              value={analysisData.precipitation.probability}
              min={0}
              max={100}
              color="from-indigo-400 to-purple-600"
            />
            
            {/* AI Analysis */}
            {aiInsights.precipitation && (
              <div className="p-4 rounded-lg bg-gradient-to-r from-indigo-900/30 to-purple-900/30 border border-indigo-500/30">
                <div className="flex items-center gap-2 mb-2">
                  <CloudRain className="w-4 h-4 text-indigo-400" />
                  <span className="text-xs font-semibold text-indigo-300">AI Analysis</span>
                </div>
                <p className="text-sm text-gray-200 leading-relaxed">{aiInsights.precipitation}</p>
              </div>
            )}
            
            {/* Synoptic Precipitation Chart */}
            <div className="mt-4">
              <h4 className="text-sm font-medium text-muted-foreground mb-3">Precipitation Pattern</h4>
              <SynopticChart 
                type="precipitation" 
                data={analysisData.precipitation}
                width={400}
                height={250}
              />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Atmospheric Pressure */}
      <Card className="border-purple-500/30">
        <CardHeader>
          <div className="flex items-center gap-2">
            <Gauge className="w-5 h-5 text-green-400" />
            <CardTitle>Atmospheric Pressure</CardTitle>
          </div>
          <CardDescription>Barometric conditions and trends</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <MetricCard
              label="Current Pressure"
              value={`${analysisData.pressure.current.toFixed(1)} hPa`}
              icon={<Gauge className="w-4 h-4" />}
              color="text-green-400"
            />
            <MetricCard
              label="Status"
              value={pressureInfo.status}
              icon={<Activity className="w-4 h-4" />}
              color={pressureInfo.color}
            />
            <MetricCard
              label="Trend"
              value={analysisData.pressure.trend.charAt(0).toUpperCase() + analysisData.pressure.trend.slice(1)}
              icon={<TrendingUp className="w-4 h-4" />}
              color="text-purple-400"
            />
          </div>
          <div className="p-4 rounded-lg bg-purple-950/30 border border-purple-500/20">
            <p className="text-sm text-muted-foreground">{pressureInfo.desc}</p>
          </div>
          
          {/* AI Analysis */}
          {aiInsights.pressure && (
            <div className="p-4 rounded-lg bg-gradient-to-r from-green-900/30 to-emerald-900/30 border border-green-500/30">
              <div className="flex items-center gap-2 mb-2">
                <Gauge className="w-4 h-4 text-green-400" />
                <span className="text-xs font-semibold text-green-300">AI Meteorological Analysis</span>
              </div>
              <p className="text-sm text-gray-200 leading-relaxed">{aiInsights.pressure}</p>
            </div>
          )}
          
          {/* Pressure Map with Data */}
          <div className="mt-4">
            <h4 className="text-sm font-medium text-muted-foreground mb-3">Pressure System Map Animation</h4>
            <GeographicWeatherMap 
              weatherData={weatherData}
              location={location}
              mapType="pressure"
            />
          </div>
        </CardContent>
      </Card>

      {/* Cloud Cover */}
      <Card className="border-purple-500/30">
        <CardHeader>
          <div className="flex items-center gap-2">
            <Eye className="w-5 h-5 text-gray-400" />
            <CardTitle>Cloud Coverage</CardTitle>
          </div>
          <CardDescription>Sky conditions and visibility</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <MetricCard
              label="Current Cover"
              value={`${analysisData.cloudCover.current}%`}
              icon={<Eye className="w-4 h-4" />}
              color="text-gray-400"
            />
            <MetricCard
              label="Average"
              value={`${analysisData.cloudCover.avg.toFixed(1)}%`}
              icon={<Activity className="w-4 h-4" />}
              color="text-slate-400"
            />
          </div>
          <AnimatedProgressBar
            label="Cloud Cover"
            value={analysisData.cloudCover.current}
            min={0}
            max={100}
            color="from-gray-400 to-slate-600"
          />
        </CardContent>
      </Card>
    </motion.div>
  )
}

function MetricCard({ label, value, icon, color, rotation }) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      className="p-4 rounded-lg bg-card/50 border border-purple-500/20"
    >
      <div className="flex items-center gap-2 mb-2">
        <div className={color} style={rotation ? { transform: `rotate(${rotation}deg)` } : {}}>
          {icon}
        </div>
        <span className="text-xs text-muted-foreground">{label}</span>
      </div>
      <div className={`text-lg font-bold ${color}`}>{value}</div>
    </motion.div>
  )
}

function AnimatedProgressBar({ label, value, min, max, color }) {
  const percentage = ((value - min) / (max - min)) * 100

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-sm">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-semibold">{value.toFixed(1)}</span>
      </div>
      <div className="h-3 bg-purple-950/50 rounded-full overflow-hidden">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${Math.min(100, Math.max(0, percentage))}%` }}
          transition={{ duration: 1, ease: "easeOut" }}
          className={`h-full bg-gradient-to-r ${color} rounded-full relative`}
        >
          <motion.div
            animate={{ x: [0, 10, 0] }}
            transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
            className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent"
          />
        </motion.div>
      </div>
    </div>
  )
}

