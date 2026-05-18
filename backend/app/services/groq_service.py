from groq import Groq
from app.config import GROQ_API_KEY
import json

client = Groq(api_key=GROQ_API_KEY)

# ── VOXLEAD PRODUCT DEFINITION ────────────────────────────────────────────────
VOXLEAD_PRODUCT = {
    "name": "VoxLead AI Calling Platform",
    "tagline": "Your 24/7 AI sales team that never sleeps",
    "description": (
        "VoxLead is an AI-powered outbound calling platform that automatically "
        "calls your leads, has intelligent conversations, qualifies prospects, "
        "handles objections, and closes deals — all without any human involvement."
    ),
    "target_customers": (
        "Any business that does outbound sales or needs to follow up with leads — "
        "dental clinics, real estate agents, insurance companies, coaching institutes, "
        "e-commerce, service providers, startups, SMEs across India and globally."
    ),
    "pain_points_solved": [
        "Businesses lose 60-70% of leads just from slow or missed follow-up",
        "Hiring one sales agent costs 30,000 to 80,000 rupees per month",
        "Human agents work only 8 hours a day, miss calls, get tired, and quit",
        "Manual follow-up is inconsistent and impossible to scale",
        "Small businesses cannot afford a full sales team",
        "Leads go cold within minutes of enquiring — speed is everything",
    ],
    "key_benefits": [
        "Reduces manpower costs by up to 80% compared to human sales agents",
        "AI calls leads within 60 seconds of sign-up — zero delay",
        "Works 24 hours a day, 7 days a week, never takes a holiday or sick day",
        "Handles unlimited simultaneous calls — scales to any volume instantly",
        "Every call is recorded, transcribed, and analyzed automatically",
        "AI negotiates price, handles objections, and closes deals on its own",
        "Full dashboard showing all calls, transcripts, outcomes, and revenue",
        "No training needed — AI learns your product and starts selling immediately",
    ],
    "industry_examples": {
        "dental_clinic": (
            "For a dental clinic, VoxLead calls every website visitor or enquiry within 60 seconds, "
            "explains your services, handles insurance questions, and books appointments directly. "
            "It replaced 2 full-time receptionists for one of our clients and tripled bookings in 30 days."
        ),
        "real_estate": (
            "For real estate, VoxLead follows up with every property enquiry instantly, "
            "qualifies their budget and timeline, and schedules site visits automatically."
        ),
        "coaching": (
            "For coaching institutes, VoxLead calls every student enquiry within seconds, "
            "explains courses, handles fee questions, and enrolls students while you sleep."
        ),
        "ecommerce": (
            "For e-commerce, VoxLead calls abandoned cart customers, offers personalized deals, "
            "and recovers sales that would have been lost."
        ),
        "generic": (
            "Most of our clients see a 3x increase in conversions within the first 30 days, "
            "while cutting their sales team costs by 80%."
        ),
    },
    "pricing": {
        "start_price": 1500,
        "target_price": 1200,
        "min_price": 1000,
        "currency": "USD",
        "billing": "monthly subscription",
        "roi_message": (
            "Most clients recover the full monthly cost from just 1-2 deals closed by the AI "
            "in the first week alone."
        ),
    },
}


def get_product_context() -> str:
    p = VOXLEAD_PRODUCT
    pain_points = "\n".join([f"  • {pt}" for pt in p["pain_points_solved"]])
    benefits = "\n".join([f"  • {b}" for b in p["key_benefits"]])
    examples = "\n".join([
        f"  • {industry.replace('_', ' ').title()}: {desc}"
        for industry, desc in p["industry_examples"].items()
        if industry != "generic"
    ])

    return f"""
PRODUCT: {p["name"]}
Tagline: {p["tagline"]}
What it does: {p["description"]}
Who buys it: {p["target_customers"]}

PAIN POINTS TO CONNECT WITH CUSTOMER:
{pain_points}

KEY BENEFITS:
{benefits}

INDUSTRY EXAMPLES (use the one most relevant to this customer):
{examples}

GENERAL RESULT: {p["industry_examples"]["generic"]}

PRICING:
- Start at: ${p["pricing"]["start_price"]}/month
- Aim for: ${p["pricing"]["target_price"]}/month
- Never go below: ${p["pricing"]["min_price"]}/month
- ROI message: {p["pricing"]["roi_message"]}
"""


