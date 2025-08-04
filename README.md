# 🩺 Voice Medical Assistant

A Next.js application that provides a voice-based medical assistant using OpenAI's GPT-4o, Whisper, and TTS APIs. Users can speak their medical questions and receive both text and audio responses.

## Features

- 🎤 **Voice Input**: Record your medical questions using the microphone
- 🤖 **AI-Powered Responses**: Get intelligent responses using OpenAI's GPT-4o
- 🔊 **Audio Output**: Listen to AI responses with text-to-speech
- 💬 **Conversation History**: View your complete conversation history
- 🎨 **Modern UI**: Beautiful, responsive interface with Tailwind CSS
- 📱 **Mobile Friendly**: Works perfectly on all devices

## Tech Stack

- **Frontend**: Next.js 14, React 18, TypeScript
- **Styling**: Tailwind CSS
- **AI**: OpenAI GPT-4o, Whisper, TTS
- **Icons**: Lucide React
- **Audio**: Web Audio API, MediaRecorder API

## Prerequisites

- Node.js 18+ 
- OpenAI API key with access to GPT-4o, Whisper, and TTS

## Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd voice-medical-assistant
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   ```bash
   cp .env.local.example .env.local
   ```
   
   Edit `.env.local` and add your OpenAI API key:
   ```
   OPENAI_API_KEY=your_openai_api_key_here
   ```

4. **Run the development server**
   ```bash
   npm run dev
   ```

5. **Open your browser**
   Navigate to [http://localhost:3000](http://localhost:3000)

## Usage

1. **Start Recording**: Click the "Start Recording" button to begin recording your question
2. **Speak Your Question**: Clearly speak your medical question into the microphone
3. **Stop Recording**: Click "Stop" when you're done speaking
4. **Get Response**: The AI will transcribe your speech, generate a response, and play it back to you
5. **Continue Conversation**: Ask follow-up questions to maintain context

## API Endpoints

- `POST /api/transcribe` - Transcribe audio to text using OpenAI Whisper
- `POST /api/chat` - Get AI response using OpenAI GPT-4o
- `POST /api/speech` - Convert text to speech using OpenAI TTS

## Project Structure

```
voice-medical-assistant/
├── app/
│   ├── api/
│   │   ├── chat/route.ts
│   │   ├── transcribe/route.ts
│   │   └── speech/route.ts
│   ├── globals.css
│   ├── layout.tsx
│   └── page.tsx
├── components/
│   ├── AudioPlayer.tsx
│   └── VoiceRecorder.tsx
├── package.json
├── tailwind.config.js
├── tsconfig.json
└── README.md
```

## Key Components

### VoiceRecorder
- Handles microphone access and audio recording
- Provides start, stop, pause, and resume functionality
- Shows recording status with visual indicators

### AudioPlayer
- Plays AI-generated audio responses
- Includes play/pause, seek, and volume controls
- Auto-plays new responses

### Main Page
- Manages conversation state and history
- Orchestrates the complete voice interaction flow
- Provides a clean, intuitive interface

## Environment Variables

| Variable | Description | Required |
|----------|-------------|----------|
| `OPENAI_API_KEY` | Your OpenAI API key | Yes |

## Deployment

### Vercel (Recommended)
1. Push your code to GitHub
2. Connect your repository to Vercel
3. Add your `OPENAI_API_KEY` to Vercel environment variables
4. Deploy!

### Other Platforms
The app can be deployed to any platform that supports Next.js:
- Netlify
- Railway
- DigitalOcean App Platform
- AWS Amplify

## Troubleshooting

### Microphone Issues
- Ensure your browser has microphone permissions
- Try refreshing the page if permissions are denied
- Check that your microphone is working in other applications

### API Errors
- Verify your OpenAI API key is correct
- Check that your API key has access to GPT-4o, Whisper, and TTS
- Ensure you have sufficient API credits

### Audio Playback Issues
- Check your browser's audio settings
- Ensure your speakers/headphones are connected and working
- Try refreshing the page if audio doesn't play

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

This project is licensed under the MIT License.

## Disclaimer

This application provides medical information for educational purposes only. It is not a substitute for professional medical advice, diagnosis, or treatment. Always consult with a qualified healthcare provider for medical concerns. 