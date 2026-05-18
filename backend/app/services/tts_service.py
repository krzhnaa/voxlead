import httpx
import asyncio
from app.config import ELEVENLABS_API_KEY, ELEVENLABS_VOICE_ID

ELEVENLABS_URL = f"https://api.elevenlabs.io/v1/text-to-speech/{ELEVENLABS_VOICE_ID}"

async def text_to_speech(text: str) -> bytes:
    """Convert text to speech using ElevenLabs, returns audio bytes"""

    headers = {
        "xi-api-key": ELEVENLABS_API_KEY,
        "Content-Type": "application/json"
    }

    payload = {
        "text": text,
        "model_id": "eleven_turbo_v2",  # Lowest latency model
        "voice_settings": {
            "stability": 0.5,
            "similarity_boost": 0.75,
            "style": 0.3,
            "use_speaker_boost": True
        }
    }

    async with httpx.AsyncClient(timeout=30.0) as client:
        response = await client.post(ELEVENLABS_URL, json=payload, headers=headers)
        response.raise_for_status()
        return response.content  # Raw MP3 audio bytes


def text_to_speech_sync(text: str) -> bytes:
    """Synchronous version for use in non-async contexts"""
    return asyncio.run(text_to_speech(text))