import { useEffect, useState } from 'react'
import { MapContainer, TileLayer, useMap } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import { motion } from 'framer-motion'

// Component to update map center when coordinates change
function MapUpdater({ center, zoom }) {
  const map = useMap()
  
  useEffect(() => {
    if (center) {
      map.setView(center, zoom)
    }
  }, [center, zoom, map])
  
  return null
}

// Component to add radar overlay
function RadarOverlay({ radarUrl, opacity = 0.6 }) {
  const map = useMap()
  const [layer, setLayer] = useState(null)
  
  useEffect(() => {
    if (!radarUrl) return
    
    // Remove old layer
    if (layer) {
      map.removeLayer(layer)
    }
    
    // Add new radar tile layer
    const newLayer = L.tileLayer(radarUrl, {
      opacity: opacity,
      zIndex: 10,
      attribution: 'Radar data by <a href="https://www.rainviewer.com">RainViewer</a>'
    })
    
    newLayer.addTo(map)
    setLayer(newLayer)
    
    return () => {
      if (newLayer) {
        map.removeLayer(newLayer)
      }
    }
  }, [radarUrl, opacity, map])
  
  return null
}

export default function RadarMap({ 
  coordinates, 
  radarUrl, 
  className = '',
  zoom = 8,
  opacity = 0.6 
}) {
  const center = coordinates 
    ? [coordinates.latitude, coordinates.longitude] 
    : [51.5074, -0.1278] // Default to London
  
  return (
    <div className={`relative ${className}`}>
      <MapContainer
        center={center}
        zoom={zoom}
        style={{ height: '100%', width: '100%', borderRadius: '0.5rem' }}
        zoomControl={true}
        scrollWheelZoom={true}
      >
        {/* Base map layer - Dark theme */}
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
        />
        
        {/* Radar overlay */}
        {radarUrl && <RadarOverlay radarUrl={radarUrl} opacity={opacity} />}
        
        {/* Map updater */}
        <MapUpdater center={center} zoom={zoom} />
      </MapContainer>
      
      {/* Loading indicator when no radar */}
      {!radarUrl && (
        <div className="absolute inset-0 flex items-center justify-center bg-background/80 backdrop-blur-sm rounded-lg">
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
            className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full"
          />
        </div>
      )}
    </div>
  )
}

