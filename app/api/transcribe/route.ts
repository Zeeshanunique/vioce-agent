import { NextRequest, NextResponse } from 'next/server'
import OpenAI from 'openai'

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
})

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData()
    const audioFile = formData.get('audio') as File

    if (!audioFile) {
      return NextResponse.json(
        { error: 'No audio file provided' },
        { status: 400 }
      )
    }

    console.log('Audio file details:', {
      name: audioFile.name,
      type: audioFile.type,
      size: audioFile.size
    })

    // Check file size (OpenAI has a 25MB limit)
    if (audioFile.size > 25 * 1024 * 1024) {
      return NextResponse.json(
        { error: 'Audio file too large. Maximum size is 25MB.' },
        { status: 413 }
      )
    }

    // Convert File to a format OpenAI expects
    const bytes = await audioFile.arrayBuffer()
    
    // Determine proper file extension and type for OpenAI API
    let fileName = 'audio'
    let fileExtension = '.webm'
    let mimeType = audioFile.type
    
    if (audioFile.type.includes('webm')) {
      // Try to use OGG format for webm files as it's more compatible
      fileExtension = '.ogg'
      mimeType = 'audio/ogg'
    } else if (audioFile.type.includes('wav')) {
      fileExtension = '.wav'
      mimeType = 'audio/wav'
    } else if (audioFile.type.includes('mp4')) {
      fileExtension = '.mp4'
      mimeType = 'audio/mp4'
    } else if (audioFile.type.includes('mp3')) {
      fileExtension = '.mp3'
      mimeType = 'audio/mp3'
    } else if (audioFile.type.includes('ogg')) {
      fileExtension = '.ogg'
      mimeType = 'audio/ogg'
    }
    
    // Create a File object with proper extension and MIME type for OpenAI API
    const file = new File([bytes], fileName + fileExtension, {
      type: mimeType
    })

    console.log('Sending to OpenAI:', {
      fileName: file.name,
      fileType: file.type,
      fileSize: file.size
    })

    const transcription = await openai.audio.transcriptions.create({
      file: file,
      model: "whisper-1", // This is the correct model name
      language: "en", // Optional: specify language for better accuracy
      response_format: "json", // Changed to json for better error handling
      temperature: 0, // More deterministic results
    })

    const text = typeof transcription === 'string' ? transcription : transcription.text

    if (!text || text.trim().length === 0) {
      return NextResponse.json(
        { error: 'No speech detected in the audio. Please try speaking more clearly.' },
        { status: 422 }
      )
    }

    console.log('Transcription successful:', text.substring(0, 100) + '...')

    return NextResponse.json({ text: text.trim() })
  } catch (error) {
    console.error('Error in transcribe API:', error)
    
    // More specific error handling
    if (error instanceof Error) {
      console.error('Error details:', {
        message: error.message,
        stack: error.stack
      })

      // Handle specific OpenAI API errors
      if (error.message.includes('model_not_found')) {
        return NextResponse.json(
          { error: 'Speech recognition model not available. Please try again later.' },
          { status: 503 }
        )
      }
      
      if (error.message.includes('rate_limit')) {
        return NextResponse.json(
          { error: 'Too many requests. Please wait a moment and try again.' },
          { status: 429 }
        )
      }

      if (error.message.includes('invalid_api_key')) {
        return NextResponse.json(
          { error: 'API configuration error. Please check server settings.' },
          { status: 503 }
        )
      }

      if (error.message.includes('unsupported_file')) {
        return NextResponse.json(
          { error: 'Unsupported audio format. Please try recording again.' },
          { status: 415 }
        )
      }
    }
    
    return NextResponse.json(
      { error: 'Failed to transcribe audio. Please try again.' },
      { status: 500 }
    )
  }
} 