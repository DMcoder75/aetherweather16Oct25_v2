import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { Layers, MapPin, Loader2 } from 'lucide-react'
import { Badge } from '@/components/ui/badge.jsx'

export default function GeographicWeatherMap({ 
  weatherData, 
  location,
  mapType = 'temperature'
}) {
  const svgRef = useRef(null)
  const canvasRef = useRef(null)
  const animationRef = useRef(null)
  const [geoData, setGeoData] = useState(null)
  const [currentCountry, setCurrentCountry] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  // Load GeoJSON data
  useEffect(() => {
    const loadGeoData = async () => {
      try {
        setLoading(true)
        const response = await fetch('/world-countries.geojson')
        if (!response.ok) throw new Error('Failed to load map data')
        const data = await response.json()
        setGeoData(data)
        setLoading(false)
      } catch (err) {
        console.error('Error loading GeoJSON:', err)
        setError(err.message)
        setLoading(false)
      }
    }
    loadGeoData()
  }, [])

  // Detect country from location or coordinates
  useEffect(() => {
    if (!geoData || !weatherData) return

    const locationStr = location || ''
    let detectedCountry = null

    // First try to match by location string
    for (const feature of geoData.features) {
      const countryName = feature.properties.NAME || feature.properties.name
      const admin = feature.properties.ADMIN || feature.properties.admin
      
      // Check various name formats
      if (locationStr.includes(countryName) || 
          locationStr.includes(admin) ||
          locationStr.includes(feature.properties.NAME_LONG || '') ||
          locationStr.includes(feature.properties.ISO_A2 || '')) {
        detectedCountry = feature
        break
      }
    }

    // If not found by name, try by coordinates
    if (!detectedCountry && weatherData.latitude && weatherData.longitude) {
      const lat = weatherData.latitude
      const lon = weatherData.longitude

      for (const feature of geoData.features) {
        if (pointInPolygon([lon, lat], feature.geometry)) {
          detectedCountry = feature
          break
        }
      }
    }

    setCurrentCountry(detectedCountry)
  }, [geoData, location, weatherData])

  // Simple point-in-polygon check
  const pointInPolygon = (point, geometry) => {
    if (!geometry) return false
    
    if (geometry.type === 'Polygon') {
      return pointInRing(point, geometry.coordinates[0])
    } else if (geometry.type === 'MultiPolygon') {
      for (const polygon of geometry.coordinates) {
        if (pointInRing(point, polygon[0])) return true
      }
    }
    return false
  }

  const pointInRing = (point, ring) => {
    let inside = false
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const xi = ring[i][0], yi = ring[i][1]
      const xj = ring[j][0], yj = ring[j][1]
      
      const intersect = ((yi > point[1]) !== (yj > point[1])) &&
        (point[0] < (xj - xi) * (point[1] - yi) / (yj - yi) + xi)
      if (intersect) inside = !inside
    }
    return inside
  }

  // Get bounding box for a geometry
  const getBounds = (geometry) => {
    let minLon = Infinity, maxLon = -Infinity
    let minLat = Infinity, maxLat = -Infinity

    const processCoords = (coords) => {
      if (typeof coords[0] === 'number') {
        minLon = Math.min(minLon, coords[0])
        maxLon = Math.max(maxLon, coords[0])
        minLat = Math.min(minLat, coords[1])
        maxLat = Math.max(maxLat, coords[1])
      } else {
        coords.forEach(processCoords)
      }
    }

    if (geometry.type === 'Polygon') {
      geometry.coordinates.forEach(processCoords)
    } else if (geometry.type === 'MultiPolygon') {
      geometry.coordinates.forEach(polygon => polygon.forEach(processCoords))
    }

    return { minLon, maxLon, minLat, maxLat }
  }

  // Convert GeoJSON coordinates to SVG path
  const geoJSONToPath = (geometry) => {
    if (!geometry) return ''

    const pathParts = []

    const coordsToPath = (coords, close = true) => {
      if (coords.length === 0) return ''
      const parts = coords.map((coord, i) => {
        const [x, y] = coord
        return `${i === 0 ? 'M' : 'L'}${x},${y}`
      })
      return parts.join(' ') + (close ? ' Z' : '')
    }

    if (geometry.type === 'Polygon') {
      geometry.coordinates.forEach(ring => {
        pathParts.push(coordsToPath(ring))
      })
    } else if (geometry.type === 'MultiPolygon') {
      geometry.coordinates.forEach(polygon => {
        polygon.forEach(ring => {
          pathParts.push(coordsToPath(ring))
        })
      })
    }

    return pathParts.join(' ')
  }

  // Get neighboring countries (within certain distance)
  const getNeighbors = () => {
    if (!currentCountry || !geoData) return []
    
    const currentBounds = getBounds(currentCountry.geometry)
    const neighbors = []

    const expandedBounds = {
      minLon: currentBounds.minLon - 20,
      maxLon: currentBounds.maxLon + 20,
      minLat: currentBounds.minLat - 20,
      maxLat: currentBounds.maxLat + 20
    }

    for (const feature of geoData.features) {
      if (feature === currentCountry) continue
      
      const bounds = getBounds(feature.geometry)
      
      // Check if bounding boxes overlap or are close
      if (bounds.maxLon >= expandedBounds.minLon &&
          bounds.minLon <= expandedBounds.maxLon &&
          bounds.maxLat >= expandedBounds.minLat &&
          bounds.minLat <= expandedBounds.maxLat) {
        neighbors.push(feature)
      }
    }

    return neighbors.slice(0, 10) // Limit to 10 neighbors for performance
  }

  // Canvas animation for weather overlay
  useEffect(() => {
    if (!canvasRef.current || !weatherData || !currentCountry) return

    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    const width = canvas.width
    const height = canvas.height

    const bounds = getBounds(currentCountry.geometry)
    const padding = 0.1
    const lonRange = bounds.maxLon - bounds.minLon
    const latRange = bounds.maxLat - bounds.minLat
    
    const viewBounds = {
      minLon: bounds.minLon - lonRange * padding,
      maxLon: bounds.maxLon + lonRange * padding,
      minLat: bounds.minLat - latRange * padding,
      maxLat: bounds.maxLat + latRange * padding
    }

    const toCanvasX = (lon) => {
      return ((lon - viewBounds.minLon) / (viewBounds.maxLon - viewBounds.minLon)) * width
    }
    const toCanvasY = (lat) => {
      return height - ((lat - viewBounds.minLat) / (viewBounds.maxLat - viewBounds.minLat)) * height
    }

    let frame = 0

    const animate = () => {
      ctx.clearRect(0, 0, width, height)

      // Draw weather overlay
      drawWeatherOverlay(ctx, width, height, frame)

      // Draw location marker
      if (weatherData.latitude && weatherData.longitude) {
        const markerX = toCanvasX(weatherData.longitude)
        const markerY = toCanvasY(weatherData.latitude)

        if (markerX >= 0 && markerX <= width && markerY >= 0 && markerY <= height) {
          drawLocationMarker(ctx, markerX, markerY, frame)
        }
      }

      frame++
      animationRef.current = requestAnimationFrame(animate)
    }

    animate()

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current)
      }
    }
  }, [weatherData, currentCountry, mapType])

  const drawWeatherOverlay = (ctx, width, height, frame) => {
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
    const offsetX = Math.sin(frame * 0.02) * 30
    const offsetY = Math.cos(frame * 0.02) * 30

    let colors = []
    if (temp > 25) {
      colors = [
        { color: 'rgba(239, 68, 68, 0.25)', radius: 0.2 },
        { color: 'rgba(251, 146, 60, 0.2)', radius: 0.35 },
        { color: 'rgba(252, 211, 77, 0.12)', radius: 0.5 }
      ]
    } else if (temp > 15) {
      colors = [
        { color: 'rgba(251, 146, 60, 0.2)', radius: 0.2 },
        { color: 'rgba(250, 204, 21, 0.15)', radius: 0.35 },
        { color: 'rgba(134, 239, 172, 0.12)', radius: 0.5 }
      ]
    } else if (temp > 5) {
      colors = [
        { color: 'rgba(34, 197, 94, 0.2)', radius: 0.2 },
        { color: 'rgba(59, 130, 246, 0.15)', radius: 0.35 },
        { color: 'rgba(147, 197, 253, 0.12)', radius: 0.5 }
      ]
    } else {
      colors = [
        { color: 'rgba(59, 130, 246, 0.25)', radius: 0.2 },
        { color: 'rgba(147, 197, 253, 0.2)', radius: 0.35 },
        { color: 'rgba(191, 219, 254, 0.12)', radius: 0.5 }
      ]
    }

    colors.reverse().forEach((layer, i) => {
      const radius = layer.radius * Math.max(width, height) + Math.sin(frame * 0.03 + i) * 15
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
      const radius = (i + 1) * Math.max(width, height) / 10 + Math.sin(frame * 0.02 + i * 0.5) * 10
      const opacity = 0.25 - (i * 0.03)
      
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

    ctx.strokeStyle = `rgba(6, 182, 212, ${Math.min(windSpeed / 50, 0.5)})`
    ctx.fillStyle = `rgba(6, 182, 212, ${Math.min(windSpeed / 50, 0.5)})`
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

    const cloudOpacity = cloudCover / 200
    ctx.fillStyle = `rgba(156, 163, 175, ${cloudOpacity})`
    
    for (let i = 0; i < 3; i++) {
      const y = (i * height / 3) + Math.sin(frame * 0.02 + i) * 20
      ctx.fillRect(0, y, width, height / 3)
    }

    if (precipitation > 0) {
      const particleCount = Math.min(precipitation * 10, 50)
      ctx.fillStyle = 'rgba(147, 197, 253, 0.4)'
      
      for (let i = 0; i < particleCount; i++) {
        const x = (i * 37 + frame * 2) % width
        const y = (i * 53 + frame * 3) % height
        ctx.fillRect(x, y, 2, 8)
      }
    }
  }

  const drawHumidityOverlay = (ctx, width, height, frame) => {
    const layers = [
      { color: 'rgba(147, 197, 253, 0.12)', offset: 0 },
      { color: 'rgba(59, 130, 246, 0.1)', offset: 0.33 },
      { color: 'rgba(29, 78, 216, 0.08)', offset: 0.66 }
    ]
    
    layers.forEach((layer, i) => {
      const yOffset = Math.sin(frame * 0.02 + i) * 15
      ctx.fillStyle = layer.color
      ctx.fillRect(0, height * layer.offset + yOffset, width, height / 3)
    })
  }

  const drawLocationMarker = (ctx, x, y, frame) => {
    const pulseRadius = 15 + Math.sin(frame * 0.1) * 6
    const pulseOpacity = 0.3 + Math.sin(frame * 0.1) * 0.15

    ctx.fillStyle = `rgba(236, 72, 153, ${pulseOpacity})`
    ctx.beginPath()
    ctx.arc(x, y, pulseRadius, 0, Math.PI * 2)
    ctx.fill()

    ctx.fillStyle = 'rgba(236, 72, 153, 0.7)'
    ctx.beginPath()
    ctx.arc(x, y, 6, 0, Math.PI * 2)
    ctx.fill()

    ctx.fillStyle = 'rgba(255, 255, 255, 1)'
    ctx.beginPath()
    ctx.arc(x, y, 3, 0, Math.PI * 2)
    ctx.fill()
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[400px] bg-slate-950 rounded-lg border border-purple-500/30">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-8 h-8 animate-spin text-purple-400" />
          <p className="text-sm text-muted-foreground">Loading geographic data...</p>
        </div>
      </div>
    )
  }

  if (error || !currentCountry) {
    return (
      <div className="flex items-center justify-center h-[400px] bg-slate-950 rounded-lg border border-purple-500/30">
        <p className="text-muted-foreground">
          {error || 'Country map not available for this location'}
        </p>
      </div>
    )
  }

  const bounds = getBounds(currentCountry.geometry)
  const padding = 0.1
  const lonRange = bounds.maxLon - bounds.minLon
  const latRange = bounds.maxLat - bounds.minLat
  
  const viewBox = `${bounds.minLon - lonRange * padding} ${bounds.minLat - latRange * padding} ${lonRange * (1 + 2 * padding)} ${latRange * (1 + 2 * padding)}`
  const neighbors = getNeighbors()
  const countryName = currentCountry.properties.NAME || currentCountry.properties.name

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.5 }}
      className="relative rounded-lg overflow-hidden border border-purple-500/30 bg-slate-950"
    >
      {/* Header Badges */}
      <div className="absolute top-3 left-3 z-20 flex items-center gap-2">
        <Badge variant="outline" className="bg-black/70 border-purple-500/30 backdrop-blur-sm">
          <Layers className="w-3 h-3 mr-1" />
          {mapType.charAt(0).toUpperCase() + mapType.slice(1)} Map
        </Badge>
      </div>

      <div className="absolute top-3 right-3 z-20">
        <Badge variant="outline" className="bg-black/70 border-purple-500/30 backdrop-blur-sm">
          <MapPin className="w-3 h-3 mr-1" />
          {countryName}
        </Badge>
      </div>

      {/* SVG Map Layer */}
      <div className="absolute inset-0 z-0">
        <svg
          ref={svgRef}
          viewBox={viewBox}
          className="w-full h-full"
          preserveAspectRatio="xMidYMid meet"
          style={{ minHeight: '400px' }}
        >
          {/* Ocean background */}
          <rect
            x={bounds.minLon - lonRange * padding}
            y={bounds.minLat - latRange * padding}
            width={lonRange * (1 + 2 * padding)}
            height={latRange * (1 + 2 * padding)}
            fill="#0f172a"
          />

          {/* Neighbor countries */}
          {neighbors.map((neighbor, index) => (
            <path
              key={index}
              d={geoJSONToPath(neighbor.geometry)}
              fill="#1e293b"
              stroke="#334155"
              strokeWidth={lonRange * 0.002}
              opacity="0.6"
            />
          ))}

          {/* Main country */}
          <path
            d={geoJSONToPath(currentCountry.geometry)}
            fill="#334155"
            stroke="#8b5cf6"
            strokeWidth={lonRange * 0.003}
            opacity="0.85"
          />

          {/* Country label */}
          <text
            x={(bounds.minLon + bounds.maxLon) / 2}
            y={(bounds.minLat + bounds.maxLat) / 2}
            fill="#e2e8f0"
            fontSize={lonRange * 0.08}
            fontWeight="bold"
            fontFamily="sans-serif"
            textAnchor="middle"
            dominantBaseline="middle"
            opacity="0.7"
          >
            {countryName}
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

      {/* Enhanced Data Panel */}
      <div className="absolute bottom-3 left-3 z-20 bg-black/80 backdrop-blur-md rounded-lg p-4 border border-purple-500/40 min-w-[280px]">
        <div className="text-sm font-bold text-purple-300 mb-3">
          {location || 'Current Location'}
        </div>
        
        {/* Temperature Data */}
        {mapType === 'temperature' && (
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-xs text-gray-400">Current</span>
              <span className="text-lg font-bold text-white">{weatherData?.current?.temperature_2m?.toFixed(1)}°C</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-xs text-gray-400">Feels Like</span>
              <span className="text-sm text-gray-200">{weatherData?.current?.apparent_temperature?.toFixed(1)}°C</span>
            </div>
            <div className="h-px bg-purple-500/30 my-2"></div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div>
                <div className="text-gray-400">Min Today</div>
                <div className="text-orange-400 font-semibold">{weatherData?.daily?.temperature_2m_min?.[0]?.toFixed(1)}°C</div>
              </div>
              <div>
                <div className="text-gray-400">Max Today</div>
                <div className="text-red-400 font-semibold">{weatherData?.daily?.temperature_2m_max?.[0]?.toFixed(1)}°C</div>
              </div>
            </div>
          </div>
        )}
        
        {/* Wind Data */}
        {mapType === 'wind' && (
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-xs text-gray-400">Wind Speed</span>
              <span className="text-lg font-bold text-white">{weatherData?.current?.wind_speed_10m?.toFixed(1)} km/h</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-xs text-gray-400">Gusts</span>
              <span className="text-sm text-gray-200">{weatherData?.current?.wind_gusts_10m?.toFixed(1)} km/h</span>
            </div>
            <div className="h-px bg-purple-500/30 my-2"></div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div>
                <div className="text-gray-400">Direction</div>
                <div className="text-cyan-400 font-semibold">{weatherData?.current?.wind_direction_10m}°</div>
              </div>
              <div>
                <div className="text-gray-400">Cardinal</div>
                <div className="text-cyan-400 font-semibold">
                  {(() => {
                    const deg = weatherData?.current?.wind_direction_10m || 0
                    const directions = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW']
                    return directions[Math.round(deg / 45) % 8]
                  })()}
                </div>
              </div>
            </div>
          </div>
        )}
        
        {/* Pressure Data */}
        {mapType === 'pressure' && (
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-xs text-gray-400">Pressure</span>
              <span className="text-lg font-bold text-white">{weatherData?.current?.pressure_msl?.toFixed(1)} hPa</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-xs text-gray-400">System</span>
              <span className="text-sm font-semibold" style={{ color: (weatherData?.current?.pressure_msl || 1013) > 1013 ? '#3b82f6' : '#ef4444' }}>
                {(weatherData?.current?.pressure_msl || 1013) > 1013 ? 'High Pressure' : 'Low Pressure'}
              </span>
            </div>
            <div className="h-px bg-purple-500/30 my-2"></div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div>
                <div className="text-gray-400">Trend</div>
                <div className="text-blue-400 font-semibold">
                  {(weatherData?.current?.pressure_msl || 1013) > 1013 ? 'Rising ↑' : 'Falling ↓'}
                </div>
              </div>
              <div>
                <div className="text-gray-400">Standard</div>
                <div className="text-gray-400 font-semibold">1013 hPa</div>
              </div>
            </div>
          </div>
        )}
        
        {/* Precipitation Data */}
        {mapType === 'precipitation' && (
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-xs text-gray-400">Precipitation</span>
              <span className="text-lg font-bold text-white">{weatherData?.current?.precipitation?.toFixed(1)} mm</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-xs text-gray-400">Cloud Cover</span>
              <span className="text-sm text-gray-200">{weatherData?.current?.cloud_cover}%</span>
            </div>
            <div className="h-px bg-purple-500/30 my-2"></div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div>
                <div className="text-gray-400">Rain Prob.</div>
                <div className="text-blue-400 font-semibold">{weatherData?.daily?.precipitation_probability_max?.[0] || 0}%</div>
              </div>
              <div>
                <div className="text-gray-400">Visibility</div>
                <div className="text-gray-400 font-semibold">{((weatherData?.current?.visibility || 24140) / 1000).toFixed(1)} km</div>
              </div>
            </div>
          </div>
        )}
        
        {/* Humidity Data */}
        {mapType === 'humidity' && (
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-xs text-gray-400">Humidity</span>
              <span className="text-lg font-bold text-white">{weatherData?.current?.relative_humidity_2m}%</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-xs text-gray-400">Dew Point</span>
              <span className="text-sm text-gray-200">{weatherData?.current?.dew_point_2m?.toFixed(1)}°C</span>
            </div>
            <div className="h-px bg-purple-500/30 my-2"></div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div>
                <div className="text-gray-400">Condition</div>
                <div className="text-blue-400 font-semibold">
                  {weatherData?.current?.relative_humidity_2m > 70 ? 'Humid' : weatherData?.current?.relative_humidity_2m > 40 ? 'Moderate' : 'Dry'}
                </div>
              </div>
              <div>
                <div className="text-gray-400">Comfort</div>
                <div className="text-gray-400 font-semibold">
                  {weatherData?.current?.relative_humidity_2m > 60 ? 'Muggy' : 'Pleasant'}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </motion.div>
  )
}

