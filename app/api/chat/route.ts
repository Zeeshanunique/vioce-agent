import { NextRequest, NextResponse } from 'next/server'
import OpenAI from 'openai'

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
})

export async function POST(request: NextRequest) {
  try {
    const { message, conversationHistory = [] } = await request.json()

    if (!message?.trim()) {
      return NextResponse.json(
        { error: 'No message provided' },
        { status: 400 }
      )
    }

    // Build messages array with system prompt + conversation history + new message
    const messages = [
      {
        role: "system",
        content: "You are a knowledgeable medical assistant. Provide accurate, helpful medical information while being empathetic and professional. Always remind users that your advice is for informational purposes only and cannot replace professional medical consultation. Keep responses clear, concise, and conversational. If symptoms seem serious, encourage seeking immediate medical attention. Remember the conversation context to provide coherent responses."
      },
      // Add conversation history for context
      ...conversationHistory.slice(-6), // Last 6 messages for context
      {
        role: "user",
        content: message.trim()
      }
    ]

    console.log('Sending request to OpenAI with', messages.length, 'messages')

    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini", // Updated to correct model name - more cost effective
      // model: "gpt-4o", // Alternative: more capable but more expensive
      // model: "gpt-3.5-turbo", // Alternative: fastest and cheapest
      messages: messages,
      max_tokens: 500,
      temperature: 0.7,
      presence_penalty: 0.1, // Encourage more diverse responses
      frequency_penalty: 0.1, // Reduce repetition
    })

    const response = completion.choices[0]?.message?.content?.trim()

    if (!response) {
      throw new Error('No response generated from AI')
    }

    return NextResponse.json({ response })
  } catch (error) {
    console.error('Error in chat API:', error)
    
    // Return more specific error messages
    if (error instanceof Error) {
      if (error.message.includes('context_length_exceeded')) {
        return NextResponse.json(
          { error: 'Conversation too long. Please start a new conversation.' },
          { status: 413 }
        )
      }
      if (error.message.includes('rate_limit')) {
        return NextResponse.json(
          { error: 'Too many requests. Please wait a moment and try again.' },
          { status: 429 }
        )
      }
    }
    
    return NextResponse.json(
      { error: 'Failed to get response from AI. Please try again.' },
      { status: 500 }
    )
  }
} 