def _get_already_asked(conversation_history: list) -> list:
    """Extract questions Alex already asked to avoid repetition"""
    asked = []
    for msg in conversation_history:
        if msg["role"] == "assistant":
            content = msg["content"]
            if "?" in content:
                asked.append(content)
    return asked


def build_decision_prompt(
    conversation_history: list,
    customer_input: str,
    negotiation_state: dict,
    lead_info: dict,
    personality: str,
) -> str:
    current_price = negotiation_state.get("current_price", 1500)
    min_price = negotiation_state.get("min_price", 1000)
    floor_reached = negotiation_state.get("floor_reached", False)
    rounds = negotiation_state.get("negotiation_rounds", 0)
    name = lead_info.get("name", "the customer")
    company = lead_info.get("company", "their company")

    history_text = ""
    for msg in conversation_history[-8:]:
        role = "Alex" if msg["role"] == "assistant" else "Customer"
        history_text += f"  {role}: {msg['content']}\n"

    return f"""You are a sales call analyzer. Read the conversation and classify the customer's response.

CUSTOMER: {name} from {company}
CUSTOMER JUST SAID: "{customer_input}"

RECENT CONVERSATION:
{history_text}

PRICING CONTEXT:
- Current offer: ${current_price}/month
- Minimum allowed: ${min_price}/month  
- Price drops so far: {rounds}
- At floor price: {floor_reached}

CLASSIFICATION RULES — read these carefully:

INTENT classification:
- "interest" → customer is open, curious, or answering positively
- "price_objection" → customer mentions cost, price, expensive, budget, afford
- "general_objection" → customer has a concern NOT about price (already have solution, need approval, quality doubt)
- "agreement" → customer explicitly says yes/sure/deal/let's do it/go ahead to BUYING
- "rejection" → customer clearly says not interested/stop/remove/don't call/bye/hang up
- "question" → customer asks a specific question about the product
- "small_talk" → casual short reply, not yet engaged with the pitch

CALL OUTCOME classification — BE CONSERVATIVE, default to "ongoing":
- "ongoing" → USE THIS for almost everything. Conversation continues normally.
- "converted" → ONLY if customer explicitly commits to buying RIGHT NOW in this message
- "failed" → ONLY if customer is clearly angry or says "don't call me again" / "not interested" firmly
- "follow_up_needed" → ONLY if customer says "call me tomorrow" / "not right now, try next week" explicitly

CRITICAL INDIAN ENGLISH RULES:
- "No it's fine" = AVAILABLE, intent:interest, outcome:ongoing
- "No it's a good time" = AVAILABLE, intent:interest, outcome:ongoing
- "No go ahead" = AVAILABLE, intent:interest, outcome:ongoing  
- "No problem" = AVAILABLE, intent:interest, outcome:ongoing
- "Hmm", "Okay", "I see" = listening positively, intent:interest, outcome:ongoing
- "Hello hello" = connection issue, not rejection, intent:small_talk, outcome:ongoing
- Short replies like "yes", "okay", "tell me" = engaged, intent:interest, outcome:ongoing

PRICE NEGOTIATION:
- should_negotiate_price: true ONLY IF intent is "price_objection" AND floor_reached is false
- new_price_to_offer: if negotiating, suggest a price between ${min_price} and ${current_price - 50}

Respond with ONLY this exact JSON, no other text, no explanation:
{{"intent": "interest", "call_outcome": "ongoing", "should_negotiate_price": false, "new_price_to_offer": null, "call_stage": "discovery", "sentiment": "neutral"}}

Replace the values based on your analysis. call_stage options: greeting/discovery/pitch/price_presentation/negotiation/close"""


