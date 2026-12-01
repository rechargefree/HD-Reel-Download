from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import yt_dlp

app = FastAPI()
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

class ReelReq(BaseModel):
    url: str

@app.get("/")
def health():
    return {"status": "ok"}

@app.post("/extract")
def extract(req: ReelReq):
    ydl_opts = {
        "format": "best[ext=mp4]/best",
        "quiet": True,
        "no_warnings": True,
    }
    try:
        with yt_dlp.YoutubeDL(ydl_opts) as ydl:
            info = ydl.extract_info(req.url.strip(), download=False)
            video_url = info.get("url")
            if not video_url and info.get("formats"):
                mp4s = [f for f in info["formats"] if f.get("ext") == "mp4" and f.get("url")]
                if mp4s:
                    video_url = mp4s[-1]["url"]
            if not video_url:
                raise HTTPException(status_code=422, detail="No video URL found")
            return {"videoUrl": video_url, "title": info.get("id", "reel")}
    except Exception as e:
        raise HTTPException(status_code=422, detail=str(e))
