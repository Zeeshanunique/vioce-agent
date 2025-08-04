'use client'

import React, { useState, useCallback, useEffect } from 'react'
import VoiceRecorder from '@/components/VoiceRecorder'
import AudioPlayer from '@/components/AudioPlayer'
import { Trash2, Settings, AlertCircle, CheckCircle } from 'lucide-react'

interface Message {
  role: 'user' | 'assistant'
  content: string
  audioUrl?: string
  timestamp: number
}

interface ErrorState {
  show: boolean
  message: string
  type: 'error' | 'success' | 'info'
}

export default function Home() {
  const [messages, setMessages] = useState<Message[]>([])
  const [isProcessing, setIsProcessing] = useState(false)
  const [currentAudioUrl, setCurrentAudioUrl] = useState<string | null>(null)
  const [autoStopDuration, setAutoStopDuration] = useState(15000) // 15 seconds default
  const [showSettings, setShowSettings] = useState(false)
  const [error, setError] = useState<ErrorState>({ show: false, message: '', type: 'error' })
  const [audioUrls, setAudioUrls] = useState<Set<string>>(new Set())

  // Cleanup audio URLs to prevent memory leaks
  useEffect(() => {
    return () => {
      audioUrls.forEach(url => URL.revokeObjectURL(url))
    }
  }, [audioUrls])

  // Auto-hide error messages
  useEffect(() => {
    if (error.show) {
      const timer = setTimeout(() => {
        setError({ show: false, message: '', type: 'error' })
      }, 5000)
      return () => clearTimeout(timer)
    }
  }, [error.show])

  const showError = useCallback((message: string, type: ErrorState['type'] = 'error') => {
    setError({ show: true, message, type })
  }, [])

  const handleRecordingComplete = useCallback(async (audioBlob: Blob) => {
    if (isProcessing) return // Prevent multiple simultaneous requests
    
    setIsProcessing(true)
    setError({ show: false, message: '', type: 'error' })
    
    try {
      // Step 1: Transcribe audio
      showError('Converting speech to text...', 'info')
      const formData = new FormData()
      formData.append('audio', audioBlob)
      
      const transcribeResponse = await fetch('/api/transcribe', {
        method: 'POST',
        body: formData,
      })
      
      if (!transcribeResponse.ok) {
        const errorData = await transcribeResponse.json()
        throw new Error(errorData.error || 'Failed to transcribe audio')
      }
      
      const { text: userMessage } = await transcribeResponse.json()
      
      if (!userMessage?.trim()) {
        throw new Error('No speech detected. Please try speaking more clearly.')
      }
      
      // Add user message to conversation
      const timestamp = Date.now()
      const newUserMessage: Message = { 
        role: 'user', 
        content: userMessage.trim(),
        timestamp 
      }
      
      setMessages(prev => [...prev, newUserMessage])
      showError('Getting AI response...', 'info')
      
      // Step 2: Get AI response with conversation context
      const conversationHistory = messages.slice(-5) // Last 5 messages for context
      const chatResponse = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          message: userMessage,
          conversationHistory: conversationHistory.map(m => ({
            role: m.role,
            content: m.content
          }))
        }),
      })
      
      if (!chatResponse.ok) {
        const errorData = await chatResponse.json()
        throw new Error(errorData.error || 'Failed to get AI response')
      }
      
      const { response: aiResponse } = await chatResponse.json()
      
      if (!aiResponse?.trim()) {
        throw new Error('Empty response from AI. Please try again.')
      }
      
      showError('Generating audio response...', 'info')
      
      // Step 3: Generate speech
      const speechResponse = await fetch('/api/speech', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ text: aiResponse }),
      })
      
      if (!speechResponse.ok) {
        const errorData = await speechResponse.json()
        throw new Error(errorData.error || 'Failed to generate speech')
      }
      
      const speechBlob = await speechResponse.blob()
      const audioUrl = URL.createObjectURL(speechBlob)
      
      // Track audio URL for cleanup
      setAudioUrls(prev => new Set([...prev, audioUrl]))
      setCurrentAudioUrl(audioUrl)
      
      // Add AI response to conversation with audio
      const newAssistantMessage: Message = { 
        role: 'assistant', 
        content: aiResponse.trim(),
        audioUrl,
        timestamp: Date.now()
      }
      
      setMessages(prev => [...prev, newAssistantMessage])
      showError('Response ready!', 'success')
      
    } catch (error) {
      console.error('Error processing audio:', error)
      const errorMessage = error instanceof Error ? error.message : 'An unexpected error occurred'
      showError(errorMessage, 'error')
    } finally {
      setIsProcessing(false)
    }
  }, [isProcessing, messages, showError])

  const clearConversation = useCallback(() => {
    // Cleanup all audio URLs
    audioUrls.forEach(url => URL.revokeObjectURL(url))
    setAudioUrls(new Set())
    setMessages([])
    setCurrentAudioUrl(null)
    setError({ show: false, message: '', type: 'error' })
  }, [audioUrls])

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-800 mb-2">
            🩺 Voice Medical Assistant
          </h1>
          <p className="text-lg text-gray-600">
            Speak your question and get an audio response - just like ChatGPT!
          </p>
        </div>

        {/* Error/Status Messages */}
        {error.show && (
          <div className={`rounded-lg p-4 mb-6 flex items-center space-x-2 ${
            error.type === 'error' ? 'bg-red-50 border border-red-200' :
            error.type === 'success' ? 'bg-green-50 border border-green-200' :
            'bg-blue-50 border border-blue-200'
          }`}>
            {error.type === 'error' && <AlertCircle className="w-5 h-5 text-red-500" />}
            {error.type === 'success' && <CheckCircle className="w-5 h-5 text-green-500" />}
            {error.type === 'info' && <div className="w-5 h-5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />}
            <p className={`text-sm ${
              error.type === 'error' ? 'text-red-800' :
              error.type === 'success' ? 'text-green-800' :
              'text-blue-800'
            }`}>
              {error.message}
            </p>
          </div>
        )}

        {/* Disclaimer */}
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-6">
          <p className="text-yellow-800 text-sm">
            <strong>Disclaimer:</strong> This AI assistant provides medical information for educational purposes only. 
            It is not a substitute for professional medical advice, diagnosis, or treatment. 
            Always consult with a qualified healthcare provider for medical concerns.
          </p>
        </div>

        {/* Settings */}
        <div className="bg-white rounded-lg shadow-md p-4 mb-6">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-gray-800 flex items-center">
              <Settings className="w-5 h-5 mr-2" />
              Recording Settings
            </h3>
            <button
              onClick={() => setShowSettings(!showSettings)}
              className="text-primary-500 hover:text-primary-600 text-sm font-medium"
            >
              {showSettings ? 'Hide' : 'Show'} Settings
            </button>
          </div>
          
          {showSettings && (
            <div className="mt-4 space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-sm text-gray-700">
                  Auto-stop duration: {autoStopDuration / 1000} seconds
                </label>
                <input
                  type="range"
                  min="5000"
                  max="30000"
                  step="1000"
                  value={autoStopDuration}
                  onChange={(e) => setAutoStopDuration(parseInt(e.target.value))}
                  className="w-32 h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer slider"
                />
              </div>
              <p className="text-xs text-gray-500">
                The recording will automatically stop and process after this duration.
              </p>
            </div>
          )}
        </div>

        {/* Conversation History */}
        {messages.length > 0 && (
          <div className="bg-white rounded-lg shadow-md p-6 mb-6">
            <h2 className="text-xl font-semibold text-gray-800 mb-4 flex items-center">
              💬 Conversation History
            </h2>
            <div className="space-y-4">
              {messages.map((message, index) => (
                <div key={`${message.timestamp}-${index}`} className="flex flex-col space-y-2">
                  <div className={`flex items-start space-x-3 ${
                    message.role === 'user' ? 'justify-end' : 'justify-start'
                  }`}>
                    <div className={`max-w-xs lg:max-w-md px-4 py-3 rounded-lg shadow-sm ${
                      message.role === 'user' 
                        ? 'bg-blue-500 text-white' 
                        : 'bg-white border text-gray-800'
                    }`}>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-medium opacity-75">
                          {message.role === 'user' ? '🙋 You' : '🩺 Assistant'}
                        </span>
                        <span className="text-xs opacity-50">
                          {new Date(message.timestamp).toLocaleTimeString()}
                        </span>
                      </div>
                      <p className="text-sm leading-relaxed">{message.content}</p>
                    </div>
                  </div>
                  
                  {/* Audio player for assistant messages */}
                  {message.role === 'assistant' && message.audioUrl && (
                    <div className="ml-12">
                      <AudioPlayer audioUrl={message.audioUrl} />
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Voice Recorder */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <h2 className="text-xl font-semibold text-gray-800 mb-4 text-center">
            🎤 Ask Your Question
          </h2>
          <div className="flex justify-center">
            <VoiceRecorder 
              onRecordingComplete={handleRecordingComplete}
              isProcessing={isProcessing}
              autoStopDuration={autoStopDuration}
            />
          </div>
        </div>


        {/* Clear Conversation Button */}
        {messages.length > 0 && (
          <div className="text-center">
            <button
              onClick={clearConversation}
              className="flex items-center space-x-2 px-6 py-3 bg-red-500 hover:bg-red-600 text-white rounded-lg transition-colors duration-200 shadow-md mx-auto"
            >
              <Trash2 className="w-5 h-5" />
              <span>Clear Conversation</span>
            </button>
          </div>
        )}
      </div>
    </div>
  )
} 