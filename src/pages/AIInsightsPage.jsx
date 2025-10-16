import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { 
  Brain, Sparkles, TrendingUp, AlertTriangle, Loader2, Zap, Thermometer, Droplets, Wind, Cloud,
  TrendingDown, Sun, Snowflake, Activity, CloudRain, CloudDrizzle, Smile, Car, Flame,
  CheckCircle2, AlertCircle, Info, Target, Calendar, Clock, Gauge
} from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card.jsx'
import { Button } from '@/components/ui/button.jsx'
import { Badge } from '@/components/ui/badge.jsx'
import { Progress } from '@/components/ui/progress.jsx'
import { LineChart, Line, BarChart, Bar, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts'
import { dalsiaiGenerateText } from '../lib/dalsiApi.js'
import { analyzeWeatherPatterns } from '../lib/weatherPatternRecognition.js'
import { calculateComfortIndex, getComfortLevel } from '../lib/comfortIndex.js'
import { analyzeWeatherTrends } from '../lib/weatherTrendAnalysis.js'
import { forecastWeatherImpacts, getImpactSeverityColor, getImpactSeverityBadge } from '../lib/weatherImpactForecasting.js'

const iconMap = {
  CloudRain, CloudDrizzle, Sun, Wind, Droplets, Cloud, TrendingUp, TrendingDown,
  Zap, Thermometer, Snowflake, Activity, Smile, Car, Flame
}

function AIInsightsPage({ weatherData, loading, location }) {
  const [aiInsight, setAiInsight] = useState('')
  const [aiLoading, setAiLoading] = useState(false)
  const [detailedAnalysis, setDetailedAnalysis] = useState('')
  const [rapidChanges, setRapidChanges] = useState([])
  const [hourlyTrendData, setHourlyTrendData] = useState([])
  
  // New feature states
  const [weatherPatterns, setWeatherPatterns] = useState({ patterns: [] })
  const [comfortData, setComfortData] = useState(null)
  const [trendAnalysis, setTrendAnalysis] = useState(null)
  const [impactForecast, setImpactForecast] = useState({ impacts: [] })
  const [expandedImpact, setExpandedImpact] = useState(null)

  useEffect(() => {
    if (weatherData) {
      generateQuickInsight()
      detectRapidChanges()
      prepareHourlyTrendData()
      
      // Initialize new features
      analyzePatterns()
      calculateComfort()
      analyzeTrends()
      forecastImpacts()
    }
  }, [weatherData])

  // Existing functions
  const generateQuickInsight = () => {
    if (!weatherData) return

    const { current, daily } = weatherData
    const temp = current.temperature_2m
    const humidity = current.relative_humidity_2m
    const windSpeed = current.wind_speed_10m
    const precipitation = current.precipitation

    let insight = ''

    if (temp > 30) {
      insight = `🌡️ **High Temperature Alert**: Current temperature is ${temp.toFixed(1)}°C. The warm air mass is creating thermal expansion, leading to increased atmospheric pressure. UV index is ${daily.uv_index_max[0].toFixed(1)}. Stay hydrated, use sunscreen, and avoid prolonged sun exposure during peak hours.`
    } else if (temp < 5) {
      insight = `❄️ **Cold Weather Advisory**: Temperature has dropped to ${temp.toFixed(1)}°C. A polar air mass has moved into the region, bringing dense, cold air. Wind chill factor makes it feel like ${current.apparent_temperature.toFixed(1)}°C. Dress in layers and watch for ice formation on roads.`
    } else if (precipitation > 0) {
      insight = `🌧️ **Active Precipitation**: Currently experiencing ${precipitation}mm of precipitation. Moisture-laden air is rising and cooling, causing water vapor to condense. Visibility may be reduced. Expect wet conditions and potential localized flooding in low-lying areas.`
    } else if (windSpeed > 20) {
      insight = `💨 **Strong Wind Warning**: Wind speeds reaching ${windSpeed.toFixed(1)} km/h with gusts up to ${current.wind_gusts_10m.toFixed(1)} km/h. Pressure gradients are driving rapid air movement from ${current.wind_direction_10m}°. Secure loose objects and exercise caution outdoors, especially in exposed areas.`
    } else if (humidity > 80) {
      insight = `💧 **High Humidity Conditions**: Humidity levels at ${humidity}%. The air is saturated with moisture, reducing evaporation rates and making it feel warmer than actual temperature. Expect muggy conditions and potential fog formation during cooler hours.`
    } else {
      insight = `✨ **Favorable Conditions**: Atmospheric pressure is stable at ${current.pressure_msl.toFixed(0)} hPa with balanced temperature (${temp.toFixed(1)}°C) and moderate humidity (${humidity}%). Cloud cover at ${current.cloud_cover}%. Ideal conditions for outdoor activities.`
    }

    setAiInsight(insight)
  }

  const detectRapidChanges = () => {
    if (!weatherData) return

    const changes = []
    const { hourly } = weatherData
    const hoursToCheck = 24

    for (let i = 1; i < Math.min(hoursToCheck, hourly.temperature_2m.length); i++) {
      const tempChange = Math.abs(hourly.temperature_2m[i] - hourly.temperature_2m[i - 1])
      const precipChange = Math.abs(hourly.precipitation_probability[i] - hourly.precipitation_probability[i - 1])

      if (tempChange > 5) {
        changes.push({
          hour: i,
          type: 'temperature',
          description: `Rapid ${hourly.temperature_2m[i] > hourly.temperature_2m[i - 1] ? 'rise' : 'drop'} of ${tempChange.toFixed(1)}°C`,
          severity: tempChange > 10 ? 'severe' : 'moderate',
          severityValue: tempChange > 10 ? 2 : 1,
          time: new Date(hourly.time[i]).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
        })
      }

      if (precipChange > 30) {
        changes.push({
          hour: i,
          type: 'precipitation',
          description: `Precipitation probability ${hourly.precipitation_probability[i] > hourly.precipitation_probability[i - 1] ? 'increasing' : 'decreasing'} by ${precipChange}%`,
          severity: hourly.precipitation_probability[i] > 70 ? 'moderate' : 'normal',
          severityValue: hourly.precipitation_probability[i] > 70 ? 1 : 0,
          time: new Date(hourly.time[i]).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
        })
      }
    }

    setRapidChanges(changes.slice(0, 5))
  }

  const prepareHourlyTrendData = () => {
    if (!weatherData) return
    const { hourly } = weatherData
    const data = hourly.time.slice(0, 24).map((time, index) => ({
      name: new Date(time).toLocaleTimeString('en-US', { hour: '2-digit' }),
      Temperature: hourly.temperature_2m[index],
      Precipitation: hourly.precipitation_probability[index],
      WindSpeed: hourly.wind_speed_10m[index],
      CloudCover: hourly.cloud_cover[index]
    }))
    setHourlyTrendData(data)
  }

  const generateDetailedAnalysis = async () => {
    if (!weatherData) return

    setAiLoading(true)
    setDetailedAnalysis('')

    const { current, daily, hourly } = weatherData
    
    const prompt = `Analyze the following weather data for ${location} and provide detailed meteorological insights:

Current Conditions:
- Temperature: ${current.temperature_2m}°C (feels like ${current.apparent_temperature}°C)
- Humidity: ${current.relative_humidity_2m}%
- Wind: ${current.wind_speed_10m} km/h from ${current.wind_direction_10m}°
- Pressure: ${current.pressure_msl} hPa
- Cloud Cover: ${current.cloud_cover}%
- Precipitation: ${current.precipitation}mm

Next 24 Hours Trend:
- Temperature range: ${Math.min(...hourly.temperature_2m.slice(0, 24))}°C to ${Math.max(...hourly.temperature_2m.slice(0, 24))}°C
- Max precipitation probability: ${Math.max(...hourly.precipitation_probability.slice(0, 24))}%
- Max UV index: ${daily.uv_index_max[0]}

Provide a comprehensive analysis with these EXACT section headers:

[ATMOSPHERIC ANALYSIS]
<Detailed atmospheric analysis here>

[DAILY ACTIVITIES]
<Impact on daily activities here>

[HEALTH & SAFETY]
<Health and safety recommendations here>

[24-48 HOUR OUTLOOK]
<What to expect in the next 24-48 hours here>

Use the exact section headers shown above.`

    try {
      const response = await dalsiaiGenerateText(prompt, 1200)
      if (response && response.response) {
        const cleanedResponse = response.response
          .replace(/\.�/g, '.')
          .replace(/�/g, '')
          .trim()
        setDetailedAnalysis(cleanedResponse)
      } else {
        setDetailedAnalysis('Unable to generate detailed analysis at this time. Please try again.')
      }
    } catch (error) {
      console.error('Error generating AI analysis:', error)
      setDetailedAnalysis('Error connecting to AI service. Please check your connection and try again.')
    } finally {
      setAiLoading(false)
    }
  }

  // New feature functions
  const analyzePatterns = () => {
    try {
      const patterns = analyzeWeatherPatterns(weatherData, location)
      setWeatherPatterns(patterns || { patterns: [] })
    } catch (error) {
      console.error('Error analyzing patterns:', error)
      setWeatherPatterns({ patterns: [] })
    }
  }

  const calculateComfort = () => {
    try {
      const comfort = calculateComfortIndex(weatherData)
      setComfortData(comfort)
    } catch (error) {
      console.error('Error calculating comfort:', error)
      setComfortData(null)
    }
  }

  const analyzeTrends = () => {
    try {
      const trends = analyzeWeatherTrends(weatherData, location)
      setTrendAnalysis(trends)
    } catch (error) {
      console.error('Error analyzing trends:', error)
      setTrendAnalysis(null)
    }
  }

  const forecastImpacts = () => {
    try {
      const impacts = forecastWeatherImpacts(weatherData, location)
      setImpactForecast(impacts || { impacts: [] })
    } catch (error) {
      console.error('Error forecasting impacts:', error)
      setImpactForecast({ impacts: [] })
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
          className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full"
        />
      </div>
    )
  }

  if (!weatherData) {
    return (
      <Card className="max-w-md mx-auto border-accent/30 bg-card/80 backdrop-blur-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertCircle className="w-5 h-5 text-accent" />
            Location Not Found
          </CardTitle>
          <CardDescription>Please search for a location first</CardDescription>
        </CardHeader>
      </Card>
    )
  }

  const comfortLevel = comfortData ? getComfortLevel(comfortData.currentComfort) : null

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="space-y-6"
    >
      {/* Page Header */}
      <div className="flex items-center gap-3">
        <div className="p-3 rounded-lg bg-primary/20 border border-primary/30">
          <Brain className="w-6 h-6 text-primary" />
        </div>
        <div>
          <h1 className="text-3xl font-bold text-primary">AI Weather Insights</h1>
          <p className="text-base font-semibold text-primary/90 mt-1">{location}</p>
        </div>
      </div>

      {/* Quick AI Insight */}
      <Card className="border-primary/50 bg-card/80 backdrop-blur-sm">
        <CardHeader>
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-primary" />
            <CardTitle>Current Conditions Analysis</CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-sm leading-relaxed text-foreground"
          >
            {aiInsight}
          </motion.p>
        </CardContent>
      </Card>

      {/* NEW FEATURE 1: Weather Pattern Recognition */}
      {weatherPatterns.patterns.length > 0 && (
        <Card className="border-primary/40 bg-card/80 backdrop-blur-sm">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Target className="w-5 h-5 text-primary" />
              <CardTitle>Weather Pattern Recognition</CardTitle>
            </div>
            <CardDescription>AI-detected patterns and predictions based on current conditions</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {weatherPatterns.patterns.map((pattern, index) => {
                const IconComponent = iconMap[pattern.icon] || Info
                return (
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.1 }}
                    className="p-4 rounded-lg border border-primary/20 bg-background/30 hover:bg-background/50 transition-colors"
                  >
                    <div className="flex items-start gap-3">
                      <div className="p-2 rounded-lg bg-primary/20 border border-primary/30 mt-0.5">
                        <IconComponent className="w-5 h-5 text-primary" />
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <h4 className="font-semibold text-foreground">{pattern.title}</h4>
                          <Badge variant="outline" className="border-primary/30 text-primary text-xs">
                            {pattern.type}
                          </Badge>
                          <Badge variant="outline" className="border-accent/30 text-accent text-xs">
                            {pattern.confidence}% confidence
                          </Badge>
                        </div>
                        <p className="text-sm text-muted-foreground mb-2">{pattern.description}</p>
                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                          <Clock className="w-3 h-3" />
                          <span>{pattern.timeframe}</span>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* NEW FEATURE 2: Predictive Comfort Index */}
      {comfortData && (
        <Card className="border-primary/40 bg-card/80 backdrop-blur-sm">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Gauge className="w-5 h-5 text-primary" />
              <CardTitle>Predictive Comfort Index</CardTitle>
            </div>
            <CardDescription>Personalized comfort analysis based on multiple weather factors</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Current Comfort Score */}
              <motion.div 
                className="flex flex-col items-center justify-center p-6 rounded-lg border border-primary/20 bg-background/30"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.5 }}
              >
                <div className="relative w-32 h-32 mb-4">
                  <svg className="w-full h-full transform -rotate-90">
                    <circle
                      cx="64"
                      cy="64"
                      r="56"
                      stroke="currentColor"
                      strokeWidth="8"
                      fill="none"
                      className="text-muted/20"
                    />
                    <motion.circle
                      cx="64"
                      cy="64"
                      r="56"
                      stroke="currentColor"
                      strokeWidth="8"
                      fill="none"
                      className={comfortLevel?.color || 'text-primary'}
                      strokeLinecap="round"
                      initial={{ strokeDasharray: '0 351.86' }}
                      animate={{ strokeDasharray: `${(comfortData.currentComfort / 100) * 351.86} 351.86` }}
                      transition={{ duration: 1.5, ease: 'easeOut' }}
                    />
                  </svg>
                  <motion.div 
                    className="absolute inset-0 flex flex-col items-center justify-center"
                    initial={{ opacity: 0, rotate: -180 }}
                    animate={{ opacity: 1, rotate: 0 }}
                    transition={{ duration: 1, delay: 0.3, ease: 'easeOut' }}
                  >
                    <motion.span 
                      className="text-3xl font-bold text-foreground"
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{ duration: 0.5, delay: 0.8, type: 'spring', stiffness: 200 }}
                    >
                      {comfortData.currentComfort}
                    </motion.span>
                    <span className="text-xs text-muted-foreground">/ 100</span>
                  </motion.div>
                </div>
                <h3 className={`text-lg font-bold ${comfortLevel?.color || 'text-primary'} mb-1`}>
                  {comfortLevel?.level || 'Good'}
                </h3>
                <p className="text-xs text-center text-muted-foreground">
                  {comfortLevel?.description || 'Comfortable conditions'}
                </p>
              </motion.div>

              {/* Factor Breakdown */}
              <div className="lg:col-span-2 space-y-3">
                <h4 className="font-semibold text-sm text-foreground mb-3">Comfort Factors</h4>
                {Object.entries(comfortData.factors).map(([key, factor]) => (
                  <div key={key} className="space-y-1">
                    <div className="flex items-center justify-between text-sm">
                      <span className="capitalize text-foreground">{key}</span>
                      <span className="text-muted-foreground">{factor.score}/100</span>
                    </div>
                    <Progress value={factor.score} className="h-2" />
                    <p className="text-xs text-muted-foreground">{factor.impact}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Optimal Time Windows */}
            {comfortData.optimalWindows.length > 0 && (
              <div className="mt-6 pt-6 border-t border-primary/20">
                <h4 className="font-semibold text-sm text-foreground mb-3 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-primary" />
                  Optimal Time Windows
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {comfortData.optimalWindows.map((window, index) => (
                    <div key={index} className="p-3 rounded-lg border border-green-500/30 bg-green-950/10">
                      <div className="flex items-center gap-2 mb-2">
                        <Clock className="w-4 h-4 text-green-400" />
                        <span className="text-sm font-semibold text-green-400">
                          {window.start} - {window.end}
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground mb-1">{window.activity}</p>
                      <div className="flex items-center gap-1">
                        <span className="text-xs text-green-400">Comfort: {window.score}/100</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 24-Hour Comfort Timeline */}
            <div className="mt-6 pt-6 border-t border-primary/20">
              <h4 className="font-semibold text-sm text-foreground mb-3">24-Hour Comfort Forecast</h4>
              <ResponsiveContainer width="100%" height={200}>
                <AreaChart data={comfortData.forecast} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="comfortGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.8}/>
                      <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0.1}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#444" />
                  <XAxis 
                    dataKey="time" 
                    stroke="#888" 
                    tick={{ fill: '#aaa', fontSize: 11 }}
                  />
                  <YAxis 
                    stroke="#888" 
                    tick={{ fill: '#aaa', fontSize: 11 }}
                    domain={[0, 100]} 
                  />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: 'hsl(var(--card))', 
                      border: '1px solid hsl(var(--primary) / 0.3)', 
                      borderRadius: '8px',
                      color: 'hsl(var(--foreground))'
                    }} 
                  />
                  <Area 
                    type="monotone" 
                    dataKey="score" 
                    stroke="hsl(var(--primary))" 
                    strokeWidth={2}
                    fillOpacity={1} 
                    fill="url(#comfortGradient)" 
                    name="Comfort Score"
                    dot={{ fill: 'hsl(var(--primary))', r: 3 }}
                    activeDot={{ r: 6, fill: 'hsl(var(--primary))', stroke: 'hsl(var(--background))', strokeWidth: 2 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Hourly Trends Visualization */}
      {hourlyTrendData.length > 0 && (
        <Card className="border-primary/30 bg-card/80 backdrop-blur-sm">
          <CardHeader>
            <div className="flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-primary" />
              <CardTitle>Next 24-Hour Trends</CardTitle>
            </div>
            <CardDescription>Temperature, Precipitation, Wind, and Cloud Cover</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={hourlyTrendData} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--muted-foreground) / 0.2)" />
                <XAxis 
                  dataKey="name" 
                  stroke="hsl(var(--muted-foreground) / 0.7)" 
                  style={{ fontSize: '11px', fill: 'hsl(var(--muted-foreground))' }} 
                />
                <YAxis 
                  yAxisId="left" 
                  stroke="hsl(var(--muted-foreground) / 0.7)" 
                  style={{ fontSize: '11px', fill: 'hsl(var(--muted-foreground))' }} 
                  label={{ value: 'Temp (°C)', angle: -90, position: 'insideLeft', fill: 'hsl(var(--muted-foreground))' }} 
                />
                <YAxis 
                  yAxisId="right" 
                  orientation="right" 
                  stroke="hsl(var(--muted-foreground) / 0.7)" 
                  style={{ fontSize: '11px', fill: 'hsl(var(--muted-foreground))' }} 
                  label={{ value: 'Precip (%)', angle: 90, position: 'insideRight', fill: 'hsl(var(--muted-foreground))' }} 
                />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: 'hsl(var(--card))', 
                    border: '1px solid hsl(var(--primary) / 0.3)', 
                    borderRadius: '8px',
                    color: 'hsl(var(--foreground))'
                  }} 
                />
                <Legend wrapperStyle={{ color: 'hsl(var(--foreground))' }} />
                <Line yAxisId="left" type="monotone" dataKey="Temperature" stroke="#a78bfa" strokeWidth={2} dot={{ fill: '#a78bfa', r: 3 }} activeDot={{ r: 6 }} name="Temperature" />
                <Line yAxisId="right" type="monotone" dataKey="Precipitation" stroke="#ef4444" strokeWidth={2} dot={{ fill: '#ef4444', r: 3 }} activeDot={{ r: 6 }} name="Precipitation" />
                <Line yAxisId="left" type="monotone" dataKey="WindSpeed" stroke="#06b6d4" strokeWidth={2} dot={{ fill: '#06b6d4', r: 2 }} name="Wind (km/h)" />
                <Line yAxisId="right" type="monotone" dataKey="CloudCover" stroke="#94a3b8" strokeWidth={2} dot={{ fill: '#94a3b8', r: 2 }} name="Cloud Cover (%)" />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      {/* NEW FEATURE 3: Weather Trend Analysis */}
      {trendAnalysis && trendAnalysis.insights.length > 0 && (
        <Card className="border-primary/40 bg-card/80 backdrop-blur-sm">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Calendar className="w-5 h-5 text-primary" />
              <CardTitle>Weather Trend Analysis</CardTitle>
            </div>
            <CardDescription>Weekly trends and comparative insights</CardDescription>
          </CardHeader>
          <CardContent>
            {/* Weekly Comparison Summary */}
            {trendAnalysis.weeklyComparison && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                <div className="p-4 rounded-lg border border-primary/20 bg-background/30">
                  <div className="flex items-center gap-2 mb-2">
                    <Thermometer className="w-4 h-4 text-primary" />
                    <span className="text-sm font-semibold text-foreground">Temperature</span>
                  </div>
                  <p className="text-2xl font-bold text-primary mb-1">
                    {trendAnalysis.weeklyComparison.temperature.summary}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {trendAnalysis.weeklyComparison.temperature.percentage.toFixed(0)}% change this week
                  </p>
                </div>

                <div className="p-4 rounded-lg border border-primary/20 bg-background/30">
                  <div className="flex items-center gap-2 mb-2">
                    <CloudRain className="w-4 h-4 text-primary" />
                    <span className="text-sm font-semibold text-foreground">Precipitation</span>
                  </div>
                  <p className="text-2xl font-bold text-primary mb-1">
                    {trendAnalysis.weeklyComparison.precipitation.summary}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {trendAnalysis.weeklyComparison.precipitation.percentage > 0 
                      ? `${trendAnalysis.weeklyComparison.precipitation.percentage.toFixed(0)}% change this week`
                      : 'Minimal change'}
                  </p>
                </div>

                <div className="p-4 rounded-lg border border-primary/20 bg-background/30">
                  <div className="flex items-center gap-2 mb-2">
                    <Wind className="w-4 h-4 text-primary" />
                    <span className="text-sm font-semibold text-foreground">Wind</span>
                  </div>
                  <p className="text-2xl font-bold text-primary mb-1">
                    {trendAnalysis.weeklyComparison.wind.summary}
                  </p>
                  <p className="text-xs text-muted-foreground">Week-over-week change</p>
                </div>
              </div>
            )}

            {/* Trend Insights */}
            <div className="space-y-3">
              {trendAnalysis.insights.map((insight, index) => {
                const IconComponent = iconMap[insight.icon] || Info
                const severityColor = insight.severity === 'high' ? 'text-red-400' : insight.severity === 'medium' ? 'text-yellow-400' : 'text-green-400'
                
                return (
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05 }}
                    className="p-4 rounded-lg border border-primary/20 bg-background/30"
                  >
                    <div className="flex items-start gap-3">
                      <motion.div 
                        className={`p-2 rounded-lg bg-primary/20 border border-primary/30 mt-0.5`}
                        animate={{ 
                          scale: [1, 1.1, 1],
                          rotate: [0, 5, -5, 0]
                        }}
                        transition={{ 
                          duration: 2,
                          repeat: Infinity,
                          repeatDelay: 3,
                          ease: 'easeInOut'
                        }}
                      >
                        <IconComponent className={`w-5 h-5 ${severityColor}`} />
                      </motion.div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <h4 className="font-semibold text-foreground">{insight.title}</h4>
                          <Badge variant="outline" className="border-primary/30 text-primary text-xs capitalize">
                            {insight.type}
                          </Badge>
                        </div>
                        <p className="text-sm text-muted-foreground">{insight.description}</p>
                      </div>
                    </div>
                  </motion.div>
                )
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* NEW FEATURE 4: Weather Impact Forecasting */}
      {impactForecast.impacts.length > 0 && (
        <Card className="border-primary/40 bg-card/80 backdrop-blur-sm">
          <CardHeader>
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-primary" />
              <CardTitle>Weather Impact Forecasting</CardTitle>
            </div>
            <CardDescription>How weather will affect various aspects of daily life</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {impactForecast.impacts.map((impact, index) => {
                const IconComponent = iconMap[impact.icon] || Info
                const isExpanded = expandedImpact === index
                
                return (
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: index * 0.05 }}
                    className={`p-4 rounded-lg border ${getImpactSeverityColor(impact.severity)} cursor-pointer hover:bg-background/50 transition-colors`}
                    onClick={() => setExpandedImpact(isExpanded ? null : index)}
                  >
                    <div className="flex items-start gap-3">
                      <div className={`p-2 rounded-lg ${getImpactSeverityBadge(impact.severity)}`}>
                        <IconComponent className="w-5 h-5" />
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <h4 className="font-semibold text-foreground">{impact.title}</h4>
                          <Badge variant="outline" className={`text-xs ${getImpactSeverityBadge(impact.severity)}`}>
                            {impact.severity}
                          </Badge>
                        </div>
                        <p className="text-sm text-muted-foreground mb-2">{impact.description}</p>
                        <div className="flex items-center gap-2 text-xs text-muted-foreground mb-2">
                          <Clock className="w-3 h-3" />
                          <span>{impact.timeframe}</span>
                        </div>
                        
                        {isExpanded && impact.recommendations && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            className="mt-3 pt-3 border-t border-primary/20"
                          >
                            <h5 className="text-xs font-semibold text-foreground mb-2">Recommendations:</h5>
                            <ul className="space-y-1">
                              {impact.recommendations.map((rec, idx) => (
                                <li key={idx} className="text-xs text-muted-foreground flex items-start gap-2">
                                  <span className="text-primary mt-0.5">•</span>
                                  <span>{rec}</span>
                                </li>
                              ))}
                            </ul>
                          </motion.div>
                        )}
                      </div>
                    </div>
                  </motion.div>
                )
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Rapid Weather Changes */}
      {rapidChanges.length > 0 && (
        <Card className="border-accent/50 bg-card/80 backdrop-blur-sm">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Zap className="w-5 h-5 text-accent" />
              <CardTitle>Rapid Weather Changes Detected</CardTitle>
            </div>
            <CardDescription>Significant changes expected in the next 24 hours</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={rapidChanges} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--primary-rgb-02)" />
                <XAxis dataKey="time" stroke="var(--primary-rgb-05)" style={{ fontSize: '10px' }} />
                <YAxis stroke="var(--primary-rgb-05)" style={{ fontSize: '10px' }} label={{ value: 'Severity', angle: -90, position: 'insideLeft', fill: 'var(--primary-rgb-07)' }} />
                <Tooltip contentStyle={{ backgroundColor: 'var(--card-background-rgb-09)', border: '1px solid var(--primary-rgb-03)', borderRadius: '8px' }} />
                <Legend />
                <Bar dataKey="severityValue" fill="var(--accent)" name="Severity" />
              </BarChart>
            </ResponsiveContainer>
            <div className="space-y-3 mt-4">
              {rapidChanges.map((change, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.1 }}
                  className="flex items-start gap-3 p-3 rounded-lg bg-background/50 border border-primary/20"
                >
                  <AlertTriangle className={`w-5 h-5 mt-0.5 ${change.severity === 'severe' ? 'text-accent' : 'text-primary'}`} />
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <Badge variant="outline" className="border-primary/30 text-primary text-xs">
                        {change.time}
                      </Badge>
                      <Badge variant="outline" className={`text-xs ${change.severity === 'severe' ? 'border-accent/30 text-accent' : 'border-primary/30 text-primary'}`}>
                        {change.type}
                      </Badge>
                    </div>
                    <p className="text-sm text-foreground">{change.description}</p>
                  </div>
                </motion.div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Detailed AI Analysis */}
      <Card className="border-primary/30 bg-card/80 backdrop-blur-sm">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2">
                <Brain className="w-5 h-5 text-primary" />
                <CardTitle>Deep Weather Analysis</CardTitle>
              </div>
              <CardDescription>Get comprehensive AI-powered meteorological insights</CardDescription>
            </div>
            <Button
              onClick={generateDetailedAnalysis}
              disabled={aiLoading}
              className="bg-primary hover:bg-primary/80"
            >
              {aiLoading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Analyzing...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 mr-2" />
                  Generate Analysis
                </>
              )}
            </Button>
          </div>
        </CardHeader>
        {detailedAnalysis && (
          <CardContent>
            {(() => {
              const sections = {
                atmospheric: '',
                activities: '',
                health: '',
                outlook: ''
              }

              const atmosphericMatch = detailedAnalysis.match(/\[ATMOSPHERIC ANALYSIS\]([\s\S]*?)(?=\[|$)/)
              const activitiesMatch = detailedAnalysis.match(/\[DAILY ACTIVITIES\]([\s\S]*?)(?=\[|$)/)
              const healthMatch = detailedAnalysis.match(/\[HEALTH & SAFETY\]([\s\S]*?)(?=\[|$)/)
              const outlookMatch = detailedAnalysis.match(/\[24-48 HOUR OUTLOOK\]([\s\S]*?)(?=\[|$)/)

              if (atmosphericMatch) sections.atmospheric = atmosphericMatch[1].trim()
              if (activitiesMatch) sections.activities = activitiesMatch[1].trim()
              if (healthMatch) sections.health = healthMatch[1].trim()
              if (outlookMatch) sections.outlook = outlookMatch[1].trim()

              if (!atmosphericMatch && !activitiesMatch && !healthMatch && !outlookMatch) {
                sections.atmospheric = detailedAnalysis
              }

              return (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                  {/* Atmospheric Analysis Block - NO GRADIENT */}
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.1 }}
                    className="group relative overflow-hidden rounded-xl border border-purple-500/30 bg-purple-950/20 backdrop-blur-sm hover:border-purple-400/50 transition-all duration-300"
                  >
                    <div className="relative p-6">
                      <div className="flex items-center gap-3 mb-4">
                        <div className="p-2 rounded-lg bg-purple-500/20 border border-purple-400/30">
                          <Cloud className="w-5 h-5 text-purple-400" />
                        </div>
                        <h3 className="text-lg font-bold text-purple-300">Atmospheric Analysis</h3>
                      </div>
                      <p className="text-sm leading-relaxed text-gray-300">
                        {sections.atmospheric || 'Analyzing atmospheric conditions...'}
                      </p>
                    </div>
                  </motion.div>

                  {/* Daily Activities Block - NO GRADIENT */}
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.2 }}
                    className="group relative overflow-hidden rounded-xl border border-cyan-500/30 bg-cyan-950/20 backdrop-blur-sm hover:border-cyan-400/50 transition-all duration-300"
                  >
                    <div className="relative p-6">
                      <div className="flex items-center gap-3 mb-4">
                        <div className="p-2 rounded-lg bg-cyan-500/20 border border-cyan-400/30">
                          <Zap className="w-5 h-5 text-cyan-400" />
                        </div>
                        <h3 className="text-lg font-bold text-cyan-300">Daily Activities</h3>
                      </div>
                      <p className="text-sm leading-relaxed text-gray-300">
                        {sections.activities || 'Analyzing activity impacts...'}
                      </p>
                    </div>
                  </motion.div>

                  {/* Health & Safety Block - NO GRADIENT */}
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.3 }}
                    className="group relative overflow-hidden rounded-xl border border-rose-500/30 bg-rose-950/20 backdrop-blur-sm hover:border-rose-400/50 transition-all duration-300"
                  >
                    <div className="relative p-6">
                      <div className="flex items-center gap-3 mb-4">
                        <div className="p-2 rounded-lg bg-rose-500/20 border border-rose-400/30">
                          <AlertTriangle className="w-5 h-5 text-rose-400" />
                        </div>
                        <h3 className="text-lg font-bold text-rose-300">Health & Safety</h3>
                      </div>
                      <p className="text-sm leading-relaxed text-gray-300">
                        {sections.health || 'Analyzing health recommendations...'}
                      </p>
                    </div>
                  </motion.div>

                  {/* 24-48 Hour Outlook Block - NO GRADIENT */}
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.4 }}
                    className="group relative overflow-hidden rounded-xl border border-emerald-500/30 bg-emerald-950/20 backdrop-blur-sm hover:border-emerald-400/50 transition-all duration-300"
                  >
                    <div className="relative p-6">
                      <div className="flex items-center gap-3 mb-4">
                        <div className="p-2 rounded-lg bg-emerald-500/20 border border-emerald-400/30">
                          <TrendingUp className="w-5 h-5 text-emerald-400" />
                        </div>
                        <h3 className="text-lg font-bold text-emerald-300">24-48 Hour Outlook</h3>
                      </div>
                      <p className="text-sm leading-relaxed text-gray-300">
                        {sections.outlook || 'Analyzing upcoming conditions...'}
                      </p>
                    </div>
                  </motion.div>
                </div>
              )
            })()}
          </CardContent>
        )}
      </Card>
      
      {/* Dalsi AI Attribution */}
      <div className="flex justify-end mt-4">
        <div className="text-[10px] text-muted-foreground/60">Powered by Dalsi AI</div>
      </div>
    </motion.div>
  )
}

export default AIInsightsPage

