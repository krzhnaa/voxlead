from fastapi import APIRouter, HTTPException
from app.services import campaign_service

router = APIRouter()

@router.get("/")
def get_all_campaigns():
    try:
        campaigns = campaign_service.get_all_campaigns()
        return {"campaigns": campaigns}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/")
def create_campaign(payload: dict):
    try:
        campaign = campaign_service.create_campaign(payload)
        return {"message": "Campaign created", "campaign": campaign}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/{campaign_id}/leads")
def add_leads(campaign_id: str, payload: dict):
    try:
        lead_ids = payload.get("lead_ids", [])
        result = campaign_service.add_leads_to_campaign(campaign_id, lead_ids)
        return {"message": f"{len(result)} leads added to campaign"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/{campaign_id}/stats")
def campaign_stats(campaign_id: str):
    try:
        stats = campaign_service.get_campaign_stats(campaign_id)
        return stats
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/{campaign_id}/launch")
async def launch_campaign(campaign_id: str):
    """Launch campaign — calls all pending leads one by one"""
    try:
        from app.services.twilio_service import initiate_call
        from app.services.supabase_service import update_lead

        leads = campaign_service.get_campaign_leads(campaign_id)
        campaign = campaign_service.get_campaign_by_id(campaign_id)
        campaign_service.update_campaign_status(campaign_id, "running")

        results = []
        for cl in leads:
            lead = cl.get("leads", {})
            if not lead:
                continue
            try:
                call_sid = initiate_call(lead["phone"], lead["id"])
                campaign_service.update_campaign_lead(
                    campaign_id, lead["id"], {"status": "called"}
                )
                results.append({
                    "lead": lead["name"],
                    "call_sid": call_sid,
                    "status": "initiated"
                })
            except Exception as e:
                results.append({
                    "lead": lead.get("name", "unknown"),
                    "status": "failed",
                    "error": str(e)
                })

        return {
            "message": f"Campaign launched — {len(results)} calls initiated",
            "results": results
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))