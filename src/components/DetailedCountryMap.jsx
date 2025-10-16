import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { Layers, MapPin } from 'lucide-react'
import { Badge } from '@/components/ui/badge.jsx'

// Detailed country map data with SVG paths (simplified GeoJSON-derived)
const DETAILED_COUNTRY_MAPS = {
  'United Kingdom': {
    viewBox: '-10 49 14 12',
    mainPath: 'M-8,59 L-7,60 L-6,60.5 L-5,60.8 L-3.5,60.5 L-2,59.5 L-1,58 L0,57 L1,56 L1.5,55 L1.8,54 L1.5,53 L1,52 L0,51 L-1,50.5 L-2,50 L-3,50 L-4,50.5 L-5,51 L-6,52 L-7,53.5 L-7.5,55 L-8,56.5 L-8,58 Z M-3,57 L-2.5,57.5 L-2,57.8 L-1.5,57.5 L-1.2,57 L-1.5,56.5 L-2,56.2 L-2.5,56.5 L-3,57 Z',
    neighbors: [
      { name: 'Ireland', path: 'M-9.5,54 L-9,55 L-8.5,56 L-8.2,57 L-8.5,58 L-9,58.5 L-9.5,58.2 L-10,57.5 L-10,56.5 L-9.8,55.5 L-9.5,54 Z' },
      { name: 'France', path: 'M-5,49 L-3,48.5 L0,48.8 L2,49.2 L3.5,49.8 L4,50.5 L3.5,51 L2.5,51.2 L1,51 L-1,50.8 L-3,50.5 L-4.5,50 L-5,49 Z' }
    ],
    center: [-3, 54.5],
    bounds: { minLat: 50, maxLat: 59, minLon: -8, maxLon: 2 }
  },
  'Australia': {
    viewBox: '110 -45 45 38',
    mainPath: 'M113,-10 L115,-11 L118,-11.5 L122,-12 L126,-12.8 L130,-13.5 L134,-14 L138,-14.2 L142,-14 L145,-13.5 L148,-13 L150,-12.5 L152,-12 L153,-11 L153,-10 L152.5,-9 L152,-8 L151,-7 L150,-6.5 L149,-6.8 L148,-7.5 L147,-8.2 L146,-9 L145,-10 L144,-11 L143,-12 L142,-13 L141,-14 L140,-15 L139,-16 L138,-17.5 L137,-19 L136,-20.5 L135,-22 L134,-23.5 L133,-25 L132,-26.5 L131,-28 L130,-29.5 L129,-31 L128,-32.5 L127,-34 L126,-35.5 L125,-37 L124,-38.5 L123,-40 L122,-41 L121,-41.8 L120,-42.5 L119,-43 L118,-43.2 L117,-43 L116,-42.5 L115,-42 L114.5,-41 L114.2,-40 L114,-39 L113.8,-38 L113.5,-37 L113.2,-36 L113,-35 L113,-34 L113.2,-33 L113.5,-32 L114,-31 L114.5,-30 L115,-29 L115.5,-28 L116,-27 L116.5,-26 L117,-25 L117.5,-24 L118,-23 L118.5,-22 L119,-21 L119.5,-20 L120,-19 L120.5,-18 L121,-17 L121.5,-16 L122,-15 L122,-14 L121.5,-13 L121,-12 L120,-11.5 L119,-11.2 L118,-11 L117,-10.8 L116,-10.5 L115,-10.2 L114,-10 L113,-10 Z M145,-25 L146,-24 L147,-23.5 L148,-23.8 L148.5,-24.5 L148,-25.2 L147,-25.8 L146,-26 L145,-25.8 L145,-25 Z',
    neighbors: [
      { name: 'Indonesia', path: 'M118,-8 L120,-7.5 L123,-7 L126,-6.8 L129,-6.5 L132,-6.2 L135,-6 L138,-5.8 L140,-6 L141,-6.5 L141.5,-7.2 L141,-8 L140,-8.5 L138,-8.8 L136,-9 L134,-9.2 L132,-9.5 L130,-9.8 L128,-10 L126,-10.2 L124,-10.5 L122,-10.8 L120,-11 L118,-10.5 L117,-9.8 L116.5,-9 L117,-8.5 L118,-8 Z' },
      { name: 'Papua New Guinea', path: 'M142,-10 L144,-9.5 L146,-9 L148,-8.8 L150,-8.5 L152,-8.2 L153,-8.5 L153.5,-9.2 L153,-10 L152,-10.5 L150,-10.8 L148,-11 L146,-11.2 L144,-11.5 L142,-11.2 L141,-10.8 L141,-10.2 L142,-10 Z' },
      { name: 'New Zealand', path: 'M165,-34 L166,-33 L167,-32.5 L167.5,-33 L167.8,-34 L167.5,-35 L167,-35.8 L166,-36.2 L165,-36 L164.5,-35.2 L165,-34 Z M165,-40 L166,-39 L167,-38.5 L168,-38.8 L168.5,-39.5 L168.2,-40.5 L167.5,-41.2 L166.5,-41.5 L165.5,-41.2 L165,-40.5 L165,-40 Z' }
    ],
    center: [133, -27],
    bounds: { minLat: -44, maxLat: -10, minLon: 113, maxLon: 153 }
  },
  'United States': {
    viewBox: '-130 24 65 28',
    mainPath: 'M-125,49 L-123,49 L-120,49 L-117,49 L-114,49 L-111,48.8 L-108,48.5 L-105,48.2 L-102,48 L-99,47.8 L-96,47.5 L-93,47.2 L-90,47 L-87,46.8 L-84,46.5 L-81,46.2 L-78,46 L-75,45.8 L-72,45.5 L-69,45.2 L-66,45 L-66,42 L-66,39 L-66,36 L-66,33 L-66,30 L-66,27 L-69,27 L-72,27 L-75,27.2 L-78,27.5 L-81,27.8 L-84,28 L-87,28.2 L-90,28.5 L-93,28.8 L-96,29 L-99,29.2 L-102,29.5 L-105,29.8 L-108,30 L-111,30.2 L-114,30.5 L-117,30.8 L-120,31 L-123,31.2 L-125,31.5 L-125,34 L-125,37 L-125,40 L-125,43 L-125,46 L-125,49 Z M-122,47 L-120,46.8 L-118,46.5 L-116,46.2 L-114,46 L-112,45.8 L-110,45.5 L-108,45.2 L-106,45 L-104,44.8 L-102,44.5 L-100,44.2 L-98,44 L-96,43.8 L-94,43.5 L-92,43.2 L-90,43 L-88,42.8 L-86,42.5 L-84,42.2 L-82,42 L-80,41.8 L-78,41.5 L-76,41.2 L-74,41 L-72,40.8 L-70,40.5 L-68,40.2 L-68,37 L-68,34 L-68,31 L-68,28 L-70,28.2 L-72,28.5 L-74,28.8 L-76,29 L-78,29.2 L-80,29.5 L-82,29.8 L-84,30 L-86,30.2 L-88,30.5 L-90,30.8 L-92,31 L-94,31.2 L-96,31.5 L-98,31.8 L-100,32 L-102,32.2 L-104,32.5 L-106,32.8 L-108,33 L-110,33.2 L-112,33.5 L-114,33.8 L-116,34 L-118,34.2 L-120,34.5 L-122,34.8 L-122,37 L-122,40 L-122,43 L-122,46 L-122,47 Z',
    neighbors: [
      { name: 'Canada', path: 'M-125,49.5 L-123,50 L-120,50.2 L-117,50.5 L-114,50.8 L-111,51 L-108,51.2 L-105,51.5 L-102,51.8 L-99,52 L-96,52.2 L-93,52.5 L-90,52.8 L-87,53 L-84,53.2 L-81,53.5 L-78,53.8 L-75,54 L-72,54.2 L-69,54.5 L-66,54.8 L-66,52 L-66,49.5 L-69,49.2 L-72,49 L-75,48.8 L-78,48.5 L-81,48.2 L-84,48 L-87,47.8 L-90,47.5 L-93,47.2 L-96,47 L-99,46.8 L-102,46.5 L-105,46.2 L-108,46 L-111,45.8 L-114,45.5 L-117,45.2 L-120,45 L-123,44.8 L-125,44.5 L-125,47 L-125,49.5 Z' },
      { name: 'Mexico', path: 'M-117,24 L-115,24.2 L-113,24.5 L-111,24.8 L-109,25 L-107,25.2 L-105,25.5 L-103,25.8 L-101,26 L-99,26.2 L-97,26.5 L-95,26.8 L-93,27 L-91,27.2 L-89,27.5 L-87,27.8 L-85,28 L-83,27.8 L-81,27.5 L-79,27.2 L-77,27 L-75,26.8 L-73,26.5 L-71,26.2 L-69,26 L-69,28 L-72,28.2 L-75,28.5 L-78,28.8 L-81,29 L-84,29.2 L-87,29.5 L-90,29.8 L-93,30 L-96,30.2 L-99,30.5 L-102,30.8 L-105,31 L-108,31.2 L-111,31.5 L-114,31.8 L-117,32 L-117,30 L-117,28 L-117,26 L-117,24 Z' }
    ],
    center: [-95, 37],
    bounds: { minLat: 25, maxLat: 49, minLon: -125, maxLon: -66 }
  }
}

