import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Thermometer, Droplets, Wind, Cloud, Sun, Snowflake, CloudRain, Sparkles, Zap, Eye, Activity } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card.jsx'
import { Badge } from '@/components/ui/badge.jsx'
import { dalsiaiGenerateText } from '../lib/dalsiApi.js'

export default function AIVisualConditionAnalysis({ weatherData }) {
  const [aiInsight, setAiInsight] = useState('')
  const [loading, setLoading] = useState(false)
  const [activeMetric, setActiveMetric] = useState(null)

  useEffect(() => {
    if (weatherData) {
      generateAIInsight()
    }
  }, [weatherData])

  if (!weatherData) return null

  const { current, daily } = weatherData
  const temp = current.temperature_2m
  const humidity = current.relative_humidity_2m
  const windSpeed = current.wind_speed_10m
  const precipitation = current.precipitation
  const pressure = current.pressure_msl
  const cloudCover = current.cloud_cover
  const uvIndex = daily.uv_index_max[0]
  const feelsLike = current.apparent_temperature

  const generateAIInsight = async () => {
    setLoading(true)
    const prompt = `In one poetic sentence, describe this weather: ${temp}°C (feels ${feelsLike}°C), ${humidity}% humidity, ${windSpeed} km/h wind, ${cloudCover}% clouds, UV ${uvIndex}.`
    
    try {
      const response = await dalsiaiGenerateText(prompt, 80)
      if (response && response.response) {
        setAiInsight(response.response)
      }
    } catch (error) {
      console.error('AI insight error:', error)
    } finally {
      setLoading(false)
    }
  }

  // Determine primary condition
  const getPrimaryCondition = () => {
    if (temp > 30) return { type: 'hot', icon: Thermometer, particle: '🔥', hue: 25 }
    if (temp < 5) return { type: 'cold', icon: Snowflake, particle: '❄️', hue: 240 }
    if (precipitation > 0) return { type: 'rain', icon: CloudRain, particle: '💧', hue: 210 }
    if (windSpeed > 20) return { type: 'windy', icon: Wind, particle: '💨', hue: 180 }
    if (humidity > 80) return { type: 'humid', icon: Droplets, particle: '💦', hue: 200 }
    return { type: 'clear', icon: Sun, particle: '✨', hue: 300 }
  }

  const condition = getPrimaryCondition()
  const ConditionIcon = condition.icon

  // Hexagonal metric display
  const HexMetric = ({ icon: Icon, label, value, max, angle, color }) => {
    const percentage = (value / max) * 100
    const size = 140
    const centerX = size / 2
    const centerY = size / 2
    const radius = 50
    
    // Create hexagon path
    const hexPoints = Array.from({ length: 6 }, (_, i) => {
      const a = (Math.PI / 3) * i - Math.PI / 2
      return `${centerX + radius * Math.cos(a)},${centerY + radius * Math.sin(a)}`
    }).join(' ')

    return (
      <motion.div
        initial={{ opacity: 0, scale: 0 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: angle * 0.05, type: 'spring' }}
        whileHover={{ scale: 1.1, rotate: 5 }}
        onClick={() => setActiveMetric(label)}
        className="cursor-pointer relative"
        style={{ width: size, height: size }}
      >
        <svg width={size} height={size} className="absolute inset-0">
          <defs>
            <linearGradient id={`hex-grad-${label}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={`oklch(0.55 0.20 ${condition.hue})`} stopOpacity="0.3" />
              <stop offset="100%" stopColor={`oklch(0.55 0.22 ${color})`} stopOpacity="0.6" />
            </linearGradient>
            <filter id={`glow-${label}`}>
              <feGaussianBlur stdDeviation="3" result="coloredBlur"/>
              <feMerge>
                <feMergeNode in="coloredBlur"/>
                <feMergeNode in="SourceGraphic"/>
              </feMerge>
            </filter>
          </defs>
          
          {/* Background hexagon */}
          <polygon
            points={hexPoints}
            fill="oklch(0.20 0.06 300)"
            stroke="oklch(0.30 0.06 300)"
            strokeWidth="2"
          />
          
          {/* Progress hexagon */}
          <motion.polygon
            points={hexPoints}
            fill={`url(#hex-grad-${label})`}
            stroke={`oklch(0.55 0.22 ${color})`}
            strokeWidth="2"
            filter={`url(#glow-${label})`}
            initial={{ scale: 0 }}
            animate={{ scale: percentage / 100 }}
            transition={{ duration: 1, ease: 'easeOut' }}
            style={{ transformOrigin: 'center' }}
          />
        </svg>
        
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <Icon className="w-6 h-6 mb-1" style={{ color: `oklch(0.65 0.22 ${color})` }} />
          <span className="text-lg font-bold text-foreground">{Math.round(value)}</span>
          <span className="text-xs text-muted-foreground">{label}</span>
        </div>
      </motion.div>
    )
  }

  // Radial wave metric
  const RadialWave = ({ label, value, max }) => {
    const percentage = (value / max) * 100
    const waves = 5
    
    return (
      <div className="relative w-32 h-32">
        <svg className="w-full h-full" viewBox="0 0 100 100">
          <defs>
            <radialGradient id={`wave-${label}`}>
              <stop offset="0%" stopColor="oklch(0.55 0.20 300)" stopOpacity="0.8" />
              <stop offset="100%" stopColor="oklch(0.55 0.22 25)" stopOpacity="0.2" />
            </radialGradient>
          </defs>
          
          {Array.from({ length: waves }).map((_, i) => (
            <motion.circle
              key={i}
              cx="50"
              cy="50"
              r="0"
              fill="none"
              stroke={`url(#wave-${label})`}
              strokeWidth="2"
              initial={{ r: 0, opacity: 0.8 }}
              animate={{ 
                r: [0, 45],
                opacity: [0.8, 0]
              }}
              transition={{
                duration: 3,
                repeat: Infinity,
                delay: i * 0.6,
                ease: 'easeOut'
              }}
            />
          ))}
          
          <circle
            cx="50"
            cy="50"
            r="20"
            fill="oklch(0.25 0.06 300)"
            stroke="oklch(0.55 0.20 300)"
            strokeWidth="2"
          />
        </svg>
        
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-xl font-bold text-primary">{Math.round(value)}</span>
          <span className="text-xs text-muted-foreground">{label}</span>
        </div>
      </div>
    )
  }

  // Orbital particle system
  const OrbitalSystem = () => {
    const metrics = [
      { value: temp, label: 'Temp', icon: Thermometer, orbit: 80, speed: 8 },
      { value: humidity, label: 'Humid', icon: Droplets, orbit: 100, speed: 12 },
      { value: windSpeed, label: 'Wind', icon: Wind, orbit: 120, speed: 10 },
      { value: uvIndex, label: 'UV', icon: Sun, orbit: 140, speed: 15 }
    ]

    return (
      <div className="relative w-80 h-80 mx-auto">
        {/* Central core */}
        <motion.div
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-24 h-24 rounded-full flex items-center justify-center"
          style={{
            background: `radial-gradient(circle, oklch(0.55 0.20 300), oklch(0.55 0.22 25))`,
            boxShadow: '0 0 40px oklch(0.55 0.20 300)'
          }}
          animate={{
            scale: [1, 1.05, 1],
            rotate: 360
          }}
          transition={{
            scale: { duration: 2, repeat: Infinity },
            rotate: { duration: 20, repeat: Infinity, ease: 'linear' }
          }}
        >
          <ConditionIcon className="w-12 h-12 text-white" />
        </motion.div>

        {/* Orbiting metrics */}
        {metrics.map((metric, i) => {
          const MetricIcon = metric.icon
          return (
            <motion.div
              key={i}
              className="absolute top-1/2 left-1/2"
              style={{
                width: metric.orbit * 2,
                height: metric.orbit * 2,
                marginLeft: -metric.orbit,
                marginTop: -metric.orbit
              }}
              animate={{ rotate: 360 }}
              transition={{
                duration: metric.speed,
                repeat: Infinity,
                ease: 'linear'
              }}
            >
              <motion.div
                className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 w-16 h-16 rounded-full flex flex-col items-center justify-center cursor-pointer"
                style={{
                  background: 'oklch(0.20 0.06 300)',
                  border: '2px solid oklch(0.55 0.20 300)',
                  boxShadow: '0 0 20px oklch(0.55 0.20 300)'
                }}
                whileHover={{ scale: 1.2 }}
                animate={{ rotate: -360 }}
                transition={{
                  rotate: {
                    duration: metric.speed,
                    repeat: Infinity,
                    ease: 'linear'
                  }
                }}
              >
                <MetricIcon className="w-5 h-5 text-primary" />
                <span className="text-xs font-bold text-foreground">{Math.round(metric.value)}</span>
              </motion.div>
            </motion.div>
          )
        })}

        {/* Orbit rings */}
        {metrics.map((metric, i) => (
          <div
            key={`ring-${i}`}
            className="absolute top-1/2 left-1/2 rounded-full border border-primary/20"
            style={{
              width: metric.orbit * 2,
              height: metric.orbit * 2,
              marginLeft: -metric.orbit,
              marginTop: -metric.orbit
            }}
          />
        ))}
      </div>
    )
  }

  return (
    <div>
      {/* Combined Orbital + Hexagonal Systems - Side by Side */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        {/* Orbital Metric System */}
        <Card className="bg-card/80 backdrop-blur-sm border-primary/30">
          <CardContent className="p-3">
            <h3 className="text-sm font-semibold text-primary mb-2 flex items-center gap-2">
              <Eye className="w-4 h-4" />
              Atmospheric Orbital System
            </h3>
            <div className="flex items-center justify-center" style={{ height: '280px' }}>
              <div className="scale-[0.7]">
                <OrbitalSystem />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Hexagonal Metrics Grid */}
        <Card className="bg-card/80 backdrop-blur-sm border-accent/30">
          <CardContent className="p-3">
            <h3 className="text-sm font-semibold text-accent mb-2 flex items-center gap-2">
              <Zap className="w-4 h-4" />
              Hexagonal Metric Matrix
            </h3>
            <div className="flex items-center justify-center" style={{ height: '280px' }}>
              <div className="flex gap-2 scale-[0.7]">
                <HexMetric icon={Cloud} label="Clouds" value={cloudCover} max={100} angle={0} color={300} />
                <HexMetric icon={Compass} label="Pressure" value={pressure} max={1050} angle={1} color={270} />
                <HexMetric icon={Thermometer} label="Feels" value={feelsLike} max={50} angle={2} color={25} />
                <HexMetric icon={Wind} label="Gusts" value={current.wind_gusts_10m} max={150} angle={3} color={180} />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Radial Waves */}
      <div className="relative">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="bg-card/80 backdrop-blur-sm border-primary/20 hover:border-primary/50 transition-all">
          <CardContent className="p-4 flex items-center justify-center">
            <RadialWave label="Temp" value={temp} max={50} />
          </CardContent>
        </Card>
        <Card className="bg-card/80 backdrop-blur-sm border-primary/20 hover:border-primary/50 transition-all">
          <CardContent className="p-4 flex items-center justify-center">
            <RadialWave label="Humid" value={humidity} max={100} />
          </CardContent>
        </Card>
        <Card className="bg-card/80 backdrop-blur-sm border-primary/20 hover:border-primary/50 transition-all">
          <CardContent className="p-4 flex items-center justify-center">
            <RadialWave label="Wind" value={windSpeed} max={100} />
          </CardContent>
        </Card>
        <Card className="bg-card/80 backdrop-blur-sm border-primary/20 hover:border-primary/50 transition-all">
          <CardContent className="p-4 flex items-center justify-center">
            <RadialWave label="UV" value={uvIndex} max={12} />
          </CardContent>
        </Card>
        </div>
        <div className="flex justify-end mt-2">
          <div className="text-[10px] text-muted-foreground/60">Powered by Dalsi AI</div>
        </div>
      </div>
    </div>
  )
}

// Missing import
import { Compass } from 'lucide-react'

