import { motion } from 'framer-motion'
import { Layers, Cloud, Wind, Droplets, Thermometer, Eye } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card.jsx'
import { Badge } from '@/components/ui/badge.jsx'
import AtmosphericLayersDiagram from '@/components/AtmosphericLayersDiagram.jsx'

function Atmosphere3DPage({ weatherData, loading, location }) {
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

  const { current } = weatherData

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="space-y-6"
    >
      {/* Page Header */}
      <div className="flex items-center gap-3">
        <div className="p-3 rounded-lg bg-gradient-to-br from-purple-600 to-red-600">
          <Layers className="w-6 h-6" />
        </div>
        <div>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-purple-400 to-red-400 bg-clip-text text-transparent">
            3D Atmosphere
          </h1>
          <p className="text-base font-semibold text-primary/90 mt-1">{location}</p>
        </div>
      </div>

      {/* Atmospheric Layers Visualization */}
      <Card className="border-purple-500/30 overflow-hidden">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Atmospheric Layers Cross-Section</CardTitle>
              <CardDescription>{location} - Real-time atmospheric structure from ground to 6km altitude</CardDescription>
            </div>
            <Badge variant="outline" className="border-purple-500/30 text-purple-300">
              Live Data
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          <AtmosphericLayersDiagram weatherData={weatherData} />
          
          {/* Explanation */}
          <div className="mt-4 p-4 bg-purple-950/30 border border-purple-500/20 rounded-lg">
            <div className="text-sm font-semibold text-purple-300 mb-2">Understanding the Diagram</div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs text-muted-foreground">
              <div>
                <strong className="text-white">• Ground Level (0 km):</strong> Surface weather conditions - temperature, humidity, wind, and pressure
              </div>
              <div>
                <strong className="text-white">• Boundary Layer (0-2 km):</strong> Active mixing zone where most weather phenomena occur
              </div>
              <div>
                <strong className="text-white">• Cloud Layer:</strong> Height where clouds form based on temperature and humidity. Type varies by altitude
              </div>
              <div>
                <strong className="text-white">• Precipitation Zone:</strong> Where rain/snow forms within clouds and falls to ground
              </div>
              <div>
                <strong className="text-white">• Upper Atmosphere (5+ km):</strong> Colder, thinner air with decreasing temperature (~6.5°C per km)
              </div>
              <div>
                <strong className="text-white">• Wind Arrows:</strong> Show wind direction and speed at different atmospheric levels
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Atmospheric Layers Data */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <AtmosphereLayerCard
          title="Surface Layer"
          description="Ground level conditions"
          data={[
            { icon: <Thermometer className="w-4 h-4" />, label: 'Temperature', value: `${current.temperature_2m.toFixed(1)}°C` },
            { icon: <Droplets className="w-4 h-4" />, label: 'Humidity', value: `${current.relative_humidity_2m}%` },
            { icon: <Wind className="w-4 h-4" />, label: 'Wind', value: `${current.wind_speed_10m.toFixed(1)} km/h` }
          ]}
        />
        <AtmosphereLayerCard
          title="Cloud Layer"
          description="Mid-atmosphere conditions"
          data={[
            { icon: <Cloud className="w-4 h-4" />, label: 'Cloud Cover', value: `${current.cloud_cover}%` },
            { icon: <Eye className="w-4 h-4" />, label: 'Pressure', value: `${current.pressure_msl.toFixed(0)} hPa` },
            { icon: <Droplets className="w-4 h-4" />, label: 'Precipitation', value: `${current.precipitation} mm` }
          ]}
        />
      </div>

      {/* Atmospheric Conditions */}
      <Card className="border-purple-500/30">
        <CardHeader>
          <CardTitle>Atmospheric Analysis</CardTitle>
          <CardDescription>Current atmospheric conditions and stability</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <ConditionBar
              label="Temperature"
              value={current.temperature_2m}
              min={-20}
              max={50}
              unit="°C"
              color="purple"
            />
            <ConditionBar
              label="Humidity"
              value={current.relative_humidity_2m}
              min={0}
              max={100}
              unit="%"
              color="purple"
            />
            <ConditionBar
              label="Wind Speed"
              value={current.wind_speed_10m}
              min={0}
              max={100}
              unit="km/h"
              color="purple"
            />
            <ConditionBar
              label="Cloud Cover"
              value={current.cloud_cover}
              min={0}
              max={100}
              unit="%"
              color="purple"
            />
          </div>
        </CardContent>
      </Card>
    </motion.div>
  )
}

function AtmosphereLayerCard({ title, description, data }) {
  return (
    <Card className="border-purple-500/30 bg-gradient-to-br from-card to-purple-950/20">
      <CardHeader>
        <CardTitle className="text-lg">{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {data.map((item, index) => (
            <div key={index} className="flex items-center justify-between p-2 rounded-lg bg-purple-950/30">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <div className="text-purple-400">{item.icon}</div>
                {item.label}
              </div>
              <div className="font-semibold text-purple-200">{item.value}</div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}

function ConditionBar({ label, value, min, max, unit, color }) {
  const percentage = ((value - min) / (max - min)) * 100
  
  return (
    <div>
      <div className="flex items-center justify-between mb-2">
        <span className="text-sm text-muted-foreground">{label}</span>
        <span className="text-sm font-semibold text-purple-200">{value.toFixed(1)}{unit}</span>
      </div>
      <div className="h-2 bg-purple-950/50 rounded-full overflow-hidden">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${Math.min(100, Math.max(0, percentage))}%` }}
          transition={{ duration: 1, ease: "easeOut" }}
          className="h-full bg-gradient-to-r from-purple-600 to-red-600 rounded-full"
        />
      </div>
    </div>
  )
}

export default Atmosphere3DPage

