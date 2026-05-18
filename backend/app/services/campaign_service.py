from app.services.supabase_service import supabase
from datetime import datetime

def create_campaign(data: dict) -> dict:
    response = supabase.table("campaigns").insert(data).execute()
    return response.data[0]

def get_all_campaigns() -> list:
    response = supabase.table("campaigns").select(
        "*, products(name, start_price, min_price)"
    ).order("created_at", desc=True).execute()
    return response.data

def get_campaign_by_id(campaign_id: str) -> dict:
    response = supabase.table("campaigns").select(
        "*, products(*)"
    ).eq("id", campaign_id).single().execute()
    return response.data

def add_leads_to_campaign(campaign_id: str, lead_ids: list) -> list:
    rows = [{"campaign_id": campaign_id, "lead_id": lid} for lid in lead_ids]
    response = supabase.table("campaign_leads").insert(rows).execute()
    return response.data

def get_campaign_leads(campaign_id: str) -> list:
    response = supabase.table("campaign_leads").select(
        "*, leads(id, name, phone, company, status)"
    ).eq("campaign_id", campaign_id).eq("status", "pending").execute()
    return response.data

def update_campaign_lead(campaign_id: str, lead_id: str, data: dict):
    supabase.table("campaign_leads").update(data).eq(
        "campaign_id", campaign_id
    ).eq("lead_id", lead_id).execute()

def update_campaign_status(campaign_id: str, status: str):
    supabase.table("campaigns").update(
        {"status": status}
    ).eq("id", campaign_id).execute()

def get_campaign_stats(campaign_id: str) -> dict:
    leads = supabase.table("campaign_leads").select("*").eq(
        "campaign_id", campaign_id
    ).execute().data

    total = len(leads)
    pending = len([l for l in leads if l["status"] == "pending"])
    called = len([l for l in leads if l["status"] == "called"])
    converted = len([l for l in leads if l["status"] == "converted"])
    failed = len([l for l in leads if l["status"] == "failed"])

    total_profit = sum([
        l.get("profit") or 0
        for l in leads if l.get("profit")
    ])

    conversion_rate = (converted / total * 100) if total > 0 else 0

    return {
        "total": total,
        "pending": pending,
        "called": called,
        "converted": converted,
        "failed": failed,
        "conversion_rate": round(conversion_rate, 1),
        "total_profit_above_floor": total_profit
    }