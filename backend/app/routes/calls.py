from fastapi import APIRouter, Request, HTTPException
from fastapi.responses import PlainTextResponse, Response
from app.services import twilio_service, groq_service, supabase_service
from app.services.groq_service import VOXLEAD_PRODUCT
from app.services.negotiation_engine import NegotiationEngine
from app.config import NGROK_URL
import json
import httpx
import urllib.parse
from datetime import datetime, timezone

router = APIRouter()

# ── IN-MEMORY STORES ─────────────────────────────────────────────────────────
conversation_store = {}  # call_sid → messages
negotiation_store  = {}  # call_sid → NegotiationEngine
call_meta_store    = {}  # lead_id  → {product, personality}
sid_to_lead        = {}  # call_sid → lead_id


def get_default_product() -> dict:
    """Always use VoxLead's own product definition"""
    return VOXLEAD_PRODUCT.copy()


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def cleanup_call(call_sid: str):
    lead_id = sid_to_lead.get(call_sid)
    conversation_store.pop(call_sid, None)
    negotiation_store.pop(call_sid, None)
    sid_to_lead.pop(call_sid, None)
    if lead_id:
        call_meta_store.pop(lead_id, None)


def build_transcript(history: list) -> str:
    lines = []
    for msg in history:
        role = "ALEX (AI)" if msg["role"] == "assistant" else "CUSTOMER"
        lines.append(f"{role}: {msg['content']}")
    return "\n".join(lines)


async def finalize_call(
    call_sid: str,
    lead_id: str,
    outcome: str,
    engine: NegotiationEngine,
    history: list,
    product: dict,
    sentiment: str = "neutral"
):
    try:
        transcript = build_transcript(history)
        profit_data = engine.calculate_profit()

        summary = groq_service.generate_call_summary(
            transcript=transcript,
            final_price=profit_data["final_price"],
            min_price=profit_data["min_price"],
            product_name=product.get("name", "VoxLead AI Calling Platform")
        )

        llm_result = summary.get("result", outcome)
        final_outcome = llm_result if llm_result != "unknown" else outcome

        update_data = {
            "transcript": transcript,
            "outcome": final_outcome,
            "sentiment": summary.get("sentiment", sentiment),
            "summary": json.dumps(summary),
            "ended_at": now_iso()
        }
        if outcome == "converted":
            update_data["final_price"] = profit_data["final_price"]
            update_data["profit"] = profit_data["profit_above_floor"]

        supabase_service.update_call_log(call_sid, update_data)

        lead_status_map = {
            "converted": "converted",
            "failed": "failed",
            "follow_up_needed": "follow_up",
            "ongoing": "contacted"
        }
        supabase_service.update_lead(lead_id, {
            "status": lead_status_map.get(final_outcome, "contacted")
        })

    except Exception as e:
        print(f"[finalize_call error] {e}")


# ── ROUTES ────────────────────────────────────────────────────────────────────

@router.post("/initiate")
def initiate_call(payload: dict):
    try:
        lead_id = payload.get("lead_id")
        personality = payload.get("personality", "consultative")

        if not lead_id:
            raise HTTPException(status_code=400, detail="lead_id is required")

        lead = supabase_service.get_lead_by_id(lead_id)
        if not lead:
            raise HTTPException(status_code=404, detail="Lead not found")

        product = get_default_product()
        call_sid = twilio_service.initiate_call(lead["phone"], lead_id)

        call_meta_store[lead_id] = {
            "product": product,
            "personality": personality
        }
        sid_to_lead[call_sid] = lead_id

        supabase_service.create_call_log({
            "lead_id": lead_id,
            "call_sid": call_sid,
            "outcome": "initiated",
            "call_stage": "greeting",
            "started_at": now_iso()
        })

        supabase_service.update_lead(lead_id, {
            "status": "contacted",
            "last_called_at": now_iso()
        })

        return {
            "success": True,
            "call_sid": call_sid,
            "lead_name": lead["name"],
            "phone": lead["phone"],
            "product": product["name"],
            "start_price": product["pricing"]["start_price"],
            "personality": personality
        }

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/webhook/answer", response_class=PlainTextResponse)
async def call_answered(request: Request):
    params = dict(request.query_params)
    lead_id = params.get("lead_id", "")
    form_data = await request.form()
    call_sid = form_data.get("CallSid", "")

    print(f"[answer] lead_id={lead_id} call_sid={call_sid}")

    if lead_id:
        sid_to_lead[call_sid] = lead_id

    meta = call_meta_store.get(lead_id, {})
    product = meta.get("product", get_default_product())
    personality = meta.get("personality", "consultative")

    pricing = product.get("pricing", {})
    conversation_store[call_sid] = []
    negotiation_store[call_sid] = NegotiationEngine(
        start_price=pricing.get("start_price", 1500),
        min_price=pricing.get("min_price", 1000),
        target_price=pricing.get("target_price", 1200)
    )

    lead_info = {}
    try:
        if lead_id:
            lead = supabase_service.get_lead_by_id(lead_id)
            if lead:
                lead_info = {
                    "name": lead.get("name", ""),
                    "company": lead.get("company", "")
                }
                print(f"[answer] lead_info={lead_info}")
    except Exception as e:
        print(f"[answer] lead fetch warning: {e}")

    opening = groq_service.get_opening_message(lead_info, product, personality)
    print(f"[answer] opening={opening[:80]}...")

    conversation_store[call_sid].append({
        "role": "assistant", "content": opening
    })

    twiml = twilio_service.build_gather_response(
        message=opening,
        lead_id=lead_id,
        action_path="/calls/webhook/respond"
    )
    return PlainTextResponse(content=twiml, media_type="application/xml")


