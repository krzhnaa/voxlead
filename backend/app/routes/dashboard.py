from fastapi import APIRouter, HTTPException
from app.services import supabase_service

router = APIRouter()

@router.get("/stats")
def get_stats():
    try:
        stats = supabase_service.get_dashboard_stats()
        return stats
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/calls")
def get_all_calls():
    try:
        calls = supabase_service.get_all_call_logs()
        return {"calls": calls, "total": len(calls)}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))