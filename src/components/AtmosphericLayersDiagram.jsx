import { useEffect, useRef } from 'react'
import { Cloud, Wind, Droplets, Thermometer, Eye, ArrowUp, Gauge } from 'lucide-react'

function AtmosphericLayersDiagram({ weatherData }) {
  const canvasRef = useRef(null)
  const { current } = weatherData

  // Calculate cloud base height (simplified formula)
  const calculateCloudBase = (temp, humidity) => {
    // Cloud base height in meters = (temperature - dew point) * 125
    // Simplified: assume dew point based on humidity
    const dewPoint = temp - ((100 - humidity) / 5)
    const cloudBase = Math.max(0, (temp - dewPoint) * 125)
    return Math.min(cloudBase, 3000) // Cap at 3000m
  }

  // Get cloud type based on height and conditions
  const getCloudType = (baseHeight, cloudCover) => {
    if (cloudCover < 20) return { type: 'Clear', icon: '☀️' }
    if (baseHeight < 500) return { type: 'Fog/Stratus', icon: '🌫️' }
    if (baseHeight < 2000) return { type: 'Cumulus', icon: '☁️' }
    return { type: 'Alto/Cirrus', icon: '🌥️' }
  }

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    const width = canvas.width
    const height = canvas.height

    // Clear canvas
    ctx.clearRect(0, 0, width, height)

    // Calculate values
    const cloudBase = calculateCloudBase(current.temperature_2m, current.relative_humidity_2m)
    const cloudType = getCloudType(cloudBase, current.cloud_cover)
    const precipitationHeight = cloudBase + 500 // Precipitation forms in clouds

    // Define atmospheric layers (height in meters)
    const layers = [
      {
        name: 'Ground Level',
        height: 0,
        color: '#8B4513',
        temp: current.temperature_2m,
        data: [
          { label: 'Temperature', value: `${current.temperature_2m.toFixed(1)}°C`, icon: '🌡️' },
          { label: 'Humidity', value: `${current.relative_humidity_2m}%`, icon: '💧' },
          { label: 'Wind', value: `${current.wind_speed_10m.toFixed(1)} km/h`, icon: '💨' },
          { label: 'Pressure', value: `${current.pressure_msl.toFixed(0)} hPa`, icon: '⏲️' }
        ]
      },
      {
        name: 'Boundary Layer',
        height: 2000,
        color: '#4A90E2',
        temp: current.temperature_2m - 13, // ~6.5°C per 1000m
        data: [
          { label: 'Mixing Zone', value: 'Active', icon: '🌀' },
          { label: 'Height', value: '0-2 km', icon: '📏' }
        ]
      },
      {
        name: `Cloud Layer (${cloudType.type})`,
        height: cloudBase,
        color: '#FFFFFF',
        isCloud: true,
        temp: current.temperature_2m - (cloudBase / 1000 * 6.5),
        data: [
          { label: 'Cloud Base', value: `${(cloudBase / 1000).toFixed(1)} km`, icon: cloudType.icon },
          { label: 'Cloud Cover', value: `${current.cloud_cover}%`, icon: '☁️' },
          { label: 'Type', value: cloudType.type, icon: '🌤️' }
        ]
      },
      {
        name: 'Precipitation Zone',
        height: precipitationHeight,
        color: '#4169E1',
        isPrecip: current.precipitation > 0,
        data: [
          { label: 'Precipitation', value: `${current.precipitation} mm`, icon: '🌧️' },
          { label: 'Level', value: `${(precipitationHeight / 1000).toFixed(1)} km`, icon: '☔' }
        ]
      },
      {
        name: 'Upper Atmosphere',
        height: 5000,
        color: '#1E3A8A',
        temp: current.temperature_2m - 32.5, // ~6.5°C per 1000m
        data: [
          { label: 'Height', value: '5+ km', icon: '⬆️' },
          { label: 'Temp', value: `${(current.temperature_2m - 32.5).toFixed(1)}°C`, icon: '❄️' }
        ]
      }
    ]

    // Scale factor (pixels per meter)
    const maxHeight = 6000 // 6km max display
    const scale = (height - 100) / maxHeight

    // Draw gradient background (sky)
    const gradient = ctx.createLinearGradient(0, 0, 0, height)
    gradient.addColorStop(0, '#001a4d') // Dark blue (space)
    gradient.addColorStop(0.3, '#1e3a8a') // Blue
    gradient.addColorStop(0.7, '#4A90E2') // Light blue
    gradient.addColorStop(1, '#87CEEB') // Sky blue (ground)
    ctx.fillStyle = gradient
    ctx.fillRect(0, 0, width, height)

    // Draw ground
    ctx.fillStyle = '#2d5016'
    ctx.fillRect(0, height - 50, width, 50)
    ctx.fillStyle = '#8B4513'
    ctx.fillRect(0, height - 60, width, 10)

    // Draw layers
    layers.forEach((layer, index) => {
      const y = height - 60 - (layer.height * scale)

      // Draw layer line
      ctx.strokeStyle = layer.color
      ctx.lineWidth = 2
      ctx.setLineDash([5, 5])
      ctx.beginPath()
      ctx.moveTo(0, y)
      ctx.lineTo(width, y)
      ctx.stroke()
      ctx.setLineDash([])

      // Draw cloud visualization
      if (layer.isCloud && current.cloud_cover > 20) {
        const cloudThickness = (current.cloud_cover / 100) * 80
        ctx.fillStyle = `rgba(255, 255, 255, ${current.cloud_cover / 200 + 0.3})`
        ctx.fillRect(0, y - cloudThickness, width, cloudThickness)

        // Draw cloud particles
        for (let i = 0; i < current.cloud_cover / 5; i++) {
          const x = (i * 60 + Date.now() / 100) % width
          const cloudY = y - Math.random() * cloudThickness
          ctx.beginPath()
          ctx.arc(x, cloudY, 15 + Math.random() * 10, 0, Math.PI * 2)
          ctx.fillStyle = `rgba(255, 255, 255, ${0.4 + Math.random() * 0.3})`
          ctx.fill()
        }
      }

      // Draw precipitation
      if (layer.isPrecip && current.precipitation > 0) {
        ctx.strokeStyle = '#4169E1'
        ctx.lineWidth = 1
        for (let i = 0; i < current.precipitation * 20; i++) {
          const x = Math.random() * width
          const y1 = y
          const y2 = y + 40 + Math.random() * 100
          ctx.beginPath()
          ctx.moveTo(x, y1)
          ctx.lineTo(x, y2)
          ctx.stroke()
        }
      }

      // Draw layer label
      ctx.fillStyle = '#ffffff'
      ctx.font = 'bold 14px sans-serif'
      ctx.fillText(layer.name, 10, y - 10)

      // Draw height marker
      ctx.fillStyle = '#ffffff'
      ctx.font = '12px sans-serif'
      ctx.fillText(`${(layer.height / 1000).toFixed(1)} km`, width - 60, y - 10)

      // Draw temperature
      if (layer.temp !== undefined) {
        ctx.fillStyle = '#ffcc00'
        ctx.font = '12px sans-serif'
        ctx.fillText(`${layer.temp.toFixed(1)}°C`, width - 60, y + 10)
      }
    })

    // Draw wind arrows at different heights
    const drawWindArrow = (x, y, speed, direction) => {
      ctx.save()
      ctx.translate(x, y)
      ctx.rotate((direction * Math.PI) / 180)
      
      // Arrow shaft
      ctx.strokeStyle = '#ffffff'
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.moveTo(0, 0)
      ctx.lineTo(speed / 2, 0)
      ctx.stroke()

      // Arrow head
      ctx.beginPath()
      ctx.moveTo(speed / 2, 0)
      ctx.lineTo(speed / 2 - 5, -5)
      ctx.moveTo(speed / 2, 0)
      ctx.lineTo(speed / 2 - 5, 5)
      ctx.stroke()

      ctx.restore()
    }

    // Draw wind at ground level
    drawWindArrow(width / 2, height - 70, current.wind_speed_10m, current.wind_direction_10m)

    // Draw title
    ctx.fillStyle = '#ffffff'
    ctx.font = 'bold 16px sans-serif'
    ctx.fillText('Atmospheric Cross-Section', 10, 25)

  }, [weatherData])

  return (
    <div className="space-y-4">
      <canvas
        ref={canvasRef}
        width={800}
        height={600}
        className="w-full border border-purple-500/30 rounded-lg bg-black"
      />
      
      {/* Data Cards Below Canvas */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {/* Ground Level Card */}
        <div className="bg-gradient-to-br from-purple-950/50 to-slate-900/50 border border-purple-500/30 rounded-lg p-4">
          <div className="flex items-center gap-2 mb-2">
            <Thermometer className="w-4 h-4 text-purple-400" />
            <div className="text-sm font-semibold">Ground Level</div>
          </div>
          <div className="space-y-1 text-xs">
            <div>Temp: {current.temperature_2m.toFixed(1)}°C</div>
            <div>Humidity: {current.relative_humidity_2m}%</div>
            <div>Wind: {current.wind_speed_10m.toFixed(1)} km/h</div>
          </div>
        </div>

        {/* Cloud Layer Card */}
        <div className="bg-gradient-to-br from-cyan-950/50 to-slate-900/50 border border-cyan-500/30 rounded-lg p-4">
          <div className="flex items-center gap-2 mb-2">
            <Cloud className="w-4 h-4 text-cyan-400" />
            <div className="text-sm font-semibold">Cloud Layer</div>
          </div>
          <div className="space-y-1 text-xs">
            <div>Base: {(calculateCloudBase(current.temperature_2m, current.relative_humidity_2m) / 1000).toFixed(1)} km</div>
            <div>Cover: {current.cloud_cover}%</div>
            <div>Type: {getCloudType(calculateCloudBase(current.temperature_2m, current.relative_humidity_2m), current.cloud_cover).type}</div>
          </div>
        </div>

        {/* Precipitation Card */}
        <div className="bg-gradient-to-br from-blue-950/50 to-slate-900/50 border border-blue-500/30 rounded-lg p-4">
          <div className="flex items-center gap-2 mb-2">
            <Droplets className="w-4 h-4 text-blue-400" />
            <div className="text-sm font-semibold">Precipitation</div>
          </div>
          <div className="space-y-1 text-xs">
            <div>Amount: {current.precipitation} mm</div>
            <div>Level: {((calculateCloudBase(current.temperature_2m, current.relative_humidity_2m) + 500) / 1000).toFixed(1)} km</div>
            <div>Status: {current.precipitation > 0 ? 'Active' : 'None'}</div>
          </div>
        </div>

        {/* Wind Pattern Card */}
        <div className="bg-gradient-to-br from-emerald-950/50 to-slate-900/50 border border-emerald-500/30 rounded-lg p-4">
          <div className="flex items-center gap-2 mb-2">
            <Wind className="w-4 h-4 text-emerald-400" />
            <div className="text-sm font-semibold">Wind Pattern</div>
          </div>
          <div className="space-y-1 text-xs">
            <div>Speed: {current.wind_speed_10m.toFixed(1)} km/h</div>
            <div>Direction: {current.wind_direction_10m}°</div>
            <div>Gusts: {current.wind_gusts_10m?.toFixed(1) || 'N/A'} km/h</div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default AtmosphericLayersDiagram

