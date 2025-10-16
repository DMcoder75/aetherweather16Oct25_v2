import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Radar, Satellite, Cloud, Droplets, Wind, Play, Pause, SkipBack, SkipForward } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card.jsx'
import { Badge } from '@/components/ui/badge.jsx'
import { Button } from '@/components/ui/button.jsx'
import { Slider } from '@/components/ui/slider.jsx'
import RadarMap from '../components/RadarMap.jsx'
import { 
  fetchWeatherMaps, 
  getPastRadarFrames,
  formatRadarTime,
  COLOR_SCHEMES 
} from '../lib/rainviewerApi.js'

function LiveRadarPage({ weatherData, loading, location, coordinates }) {
  const [radarData, setRadarData] = useState(null)
  const [radarLoading, setRadarLoading] = useState(true)
  const [currentFrameIndex, setCurrentFrameIndex] = useState(0)
  const [isPlaying, setIsPlaying] = useState(false)
  const [radarFrames, setRadarFrames] = useState([])
  const [radarOpacity, setRadarOpacity] = useState(0.6)

  // Fetch RainViewer radar data
  useEffect(() => {
    const loadRadarData = async () => {
      try {
        setRadarLoading(true)
        const data = await fetchWeatherMaps()
        setRadarData(data)
        const frames = getPastRadarFrames(data)
        setRadarFrames(frames)
        if (frames.length > 0) {
          setCurrentFrameIndex(frames.length - 1) // Start with latest frame
        }
      } catch (error) {
        console.error('Error loading radar data:', error)
      } finally {
        setRadarLoading(false)
      }
    }

    loadRadarData()
    // Refresh radar data every 5 minutes
    const interval = setInterval(loadRadarData, 5 * 60 * 1000)
    return () => clearInterval(interval)
  }, [])

  // Animation playback
  useEffect(() => {
    if (!isPlaying || radarFrames.length === 0) return

    const interval = setInterval(() => {
      setCurrentFrameIndex((prev) => {
        if (prev >= radarFrames.length - 1) {
          return 0 // Loop back to start
        }
        return prev + 1
      })
    }, 500) // Change frame every 500ms

    return () => clearInterval(interval)
  }, [isPlaying, radarFrames.length])

  const handlePlayPause = () => {
    setIsPlaying(!isPlaying)
  }

  const handlePrevFrame = () => {
    setIsPlaying(false)
    setCurrentFrameIndex((prev) => Math.max(0, prev - 1))
  }

  const handleNextFrame = () => {
    setIsPlaying(false)
    setCurrentFrameIndex((prev) => Math.min(radarFrames.length - 1, prev + 1))
  }

  const getCurrentRadarTileUrl = () => {
    if (!radarData || !radarFrames.length) return null
    
    const currentFrame = radarFrames[currentFrameIndex]
    if (!currentFrame) return null

    // Construct tile URL template for Leaflet
    // Leaflet will replace {z}, {x}, {y} automatically
    return `${radarData.host}${currentFrame.path}/256/{z}/{x}/{y}/2/1_1.png`
  }

  if (loading || radarLoading) {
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

  const currentFrame = radarFrames[currentFrameIndex]
  const radarTileUrl = getCurrentRadarTileUrl()

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="space-y-6"
    >
      {/* Page Header */}
      <div className="flex items-center gap-3">
        <div className="p-3 rounded-lg bg-primary/80">
          <Radar className="w-6 h-6" />
        </div>
        <div>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-purple-400 to-red-400 bg-clip-text text-transparent">
            Live Weather Radar
          </h1>
          <p className="text-sm text-muted-foreground">Real-time weather visualization powered by RainViewer</p>
        </div>
      </div>

      {/* Radar Visualization */}
      <Card className="border-primary/30 overflow-hidden bg-card/80 backdrop-blur-sm">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Weather Radar Map</CardTitle>
              <CardDescription>{location}</CardDescription>
            </div>
            <div className="flex items-center gap-2">
              {currentFrame && (
                <Badge variant="outline" className="border-primary/30 text-primary">
                  {formatRadarTime(currentFrame.time)}
                </Badge>
              )}
              <Badge variant="outline" className="border-primary/30 text-primary">
                <motion.div
                  animate={{ scale: [1, 1.2, 1] }}
                  transition={{ duration: 2, repeat: Infinity }}
                  className="w-2 h-2 rounded-full bg-primary mr-2"
                />
                Live
              </Badge>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {/* Leaflet Radar Map */}
          <div className="aspect-video bg-background/50 rounded-lg border border-primary/20 overflow-hidden">
            <RadarMap
              coordinates={coordinates}
              radarUrl={radarTileUrl}
              zoom={8}
              opacity={radarOpacity}
              className="w-full h-full"
            />
          </div>

          {/* Radar Controls */}
          {radarFrames.length > 0 && (
            <div className="mt-4 space-y-3">
              {/* Playback Controls */}
              <div className="flex items-center justify-center gap-2">
                <Button
                  variant="outline"
                  size="icon"
                  onClick={handlePrevFrame}
                  disabled={currentFrameIndex === 0}
                  className="border-primary/30"
                >
                  <SkipBack className="w-4 h-4" />
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={handlePlayPause}
                  className="border-primary/30"
                >
                  {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={handleNextFrame}
                  disabled={currentFrameIndex === radarFrames.length - 1}
                  className="border-primary/30"
                >
                  <SkipForward className="w-4 h-4" />
                </Button>
              </div>

              {/* Frame Slider */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>Frame {currentFrameIndex + 1} of {radarFrames.length}</span>
                  <span>Past 2 hours</span>
                </div>
                <Slider
                  value={[currentFrameIndex]}
                  onValueChange={([value]) => {
                    setIsPlaying(false)
                    setCurrentFrameIndex(value)
                  }}
                  max={radarFrames.length - 1}
                  step={1}
                  className="cursor-pointer"
                />
              </div>

              {/* Opacity Control */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>Radar Opacity</span>
                  <span>{Math.round(radarOpacity * 100)}%</span>
                </div>
                <Slider
                  value={[radarOpacity * 100]}
                  onValueChange={([value]) => setRadarOpacity(value / 100)}
                  max={100}
                  step={5}
                  className="cursor-pointer"
                />
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Current Conditions */}
      {weatherData && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card className="border-primary/30 bg-card/80 backdrop-blur-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <Cloud className="w-4 h-4 text-primary" />
                Cloud Cover
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{weatherData.current?.cloud || 0}%</div>
            </CardContent>
          </Card>

          <Card className="border-primary/30 bg-card/80 backdrop-blur-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <Droplets className="w-4 h-4 text-primary" />
                Precipitation
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{weatherData.current?.precip_mm || 0}mm</div>
            </CardContent>
          </Card>

          <Card className="border-primary/30 bg-card/80 backdrop-blur-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <Wind className="w-4 h-4 text-primary" />
                Wind Speed
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{weatherData.current?.wind_kph || 0}km/h</div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Attribution */}
      <div className="text-center text-xs text-muted-foreground">
        Radar data provided by <a href="https://www.rainviewer.com" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">RainViewer</a>
      </div>
    </motion.div>
  )
}

export default LiveRadarPage

