from twilio.rest import Client
from twilio.twiml.voice_response import VoiceResponse, Gather
from app.config import (
    TWILIO_ACCOUNT_SID,
    TWILIO_AUTH_TOKEN,
    TWILIO_PHONE_NUMBER,
    NGROK_URL,
    ELEVENLABS_API_KEY,
    ELEVENLABS_VOICE_ID
)
import urllib.parse

client = Client(TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN)

# Set to True once you have a working ElevenLabs voice
USE_ELEVENLABS = bool(ELEVENLABS_API_KEY and ELEVENLABS_VOICE_ID)


def initiate_call(to_number: str, lead_id: str) -> str:
    call = client.calls.create(
        to=to_number,
        from_=TWILIO_PHONE_NUMBER,
        url=f"{NGROK_URL}/calls/webhook/answer?lead_id={lead_id}",
        status_callback=f"{NGROK_URL}/calls/webhook/status?lead_id={lead_id}",
        status_callback_event=["initiated", "ringing", "answered", "completed"],
        status_callback_method="POST",
        method="POST",
        timeout=30,
        record=True
    )
    return call.sid


def build_gather_response(message: str, lead_id: str, action_path: str) -> str:
    response = VoiceResponse()

    gather = Gather(
        input="speech",
        action=f"{NGROK_URL}{action_path}?lead_id={lead_id}",
        method="POST",
        speech_timeout="auto",
        speech_model="phone_call",
        enhanced=True,
        language="en-IN",
        timeout=6
    )

    if USE_ELEVENLABS:
        # Use ElevenLabs voice via our TTS endpoint
        encoded_text = urllib.parse.quote(message)
        encoded_lead = urllib.parse.quote(lead_id)
        audio_url = f"{NGROK_URL}/calls/tts?text={encoded_text}&lead_id={encoded_lead}"
        gather.play(audio_url)
    else:
        # Use Twilio built-in Polly Indian English voice
        gather.say(message, voice="Polly.Aditi", language="en-IN")

    response.append(gather)
    response.redirect(
        f"{NGROK_URL}/calls/webhook/no-input?lead_id={lead_id}",
        method="POST"
    )
    return str(response)


def build_hangup_response(message: str) -> str:
    response = VoiceResponse()

    if USE_ELEVENLABS:
        encoded_text = urllib.parse.quote(message)
        audio_url = f"{NGROK_URL}/calls/tts?text={encoded_text}&lead_id=hangup"
        response.play(audio_url)
    else:
        response.say(message, voice="Polly.Aditi", language="en-IN")

    response.hangup()
    return str(response)


def get_call_details(call_sid: str) -> dict:
    call = client.calls(call_sid).fetch()
    return {
        "sid": call.sid,
        "status": call.status,
        "duration": call.duration,
        "direction": call.direction,
        "from": call.from_,
        "to": call.to,
        "start_time": str(call.start_time),
        "end_time": str(call.end_time)
    }