import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { Layers, MapPin } from 'lucide-react'
import { Badge } from '@/components/ui/badge.jsx'

// Country coordinates for map outlines (simplified)
const COUNTRY_MAPS = {
  'Australia': {
    outline: [
      [113, -10], [153, -10], [153, -44], [113, -44], [113, -10]
    ],
    center: [133, -27],
    bounds: { minLat: -44, maxLat: -10, minLon: 113, maxLon: 153 }
  },
  'United States': {
    outline: [
      [-125, 49], [-66, 49], [-66, 25], [-125, 25], [-125, 49]
    ],
    center: [-95, 37],
    bounds: { minLat: 25, maxLat: 49, minLon: -125, maxLon: -66 }
  },
  'United Kingdom': {
    outline: [
      [-8, 59], [2, 59], [2, 50], [-8, 50], [-8, 59]
    ],
    center: [-3, 54.5],
    bounds: { minLat: 50, maxLat: 59, minLon: -8, maxLon: 2 }
  },
  'Canada': {
    outline: [
      [-141, 83], [-52, 83], [-52, 42], [-141, 42], [-141, 83]
    ],
    center: [-96, 62],
    bounds: { minLat: 42, maxLat: 83, minLon: -141, maxLon: -52 }
  },
  'India': {
    outline: [
      [68, 35], [97, 35], [97, 8], [68, 8], [68, 35]
    ],
    center: [78, 20],
    bounds: { minLat: 8, maxLat: 35, minLon: 68, maxLon: 97 }
  },
  'Germany': {
    outline: [
      [6, 55], [15, 55], [15, 47], [6, 47], [6, 55]
    ],
    center: [10, 51],
    bounds: { minLat: 47, maxLat: 55, minLon: 6, maxLon: 15 }
  },
  'France': {
    outline: [
      [-5, 51], [8, 51], [8, 42], [-5, 42], [-5, 51]
    ],
    center: [2, 46],
    bounds: { minLat: 42, maxLat: 51, minLon: -5, maxLon: 8 }
  },
  'Japan': {
    outline: [
      [129, 46], [146, 46], [146, 31], [129, 31], [129, 46]
    ],
    center: [138, 36],
    bounds: { minLat: 31, maxLat: 46, minLon: 129, maxLon: 146 }
  },
  'Default': {
    outline: [
      [-10, 10], [10, 10], [10, -10], [-10, -10], [-10, 10]
    ],
    center: [0, 0],
    bounds: { minLat: -10, maxLat: 10, minLon: -10, maxLon: 10 }
  }
}

