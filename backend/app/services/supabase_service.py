from supabase import create_client, Client
from app.config import SUPABASE_URL, SUPABASE_SERVICE_KEY

supabase: Client = create_client(SUPABASE_URL, SUPABASE_SERVICE_KEY)

# ─── LEADS ───────────────────────────────────────────────

def get_all_leads():
    response = supabase.table("leads").select("*").order("created_at", desc=True).execute()
    return response.data

def get_lead_by_id(lead_id: str):
    try:
        response = supabase.table("leads").select("*").eq("id", lead_id).single().execute()
        return response.data
    except Exception:
        return None

def create_lead(data: dict):
    response = supabase.table("leads").insert(data).execute()
    return response.data[0]

def update_lead(lead_id: str, data: dict):
    # Remove None values to avoid overwriting good data
    clean = {k: v for k, v in data.items() if v is not None}
    if not clean:
        return {}
    response = supabase.table("leads").update(clean).eq("id", lead_id).execute()
    return response.data[0] if response.data else {}

def delete_lead(lead_id: str):
    supabase.table("leads").delete().eq("id", lead_id).execute()
    return {"deleted": True}

def get_leads_by_status(status: str):
    response = supabase.table("leads").select("*").eq("status", status).execute()
    return response.data

# ─── CALL LOGS ───────────────────────────────────────────

def create_call_log(data: dict):
    # Remove None values
    clean = {k: v for k, v in data.items() if v is not None}
    response = supabase.table("call_logs").insert(clean).execute()
    return response.data[0]

def get_call_logs_by_lead(lead_id: str):
    response = supabase.table("call_logs").select("*").eq("lead_id", lead_id).order("created_at", desc=True).execute()
    return response.data

def get_all_call_logs():
    response = supabase.table("call_logs").select("*, leads(name, phone, company)").order("created_at", desc=True).execute()
    return response.data

def update_call_log(call_sid: str, data: dict):
    # Remove None values
    clean = {k: v for k, v in data.items() if v is not None}
    if not clean:
        return {}
    response = supabase.table("call_logs").update(clean).eq("call_sid", call_sid).execute()
    return response.data

# ─── DASHBOARD STATS ─────────────────────────────────────

def get_dashboard_stats():
    leads = supabase.table("leads").select("status").execute().data
    call_logs = supabase.table("call_logs").select("outcome, duration, profit").execute().data

    total_leads    = len(leads)
    pending        = len([l for l in leads if l["status"] == "pending"])
    contacted      = len([l for l in leads if l["status"] == "contacted"])
    converted      = len([l for l in leads if l["status"] == "converted"])
    failed         = len([l for l in leads if l["status"] == "failed"])

    total_calls       = len(call_logs)
    successful_calls  = len([c for c in call_logs if c["outcome"] == "converted"])
    total_duration    = sum([c["duration"] or 0 for c in call_logs])
    avg_duration      = total_duration // total_calls if total_calls > 0 else 0
    total_profit      = sum([c["profit"] or 0 for c in call_logs])

    return {
        "total_leads": total_leads,
        "pending": pending,
        "contacted": contacted,
        "converted": converted,
        "failed": failed,
        "total_calls": total_calls,
        "successful_calls": successful_calls,
        "total_duration_seconds": total_duration,
        "avg_call_duration_seconds": avg_duration,
        "total_profit": total_profit,
    }