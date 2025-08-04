'use client'

import React, { useState, useRef, useEffect } from 'react'
import { Mic, MicOff, Square } from 'lucide-react'

interface VoiceRecorderProps {
  onRecordingComplete: (audioBlob: Blob) => void
  isProcessing: boolean
  autoStopDuration?: number // Duration in milliseconds before auto-stop
}

export default function VoiceRecorder({ 
  onRecordingComplete, 
  isProcessing, 
  autoStopDuration = 10000 // Default 10 seconds
}: VoiceRecorderProps) {
  const [isRecording, setIsRecording] = useState(false)
  const [isPaused, setIsPaused] = useState(false)
  const [recordingTime, setRecordingTime] = useState(0)
  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const audioChunksRef = useRef<Blob[]>([])
  const timerRef = useRef<NodeJS.Timeout | null>(null)
  const timeIntervalRef = useRef<NodeJS.Timeout | null>(null)

  // Cleanup timers on unmount
  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current)
        timerRef.current = null
      }
      if (timeIntervalRef.current) {
        clearInterval(timeIntervalRef.current)
        timeIntervalRef.current = null
      }
    }
  }, [])

  // Auto-stop timer
  useEffect(() => {
    // Clear existing timer
    if (timerRef.current) {
      clearTimeout(timerRef.current)
      timerRef.current = null
    }

    if (isRecording && !isPaused) {
      timerRef.current = setTimeout(() => {
        stopRecording()
      }, autoStopDuration)
    }
  }, [isRecording, isPaused, autoStopDuration])

  // Recording time counter
  useEffect(() => {
    // Clear existing interval
    if (timeIntervalRef.current) {
      clearInterval(timeIntervalRef.current)
      timeIntervalRef.current = null
    }

    if (isRecording && !isPaused) {
      timeIntervalRef.current = setInterval(() => {
        setRecordingTime(prev => prev + 100)
      }, 100)
    }
  }, [isRecording, isPaused])

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          sampleRate: 16000 // Good for speech recognition
        } 
      })
      
      // Try different audio formats for better OpenAI compatibility
      let mediaRecorder: MediaRecorder
      const audioTypes = [
        'audio/mp4',
        'audio/wav',
        'audio/webm;codecs=opus',
        'audio/webm',
        'audio/ogg;codecs=opus'
      ]
      
      let selectedType = ''
      for (const type of audioTypes) {
        if (MediaRecorder.isTypeSupported(type)) {
          selectedType = type
          break
        }
      }
      
      if (selectedType) {
        mediaRecorder = new MediaRecorder(stream, { mimeType: selectedType })
        console.log('Using audio format:', selectedType)
      } else {
        mediaRecorder = new MediaRecorder(stream)
        console.log('Using default audio format')
      }
      
      mediaRecorderRef.current = mediaRecorder
      audioChunksRef.current = []
      setRecordingTime(0)

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data)
        }
      }

      mediaRecorder.onstop = () => {
        // Use the mediaRecorder's mimeType or fallback to webm
        const mimeType = mediaRecorder.mimeType || 'audio/webm'
        const audioBlob = new Blob(audioChunksRef.current, { type: mimeType })
        
        console.log('Recording completed:', {
          blobSize: audioBlob.size,
          mimeType: mimeType,
          duration: recordingTime
        })
        
        onRecordingComplete(audioBlob)
        stream.getTracks().forEach(track => track.stop())
        setRecordingTime(0)
      }

      mediaRecorder.start()
      setIsRecording(true)
      setIsPaused(false)
    } catch (error) {
      console.error('Error starting recording:', error)
      alert('Error accessing microphone. Please check permissions.')
    }
  }

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop()
      setIsRecording(false)
      setIsPaused(false)
      
      // Clear timers
      if (timerRef.current) {
        clearTimeout(timerRef.current)
        timerRef.current = null
      }
      if (timeIntervalRef.current) {
        clearInterval(timeIntervalRef.current)
        timeIntervalRef.current = null
      }
    }
  }

  const pauseRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.pause()
      setIsPaused(true)
    }
  }

  const resumeRecording = () => {
    if (mediaRecorderRef.current && isPaused) {
      mediaRecorderRef.current.resume()
      setIsPaused(false)
    }
  }

  const formatTime = (ms: number) => {
    const seconds = Math.floor(ms / 1000)
    const minutes = Math.floor(seconds / 60)
    const remainingSeconds = seconds % 60
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`
  }

  const getRemainingTime = () => {
    const remaining = Math.max(0, autoStopDuration - recordingTime)
    return formatTime(remaining)
  }

  if (isProcessing) {
    return (
      <div className="flex items-center justify-center p-6 bg-gray-100 rounded-lg">
        <div className="flex items-center space-x-2 text-gray-600">
          <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary-500"></div>
          <span>Processing your request...</span>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col items-center space-y-4">
      <div className="flex items-center space-x-4">
        {!isRecording ? (
          <button
            onClick={startRecording}
            className="flex items-center space-x-2 px-6 py-3 bg-primary-500 hover:bg-primary-600 text-white rounded-full transition-colors duration-200 shadow-lg"
          >
            <Mic className="w-5 h-5" />
            <span>Start Recording</span>
          </button>
        ) : (
          <div className="flex items-center space-x-2">
            <button
              onClick={stopRecording}
              className="flex items-center space-x-2 px-4 py-2 bg-error-500 hover:bg-error-600 text-white rounded-full transition-colors duration-200"
            >
              <Square className="w-4 h-4" />
              <span>Stop</span>
            </button>
            {isPaused ? (
              <button
                onClick={resumeRecording}
                className="flex items-center space-x-2 px-4 py-2 bg-warning-500 hover:bg-warning-600 text-white rounded-full transition-colors duration-200"
              >
                <Mic className="w-4 h-4" />
                <span>Resume</span>
              </button>
            ) : (
              <button
                onClick={pauseRecording}
                className="flex items-center space-x-2 px-4 py-2 bg-warning-500 hover:bg-warning-600 text-white rounded-full transition-colors duration-200"
              >
                <MicOff className="w-4 h-4" />
                <span>Pause</span>
              </button>
            )}
          </div>
        )}
      </div>
      
      {isRecording && (
        <div className="flex flex-col items-center space-y-2">
          <div className="flex items-center space-x-2 text-primary-500">
            <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></div>
            <span className="text-sm font-medium">
              {isPaused ? 'Recording paused' : 'Recording...'}
            </span>
          </div>
          
          {/* Recording time and progress */}
          <div className="flex flex-col items-center space-y-1">
            <div className="text-lg font-mono text-gray-700">
              {formatTime(recordingTime)}
            </div>
            <div className="text-xs text-gray-500">
              Auto-stop in {getRemainingTime()}
            </div>
            
            {/* Progress bar */}
            <div className="w-48 h-2 bg-gray-200 rounded-full overflow-hidden">
              <div 
                className="h-full bg-primary-500 transition-all duration-100"
                style={{ width: `${(recordingTime / autoStopDuration) * 100}%` }}
              ></div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
} 