export default function AnimatedWeatherMap({ 
  weatherData, 
  location,
  mapType = 'temperature' // temperature, pressure, wind, precipitation, humidity
}) {
  const canvasRef = useRef(null)
  const animationRef = useRef(null)
  const [country, setCountry] = useState('Default')

  useEffect(() => {
    // Detect country from location string and coordinates
    const locationStr = location || ''
    let detectedCountry = 'Default'
    
    // First try to match by location string with variations
    const countryAliases = {
      'United Kingdom': ['United Kingdom', 'UK', 'England', 'Scotland', 'Wales', 'Northern Ireland', 'Britain', 'Great Britain'],
      'United States': ['United States', 'USA', 'US', 'America'],
      'Australia': ['Australia', 'AU'],
      'Canada': ['Canada', 'CA'],
      'India': ['India', 'IN'],
      'Germany': ['Germany', 'DE', 'Deutschland'],
      'France': ['France', 'FR'],
      'Japan': ['Japan', 'JP']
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
      
      for (const [countryName, countryData] of Object.entries(COUNTRY_MAPS)) {
        if (countryName === 'Default') continue
        const bounds = countryData.bounds
        if (lat >= bounds.minLat && lat <= bounds.maxLat && 
            lon >= bounds.minLon && lon <= bounds.maxLon) {
          detectedCountry = countryName
          break
        }
      }
    }
    
    setCountry(detectedCountry)
  }, [location, weatherData])

  useEffect(() => {
    if (!canvasRef.current || !weatherData) return

    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    const width = canvas.width
    const height = canvas.height

    let frame = 0

    const animate = () => {
      ctx.clearRect(0, 0, width, height)

      // Draw country outline
      drawCountryOutline(ctx, width, height)

      // Draw weather overlay based on type
      switch (mapType) {
        case 'temperature':
          drawTemperatureMap(ctx, width, height, frame)
          break
        case 'pressure':
          drawPressureMap(ctx, width, height, frame)
          break
        case 'wind':
          drawWindMap(ctx, width, height, frame)
          break
        case 'precipitation':
          drawPrecipitationMap(ctx, width, height, frame)
          break
        case 'humidity':
          drawHumidityMap(ctx, width, height, frame)
          break
      }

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
  }, [weatherData, country, mapType])

  const drawCountryOutline = (ctx, width, height) => {
    const countryData = COUNTRY_MAPS[country] || COUNTRY_MAPS['Default']
    const bounds = countryData.bounds

    // Convert lat/lon to canvas coordinates
    const toCanvasX = (lon) => {
      return ((lon - bounds.minLon) / (bounds.maxLon - bounds.minLon)) * width
    }
    const toCanvasY = (lat) => {
      return height - ((lat - bounds.minLat) / (bounds.maxLat - bounds.minLat)) * height
    }

    // Draw country outline
    ctx.strokeStyle = 'rgba(139, 92, 246, 0.6)'
    ctx.lineWidth = 3
    ctx.beginPath()
    
    countryData.outline.forEach((point, i) => {
      const x = toCanvasX(point[0])
      const y = toCanvasY(point[1])
      if (i === 0) {
        ctx.moveTo(x, y)
      } else {
        ctx.lineTo(x, y)
      }
    })
    
    ctx.closePath()
    ctx.stroke()

    // Fill with subtle solid color
    ctx.fillStyle = 'rgba(139, 92, 246, 0.08)'
    ctx.fill()
  }

  const drawTemperatureMap = (ctx, width, height, frame) => {
    const temp = weatherData?.current?.temperature_2m || 15

    // Animated temperature zones with solid color layers
    const offsetX = Math.sin(frame * 0.02) * 50
    const offsetY = Math.cos(frame * 0.02) * 50

    // Determine color scheme based on temperature
    let colors = []
    if (temp > 25) {
      colors = [
        { color: 'rgba(239, 68, 68, 0.4)', radius: 0.3 },
        { color: 'rgba(251, 146, 60, 0.3)', radius: 0.5 },
        { color: 'rgba(252, 211, 77, 0.2)', radius: 0.7 }
      ]
    } else if (temp > 15) {
      colors = [
        { color: 'rgba(251, 146, 60, 0.3)', radius: 0.3 },
        { color: 'rgba(250, 204, 21, 0.25)', radius: 0.5 },
        { color: 'rgba(134, 239, 172, 0.2)', radius: 0.7 }
      ]
    } else if (temp > 5) {
      colors = [
        { color: 'rgba(34, 197, 94, 0.3)', radius: 0.3 },
        { color: 'rgba(59, 130, 246, 0.25)', radius: 0.5 },
        { color: 'rgba(147, 197, 253, 0.2)', radius: 0.7 }
      ]
    } else {
      colors = [
        { color: 'rgba(59, 130, 246, 0.4)', radius: 0.3 },
        { color: 'rgba(147, 197, 253, 0.3)', radius: 0.5 },
        { color: 'rgba(191, 219, 254, 0.2)', radius: 0.7 }
      ]
    }

    // Draw layered circles with solid colors
    colors.reverse().forEach((layer, i) => {
      const radius = layer.radius * width + Math.sin(frame * 0.03 + i) * 20
      ctx.fillStyle = layer.color
      ctx.beginPath()
      ctx.arc(width/2 + offsetX, height/2 + offsetY, radius, 0, Math.PI * 2)
      ctx.fill()
    })

    // Draw temperature contours (isotherms)
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)'
    ctx.lineWidth = 1
    for (let i = 0; i < 5; i++) {
      const radius = (i + 1) * width / 6 + Math.sin(frame * 0.03 + i) * 20
      ctx.beginPath()
      ctx.arc(width/2 + offsetX, height/2 + offsetY, radius, 0, Math.PI * 2)
      ctx.stroke()
    }
  }

  const drawPressureMap = (ctx, width, height, frame) => {
    const pressure = weatherData?.current?.pressure_msl || 1013

    // Animated pressure system
    const centerX = width/2 + Math.sin(frame * 0.01) * 30
    const centerY = height/2 + Math.cos(frame * 0.01) * 30

    // High or low pressure color
    const isHighPressure = pressure > 1013
    const baseColor = isHighPressure 
      ? [59, 130, 246] // Blue for high
      : [239, 68, 68]  // Red for low

    // Draw isobars (pressure contours)
    for (let i = 0; i < 8; i++) {
      const radius = (i + 1) * width / 10 + Math.sin(frame * 0.02 + i * 0.5) * 15
      const opacity = 0.4 - (i * 0.04)
      
      ctx.strokeStyle = `rgba(${baseColor[0]}, ${baseColor[1]}, ${baseColor[2]}, ${opacity})`
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.arc(centerX, centerY, radius, 0, Math.PI * 2)
      ctx.stroke()
    }

    // Draw pressure center marker
    ctx.fillStyle = `rgba(${baseColor[0]}, ${baseColor[1]}, ${baseColor[2]}, 0.6)`
    ctx.font = 'bold 24px sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(isHighPressure ? 'H' : 'L', centerX, centerY)

    // Layered circular zones with solid colors
    const opacities = [0.25, 0.18, 0.12, 0.08]
    opacities.forEach((opacity, i) => {
      const radius = (i + 2) * width / 8 + Math.sin(frame * 0.025 + i) * 12
      ctx.fillStyle = `rgba(${baseColor[0]}, ${baseColor[1]}, ${baseColor[2]}, ${opacity})`
      ctx.beginPath()
      ctx.arc(centerX, centerY, radius, 0, Math.PI * 2)
      ctx.fill()
    })
  }

  const drawWindMap = (ctx, width, height, frame) => {
    const windSpeed = weatherData?.current?.wind_speed_10m || 0
    const windDirection = (weatherData?.current?.wind_direction_10m || 0) * Math.PI / 180

    // Draw wind flow field
    const spacing = 60
    const arrowLength = Math.min(windSpeed * 3, 40)

    ctx.strokeStyle = `rgba(6, 182, 212, ${Math.min(windSpeed / 50, 0.7)})`
    ctx.fillStyle = `rgba(6, 182, 212, ${Math.min(windSpeed / 50, 0.7)})`
    ctx.lineWidth = 2

    for (let y = spacing; y < height; y += spacing) {
      for (let x = spacing; x < width; x += spacing) {
        // Add wave effect
        const offset = Math.sin(frame * 0.05 + x * 0.01 + y * 0.01) * 10
        const angle = windDirection + offset * 0.1

        const endX = x + Math.cos(angle) * arrowLength
        const endY = y + Math.sin(angle) * arrowLength

        // Draw arrow line
        ctx.beginPath()
        ctx.moveTo(x, y)
        ctx.lineTo(endX, endY)
        ctx.stroke()

        // Draw arrow head
        const headLength = 8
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

    // Add flow lines
    ctx.strokeStyle = 'rgba(6, 182, 212, 0.2)'
    ctx.lineWidth = 1
    for (let i = 0; i < 5; i++) {
      const y = (i + 1) * height / 6
      const waveOffset = Math.sin(frame * 0.03 + i) * 30
      ctx.beginPath()
      ctx.moveTo(0, y + waveOffset)
      ctx.lineTo(width, y + waveOffset)
      ctx.stroke()
    }
  }

  const drawPrecipitationMap = (ctx, width, height, frame) => {
    const precipitation = weatherData?.current?.precipitation || 0
    const cloudCover = weatherData?.current?.cloud_cover || 0

    // Draw cloud coverage
    if (cloudCover > 0) {
      const cloudOpacity = cloudCover / 100 * 0.5
      ctx.fillStyle = `rgba(148, 163, 184, ${cloudOpacity})`
      
      // Animated clouds
      for (let i = 0; i < cloudCover / 15; i++) {
        const x = (i * 150 + frame * 0.5) % (width + 100) - 50
        const y = (i * 80) % height
        const radius = 30 + Math.sin(frame * 0.02 + i) * 10
        
        ctx.beginPath()
        ctx.arc(x, y, radius, 0, Math.PI * 2)
        ctx.arc(x + 40, y, radius * 0.8, 0, Math.PI * 2)
        ctx.arc(x + 20, y - 15, radius * 0.6, 0, Math.PI * 2)
        ctx.fill()
      }
    }

    // Draw rain if precipitation > 0
    if (precipitation > 0) {
      // Layered rain zones with solid colors
      const rainLayers = [
        { opacity: 0.3, height: 0.3 },
        { opacity: 0.2, height: 0.6 },
        { opacity: 0.1, height: 1.0 }
      ]
      
      rainLayers.forEach(layer => {
        ctx.fillStyle = `rgba(99, 102, 241, ${layer.opacity})`
        ctx.fillRect(0, height * (1 - layer.height), width, height * layer.height)
      })

      // Animated rain drops
      ctx.strokeStyle = 'rgba(99, 102, 241, 0.6)'
      ctx.lineWidth = 2
      
      const dropCount = Math.min(precipitation * 30, 100)
      for (let i = 0; i < dropCount; i++) {
        const x = (i * 37 + frame * 5) % width
        const y = (i * 53 + frame * 5) % height
        const length = 15 + Math.random() * 15
        
        ctx.beginPath()
        ctx.moveTo(x, y)
        ctx.lineTo(x, y + length)
        ctx.stroke()
      }
    }
  }

  const drawHumidityMap = (ctx, width, height, frame) => {
    const humidity = weatherData?.current?.relative_humidity_2m || 50

    // Moisture layers with solid colors
    const baseOpacity = humidity / 100 * 0.4
    const layers = [
      { color: 'rgba(59, 130, 246, ' + baseOpacity + ')', offset: 0 },
      { color: 'rgba(6, 182, 212, ' + (baseOpacity * 0.7) + ')', offset: 0.33 },
      { color: 'rgba(59, 130, 246, ' + (baseOpacity * 0.5) + ')', offset: 0.66 }
    ]
    
    layers.forEach((layer, i) => {
      const yOffset = Math.sin(frame * 0.02 + i) * 20
      ctx.fillStyle = layer.color
      ctx.fillRect(0, height * layer.offset + yOffset, width, height / 3)
    })

    // Animated moisture particles
    const particleCount = Math.floor(humidity / 5)
    ctx.fillStyle = 'rgba(147, 197, 253, 0.4)'
    
    for (let i = 0; i < particleCount; i++) {
      const x = (i * 47 + Math.sin(frame * 0.01 + i) * 50) % width
      const y = (i * 67 + Math.cos(frame * 0.015 + i) * 50) % height
      const radius = 3 + Math.sin(frame * 0.02 + i) * 2
      
      ctx.beginPath()
      ctx.arc(x, y, radius, 0, Math.PI * 2)
      ctx.fill()
    }

    // Draw humidity zones
    ctx.strokeStyle = 'rgba(147, 197, 253, 0.3)'
    ctx.lineWidth = 1
    for (let i = 0; i < 4; i++) {
      const y = (i + 1) * height / 5 + Math.sin(frame * 0.02 + i) * 20
      ctx.beginPath()
      ctx.moveTo(0, y)
      ctx.lineTo(width, y)
      ctx.stroke()
    }
  }

  const drawLocationMarker = (ctx, width, height, frame) => {
    if (!weatherData?.latitude || !weatherData?.longitude) return

    const countryData = COUNTRY_MAPS[country] || COUNTRY_MAPS['Default']
    const bounds = countryData.bounds

    // Convert lat/lon to canvas coordinates
    const toCanvasX = (lon) => {
      return ((lon - bounds.minLon) / (bounds.maxLon - bounds.minLon)) * width
    }
    const toCanvasY = (lat) => {
      return height - ((lat - bounds.minLat) / (bounds.maxLat - bounds.minLat)) * height
    }

    const markerX = toCanvasX(weatherData.longitude)
    const markerY = toCanvasY(weatherData.latitude)

    // Check if marker is within canvas bounds
    if (markerX < 0 || markerX > width || markerY < 0 || markerY > height) return

    // Draw pulsing circle animation
    const pulseRadius = 20 + Math.sin(frame * 0.1) * 8
    const pulseOpacity = 0.3 + Math.sin(frame * 0.1) * 0.2

    // Outer pulse
    ctx.fillStyle = `rgba(236, 72, 153, ${pulseOpacity})`
    ctx.beginPath()
    ctx.arc(markerX, markerY, pulseRadius, 0, Math.PI * 2)
    ctx.fill()

    // Middle pulse
    ctx.fillStyle = `rgba(236, 72, 153, ${pulseOpacity + 0.2})`
    ctx.beginPath()
    ctx.arc(markerX, markerY, pulseRadius * 0.6, 0, Math.PI * 2)
    ctx.fill()

    // Inner glow
    ctx.fillStyle = 'rgba(236, 72, 153, 0.8)'
    ctx.beginPath()
    ctx.arc(markerX, markerY, 8, 0, Math.PI * 2)
    ctx.fill()

    // White center dot
    ctx.fillStyle = 'rgba(255, 255, 255, 1)'
    ctx.beginPath()
    ctx.arc(markerX, markerY, 4, 0, Math.PI * 2)
    ctx.fill()

    // Draw location pin icon
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)'
    ctx.fillStyle = 'rgba(236, 72, 153, 0.9)'
    ctx.lineWidth = 2

    // Pin shape
    ctx.beginPath()
    ctx.moveTo(markerX, markerY - 25)
    ctx.bezierCurveTo(
      markerX - 10, markerY - 25,
      markerX - 10, markerY - 15,
      markerX, markerY - 5
    )
    ctx.bezierCurveTo(
      markerX + 10, markerY - 15,
      markerX + 10, markerY - 25,
      markerX, markerY - 25
    )
    ctx.closePath()
    ctx.fill()
    ctx.stroke()

    // Pin circle
    ctx.fillStyle = 'rgba(255, 255, 255, 0.9)'
    ctx.beginPath()
    ctx.arc(markerX, markerY - 20, 3, 0, Math.PI * 2)
    ctx.fill()

    // Draw info box with weather details
    const boxWidth = 180
    const boxHeight = 80
    const boxX = markerX + 35
    const boxY = markerY - 60
    const padding = 10

    // Check if box would go off screen and adjust position
    let finalBoxX = boxX
    let finalBoxY = boxY
    if (boxX + boxWidth > width) {
      finalBoxX = markerX - boxWidth - 35
    }
    if (boxY < 0) {
      finalBoxY = markerY + 10
    }

    // Draw box background with animation
    const boxOpacity = 0.9 + Math.sin(frame * 0.05) * 0.05
    ctx.fillStyle = `rgba(17, 24, 39, ${boxOpacity})`
    ctx.strokeStyle = 'rgba(236, 72, 153, 0.8)'
    ctx.lineWidth = 2
    
    // Rounded rectangle
    const radius = 8
    ctx.beginPath()
    ctx.moveTo(finalBoxX + radius, finalBoxY)
    ctx.lineTo(finalBoxX + boxWidth - radius, finalBoxY)
    ctx.quadraticCurveTo(finalBoxX + boxWidth, finalBoxY, finalBoxX + boxWidth, finalBoxY + radius)
    ctx.lineTo(finalBoxX + boxWidth, finalBoxY + boxHeight - radius)
    ctx.quadraticCurveTo(finalBoxX + boxWidth, finalBoxY + boxHeight, finalBoxX + boxWidth - radius, finalBoxY + boxHeight)
    ctx.lineTo(finalBoxX + radius, finalBoxY + boxHeight)
    ctx.quadraticCurveTo(finalBoxX, finalBoxY + boxHeight, finalBoxX, finalBoxY + boxHeight - radius)
    ctx.lineTo(finalBoxX, finalBoxY + radius)
    ctx.quadraticCurveTo(finalBoxX, finalBoxY, finalBoxX + radius, finalBoxY)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()

    // Draw connector line from marker to box
    ctx.strokeStyle = 'rgba(236, 72, 153, 0.5)'
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(markerX, markerY - 25)
    ctx.lineTo(finalBoxX + (finalBoxX > markerX ? 0 : boxWidth), finalBoxY + boxHeight / 2)
    ctx.stroke()

    // Draw text content
    ctx.fillStyle = 'rgba(255, 255, 255, 0.95)'
    ctx.font = 'bold 14px sans-serif'
    ctx.textAlign = 'left'
    ctx.textBaseline = 'top'
    
    // Location name (truncated if too long)
    const locationName = location?.split(',')[0] || 'Current Location'
    const truncatedName = locationName.length > 18 ? locationName.substring(0, 15) + '...' : locationName
    ctx.fillText(truncatedName, finalBoxX + padding, finalBoxY + padding)

    // Weather data
    ctx.font = '12px sans-serif'
    ctx.fillStyle = 'rgba(209, 213, 219, 0.9)'
    
    let yOffset = finalBoxY + padding + 22
    const lineHeight = 16

    if (mapType === 'temperature') {
      ctx.fillText(`Temp: ${weatherData?.current?.temperature_2m?.toFixed(1)}°C`, finalBoxX + padding, yOffset)
      yOffset += lineHeight
      ctx.fillText(`Feels: ${weatherData?.current?.apparent_temperature?.toFixed(1)}°C`, finalBoxX + padding, yOffset)
    } else if (mapType === 'pressure') {
      ctx.fillText(`Pressure: ${weatherData?.current?.pressure_msl?.toFixed(0)} hPa`, finalBoxX + padding, yOffset)
      yOffset += lineHeight
      ctx.fillText(`Trend: ${weatherData?.current?.pressure_msl > 1013 ? 'Rising' : 'Falling'}`, finalBoxX + padding, yOffset)
    } else if (mapType === 'wind') {
      ctx.fillText(`Speed: ${weatherData?.current?.wind_speed_10m?.toFixed(1)} km/h`, finalBoxX + padding, yOffset)
      yOffset += lineHeight
      ctx.fillText(`Gusts: ${weatherData?.current?.wind_gusts_10m?.toFixed(1)} km/h`, finalBoxX + padding, yOffset)
    } else if (mapType === 'precipitation') {
      ctx.fillText(`Rain: ${weatherData?.current?.precipitation?.toFixed(1)} mm`, finalBoxX + padding, yOffset)
      yOffset += lineHeight
      ctx.fillText(`Clouds: ${weatherData?.current?.cloud_cover}%`, finalBoxX + padding, yOffset)
    } else if (mapType === 'humidity') {
      ctx.fillText(`Humidity: ${weatherData?.current?.relative_humidity_2m}%`, finalBoxX + padding, yOffset)
      yOffset += lineHeight
      ctx.fillText(`Dew Point: ${weatherData?.current?.dew_point_2m?.toFixed(1)}°C`, finalBoxX + padding, yOffset)
    }
  }

  const getMapTypeLabel = () => {
    const labels = {
      temperature: 'Temperature Distribution',
      pressure: 'Pressure Systems',
      wind: 'Wind Flow Patterns',
      precipitation: 'Precipitation & Clouds',
      humidity: 'Moisture Distribution'
    }
    return labels[mapType] || 'Weather Map'
  }

  const getMapTypeColor = () => {
    const colors = {
      temperature: 'orange',
      pressure: 'blue',
      wind: 'cyan',
      precipitation: 'indigo',
      humidity: 'blue'
    }
    return colors[mapType] || 'purple'
  }

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.5 }}
      className="relative rounded-lg overflow-hidden border border-purple-500/30 bg-slate-950"
    >
      {/* Header */}
      <div className="absolute top-3 left-3 z-10 flex items-center gap-2">
        <Badge variant="outline" className="bg-black/70 border-purple-500/30">
          <Layers className="w-3 h-3 mr-1" />
          {getMapTypeLabel()}
        </Badge>
      </div>

      <div className="absolute top-3 right-3 z-10">
        <Badge variant="outline" className="bg-black/70 border-purple-500/30">
          <MapPin className="w-3 h-3 mr-1" />
          {country}
        </Badge>
      </div>

      {/* Canvas */}
      <canvas
        ref={canvasRef}
        width={800}
        height={500}
        className="w-full h-auto"
        style={{ maxHeight: '500px' }}
      />

      {/* Legend */}
      <div className="absolute bottom-3 left-3 z-10 bg-black/70 backdrop-blur-sm rounded-lg p-3 border border-purple-500/30">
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