export default function DetailedCountryMap({ 
  weatherData, 
  location,
  mapType = 'temperature'
}) {
  const svgRef = useRef(null)
  const canvasRef = useRef(null)
  const animationRef = useRef(null)
  const [country, setCountry] = useState('Default')
  const [mapData, setMapData] = useState(null)

  useEffect(() => {
    // Detect country from location string and coordinates
    const locationStr = location || ''
    let detectedCountry = 'Default'
    
    const countryAliases = {
      'United Kingdom': ['United Kingdom', 'UK', 'England', 'Scotland', 'Wales', 'Northern Ireland', 'Britain', 'Great Britain'],
      'United States': ['United States', 'USA', 'US', 'America'],
      'Australia': ['Australia', 'AU']
    }
    
    for (const [countryName, aliases] of Object.entries(countryAliases)) {
      if (aliases.some(alias => locationStr.includes(alias))) {
        detectedCountry = countryName
        break
      }
    }
    
    // If still default, try to detect by coordinates
    if (detectedCountry === 'Default' && weatherData?.latitude && weatherData?.longitude) {
      const lat = weatherData.latitude
      const lon = weatherData.longitude
      
      for (const [countryName, countryData] of Object.entries(DETAILED_COUNTRY_MAPS)) {
        const bounds = countryData.bounds
        if (lat >= bounds.minLat && lat <= bounds.maxLat && 
            lon >= bounds.minLon && lon <= bounds.maxLon) {
          detectedCountry = countryName
          break
        }
      }
    }
    
    setCountry(detectedCountry)
    setMapData(DETAILED_COUNTRY_MAPS[detectedCountry] || null)
  }, [location, weatherData])

  useEffect(() => {
    if (!canvasRef.current || !weatherData || !mapData) return

    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    const width = canvas.width
    const height = canvas.height

    let frame = 0

    const animate = () => {
      ctx.clearRect(0, 0, width, height)

      // Draw weather overlay based on type
      drawWeatherOverlay(ctx, width, height, frame)

      // Draw location marker
      drawLocationMarker(ctx, width, height, frame)

      frame++
      animationRef.current = requestAnimationFrame(animate)
    }

    animate()

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current)
      }
    }
  }, [weatherData, mapData, mapType])

  const drawWeatherOverlay = (ctx, width, height, frame) => {
    // Weather visualization overlay (temperature zones, wind arrows, etc.)
    switch (mapType) {
      case 'temperature':
        drawTemperatureOverlay(ctx, width, height, frame)
        break
      case 'pressure':
        drawPressureOverlay(ctx, width, height, frame)
        break
      case 'wind':
        drawWindOverlay(ctx, width, height, frame)
        break
      case 'precipitation':
        drawPrecipitationOverlay(ctx, width, height, frame)
        break
      case 'humidity':
        drawHumidityOverlay(ctx, width, height, frame)
        break
    }
  }

  const drawTemperatureOverlay = (ctx, width, height, frame) => {
    const temp = weatherData?.current?.temperature_2m || 15
    
    // Animated temperature zones
    const offsetX = Math.sin(frame * 0.02) * 30
    const offsetY = Math.cos(frame * 0.02) * 30

    let colors = []
    if (temp > 25) {
      colors = [
        { color: 'rgba(239, 68, 68, 0.3)', radius: 0.25 },
        { color: 'rgba(251, 146, 60, 0.25)', radius: 0.4 },
        { color: 'rgba(252, 211, 77, 0.15)', radius: 0.6 }
      ]
    } else if (temp > 15) {
      colors = [
        { color: 'rgba(251, 146, 60, 0.25)', radius: 0.25 },
        { color: 'rgba(250, 204, 21, 0.2)', radius: 0.4 },
        { color: 'rgba(134, 239, 172, 0.15)', radius: 0.6 }
      ]
    } else if (temp > 5) {
      colors = [
        { color: 'rgba(34, 197, 94, 0.25)', radius: 0.25 },
        { color: 'rgba(59, 130, 246, 0.2)', radius: 0.4 },
        { color: 'rgba(147, 197, 253, 0.15)', radius: 0.6 }
      ]
    } else {
      colors = [
        { color: 'rgba(59, 130, 246, 0.3)', radius: 0.25 },
        { color: 'rgba(147, 197, 253, 0.25)', radius: 0.4 },
        { color: 'rgba(191, 219, 254, 0.15)', radius: 0.6 }
      ]
    }

    colors.reverse().forEach((layer, i) => {
      const radius = layer.radius * width + Math.sin(frame * 0.03 + i) * 15
      ctx.fillStyle = layer.color
      ctx.beginPath()
      ctx.arc(width/2 + offsetX, height/2 + offsetY, radius, 0, Math.PI * 2)
      ctx.fill()
    })
  }

  const drawPressureOverlay = (ctx, width, height, frame) => {
    const pressure = weatherData?.current?.pressure_msl || 1013
    const centerX = width/2 + Math.sin(frame * 0.01) * 20
    const centerY = height/2 + Math.cos(frame * 0.01) * 20

    const isHighPressure = pressure > 1013
    const baseColor = isHighPressure ? [59, 130, 246] : [239, 68, 68]

    for (let i = 0; i < 6; i++) {
      const radius = (i + 1) * width / 8 + Math.sin(frame * 0.02 + i * 0.5) * 10
      const opacity = 0.3 - (i * 0.04)
      
      ctx.strokeStyle = `rgba(${baseColor[0]}, ${baseColor[1]}, ${baseColor[2]}, ${opacity})`
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.arc(centerX, centerY, radius, 0, Math.PI * 2)
      ctx.stroke()
    }
  }

  const drawWindOverlay = (ctx, width, height, frame) => {
    const windSpeed = weatherData?.current?.wind_speed_10m || 0
    const windDirection = (weatherData?.current?.wind_direction_10m || 0) * Math.PI / 180

    const spacing = 50
    const arrowLength = Math.min(windSpeed * 2, 30)

    ctx.strokeStyle = `rgba(6, 182, 212, ${Math.min(windSpeed / 50, 0.6)})`
    ctx.fillStyle = `rgba(6, 182, 212, ${Math.min(windSpeed / 50, 0.6)})`
    ctx.lineWidth = 2

    for (let y = spacing; y < height; y += spacing) {
      for (let x = spacing; x < width; x += spacing) {
        const offset = Math.sin(frame * 0.05 + x * 0.01 + y * 0.01) * 8
        const angle = windDirection + offset * 0.1

        const endX = x + Math.cos(angle) * arrowLength
        const endY = y + Math.sin(angle) * arrowLength

        ctx.beginPath()
        ctx.moveTo(x, y)
        ctx.lineTo(endX, endY)
        ctx.stroke()

        const headLength = 6
        const headAngle = Math.PI / 6
        ctx.beginPath()
        ctx.moveTo(endX, endY)
        ctx.lineTo(
          endX - headLength * Math.cos(angle - headAngle),
          endY - headLength * Math.sin(angle - headAngle)
        )
        ctx.lineTo(
          endX - headLength * Math.cos(angle + headAngle),
          endY - headLength * Math.sin(angle + headAngle)
        )
        ctx.closePath()
        ctx.fill()
      }
    }
  }

  const drawPrecipitationOverlay = (ctx, width, height, frame) => {
    const precipitation = weatherData?.current?.precipitation || 0
    const cloudCover = weatherData?.current?.cloud_cover || 0

    // Cloud layers
    const cloudOpacity = cloudCover / 200
    ctx.fillStyle = `rgba(156, 163, 175, ${cloudOpacity})`
    
    for (let i = 0; i < 3; i++) {
      const y = (i * height / 3) + Math.sin(frame * 0.02 + i) * 20
      ctx.fillRect(0, y, width, height / 3)
    }

    // Rain particles
    if (precipitation > 0) {
      const particleCount = Math.min(precipitation * 10, 50)
      ctx.fillStyle = 'rgba(147, 197, 253, 0.5)'
      
      for (let i = 0; i < particleCount; i++) {
        const x = (i * 37 + frame * 2) % width
        const y = (i * 53 + frame * 3) % height
        ctx.fillRect(x, y, 2, 8)
      }
    }
  }

  const drawHumidityOverlay = (ctx, width, height, frame) => {
    const humidity = weatherData?.current?.relative_humidity_2m || 50

    const layers = [
      { color: 'rgba(147, 197, 253, 0.15)', offset: 0 },
      { color: 'rgba(59, 130, 246, 0.12)', offset: 0.33 },
      { color: 'rgba(29, 78, 216, 0.1)', offset: 0.66 }
    ]
    
    layers.forEach((layer, i) => {
      const yOffset = Math.sin(frame * 0.02 + i) * 15
      ctx.fillStyle = layer.color
      ctx.fillRect(0, height * layer.offset + yOffset, width, height / 3)
    })
  }

  const drawLocationMarker = (ctx, width, height, frame) => {
    if (!weatherData?.latitude || !weatherData?.longitude || !mapData) return

    const bounds = mapData.bounds
    const toCanvasX = (lon) => {
      return ((lon - bounds.minLon) / (bounds.maxLon - bounds.minLon)) * width
    }
    const toCanvasY = (lat) => {
      return height - ((lat - bounds.minLat) / (bounds.maxLat - bounds.minLat)) * height
    }

    const markerX = toCanvasX(weatherData.longitude)
    const markerY = toCanvasY(weatherData.latitude)

    if (markerX < 0 || markerX > width || markerY < 0 || markerY > height) return

    // Pulsing circle
    const pulseRadius = 15 + Math.sin(frame * 0.1) * 6
    const pulseOpacity = 0.3 + Math.sin(frame * 0.1) * 0.15

    ctx.fillStyle = `rgba(236, 72, 153, ${pulseOpacity})`
    ctx.beginPath()
    ctx.arc(markerX, markerY, pulseRadius, 0, Math.PI * 2)
    ctx.fill()

    ctx.fillStyle = 'rgba(236, 72, 153, 0.7)'
    ctx.beginPath()
    ctx.arc(markerX, markerY, 6, 0, Math.PI * 2)
    ctx.fill()

    ctx.fillStyle = 'rgba(255, 255, 255, 1)'
    ctx.beginPath()
    ctx.arc(markerX, markerY, 3, 0, Math.PI * 2)
    ctx.fill()
  }

  if (!mapData) {
    return (
      <div className="flex items-center justify-center h-[400px] bg-slate-950 rounded-lg border border-purple-500/30">
        <p className="text-muted-foreground">Map not available for this location</p>
      </div>
    )
  }

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.5 }}
      className="relative rounded-lg overflow-hidden border border-purple-500/30 bg-slate-950"
    >
      {/* Header Badges */}
      <div className="absolute top-3 left-3 z-20 flex items-center gap-2">
        <Badge variant="outline" className="bg-black/70 border-purple-500/30">
          <Layers className="w-3 h-3 mr-1" />
          {mapType.charAt(0).toUpperCase() + mapType.slice(1)} Map
        </Badge>
      </div>

      <div className="absolute top-3 right-3 z-20">
        <Badge variant="outline" className="bg-black/70 border-purple-500/30">
          <MapPin className="w-3 h-3 mr-1" />
          {country}
        </Badge>
      </div>

      {/* SVG Map Layer */}
      <div className="absolute inset-0 z-0">
        <svg
          ref={svgRef}
          viewBox={mapData.viewBox}
          className="w-full h-full"
          style={{ minHeight: '400px' }}
        >
          {/* Ocean background */}
          <rect
            x={mapData.viewBox.split(' ')[0]}
            y={mapData.viewBox.split(' ')[1]}
            width={mapData.viewBox.split(' ')[2]}
            height={mapData.viewBox.split(' ')[3]}
            fill="#0f172a"
          />

          {/* Neighbor countries */}
          {mapData.neighbors?.map((neighbor, index) => (
            <g key={index}>
              <path
                d={neighbor.path}
                fill="#1e293b"
                stroke="#334155"
                strokeWidth="0.1"
                opacity="0.6"
              />
              <text
                x={neighbor.path.match(/M([-\d.]+)/)?.[1] || 0}
                y={neighbor.path.match(/M[-\d.]+,([-\d.]+)/)?.[1] || 0}
                fill="#64748b"
                fontSize="2"
                fontFamily="sans-serif"
              >
                {neighbor.name}
              </text>
            </g>
          ))}

          {/* Main country */}
          <path
            d={mapData.mainPath}
            fill="#334155"
            stroke="#8b5cf6"
            strokeWidth="0.15"
            opacity="0.8"
          />

          {/* Country label */}
          <text
            x={mapData.center[0]}
            y={mapData.center[1]}
            fill="#e2e8f0"
            fontSize="3"
            fontWeight="bold"
            fontFamily="sans-serif"
            textAnchor="middle"
          >
            {country}
          </text>
        </svg>
      </div>

      {/* Canvas Weather Overlay */}
      <canvas
        ref={canvasRef}
        width={800}
        height={500}
        className="relative z-10 w-full h-auto"
        style={{ maxHeight: '500px', mixBlendMode: 'screen' }}
      />

      {/* Legend */}
      <div className="absolute bottom-3 left-3 z-20 bg-black/70 backdrop-blur-sm rounded-lg p-3 border border-purple-500/30">
        <div className="text-xs font-semibold text-purple-300 mb-1">
          {location || 'Current Location'}
        </div>
        <div className="text-xs text-gray-300">
          {mapType === 'temperature' && `${weatherData?.current?.temperature_2m?.toFixed(1)}°C`}
          {mapType === 'pressure' && `${weatherData?.current?.pressure_msl?.toFixed(0)} hPa`}
          {mapType === 'wind' && `${weatherData?.current?.wind_speed_10m?.toFixed(1)} km/h`}
          {mapType === 'precipitation' && `${weatherData?.current?.precipitation?.toFixed(1)} mm`}
          {mapType === 'humidity' && `${weatherData?.current?.relative_humidity_2m}%`}
        </div>
      </div>
    </motion.div>
  )
}

