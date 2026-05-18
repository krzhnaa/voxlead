from pydantic import BaseModel
from typing import Optional
from datetime import datetime

class CallLogCreate(BaseModel):
    lead_id: str
    call_sid: Optional[str] = None
    duration: Optional[int] = None
    transcript: Optional[str] = None
    outcome: Optional[str] = None

class CallLogResponse(BaseModel):
    id: str
    lead_id: str
    call_sid: Optional[str] = None
    duration: Optional[int] = None
    transcript: Optional[str] = None
    outcome: Optional[str] = None
    created_at: Optional[datetime] = None