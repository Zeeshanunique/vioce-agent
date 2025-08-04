import streamlit as st
import openai
import tempfile
import os
from io import BytesIO
import base64
from audio_recorder_streamlit import audio_recorder
from dotenv import load_dotenv

# Load environment variables from .env file
load_dotenv()

# Get OpenAI API key from environment variables
openai.api_key = os.getenv("OPENAI_API_KEY")

# Check if API key is loaded
if not openai.api_key:
    st.error("⚠️ OpenAI API key not found! Please check your .env file.")
    st.stop()

st.set_page_config(page_title="Voice Medical Assistant", page_icon="🩺", layout="centered")

st.title("🩺 Voice Medical Assistant")
st.markdown("Speak your question and get an audio response - just like ChatGPT!")

# Simple session state - conversation history and audio state
if "messages" not in st.session_state:
    st.session_state.messages = []

if "audio_bytes" not in st.session_state:
    st.session_state.audio_bytes = None

if "processing" not in st.session_state:
    st.session_state.processing = False

def transcribe_audio(audio_bytes):
    """Convert audio to text using OpenAI Whisper"""
    try:
        with tempfile.NamedTemporaryFile(delete=False, suffix=".wav") as tmp_file:
            tmp_file.write(audio_bytes)
            tmp_file.flush()
            tmp_file_path = tmp_file.name
        
        try:
            with open(tmp_file_path, "rb") as audio_file:
                transcript = openai.audio.transcriptions.create(
                    model="whisper-1",
                    file=audio_file
                )
            return transcript.text
        finally:
            try:
                os.unlink(tmp_file_path)
            except (OSError, PermissionError):
                pass
    except Exception as e:
        st.error(f"Error transcribing audio: {e}")
        return None

def get_ai_response(user_message):
    """Get response from OpenAI GPT with medical focus"""
    try:
        messages = [
            {"role": "system", "content": "You are a helpful medical assistant. Provide accurate medical information while being empathetic and professional. Always remind users that your advice is for informational purposes only and cannot replace professional medical consultation. Keep responses clear and concise."},
            {"role": "user", "content": user_message}
        ]
        
        response = openai.chat.completions.create(
            model="gpt-3.5-turbo",
            messages=messages
        )
        return response.choices[0].message.content
    except Exception as e:
        st.error(f"Error getting AI response: {e}")
        return "Sorry, I couldn't process your request. Please try again or consult with a healthcare professional."

def text_to_speech(text):
    """Convert text to speech using OpenAI TTS"""
    try:
        response = openai.audio.speech.create(
            model="tts-1",
            voice="alloy",
            input=text
        )
        return response.content
    except Exception as e:
        st.error(f"Error generating speech: {e}")
        return None

def autoplay_audio(audio_bytes):
    """Auto-play audio in Streamlit"""
    b64 = base64.b64encode(audio_bytes).decode()
    md = f"""
    <audio controls autoplay>
    <source src="data:audio/mp3;base64,{b64}" type="audio/mp3">
    </audio>
    """
    st.markdown(md, unsafe_allow_html=True)

# Display conversation history
if st.session_state.messages:
    st.markdown("### 💬 Conversation History")
    for message in st.session_state.messages:
        if message["role"] == "user":
            st.markdown(f"**🙋 You:** {message['content']}")
        else:
            st.markdown(f"**🩺 Assistant:** {message['content']}")
    st.markdown("---")

# Simple voice input
st.markdown("### 🎤 Ask Your Question")

# Add a unique key and better state management for the audio recorder
if not st.session_state.processing:
    audio_bytes = audio_recorder(
        text="🎙️ Click to record your question",
        recording_color="#e74c3c",
        neutral_color="#2ecc71",
        icon_name="microphone",
        icon_size="3x",
        key="audio_recorder"  # Add unique key for stability
    )
else:
    # Show a placeholder when processing to maintain layout
    audio_bytes = None
    st.info("🔄 Processing your request... Please wait.")

# Process audio when captured
if audio_bytes and not st.session_state.processing:
    st.session_state.processing = True
    
    # Step 1: Transcribe audio
    with st.spinner("🔄 Converting speech to text..."):
        user_message = transcribe_audio(audio_bytes)
    
    if user_message:
        # Show what user said
        st.success(f"**You said:** {user_message}")
        
        # Add to conversation history
        st.session_state.messages.append({"role": "user", "content": user_message})
        
        # Step 2: Get AI response
        with st.spinner("🤔 Getting response..."):
            ai_response = get_ai_response(user_message)
        
        if ai_response:
            # Add to conversation history
            st.session_state.messages.append({"role": "assistant", "content": ai_response})
            
            # Show text response
            st.markdown(f"**🩺 Assistant:** {ai_response}")
            
            # Step 3: Generate and play audio response
            with st.spinner("🎵 Generating audio..."):
                speech_audio = text_to_speech(ai_response)
            
            if speech_audio:
                autoplay_audio(speech_audio)
                st.success("✅ Audio response ready! You can ask another question.")
            else:
                st.warning("⚠️ Text response ready, but audio generation failed.")
        else:
            st.error("❌ Failed to get response. Please try again.")
    else:
        st.error("❌ Failed to understand your speech. Please try again.")
    
    # Reset processing flag - remove the st.rerun() call
    st.session_state.processing = False

# Clear conversation button
if st.session_state.messages:
    st.markdown("---")
    if st.button("🗑️ Clear Conversation"):
        st.session_state.messages = []
        st.rerun()