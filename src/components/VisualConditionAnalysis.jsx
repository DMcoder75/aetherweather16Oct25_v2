import { motion } from 'framer-motion'
import { Thermometer, Droplets, Wind, Cloud, Sun, Snowflake, CloudRain, AlertTriangle, CheckCircle } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card.jsx'
import { Badge } from '@/components/ui/badge.jsx'
import { Progress } from '@/components/ui/progress.jsx'

export default function VisualConditionAnalysis({ weatherData }) {
  if (!weatherData) return null

  const { current, daily } = weatherData
  const temp = current.temperature_2m
  const humidity = current.relative_humidity_2m
  const windSpeed = current.wind_speed_10m
  const precipitation = current.precipitation
  const pressure = current.pressure_msl
  const cloudCover = current.cloud_cover
  const uvIndex = daily.uv_index_max[0]

  // Determine primary condition
  const getPrimaryCondition = () => {
    if (temp > 30) {
      return {
        icon: Thermometer,
        title: 'High Temperature',
        value: `${temp.toFixed(1)}°C`,
        severity: 'high',
        color: 'text-red-500',
        bgColor: 'bg-red-500/10',
        borderColor: 'border-red-500/30'
      }
    } else if (temp < 5) {
      return {
        icon: Snowflake,
        title: 'Cold Weather',
        value: `${temp.toFixed(1)}°C`,
        severity: 'high',
        color: 'text-blue-500',
        bgColor: 'bg-blue-500/10',
        borderColor: 'border-blue-500/30'
      }
    } else if (precipitation > 0) {
      return {
        icon: CloudRain,
        title: 'Active Precipitation',
        value: `${precipitation}mm`,
        severity: 'moderate',
        color: 'text-blue-400',
        bgColor: 'bg-blue-400/10',
        borderColor: 'border-blue-400/30'
      }
    } else if (windSpeed > 20) {
      return {
        icon: Wind,
        title: 'Strong Winds',
        value: `${windSpeed.toFixed(1)} km/h`,
        severity: 'moderate',
        color: 'text-cyan-500',
        bgColor: 'bg-cyan-500/10',
        borderColor: 'border-cyan-500/30'
      }
    } else if (humidity > 80) {
      return {
        icon: Droplets,
        title: 'High Humidity',
        value: `${humidity}%`,
        severity: 'low',
        color: 'text-teal-500',
        bgColor: 'bg-teal-500/10',
        borderColor: 'border-teal-500/30'
      }
    } else {
      return {
        icon: CheckCircle,
        title: 'Favorable Conditions',
        value: `${temp.toFixed(1)}°C`,
        severity: 'normal',
        color: 'text-green-500',
        bgColor: 'bg-green-500/10',
        borderColor: 'border-green-500/30'
      }
    }
  }

  const condition = getPrimaryCondition()
  const ConditionIcon = condition.icon

  // Get severity badge
  const getSeverityBadge = () => {
    switch (condition.severity) {
      case 'high':
        return <Badge variant="destructive" className="text-xs">Alert</Badge>
      case 'moderate':
        return <Badge variant="default" className="text-xs bg-yellow-500/80">Warning</Badge>
      case 'low':
        return <Badge variant="secondary" className="text-xs">Notice</Badge>
      default:
        return <Badge variant="outline" className="text-xs text-green-600 border-green-600">Good</Badge>
    }
  }

  return (
    <div className="space-y-2">
      {/* Compact layout: Primary condition + Metrics side by side on desktop */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-2">
        {/* Primary Condition Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="lg:col-span-1"
        >
          <Card className={`${condition.borderColor} ${condition.bgColor} border-2 h-full`}>
            <CardContent className="p-3">
              <div className="flex items-center justify-between mb-1">
                <div className="flex items-center gap-2">
                  <div className={`p-2 rounded-lg ${condition.bgColor}`}>
                    <ConditionIcon className={`w-5 h-5 ${condition.color}`} />
                  </div>
                  <div>
                    <h3 className={`text-xs font-semibold ${condition.color}`}>{condition.title}</h3>
                    <p className="text-lg font-bold">{condition.value}</p>
                  </div>
                </div>
                {getSeverityBadge()}
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Detailed Metrics Grid */}
        <div className="lg:col-span-2 grid grid-cols-3 gap-2">
        {/* Temperature */}
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.3, delay: 0.1 }}
        >
          <Card className="bg-card/80 backdrop-blur-sm hover:shadow-lg transition-shadow">
            <CardContent className="p-2">
              <div className="flex items-center gap-2 mb-2">
                <Thermometer className="w-4 h-4 text-orange-500" />
                <span className="text-xs text-muted-foreground">Temperature</span>
              </div>
              <p className="text-xl font-bold">{temp.toFixed(1)}°C</p>
              <p className="text-xs text-muted-foreground">Feels {current.apparent_temperature.toFixed(1)}°C</p>
            </CardContent>
          </Card>
        </motion.div>

        {/* Humidity */}
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.3, delay: 0.2 }}
        >
          <Card className="bg-card/80 backdrop-blur-sm hover:shadow-lg transition-shadow">
            <CardContent className="p-2">
              <div className="flex items-center gap-2 mb-2">
                <Droplets className="w-4 h-4 text-blue-500" />
                <span className="text-xs text-muted-foreground">Humidity</span>
              </div>
              <p className="text-xl font-bold">{humidity}%</p>
              <Progress value={humidity} className="h-1 mt-2" />
            </CardContent>
          </Card>
        </motion.div>

        {/* Wind */}
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.3, delay: 0.3 }}
        >
          <Card className="bg-card/80 backdrop-blur-sm hover:shadow-lg transition-shadow">
            <CardContent className="p-2">
              <div className="flex items-center gap-2 mb-2">
                <Wind className="w-4 h-4 text-cyan-500" />
                <span className="text-xs text-muted-foreground">Wind Speed</span>
              </div>
              <p className="text-xl font-bold">{windSpeed.toFixed(1)}</p>
              <p className="text-xs text-muted-foreground">km/h</p>
            </CardContent>
          </Card>
        </motion.div>

        {/* UV Index */}
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.3, delay: 0.4 }}
        >
          <Card className="bg-card/80 backdrop-blur-sm hover:shadow-lg transition-shadow">
            <CardContent className="p-2">
              <div className="flex items-center gap-2 mb-2">
                <Sun className="w-4 h-4 text-yellow-500" />
                <span className="text-xs text-muted-foreground">UV Index</span>
              </div>
              <p className="text-xl font-bold">{uvIndex.toFixed(1)}</p>
              <p className="text-xs text-muted-foreground">
                {uvIndex < 3 ? 'Low' : uvIndex < 6 ? 'Moderate' : uvIndex < 8 ? 'High' : 'Very High'}
              </p>
            </CardContent>
          </Card>
        </motion.div>

        {/* Pressure */}
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.3, delay: 0.5 }}
        >
          <Card className="bg-card/80 backdrop-blur-sm hover:shadow-lg transition-shadow">
            <CardContent className="p-2">
              <div className="flex items-center gap-2 mb-2">
                <Cloud className="w-4 h-4 text-gray-500" />
                <span className="text-xs text-muted-foreground">Pressure</span>
              </div>
              <p className="text-xl font-bold">{pressure.toFixed(0)}</p>
              <p className="text-xs text-muted-foreground">hPa</p>
            </CardContent>
          </Card>
        </motion.div>

        {/* Cloud Cover */}
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.3, delay: 0.6 }}
        >
          <Card className="bg-card/80 backdrop-blur-sm hover:shadow-lg transition-shadow">
            <CardContent className="p-2">
              <div className="flex items-center gap-2 mb-2">
                <Cloud className="w-4 h-4 text-gray-400" />
                <span className="text-xs text-muted-foreground">Cloud Cover</span>
              </div>
              <p className="text-xl font-bold">{cloudCover}%</p>
              <Progress value={cloudCover} className="h-1 mt-2" />
            </CardContent>
          </Card>
        </motion.div>
      </div>
      </div>
    </div>
  )
}

