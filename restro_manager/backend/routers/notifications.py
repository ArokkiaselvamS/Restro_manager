"""
Server-Sent Events endpoint for real-time order updates.
Frontend can subscribe to /notifications/stream to receive live events.
"""
import asyncio
import json
from fastapi import APIRouter, Depends, Request
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from database import get_db
import models
from auth import get_current_user

router = APIRouter(prefix="/notifications", tags=["Notifications"])

# In-memory event queues per user (demo — use Redis in production)
_queues: dict[int, asyncio.Queue] = {}


async def _event_generator(user_id: int, request: Request):
    q = asyncio.Queue()
    _queues[user_id] = q
    try:
        while True:
            if await request.is_disconnected():
                break
            try:
                msg = await asyncio.wait_for(q.get(), timeout=15)
                yield f"data: {json.dumps(msg)}\n\n"
            except asyncio.TimeoutError:
                yield ": heartbeat\n\n"   # keep-alive ping
    finally:
        _queues.pop(user_id, None)


@router.get("/stream")
async def stream(request: Request, current_user: models.User = Depends(get_current_user)):
    return StreamingResponse(
        _event_generator(current_user.id, request),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )


def push_event(user_id: int, event: dict):
    """Called from order/bill endpoints to push notifications."""
    q = _queues.get(user_id)
    if q:
        try:
            q.put_nowait(event)
        except asyncio.QueueFull:
            pass
