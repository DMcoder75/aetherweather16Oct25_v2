import { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { MessageCircle, X, Send, Mic, MicOff, Volume2, VolumeX } from 'lucide-react'
import { Button } from '@/components/ui/button.jsx'
import { Input } from '@/components/ui/input.jsx'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card.jsx'
import { Badge } from '@/components/ui/badge.jsx'
import { dalsiaiStreamText } from '../lib/dalsiApi.js'
import { getPersistentFingerprint } from '../lib/fingerprint.js'
import { shouldShowAlert, acknowledgeCurrentAlert, determineAlertType } from '../lib/alertAcknowledgment.js'
import {
  saveGuestConversation,
  getGuestMessageCount,
  incrementGuestMessageCount,
  saveRegisteredUserConversation,
  incrementRegisteredUserMessageCount
} from '../lib/supabaseClient.js'

export default function WeatherConversationAssistant({ 
  weatherData, 
  currentUser, 
  location 
}) {
  const [isOpen, setIsOpen] = useState(false)
  const [messages, setMessages] = useState([])
  const [inputMessage, setInputMessage] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [hasNotification, setHasNotification] = useState(false)
  const [conversationCount, setConversationCount] = useState(0)
  const [isListening, setIsListening] = useState(false)
  const [isSpeaking, setIsSpeaking] = useState(false)
  const [voiceEnabled, setVoiceEnabled] = useState(false)
  const [guestFingerprint, setGuestFingerprint] = useState(null)
  const [guestMessageCount, setGuestMessageCount] = useState(0)
  const [showLoginPrompt, setShowLoginPrompt] = useState(false)
  const [isBlocked, setIsBlocked] = useState(false)
  const [hasActiveAlert, setHasActiveAlert] = useState(false)
  
  const messagesEndRef = useRef(null)
  const recognitionRef = useRef(null)
  const synthRef = useRef(null)

  // Initialize speech recognition and synthesis
  useEffect(() => {
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
      recognitionRef.current = new SpeechRecognition()
      recognitionRef.current.continuous = false
      recognitionRef.current.interimResults = false
      
      recognitionRef.current.onresult = (event) => {
        const transcript = event.results[0][0].transcript
        setInputMessage(transcript)
        setIsListening(false)
      }
      
      recognitionRef.current.onerror = () => {
        setIsListening(false)
      }
      
      recognitionRef.current.onend = () => {
        setIsListening(false)
      }
    }
    
    if ('speechSynthesis' in window) {
      synthRef.current = window.speechSynthesis
    }
    
    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop()
      }
      if (synthRef.current) {
        synthRef.current.cancel()
      }
    }
  }, [])

  // Initialize guest fingerprint and check message count
  useEffect(() => {
    const initializeGuest = async () => {
      if (!currentUser) {
        const fingerprint = getPersistentFingerprint()
        setGuestFingerprint(fingerprint)
        
        // Check guest message count
        const countData = await getGuestMessageCount(fingerprint)
        setGuestMessageCount(countData.total_messages)
        setIsBlocked(countData.is_blocked || countData.total_messages >= 5)
        
        // Show login prompt if approaching limit (after 5th message)
        if (countData.total_messages >= 5) {
          setShowLoginPrompt(true)
        }
      }
    }
    
    initializeGuest()
  }, [currentUser])

  // Check for proactive weather alerts
  useEffect(() => {
    if (weatherData && !isOpen) {
      checkForWeatherAlerts()
    }
  }, [weatherData])

  // Scroll to bottom when messages change
  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth', block: 'end' })
    }
  }, [messages])

  // Load conversation count from localStorage
  useEffect(() => {
    const today = new Date().toDateString()
    const stored = localStorage.getItem('weatherConversationData')
    if (stored) {
      const data = JSON.parse(stored)
      if (data.date === today) {
        setConversationCount(data.count || 0)
      } else {
        localStorage.setItem('weatherConversationData', JSON.stringify({ date: today, count: 0 }))
      }
    } else {
      localStorage.setItem('weatherConversationData', JSON.stringify({ date: today, count: 0 }))
    }
  }, [])

  const checkForWeatherAlerts = async () => {
    if (!weatherData) return
    
    // Check if alert should be shown (not acknowledged)
    const showAlert = await shouldShowAlert(currentUser, location, weatherData)
    if (!showAlert) {
      return // Alert already acknowledged
    }
    
    const { daily, current } = weatherData
    
    // Check for severe weather conditions in the next 7 days
    let hasSevereWeather = false
    let severeWeatherDetails = null
    
    for (let day = 0; day < Math.min(7, daily.time.length); day++) {
      const precipProb = daily.precipitation_probability_max[day]
      const precipSum = daily.precipitation_sum ? daily.precipitation_sum[day] : 0
      const maxWind = daily.wind_speed_10m_max ? daily.wind_speed_10m_max[day] : 0
      const maxGusts = daily.wind_gusts_10m_max ? daily.wind_gusts_10m_max[day] : 0
      const tempMax = daily.temperature_2m_max[day]
      const tempMin = daily.temperature_2m_min[day]
      const weatherCode = daily.weather_code[day]
      
      const date = new Date(daily.time[day])
      const dayName = day === 0 ? 'Today' : day === 1 ? 'Tomorrow' : date.toLocaleDateString('en-US', { weekday: 'long' })
      
      // Detect severe weather conditions
      // Heavy rain/storm (precipitation > 15mm or probability > 70%)
      if (precipSum > 15 || precipProb > 70) {
        hasSevereWeather = true
        severeWeatherDetails = {
          type: 'heavy_rain',
          day: dayName,
          precipProb,
          precipSum,
          description: `Heavy rainfall expected (${precipSum.toFixed(1)}mm) with ${precipProb}% probability`
        }
        break
      }
      
      // Thunderstorm (weather code 95-99)
      if (weatherCode >= 95 && weatherCode <= 99) {
        hasSevereWeather = true
        severeWeatherDetails = {
          type: 'thunderstorm',
          day: dayName,
          description: 'Thunderstorm activity expected'
        }
        break
      }
      
      // Strong winds (wind > 40 km/h or gusts > 60 km/h)
      if (maxWind > 40 || maxGusts > 60) {
        hasSevereWeather = true
        severeWeatherDetails = {
          type: 'strong_wind',
          day: dayName,
          maxWind,
          maxGusts,
          description: `Strong winds up to ${maxWind.toFixed(0)} km/h with gusts to ${maxGusts.toFixed(0)} km/h`
        }
        break
      }
      
      // Extreme temperatures (heatwave > 32°C or cold snap < 5°C)
      if (tempMax > 32 || tempMin < 5) {
        hasSevereWeather = true
        severeWeatherDetails = {
          type: tempMax > 32 ? 'heatwave' : 'cold_snap',
          day: dayName,
          tempMax,
          tempMin,
          description: tempMax > 32 
            ? `Heatwave conditions with temperatures reaching ${tempMax.toFixed(0)}°C`
            : `Cold conditions with temperatures dropping to ${tempMin.toFixed(0)}°C`
        }
        break
      }
    }
    
    // Only show notification if severe weather is detected
    if (hasSevereWeather && severeWeatherDetails) {
      setHasNotification(true)
      // Auto-open after 3 seconds if user hasn't interacted
      setTimeout(() => {
        if (!isOpen) {
          handleProactiveMessage(severeWeatherDetails)
        }
      }, 3000)
    }
  }

  const handleProactiveMessage = (severeWeatherDetails) => {
    setIsOpen(true)
    setHasNotification(false)
    setHasActiveAlert(true)
    
    // Generate message based on severe weather type
    let messageContent = ''
    
    if (severeWeatherDetails) {
      const { type, day, description } = severeWeatherDetails
      
      switch (type) {
        case 'heavy_rain':
          messageContent = `⚠️ Severe Weather Alert: ${description} on ${day}. I recommend preparing for potential flooding and travel disruptions. Would you like specific advice for your plans?`
          break
        case 'thunderstorm':
          messageContent = `⚠️ Severe Weather Alert: ${description} on ${day}. Please stay indoors during the storm and avoid outdoor activities. Can I help you adjust your schedule?`
          break
        case 'strong_wind':
          messageContent = `⚠️ Severe Weather Alert: ${description} on ${day}. Secure loose objects and avoid unnecessary travel. Do you need help planning around this?`
          break
        case 'heatwave':
          messageContent = `⚠️ Severe Weather Alert: ${description} on ${day}. Stay hydrated and avoid prolonged sun exposure. Would you like tips for staying cool?`
          break
        case 'cold_snap':
          messageContent = `⚠️ Severe Weather Alert: ${description} on ${day}. Dress warmly and protect exposed pipes. Can I help you prepare?`
          break
        default:
          messageContent = `⚠️ Severe Weather Alert: ${description} on ${day}. Please take necessary precautions. How can I assist you?`
      }
    } else {
      messageContent = '⚠️ I detected potentially severe weather conditions in the upcoming days. Would you like more information?'
    }
    
    const proactiveMessage = {
      role: 'assistant',
      content: messageContent,
      timestamp: new Date().toISOString()
    }
    
    setMessages([proactiveMessage])
    if (voiceEnabled) {
      speakMessage(proactiveMessage.content)
    }
  }

  const canSendMessage = () => {
    // Registered users: unlimited
    if (currentUser) return true
    
    // Guest users: check if blocked or at limit
    if (isBlocked || guestMessageCount >= 5) {
      return false
    }
    
    return true
  }

  const incrementConversationCount = () => {
    const today = new Date().toDateString()
    const newCount = conversationCount + 1
    setConversationCount(newCount)
    localStorage.setItem('weatherConversationData', JSON.stringify({ date: today, count: newCount }))
  }

  const buildWeatherContext = () => {
    if (!weatherData) return ''
    
    const { current, daily, location: loc } = weatherData
    return `Current weather in ${loc || location}: Temperature ${current.temperature_2m.toFixed(1)}°C, feels like ${current.apparent_temperature.toFixed(1)}°C, humidity ${current.relative_humidity_2m}%, wind ${current.wind_speed_10m.toFixed(1)} km/h, cloud cover ${current.cloud_cover}%. Tomorrow: High ${daily.temperature_2m_max[1].toFixed(1)}°C, Low ${daily.temperature_2m_min[1].toFixed(1)}°C, precipitation probability ${daily.precipitation_probability_max[1]}%.`
  }

  const handleSendMessage = async () => {
    if (!inputMessage.trim()) return
    
    // Check if user can send message
    if (!canSendMessage()) {
      setShowLoginPrompt(true)
      return
    }
    
    const userMessage = {
      role: 'user',
      content: inputMessage,
      timestamp: new Date().toISOString()
    }
    
    setMessages(prev => [...prev, userMessage])
    setInputMessage('')
    setIsLoading(true)
    
    incrementConversationCount()
    
    // Build full conversation history for context
    const conversationHistory = messages.map(m => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.content}`).join('\n')
    const weatherContext = buildWeatherContext()
    
    const prompt = `You are a helpful weather assistant. Here's the current weather context: ${weatherContext}

Recent conversation:
${conversationHistory}

User: ${inputMessage}

Provide a helpful, conversational response. If the user mentions plans or activities, consider the weather and offer relevant advice. Keep responses concise (2-3 sentences max).`
    
    console.log('Conversation prompt length:', prompt.length, 'characters')
    
    let assistantResponse = ''
    const assistantMessage = {
      role: 'assistant',
      content: '',
      timestamp: new Date().toISOString()
    }
    
    setMessages(prev => [...prev, assistantMessage])
    
    try {
      await dalsiaiStreamText(
        prompt,
        1000,
        (token) => {
          assistantResponse += token
          setMessages(prev => {
            const newMessages = [...prev]
            newMessages[newMessages.length - 1].content = assistantResponse
            return newMessages
          })
        },
        async () => {
          setIsLoading(false)
          // Update the final message content
          assistantMessage.content = assistantResponse
          if (voiceEnabled && assistantResponse) {
            speakMessage(assistantResponse)
          }
          
          // Save conversation to database
          const weatherCtx = weatherData ? {
            temperature: weatherData.current.temperature_2m,
            location: location
          } : null
          
          if (currentUser) {
            // Registered user: save to registered_user_conversations
            await saveRegisteredUserConversation(currentUser.id, 'user', userMessage.content, weatherCtx)
            await saveRegisteredUserConversation(currentUser.id, 'assistant', assistantResponse, weatherCtx)
            const newCount = await incrementRegisteredUserMessageCount(currentUser.id)
            console.log('Registered user message count:', newCount)
          } else if (guestFingerprint) {
            // Guest user: save to guest_conversations and increment count
            await saveGuestConversation(guestFingerprint, 'user', userMessage.content, weatherCtx)
            await saveGuestConversation(guestFingerprint, 'assistant', assistantResponse, weatherCtx)
            const newCount = await incrementGuestMessageCount(guestFingerprint)
            setGuestMessageCount(newCount)
            
            // Show login prompt after 5th message
            if (newCount >= 5) {
              setIsBlocked(true)
              setShowLoginPrompt(true)
            }
          }
        },
        (error) => {
          console.error('Streaming error details:', {
            error,
            promptLength: prompt.length,
            messageCount: messages.length,
            timestamp: new Date().toISOString()
          })
          setIsLoading(false)
          setMessages(prev => {
            const newMessages = [...prev]
            newMessages[newMessages.length - 1].content = "I'm sorry, I encountered an error processing your request. The AI service may be temporarily unavailable. Please try again in a moment."
            return newMessages
          })
        }
      )
    } catch (error) {
      console.error('Error sending message:', error)
      setIsLoading(false)
      setMessages(prev => {
        const newMessages = [...prev]
        newMessages[newMessages.length - 1].content = "I'm sorry, I encountered an error. Please try again."
        return newMessages
      })
    }
  }

  const saveConversationToDatabase = async (userMsg, assistantMsg) => {
    if (!currentUser) return
    
    try {
      const { saveConversationMessage } = await import('../lib/conversationHelpers.js')
      
      const weatherContext = {
        location: weatherData?.location || location,
        temperature: weatherData?.current?.temperature_2m,
        humidity: weatherData?.current?.relative_humidity_2m,
        conditions: weatherData?.current?.weather_code,
        timestamp: new Date().toISOString()
      }
      
      // Save user message
      await saveConversationMessage(currentUser.id, 'user', userMsg.content, weatherContext)
      
      // Save assistant message
      await saveConversationMessage(currentUser.id, 'assistant', assistantMsg.content, weatherContext)
      
      console.log('Conversation saved successfully')
    } catch (error) {
      console.error('Error saving conversation to database:', error)
    }
  }

  const toggleVoiceInput = () => {
    if (isListening) {
      recognitionRef.current?.stop()
      setIsListening(false)
    } else {
      recognitionRef.current?.start()
      setIsListening(true)
    }
  }

  const speakMessage = (text) => {
    if (!synthRef.current || !voiceEnabled) return
    
    synthRef.current.cancel()
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.rate = 1.0
    utterance.pitch = 1.0
    utterance.volume = 1.0
    
    utterance.onstart = () => setIsSpeaking(true)
    utterance.onend = () => setIsSpeaking(false)
    utterance.onerror = () => setIsSpeaking(false)
    
    synthRef.current.speak(utterance)
  }

  const toggleVoiceOutput = () => {
    if (isSpeaking) {
      synthRef.current?.cancel()
      setIsSpeaking(false)
    }
    setVoiceEnabled(!voiceEnabled)
  }

  return (
    <>
      {/* Floating notification button */}
      <motion.div
        className="fixed bottom-6 right-6 z-50"
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ type: 'spring', stiffness: 260, damping: 20 }}
      >
        <Button
          onClick={() => {
            setIsOpen(true)
            setHasNotification(false)
          }}
          className="relative w-14 h-14 rounded-full bg-primary hover:bg-primary/90 shadow-lg"
          size="icon"
        >
          <MessageCircle className="w-6 h-6" />
          {hasNotification && (
            <motion.span
              className="absolute -top-1 -right-1 w-4 h-4 bg-accent rounded-full"
              animate={{ scale: [1, 1.2, 1] }}
              transition={{ duration: 1, repeat: Infinity }}
            />
          )}
        </Button>
      </motion.div>

      {/* Conversation overlay */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => setIsOpen(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 300, damping: 30 }}
              className="w-full max-w-2xl h-[80vh] flex flex-col"
              onClick={(e) => e.stopPropagation()}
            >
              <Card className="flex flex-col h-full border-primary/30 bg-card/95 backdrop-blur-xl">
                <CardHeader className="border-b border-primary/20">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <CardTitle className="text-lg">Weather Assistant</CardTitle>
                    </div>
                    <div className="flex items-center gap-2">
                      {hasActiveAlert && (
                        <Button
                          variant="default"
                          size="sm"
                          onClick={async () => {
                            await acknowledgeCurrentAlert(currentUser, location, weatherData)
                            setHasActiveAlert(false)
                            setIsOpen(false)
                          }}
                          className="bg-green-600 hover:bg-green-700"
                        >
                          ✓ Acknowledge
                        </Button>
                      )}
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={toggleVoiceOutput}
                        className={voiceEnabled ? 'text-primary' : 'text-muted-foreground'}
                      >
                        {voiceEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setIsOpen(false)}
                        title="Dismiss (will show again for new alerts)"
                      >
                        <X className="w-5 h-5" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                
                <CardContent className="flex-1 overflow-y-auto p-4 space-y-4 scroll-smooth">
                  {messages.length === 0 && (
                    <div className="text-center text-muted-foreground py-8">
                      <MessageCircle className="w-12 h-12 mx-auto mb-3 opacity-50" />
                      <p>Start a conversation about the weather!</p>
                      {!currentUser && (
                        <p className="text-xs mt-2">Sign in for unlimited conversations</p>
                      )}
                    </div>
                  )}
                  
                  {messages.map((message, index) => (
                    <motion.div
                      key={index}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
                    >
                      <div
                        className={`max-w-[80%] rounded-lg px-4 py-2 ${
                          message.role === 'user'
                            ? 'bg-primary text-primary-foreground'
                            : 'bg-muted text-foreground'
                        }`}
                      >
                        <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                        <p className="text-xs opacity-70 mt-1">
                          {new Date(message.timestamp).toLocaleTimeString()}
                        </p>
                      </div>
                    </motion.div>
                  ))}
                  
                  {isLoading && (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="flex justify-start"
                    >
                      <div className="bg-muted rounded-lg px-4 py-2">
                        <div className="flex gap-1">
                          <motion.span
                            animate={{ opacity: [0.4, 1, 0.4] }}
                            transition={{ duration: 1, repeat: Infinity, delay: 0 }}
                            className="w-2 h-2 bg-foreground rounded-full"
                          />
                          <motion.span
                            animate={{ opacity: [0.4, 1, 0.4] }}
                            transition={{ duration: 1, repeat: Infinity, delay: 0.2 }}
                            className="w-2 h-2 bg-foreground rounded-full"
                          />
                          <motion.span
                            animate={{ opacity: [0.4, 1, 0.4] }}
                            transition={{ duration: 1, repeat: Infinity, delay: 0.4 }}
                            className="w-2 h-2 bg-foreground rounded-full"
                          />
                        </div>
                      </div>
                    </motion.div>
                  )}
                  
                  {/* Login Prompt for Guests */}
                  {showLoginPrompt && !currentUser && (
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="flex justify-center my-4"
                    >
                      <div className="bg-yellow-500/20 border border-yellow-500/50 rounded-lg px-4 py-3 max-w-md">
                        <p className="text-sm text-yellow-200 font-medium mb-2">
                          You've reached the free message limit (5 messages)
                        </p>
                        <p className="text-xs text-yellow-100/80 mb-3">
                          Sign in to continue chatting with unlimited messages and save your conversation history!
                        </p>
                        <Button
                          size="sm"
                          className="w-full bg-yellow-500 hover:bg-yellow-600 text-black"
                          onClick={() => {
                            setIsOpen(false)
                            // Trigger auth page - you'll need to pass this function from parent
                            window.location.href = '#auth'
                          }}
                        >
                          Sign In / Sign Up
                        </Button>
                      </div>
                    </motion.div>
                  )}
                  
                  <div ref={messagesEndRef} />
                </CardContent>
                
                <div className="border-t border-primary/20 p-4">
                  {/* Guest Message Count Indicator */}
                  {!currentUser && guestMessageCount > 0 && (
                    <div className="mb-2 text-xs text-muted-foreground text-center">
                      {guestMessageCount < 5 ? (
                        <span>Free messages: {guestMessageCount}/5 used</span>
                      ) : (
                        <span className="text-yellow-400">Message limit reached. Please sign in to continue.</span>
                      )}
                    </div>
                  )}
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex-1"></div>
                    <div className="text-[10px] text-muted-foreground/60">Powered by Dalsi AI</div>
                  </div>
                  <div className="flex gap-2">
                    <Input
                      value={inputMessage}
                      onChange={(e) => setInputMessage(e.target.value)}
                      onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                      placeholder={canSendMessage() ? "Ask about the weather..." : "Sign in to continue"}
                      disabled={!canSendMessage() || isLoading}
                      className="flex-1"
                    />
                    {recognitionRef.current && (
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={toggleVoiceInput}
                        disabled={!canSendMessage() || isLoading}
                        className={isListening ? 'bg-accent text-accent-foreground' : ''}
                      >
                        {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                      </Button>
                    )}
                    <Button
                      onClick={handleSendMessage}
                      disabled={!inputMessage.trim() || !canSendMessage() || isLoading}
                      size="icon"
                    >
                      <Send className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </Card>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}

