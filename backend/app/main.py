from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.routes import calls, leads, dashboard, campaigns  # ← add campaigns
import uvicorn
from app.config import PORT

app = FastAPI(
    title="VoxLead AI Sales Bot",
    description="AI-powered voice sales bot with real-time calling",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(calls.router, prefix="/calls", tags=["Calls"])
app.include_router(leads.router, prefix="/leads", tags=["Leads"])
app.include_router(dashboard.router, prefix="/dashboard", tags=["Dashboard"])
app.include_router(campaigns.router, prefix="/campaigns", tags=["Campaigns"])  # ← add this

@app.get("/")
def root():
    return {"status": "VoxLead is running", "version": "1.0.0"}

@app.get("/health")
def health():
    return {"status": "healthy"}

if __name__ == "__main__":
    uvicorn.run("app.main:app", host="0.0.0.0", port=PORT, reload=True)