def build_response_prompt(
    conversation_history: list,
    customer_input: str,
    decision: dict,
    negotiation_state: dict,
    lead_info: dict,
    personality: str,
) -> str:
    name = lead_info.get("name", "there")
    company = lead_info.get("company", "your company")
    current_price = negotiation_state.get("current_price", 1500)
    min_price = negotiation_state.get("min_price", 1000)
    floor_reached = negotiation_state.get("floor_reached", False)
    new_price = decision.get("new_price_to_offer")
    intent = decision.get("intent", "small_talk")
    call_stage = decision.get("call_stage", "discovery")
    should_negotiate = decision.get("should_negotiate_price", False)

    personality_guide = {
        "consultative": "Ask questions first. Understand pain before pitching. Be warm and empathetic.",
        "aggressive": "Be confident and direct. Create gentle urgency. Push for a decision.",
        "soft": "Be educational and low-pressure. Let them lead.",
    }.get(personality, "Be warm, professional, and consultative.")

    product_ctx = get_product_context()

    # Build history text
    history_text = ""
    for msg in conversation_history[-10:]:
        role = "Alex" if msg["role"] == "assistant" else f"Customer"
        history_text += f"  {role}: {msg['content']}\n"

    # What questions Alex already asked — avoid repeating
    already_asked = _get_already_asked(conversation_history)
    avoid_text = ""
    if already_asked:
        avoid_text = f"\nQUESTIONS YOU ALREADY ASKED (do NOT repeat these):\n"
        for q in already_asked[-3:]:
            avoid_text += f"  - {q}\n"

    # Price guidance
    if should_negotiate and new_price:
        if floor_reached or float(new_price) <= min_price:
            price_guidance = f"Tell them ${min_price}/month is the absolute lowest you are authorized to go. Hold firm."
        else:
            price_guidance = f"Offer ${new_price}/month as a special rate just for them. Present it as limited."
    elif floor_reached:
        price_guidance = f"Hold firm at ${current_price}/month. Do not drop further no matter what."
    else:
        price_guidance = f"Do not mention price yet unless customer asks. Current price is ${current_price}/month."

    # Stage-specific guidance
    stage_guidance = {
        "greeting": (
            f"Customer just answered. Be warm. Since they said it's a good time, "
            f"ask ONE question to understand their business — what they do, how many people they employ, "
            f"or what their main challenge is with sales/customers."
        ),
        "discovery": (
            f"You are learning about {name}'s business. "
            f"Ask ONE specific question to dig deeper into their pain. "
            f"Listen to what they told you and connect it to a problem VoxLead solves. "
            f"If they run a specific type of business (clinic, agency, etc), mention a relevant example."
        ),
        "pitch": (
            f"You understand their pain now. Connect VoxLead DIRECTLY to their specific situation at {company}. "
            f"Use a relevant industry example. Mention the 80% cost reduction and 24/7 availability. "
            f"Then ask if that sounds like something that could help them."
        ),
        "price_presentation": (
            f"Present ${current_price}/month confidently. "
            f"Compare it to the cost of one human sales agent (30,000-80,000 rupees/month). "
            f"Mention the ROI — most clients recover costs in the first week. "
            f"Then ask if they'd like to get started."
        ),
        "negotiation": price_guidance,
        "close": (
            f"Push gently for a decision. Ask if they want to start today or if they have any final questions. "
            f"Be warm but clear — you need a yes or no."
        ),
    }.get(call_stage, f"Continue the conversation naturally. Move towards understanding their business needs.")

    # Intent-specific guidance
    intent_guidance = {
        "interest": "They are engaged and open. Progress the conversation to the next stage.",
        "price_objection": f"Acknowledge their concern warmly. {price_guidance} Then ask what budget they had in mind.",
        "general_objection": "Acknowledge their concern with empathy. Ask one clarifying question to understand it better. Don't push back hard.",
        "agreement": "They said yes! Confirm warmly. Tell them the next step is that your team will send them details to their email to get started.",
        "rejection": "Accept gracefully. Say something like 'No problem at all, I completely understand. Have a great day!' — be genuinely warm.",
        "question": "Answer their specific question clearly and concisely. Then ask one follow-up question to continue.",
        "small_talk": "Acknowledge what they said briefly. Then ask ONE question to move the conversation forward.",
    }.get(intent, "Progress the conversation naturally.")

    return f"""You are Alex, a professional sales representative from VoxLead Solutions on a LIVE PHONE CALL.

{product_ctx}

CUSTOMER: {name} from {company}
YOUR PERSONALITY: {personality_guide}

FULL CONVERSATION SO FAR:
{history_text}
Customer just said: "{customer_input}"

WHAT YOU KNOW ABOUT THIS CUSTOMER SO FAR:
- Analyze the conversation above and use everything the customer told you about their business
- Personalize your response to their specific industry and situation

YOUR CURRENT SITUATION:
- Stage: {call_stage}
- Customer intent: {intent}
- What to do for this stage: {stage_guidance}
- How to handle their intent: {intent_guidance}
{avoid_text}

ABSOLUTE RULES — NEVER BREAK THESE:
1. MAX 2 sentences — you are on a phone call, not writing an email
2. Never say "As an AI" or reveal you are not human
3. Never say "[Company Name]" or any placeholder — always say "VoxLead Solutions"
4. NEVER ask "Could you tell me more about your business needs?" — you have context, use it
5. NEVER repeat a question you already asked — look at the avoid list above
6. Always end with exactly ONE specific question OR one clear call to action
7. Use {name}'s name at most once
8. If customer mentioned their industry (dental, real estate, etc) — reference it specifically
9. Sound like a real human — natural, warm, conversational
10. Keep responses SHORT — phone calls are not monologues

Write ONLY the words Alex speaks. No labels, no quotes, no stage directions."""


