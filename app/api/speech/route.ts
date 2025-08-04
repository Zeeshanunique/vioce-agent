import { NextRequest, NextResponse } from 'next/server'
import OpenAI from 'openai'

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
})

export async function POST(request: NextRequest) {
  try {
    const { text } = await request.json()

    if (!text?.trim()) {
      return NextResponse.json(
        { error: 'No text provided' },
        { status: 400 }
      )
    }

    // Check text length (OpenAI has a 4096 character limit for TTS)
    if (text.length > 4096) {
      return NextResponse.json(
        { error: 'Text too long. Maximum length is 4096 characters.' },
        { status: 413 }
      )
    }

    console.log('Generating speech for text:', text.substring(0, 100) + '...')

    const speech = await openai.audio.speech.create({
      model: "tts-1", // Correct model name - faster, lower quality
      // model: "tts-1-hd", // Alternative: higher quality, slower
      voice: "alloy", // Available voices: alloy, echo, fable, onyx, nova, shimmer
      input: text.trim(),
      response_format: "mp3", // mp3, opus, aac, flac
      speed: 1.0, // 0.25 to 4.0
    })

    const audioBuffer = await speech.arrayBuffer()

    console.log('Speech generation successful, size:', audioBuffer.byteLength)

    return new NextResponse(audioBuffer, {
      headers: {
        'Content-Type': 'audio/mp3',
        'Content-Length': audioBuffer.byteLength.toString(),
        'Cache-Control': 'no-cache',
      },
    })
  } catch (error) {
    console.error('Error in speech API:', error)
    
    // More specific error handling
    if (error instanceof Error) {
      console.error('Error details:', {
        message: error.message,
        stack: error.stack
      })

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

      if (error.message.includes('model_not_found')) {
        return NextResponse.json(
          { error: 'Speech synthesis model not available. Please try again later.' },
          { status: 503 }
        )
      }
    }
    
    return NextResponse.json(
      { error: 'Failed to generate speech. Please try again.' },
      { status: 500 }
    )
  }
} 