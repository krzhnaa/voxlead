from fastapi import APIRouter, HTTPException
from app.models.lead import LeadCreate, LeadUpdate, LeadResponse
from app.services import supabase_service

router = APIRouter()

@router.get("/")
def get_all_leads():
    try:
        leads = supabase_service.get_all_leads()
        return {"leads": leads, "total": len(leads)}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/{lead_id}")
def get_lead(lead_id: str):
    try:
        lead = supabase_service.get_lead_by_id(lead_id)
        if not lead:
            raise HTTPException(status_code=404, detail="Lead not found")
        return lead
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/")
def create_lead(lead: LeadCreate):
    try:
        data = lead.model_dump(exclude_none=True)
        new_lead = supabase_service.create_lead(data)
        return {"message": "Lead created", "lead": new_lead}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.put("/{lead_id}")
def update_lead(lead_id: str, lead: LeadUpdate):
    try:
        data = lead.model_dump(exclude_none=True)
        updated = supabase_service.update_lead(lead_id, data)
        return {"message": "Lead updated", "lead": updated}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.delete("/{lead_id}")
def delete_lead(lead_id: str):
    try:
        supabase_service.delete_lead(lead_id)
        return {"message": "Lead deleted"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/status/{status}")
def get_leads_by_status(status: str):
    try:
        leads = supabase_service.get_leads_by_status(status)
        return {"leads": leads, "total": len(leads)}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))