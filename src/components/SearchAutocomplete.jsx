import { useState, useEffect, useRef } from 'react'
import { MapPin, Search, Star } from 'lucide-react'
import { Input } from '@/components/ui/input.jsx'
import { Button } from '@/components/ui/button.jsx'
import { motion, AnimatePresence } from 'framer-motion'

const FAVORITE_LOCATIONS = [
  { name: 'New York', country: 'United States', icon: '🗽' },
  { name: 'London', country: 'United Kingdom', icon: '🇬🇧' },
  { name: 'Tokyo', country: 'Japan', icon: '🗼' },
  { name: 'Paris', country: 'France', icon: '🗼' },
  { name: 'Sydney', country: 'Australia', icon: '🦘' }
]

export default function SearchAutocomplete({ onLocationSelect, className = '' }) {
  const [searchInput, setSearchInput] = useState('')
  const [suggestions, setSuggestions] = useState([])
  const [showSuggestions, setShowSuggestions] = useState(false)
  const [loading, setLoading] = useState(false)
  const searchRef = useRef(null)
  const debounceTimer = useRef(null)

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (searchRef.current && !searchRef.current.contains(event.target)) {
        setShowSuggestions(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  useEffect(() => {
    if (searchInput.trim().length < 2) {
      setSuggestions([])
      setShowSuggestions(false)
      return
    }

    // Debounce API calls
    if (debounceTimer.current) {
      clearTimeout(debounceTimer.current)
    }

    debounceTimer.current = setTimeout(() => {
      fetchSuggestions(searchInput)
    }, 300)

    return () => {
      if (debounceTimer.current) {
        clearTimeout(debounceTimer.current)
      }
    }
  }, [searchInput])

  const fetchSuggestions = async (query) => {
    setLoading(true)
    try {
      const response = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=5&language=en&format=json`
      )
      const data = await response.json()
      
      if (data.results && data.results.length > 0) {
        setSuggestions(data.results.slice(0, 5))
        setShowSuggestions(true)
      } else {
        setSuggestions([])
        setShowSuggestions(false)
      }
    } catch (error) {
      console.error('Error fetching suggestions:', error)
      setSuggestions([])
    } finally {
      setLoading(false)
    }
  }

  const handleSelectLocation = (location) => {
    const locationName = location.admin1 
      ? `${location.name}, ${location.admin1}, ${location.country}`
      : `${location.name}, ${location.country}`
    
    setSearchInput('')
    setShowSuggestions(false)
    onLocationSelect(location.name)
  }

  const handleSelectFavorite = (favorite) => {
    setSearchInput('')
    setShowSuggestions(false)
    onLocationSelect(favorite.name)
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    if (searchInput.trim()) {
      onLocationSelect(searchInput.trim())
      setSearchInput('')
      setShowSuggestions(false)
    }
  }

  return (
    <div ref={searchRef} className={`relative ${className}`}>
      <form onSubmit={handleSubmit} className="flex gap-2">
        <div className="relative flex-1">
          <MapPin className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            type="text"
            placeholder="Search location..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            onFocus={() => {
              if (suggestions.length > 0) setShowSuggestions(true)
            }}
            className="pl-10 bg-card/90 border-purple-500/50 backdrop-blur-md"
          />
        </div>
        <Button type="submit" size="icon" className="bg-primary hover:bg-primary/80">
          <Search className="w-4 h-4" />
        </Button>
      </form>

      {/* Suggestions Dropdown */}
      <AnimatePresence>
        {showSuggestions && suggestions.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="absolute top-full mt-2 w-full bg-card/95 backdrop-blur-md border border-purple-500/50 rounded-lg shadow-lg z-[9999] overflow-hidden"
          >
            {suggestions.map((suggestion, index) => (
              <button
                key={index}
                onClick={() => handleSelectLocation(suggestion)}
                className="w-full px-4 py-3 flex items-center gap-3 hover:bg-purple-500/20 transition-colors text-left border-b border-purple-500/10 last:border-0"
              >
                <MapPin className="w-4 h-4 text-purple-400 flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <div className="font-medium text-sm truncate">{suggestion.name}</div>
                  <div className="text-xs text-muted-foreground truncate">
                    {suggestion.admin1 && `${suggestion.admin1}, `}{suggestion.country}
                  </div>
                </div>
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Popular Locations */}
      {!showSuggestions && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-3"
        >
          <div className="flex items-center gap-1.5 mb-2">
            <Star className="w-3.5 h-3.5 text-yellow-500" />
            <span className="text-xs font-medium text-muted-foreground">Popular Locations</span>
          </div>
          <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-thin scrollbar-thumb-purple-500/50 scrollbar-track-transparent">
            {FAVORITE_LOCATIONS.map((favorite, index) => (
              <motion.button
                key={index}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: index * 0.03 }}
                onClick={() => handleSelectFavorite(favorite)}
                className="px-3 py-1.5 rounded-md bg-card/90 backdrop-blur-md border border-purple-500/40 hover:border-purple-500/70 hover:bg-purple-500/20 transition-all group flex items-center gap-2 flex-shrink-0"
              >
                <span className="text-base">{favorite.icon}</span>
                <div className="flex flex-col items-start">
                  <div className="text-xs font-medium group-hover:text-purple-300 transition-colors leading-tight">
                    {favorite.name}
                  </div>
                  <div className="text-[10px] text-muted-foreground leading-tight">
                    {favorite.country}
                  </div>
                </div>
              </motion.button>
            ))}
          </div>
        </motion.div>
      )}
    </div>
  )
}