@router.post("/webhook/respond", response_class=PlainTextResponse)
async def call_respond(request: Request):
    params = dict(request.query_params)
    lead_id = params.get("lead_id", "")
    form_data = await request.form()

    call_sid = form_data.get("CallSid", "")
    customer_speech = form_data.get("SpeechResult", "").strip()
    confidence = float(form_data.get("Confidence", 0))

    print(f"[respond] speech='{customer_speech}' conf={confidence:.2f}")

    # Low confidence — ask to repeat
    if not customer_speech or confidence < 0.25:
        twiml = twilio_service.build_gather_response(
            message="I'm sorry, I didn't catch that. Could you say that again?",
            lead_id=lead_id,
            action_path="/calls/webhook/respond"
        )
        return PlainTextResponse(content=twiml, media_type="application/xml")

    history = conversation_store.get(call_sid, [])
    engine: NegotiationEngine = negotiation_store.get(call_sid)

    resolved_lead_id = lead_id or sid_to_lead.get(call_sid, "")
    meta = call_meta_store.get(resolved_lead_id, {})
    product = meta.get("product", get_default_product())
    personality = meta.get("personality", "consultative")

    lead_info = {}
    try:
        if resolved_lead_id:
            lead = supabase_service.get_lead_by_id(resolved_lead_id)
            if lead:
                lead_info = {
                    "name": lead.get("name", ""),
                    "company": lead.get("company", "")
                }
    except Exception as e:
        print(f"[respond] lead fetch warning: {e}")

    history.append({"role": "user", "content": customer_speech})

    negotiation_state = engine.get_state() if engine else {
        "current_price": 1500, "min_price": 1000,
        "target_price": 1200, "negotiation_rounds": 0,
        "floor_reached": False, "price_history": [1500]
    }

    # ── LLM DECIDES AND RESPONDS ─────────────────────────────────
    llm_decision = groq_service.analyze_and_respond(
        conversation_history=history,
        customer_input=customer_speech,
        product=product,
        personality=personality,
        negotiation_state=negotiation_state,
        lead_info=lead_info
    )

    ai_response    = llm_decision.get("response", "That's interesting. Could you tell me more about how your business currently handles customer outreach?")
    call_outcome   = llm_decision.get("call_outcome", "ongoing")
    should_negotiate = llm_decision.get("should_negotiate_price", False)
    suggested_price  = llm_decision.get("new_price_to_offer")
    sentiment      = llm_decision.get("sentiment", "neutral")
    call_stage     = llm_decision.get("call_stage", "discovery")

    # Apply price negotiation if LLM decided to
    if engine and should_negotiate and suggested_price is not None:
        engine.apply_llm_price_decision(float(suggested_price))
        print(f"[respond] price → ${engine.current_price}")

    try:
        supabase_service.update_call_log(call_sid, {"call_stage": call_stage})
    except:
        pass

    history.append({"role": "assistant", "content": ai_response})
    conversation_store[call_sid] = history

    # Handle call endings
    if call_outcome == "converted":
        if engine: engine.agree()
        await finalize_call(call_sid, resolved_lead_id, "converted", engine, history, product, sentiment)
        twiml = twilio_service.build_hangup_response(ai_response)
        cleanup_call(call_sid)
        return PlainTextResponse(content=twiml, media_type="application/xml")

    if call_outcome == "failed":
        if engine: engine.reject()
        await finalize_call(call_sid, resolved_lead_id, "failed", engine, history, product, sentiment)
        twiml = twilio_service.build_hangup_response(ai_response)
        cleanup_call(call_sid)
        return PlainTextResponse(content=twiml, media_type="application/xml")

    if call_outcome == "follow_up_needed":
        # Only hang up if conversation had meaningful exchanges
        # Prevent premature hangup on misclassified early responses
        if len(history) >= 6:  # at least 3 full exchanges
            await finalize_call(call_sid, resolved_lead_id, "follow_up_needed", engine, history, product, sentiment)
            twiml = twilio_service.build_hangup_response(ai_response)
            cleanup_call(call_sid)
            return PlainTextResponse(content=twiml, media_type="application/xml")
        else:
            # Too early — treat as ongoing, continue conversation
            print(f"[respond] follow_up_needed ignored — only {len(history)} messages, continuing")
            call_outcome = "ongoing"
            
    # Continue conversation
    twiml = twilio_service.build_gather_response(
        message=ai_response,
        lead_id=lead_id,
        action_path="/calls/webhook/respond"
    )
    return PlainTextResponse(content=twiml, media_type="application/xml")