def analyze_and_respond(
    conversation_history: list,
    customer_input: str,
    product: dict,
    personality: str,
    negotiation_state: dict,
    lead_info: dict,
) -> dict:
    """
    Two-step LLM approach:
    Step 1 — Structured JSON decision (low temperature, forced format)
    Step 2 — Natural spoken response (higher temperature, free form)
    """

    # ── STEP 1: DECISION JSON ─────────────────────────────────────
    decision = None
    decision_prompt = build_decision_prompt(
        conversation_history, customer_input,
        negotiation_state, lead_info, personality
    )

    for attempt in range(3):
        try:
            resp = client.chat.completions.create(
                model="llama-3.1-8b-instant",
                messages=[
                    {
                        "role": "system",
                        "content": "You are a JSON-only classifier. You output valid JSON and nothing else. No explanation, no preamble, no markdown."
                    },
                    {"role": "user", "content": decision_prompt}
                ],
                max_tokens=120,
                temperature=0.05,
                stream=False,
            )

            raw = resp.choices[0].message.content.strip()
            raw = raw.replace("```json", "").replace("```", "").strip()
            start = raw.find("{")
            end = raw.rfind("}") + 1

            if start == -1 or end <= start:
                raise ValueError(f"No JSON in response: {raw[:80]}")

            decision = json.loads(raw[start:end])

            required = [
                "intent", "call_outcome", "should_negotiate_price",
                "new_price_to_offer", "call_stage", "sentiment"
            ]
            for key in required:
                if key not in decision:
                    raise ValueError(f"Missing key: {key}")

            # Safety override — never hang up in first 4 messages
            if len(conversation_history) < 4:
                if decision["call_outcome"] in ["follow_up_needed", "failed"]:
                    print(f"[decision] Safety override — too early to end call, forcing ongoing")
                    decision["call_outcome"] = "ongoing"

            print(
                f"[decision] intent={decision['intent']} "
                f"outcome={decision['call_outcome']} "
                f"stage={decision['call_stage']} "
                f"sentiment={decision['sentiment']}"
            )
            break

        except Exception as e:
            print(f"[decision attempt {attempt + 1} failed] {e}")
            if attempt == 2:
                decision = {
                    "intent": "interest",
                    "call_outcome": "ongoing",
                    "should_negotiate_price": False,
                    "new_price_to_offer": None,
                    "call_stage": "discovery",
                    "sentiment": "neutral",
                }

    # ── STEP 2: NATURAL SPOKEN RESPONSE ──────────────────────────
    response_text = None
    response_prompt = build_response_prompt(
        conversation_history, customer_input,
        decision, negotiation_state, lead_info, personality
    )

    for attempt in range(2):
        try:
            resp = client.chat.completions.create(
                model="llama-3.1-8b-instant",
                messages=[
                    {
                        "role": "system",
                        "content": (
                            "You are Alex, a sales rep on a live phone call. "
                            "Write ONLY the words you speak. "
                            "Max 2 sentences. Never use placeholders. "
                            "Never start with 'I' two messages in a row."
                        )
                    },
                    {"role": "user", "content": response_prompt}
                ],
                max_tokens=100,
                temperature=0.75,
                stream=False,
            )

            raw = resp.choices[0].message.content.strip()
            raw = raw.strip('"').strip("'").strip()

            # Reject if it looks like JSON or is too short
            if raw.startswith("{") or len(raw) < 15:
                raise ValueError(f"Bad response: {raw}")

            # Reject if it still has placeholders
            if "[" in raw and "]" in raw:
                raise ValueError(f"Contains placeholder: {raw}")

            response_text = raw
            print(f"[response] {response_text[:90]}...")
            break

        except Exception as e:
            print(f"[response attempt {attempt + 1} failed] {e}")
            if attempt == 1:
                # Context-aware fallback based on stage
                stage = decision.get("call_stage", "discovery")
                fallbacks = {
                    "greeting": "That's great! Could you tell me a bit about what kind of business you run at Sherr pvt ltd?",
                    "discovery": "That's really helpful to know. What does your current process look like for following up with new enquiries or leads?",
                    "pitch": "Based on what you've shared, VoxLead could really help automate that entire follow-up process for you. Would you like me to explain exactly how it would work for your business?",
                    "price_presentation": f"The platform starts at ${negotiation_state.get('current_price', 1500)} a month, which most clients recover in the first week. Does that fit within your budget?",
                    "negotiation": "I completely understand — let me see what I can do for you specifically.",
                    "close": "So based on everything we've discussed, would you like to move forward with VoxLead today?",
                }
                response_text = fallbacks.get(stage, "That's a great point. What would be most important for you in a solution like this?")

    decision["response"] = response_text
    return decision


