import { motion } from 'framer-motion'
import { Calendar, Clock, Cloud, CloudRain, Sun, Wind, Droplets, TrendingUp } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card.jsx'
import { Badge } from '@/components/ui/badge.jsx'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'

function ForecastPage({ weatherData, loading, location, pageParams }) {
  if (loading) {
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

  if (!weatherData) {
    return (
      <Card className="max-w-md mx-auto border-red-500/30">
        <CardHeader>
          <CardTitle>No Weather Data</CardTitle>
          <CardDescription>Please search for a location first</CardDescription>
        </CardHeader>
      </Card>
    )
  }

  const getWeatherIcon = (code, size = 'w-8 h-8') => {
    if (code === 0) return <Sun className={`${size} text-purple-300`} />
    if (code <= 3) return <Cloud className={`${size} text-purple-400`} />
    if (code <= 67) return <CloudRain className={`${size} text-purple-500`} />
    return <Wind className={`${size} text-purple-300`} />
  }

  // Prepare hourly chart data (next 24 hours)
  const selectedDayIndex = pageParams.dayIndex || 0;
  const startHourIndex = selectedDayIndex * 24;
  const endHourIndex = startHourIndex + 24;

  const hourlyChartData = weatherData.hourly.time.slice(startHourIndex, endHourIndex).map((time, index) => ({
    time: new Date(time).toLocaleTimeString('en-US', { hour: '2-digit' }),
    temp: weatherData.hourly.temperature_2m[index],
    precip: weatherData.hourly.precipitation_probability[index]
  }))

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="space-y-6"
    >
      {/* Page Header */}
      <div className="flex items-center gap-3">
        <div className="p-3 rounded-lg bg-primary/80">
          <Calendar className="w-6 h-6" />
        </div>
        <div>
          <h1 className="text-3xl font-bold text-primary">
            Detailed Forecast
          </h1>
          <p className="text-base font-semibold text-primary/90 mt-1">{location}</p>
        </div>
      </div>

      {/* Hourly Temperature Chart */}
      <Card className="border-primary/30 bg-card/80 backdrop-blur-sm">
        <CardHeader>
          <div className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-purple-400" />
            <CardTitle>24-Hour Temperature & Precipitation</CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={hourlyChartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(168, 85, 247, 0.1)" />
              <XAxis 
                dataKey="time" 
                stroke="rgba(168, 85, 247, 0.5)"
                style={{ fontSize: '12px' }}
              />
              <YAxis 
                yAxisId="left"
                stroke="rgba(168, 85, 247, 0.5)"
                style={{ fontSize: '12px' }}
              />
              <YAxis 
                yAxisId="right"
                orientation="right"
                stroke="rgba(239, 68, 68, 0.5)"
                style={{ fontSize: '12px' }}
              />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: 'rgba(17, 24, 39, 0.9)',
                  border: '1px solid rgba(168, 85, 247, 0.3)',
                  borderRadius: '8px'
                }}
              />
              <Line 
                yAxisId="left"
                type="monotone" 
                dataKey="temp" 
                stroke="rgba(168, 85, 247, 1)" 
                strokeWidth={2}
                dot={{ fill: 'rgba(168, 85, 247, 1)' }}
                name="Temperature (°C)"
              />
              <Line 
                yAxisId="right"
                type="monotone" 
                dataKey="precip" 
                stroke="rgba(239, 68, 68, 1)" 
                strokeWidth={2}
                dot={{ fill: 'rgba(239, 68, 68, 1)' }}
                name="Precipitation (%)"
              />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Enhanced Hourly Forecast */}
      <Card className="border-primary/30 bg-card/80 backdrop-blur-sm">
        <CardHeader>
          <div className="flex items-center gap-2">
            <Clock className="w-5 h-5 text-purple-400" />
            <CardTitle>Detailed Hourly Forecast</CardTitle>
          </div>
          <CardDescription>Complete weather data for the next 24 hours</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="relative overflow-x-auto pb-2">
            <div className="flex gap-3 min-w-max">
              {weatherData.hourly.time.slice(0, 24).map((time, index) => {
                const temp = weatherData.hourly.temperature_2m[index]
                const feelsLike = weatherData.hourly.apparent_temperature[index]
                const precipitation = weatherData.hourly.precipitation_probability[index]
                const windSpeed = weatherData.hourly.wind_speed_10m[index]
                const weatherCode = weatherData.hourly.weather_code[index]
                const hour = new Date(time)
                const isNow = index === 0
                
                // Weather icon based on code
                const getWeatherIconEmoji = (code) => {
                  if (code === 0) return '☀️'
                  if (code <= 3) return '⛅'
                  if (code <= 48) return '☁️'
                  if (code <= 67) return '🌧️'
                  if (code <= 77) return '🌨️'
                  if (code <= 82) return '🌧️'
                  if (code <= 86) return '🌨️'
                  if (code <= 99) return '⛈️'
                  return '🌤️'
                }
                
                const getWeatherText = (code) => {
                  if (code === 0) return 'Clear'
                  if (code <= 3) return 'Partly Cloudy'
                  if (code <= 48) return 'Cloudy'
                  if (code <= 67) return 'Rain'
                  if (code <= 77) return 'Snow'
                  if (code <= 82) return 'Rain Showers'
                  if (code <= 86) return 'Snow Showers'
                  if (code <= 99) return 'Thunderstorm'
                  return 'Fair'
                }
                
                return (
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.03, duration: 0.4 }}
                    className={`flex flex-col items-center gap-2 p-3 rounded-xl min-w-[110px] ${
                      isNow 
                        ? 'bg-gradient-to-br from-purple-500/30 to-purple-500/10 border-2 border-purple-400/50' 
                        : 'bg-background/50 border border-purple-400/20 hover:border-purple-400/40'
                    } transition-all duration-300 hover:scale-105`}
                  >
                    {/* Time */}
                    <div className="text-xs font-semibold text-muted-foreground">
                      {isNow ? 'Now' : hour.getHours().toString().padStart(2, '0') + ':00'}
                    </div>
                    
                    {/* Weather Icon */}
                    <div className="text-3xl">
                      {getWeatherIconEmoji(weatherCode)}
                    </div>
                    
                    {/* Temperature */}
                    <div className="text-2xl font-bold text-purple-200">
                      {temp.toFixed(0)}°
                    </div>
                    
                    {/* Weather Condition */}
                    <div className="text-xs text-center text-muted-foreground">
                      {getWeatherText(weatherCode)}
                    </div>
                    
                    {/* Divider */}
                    <div className="w-full h-px bg-purple-400/20 my-1" />
                    
                    {/* Additional Info */}
                    <div className="w-full space-y-1.5">
                      {/* Feels Like */}
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-muted-foreground">Feels</span>
                        <span className="font-semibold text-gray-300">{feelsLike.toFixed(0)}°</span>
                      </div>
                      
                      {/* Precipitation */}
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-muted-foreground">💧 Rain</span>
                        <span className={`font-semibold ${
                          precipitation > 70 ? 'text-blue-400' : 
                          precipitation > 30 ? 'text-cyan-400' : 
                          'text-gray-400'
                        }`}>
                          {precipitation}%
                        </span>
                      </div>
                      
                      {/* Wind */}
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-muted-foreground">💨 Wind</span>
                        <span className="font-semibold text-gray-300">{windSpeed.toFixed(0)} km/h</span>
                      </div>
                    </div>
                  </motion.div>
                )
              })}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 14-Day Forecast */}
      <Card className="border-primary/30 bg-card/80 backdrop-blur-sm">
        <CardHeader>
          <div className="flex items-center gap-2">
            <Calendar className="w-5 h-5 text-purple-400" />
            <CardTitle>14-Day Forecast</CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {weatherData.daily.time.map((time, index) => {
              const date = new Date(time)
              const dayName = index === 0 ? 'Today' : index === 1 ? 'Tomorrow' : date.toLocaleDateString('en-US', { weekday: 'short' })
              const dateStr = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
              const maxTemp = weatherData.daily.temperature_2m_max[index]
              const minTemp = weatherData.daily.temperature_2m_min[index]
              const precipProb = weatherData.daily.precipitation_probability_max[index]
              const code = weatherData.daily.weather_code[index]

              return (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.03 }}
                  className="flex items-center justify-between p-4 rounded-lg bg-gradient-to-r from-purple-950/30 to-red-950/20 hover:from-purple-900/40 hover:to-red-900/30 transition-all border border-purple-500/20"
                >
                  <div className="flex items-center gap-4 flex-1">
                    <div className="min-w-[100px]">
                      <div className="font-semibold text-purple-200">{dayName}</div>
                      <div className="text-xs text-muted-foreground">{dateStr}</div>
                    </div>
                    {getWeatherIcon(code)}
                  </div>
                  <div className="flex items-center gap-4">
                    {precipProb > 0 && (
                      <Badge variant="outline" className="border-purple-500/30 text-purple-300">
                        <Droplets className="w-3 h-3 mr-1" />
                        {precipProb}%
                      </Badge>
                    )}
                    <div className="flex gap-3 text-sm min-w-[100px] justify-end">
                      <span className="font-bold text-purple-200">{maxTemp.toFixed(0)}°</span>
                      <span className="text-muted-foreground">{minTemp.toFixed(0)}°</span>
                    </div>
                  </div>
                </motion.div>
              )
            })}
          </div>
        </CardContent>
      </Card>
    </motion.div>
  )
}

export default ForecastPage