@router.post("/webhook/no-input", response_class=PlainTextResponse)
async def no_input(request: Request):
    params = dict(request.query_params)
    lead_id = params.get("lead_id", "")
    form_data = await request.form()
    call_sid = form_data.get("CallSid", "")

    history = conversation_store.get(call_sid, [])
    no_input_count = sum(1 for m in history if "[NO_INPUT]" in m.get("content", ""))

    if no_input_count >= 2:
        farewell = "It seems like this might not be a great time. I'll let you go — have a wonderful day!"
        history.append({"role": "user", "content": "[CUSTOMER SILENT]"})
        history.append({"role": "assistant", "content": farewell})
        resolved_lead_id = lead_id or sid_to_lead.get(call_sid, "")
        meta = call_meta_store.get(resolved_lead_id, {})
        engine = negotiation_store.get(call_sid, NegotiationEngine(1500, 1000, 1200))
        await finalize_call(call_sid, resolved_lead_id, "failed", engine, history, meta.get("product", get_default_product()))
        twiml = twilio_service.build_hangup_response(farewell)
        cleanup_call(call_sid)
        return PlainTextResponse(content=twiml, media_type="application/xml")

    history.append({"role": "user", "content": "[NO_INPUT]"})
    conversation_store[call_sid] = history

    twiml = twilio_service.build_gather_response(
        message="Hello, are you still there?",
        lead_id=lead_id,
        action_path="/calls/webhook/respond"
    )
    return PlainTextResponse(content=twiml, media_type="application/xml")


@router.post("/webhook/status")
async def call_status(request: Request):
    form_data = await request.form()
    call_sid = form_data.get("CallSid", "")
    status = form_data.get("CallStatus", "")
    duration = form_data.get("CallDuration", 0)

    print(f"[status] {call_sid[:20]}... status={status} duration={duration}s")

    try:
        update_data = {
            "duration": int(duration) if duration else 0,
            "ended_at": now_iso()
        }

        if status in ["no-answer", "busy", "failed", "canceled"]:
            update_data["outcome"] = status
            resolved_lead_id = sid_to_lead.get(call_sid)
            if resolved_lead_id:
                supabase_service.update_lead(resolved_lead_id, {"status": "failed"})

        supabase_service.update_call_log(call_sid, update_data)

        if status == "completed":
            history = conversation_store.get(call_sid, [])
            if history:
                transcript = build_transcript(history)
                supabase_service.update_call_log(call_sid, {"transcript": transcript})
            cleanup_call(call_sid)

    except Exception as e:
        print(f"[status error] {e}")

    return {"status": "received"}


@router.get("/tts")
async def text_to_speech_endpoint(text: str, lead_id: str = ""):
    from app.config import ELEVENLABS_API_KEY, ELEVENLABS_VOICE_ID

    if not text:
        return Response(status_code=400)

    print(f"[tts] voice={ELEVENLABS_VOICE_ID} text={text[:50]}...")

    headers = {
        "xi-api-key": ELEVENLABS_API_KEY,
        "Content-Type": "application/json"
    }
    payload = {
        "text": text,
        "model_id": "eleven_turbo_v2",
        "voice_settings": {
            "stability": 0.45,
            "similarity_boost": 0.80,
            "style": 0.15,
            "use_speaker_boost": True
        }
    }

    async with httpx.AsyncClient(timeout=30.0) as http_client:
        response = await http_client.post(
            f"https://api.elevenlabs.io/v1/text-to-speech/{ELEVENLABS_VOICE_ID}",
            json=payload,
            headers=headers
        )

        if response.status_code == 200:
            print(f"[tts] OK — {len(response.content)} bytes")
            return Response(
                content=response.content,
                media_type="audio/mpeg",
                headers={"Cache-Control": "no-cache"}
            )

        print(f"[tts error] {response.status_code}: {response.text[:150]}")
        # Fallback — return silence-safe Polly via redirect
        from twilio.twiml.voice_response import VoiceResponse
        fb = VoiceResponse()
        fb.say(text, voice="Polly.Aditi", language="en-IN")
        return PlainTextResponse(content=str(fb), media_type="application/xml")


@router.get("/logs/{lead_id}")
def get_call_logs(lead_id: str):
    try:
        logs = supabase_service.get_call_logs_by_lead(lead_id)
        return {"logs": logs, "total": len(logs)}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/live")
def get_live_calls():
    active = []
    for call_sid, lead_id in sid_to_lead.items():
        engine = negotiation_store.get(call_sid)
        history = conversation_store.get(call_sid, [])
        meta = call_meta_store.get(lead_id, {})
        active.append({
            "call_sid": call_sid,
            "lead_id": lead_id,
            "product": meta.get("product", {}).get("name", "VoxLead Pro"),
            "current_price": engine.current_price if engine else None,
            "negotiation_rounds": engine.negotiation_rounds if engine else 0,
            "messages_exchanged": len(history),
            "last_customer_message": next(
                (m["content"] for m in reversed(history) if m["role"] == "user"), None
            )
        })
    return {"live_calls": active, "count": len(active)}