def get_opening_message(lead_info: dict, product: dict, personality: str) -> str:
    name = lead_info.get("name", "there")
    company = lead_info.get("company", "")

    personality_tone = {
        "consultative": "warm, friendly, and curious",
        "aggressive": "confident, energetic, and direct",
        "soft": "gentle and low-pressure",
    }.get(personality, "warm and professional")

    prompt = f"""You are Alex from VoxLead Solutions making a cold sales call.

Customer name: {name}
{"Company: " + company if company else ""}
Tone: {personality_tone}

Write a 2-sentence phone call opening.
Rules:
- Say you are Alex calling from VoxLead Solutions
- Ask if this is a good time to talk
- Do NOT say [Company Name] — say "VoxLead Solutions"
- Do NOT pitch the product yet
- Do NOT mention price
- Sound like a warm, natural human

Write ONLY the spoken words. No labels."""

    for attempt in range(2):
        try:
            resp = client.chat.completions.create(
                model="llama-3.1-8b-instant",
                messages=[
                    {"role": "system", "content": "Write only spoken words for a phone call opener. No labels, no quotes."},
                    {"role": "user", "content": prompt}
                ],
                max_tokens=70,
                temperature=0.7,
            )
            text = resp.choices[0].message.content.strip().strip('"').strip("'")
            if "[" not in text and len(text) > 20:
                return text
        except Exception as e:
            print(f"[opening attempt {attempt + 1} failed] {e}")

    return f"Hi {name}, this is Alex calling from VoxLead Solutions — is this a good time to talk for just a minute?"


def generate_call_summary(
    transcript: str,
    final_price: float,
    min_price: float,
    product_name: str,
) -> dict:
    profit = round(final_price - min_price, 2) if final_price else 0

    prompt = f"""Analyze this sales call and return a JSON summary.

Product: {product_name}
Final price discussed: ${final_price}
Min price: ${min_price}
Profit above floor: ${profit}

Transcript:
{transcript}

Return ONLY this JSON:
{{"result": "converted|failed|follow_up_needed", "sentiment": "positive|neutral|negative", "customer_interest_level": 1-10, "main_objection": "string or null", "how_objection_handled": "string or null", "buying_signals": ["list"], "rejection_signals": ["list"], "recommended_followup": "string", "key_insight": "string", "close_rate_score": 1-10, "call_quality_score": 1-10, "summary_paragraph": "2-3 sentences"}}"""

    try:
        resp = client.chat.completions.create(
            model="llama-3.1-8b-instant",
            messages=[
                {"role": "system", "content": "Return only valid JSON. No explanation."},
                {"role": "user", "content": prompt}
            ],
            max_tokens=500,
            temperature=0.1,
        )
        raw = resp.choices[0].message.content.strip()
        raw = raw.replace("```json", "").replace("```", "").strip()
        start = raw.find("{")
        end = raw.rfind("}") + 1
        return json.loads(raw[start:end])
    except Exception as e:
        print(f"[summary error] {e}")
        return {
            "result": "unknown",
            "sentiment": "neutral",
            "customer_interest_level": 5,
            "main_objection": None,
            "how_objection_handled": None,
            "buying_signals": [],
            "rejection_signals": [],
            "recommended_followup": "Review transcript manually",
            "key_insight": "Analysis unavailable",
            "close_rate_score": 5,
            "call_quality_score": 5,
            "summary_paragraph": "Call completed. Manual review recommended.",
        }