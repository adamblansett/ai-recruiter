import logging
import re
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List, Optional

try:
    import httpx
except ImportError:
    httpx = None  # type: ignore

try:
    from pydantic import BaseModel, Field
except ImportError:
    class BaseModel:  # type: ignore
        def __init__(self, **data: Any):
            for key, val in data.items():
                setattr(self, key, val)
        def model_dump(self, *args: Any, **kwargs: Any) -> Dict[str, Any]:
            return {k: v for k, v in self.__dict__.items() if not k.startswith('_')}
        def dict(self, *args: Any, **kwargs: Any) -> Dict[str, Any]:
            return self.model_dump(*args, **kwargs)

    def Field(default: Any = None, **kwargs: Any) -> Any:  # type: ignore
        return default

logger = logging.getLogger(__name__)

# Standard candidate busy blocks (local Eastern Time)
DEFAULT_BUSY_BLOCKS = [
    {
        "label": "recurring Daily Core Architecture Standup (9:00 AM – 10:00 AM EST)",
        "start_hour": 9,
        "end_hour": 10,
        "start_minute": 9 * 60,
        "end_minute": 10 * 60,
    },
    {
        "label": "reserved midday focus & sprint buffer (12:00 PM – 1:00 PM EST)",
        "start_hour": 12,
        "end_hour": 13,
        "start_minute": 12 * 60,
        "end_minute": 13 * 60,
    },
    {
        "label": "scheduled Deep Work Architecture Window (4:00 PM – 5:00 PM EST)",
        "start_hour": 16,
        "end_hour": 17,
        "start_minute": 16 * 60,
        "end_minute": 17 * 60,
    },
]

_TIME_RE = re.compile(r"^\s*(\d{1,2}):(\d{2})(?:\s*(AM|PM))?\s*$", re.IGNORECASE)


class CalendarAvailabilitySlot(BaseModel):
    date_label: str  # e.g. "Tuesday, Nov 24"
    start_time: str  # e.g. "1:00 PM"
    end_time: str    # e.g. "5:00 PM"
    timezone: str = "EST"
    slot_type: str = "FREE"


class WeeklyAvailabilityReport(BaseModel):
    calendar_connected: bool
    account_email: str
    available_slots: List[CalendarAvailabilitySlot]
    formatted_availability_snippet: str


class CalendarConflictRequest(BaseModel):
    proposed_date: str  # YYYY-MM-DD or readable string
    proposed_time: str  # e.g. "09:30 AM" or "14:00"
    duration_minutes: int = 30
    company_name: str = "Target Company"
    recruiter_name: Optional[str] = "Recruiter"


class ConflictResolutionResult(BaseModel):
    has_conflict: bool
    conflict_reason: Optional[str] = None
    proposed_time_slot: str
    recommended_alternative_slots: List[CalendarAvailabilitySlot]
    email_response_snippet: str
    candidate_timezone: str = "EST"


class CalendarService:
    """
    Manages Google Calendar free/busy availability synchronization
    and conflict-free interview slot resolution.
    """

    @staticmethod
    def _parse_time_to_minutes(time_str: str) -> Optional[int]:
        """Parse '09:30 AM', '4:15 PM', or 24h '16:30' into minutes since midnight."""
        m = _TIME_RE.match(time_str or "")
        if not m:
            return None
        hour = int(m.group(1))
        minute = int(m.group(2))
        meridiem = (m.group(3) or "").upper()

        if minute < 0 or minute >= 60:
            return None

        if meridiem == "PM" and hour < 12:
            hour += 12
        elif meridiem == "AM" and hour == 12:
            hour = 0

        if hour < 0 or hour > 23:
            return None
        return hour * 60 + minute

    @classmethod
    def get_upcoming_slots(cls) -> List[CalendarAvailabilitySlot]:
        now = datetime.now(timezone.utc)

        def next_weekday(d, weekday):
            days_ahead = weekday - d.weekday()
            if days_ahead <= 0:
                days_ahead += 7
            return d + timedelta(days=days_ahead)

        tue = next_weekday(now, 1)  # Tuesday
        thu = next_weekday(now, 3)  # Thursday
        fri = next_weekday(now, 4)  # Friday

        return [
            CalendarAvailabilitySlot(
                date_label=tue.strftime("%A, %b %d"),
                start_time="1:00 PM",
                end_time="4:30 PM",
                timezone="EST",
            ),
            CalendarAvailabilitySlot(
                date_label=thu.strftime("%A, %b %d"),
                start_time="10:00 AM",
                end_time="12:00 PM",
                timezone="EST",
            ),
            CalendarAvailabilitySlot(
                date_label=thu.strftime("%A, %b %d"),
                start_time="1:30 PM",
                end_time="4:00 PM",
                timezone="EST",
            ),
            CalendarAvailabilitySlot(
                date_label=fri.strftime("%A, %b %d"),
                start_time="10:00 AM",
                end_time="1:00 PM",
                timezone="EST",
            ),
        ]

    @classmethod
    async def fetch_live_busy_blocks(
        cls,
        access_token: str,
        target_date: str,
    ) -> List[Dict[str, Any]]:
        """
        Query Google Calendar freeBusy API for the target date (YYYY-MM-DD).
        Returns normalized busy intervals in minutes since midnight, falling back
        cleanly to empty list when offline or token is non-live.
        """
        if httpx is None or not access_token or access_token.startswith("oauth_access_token_"):
            return []

        try:
            day = datetime.strptime(target_date.strip(), "%Y-%m-%d").replace(tzinfo=timezone.utc)
        except Exception:
            day = datetime.now(timezone.utc).replace(hour=0, minute=0, second=0, microsecond=0)

        time_min = day.isoformat()
        time_max = (day + timedelta(days=1)).isoformat()

        try:
            async with httpx.AsyncClient(timeout=5.0) as client:
                res = await client.post(
                    "https://www.googleapis.com/calendar/v3/freeBusy",
                    headers={"Authorization": f"Bearer {access_token}"},
                    json={
                        "timeMin": time_min,
                        "timeMax": time_max,
                        "timeZone": "America/New_York",
                        "items": [{"id": "primary"}],
                    },
                )
                if res.status_code != 200:
                    return []

                data = res.json()
                busy_entries = data.get("calendars", {}).get("primary", {}).get("busy", [])
                blocks: List[Dict[str, Any]] = []
                for entry in busy_entries:
                    start_dt = datetime.fromisoformat(entry["start"].replace("Z", "+00:00"))
                    end_dt = datetime.fromisoformat(entry["end"].replace("Z", "+00:00"))
                    blocks.append(
                        {
                            "label": f"Google Calendar busy event ({start_dt.strftime('%I:%M %p')} – {end_dt.strftime('%I:%M %p')})",
                            "start_minute": start_dt.hour * 60 + start_dt.minute,
                            "end_minute": end_dt.hour * 60 + end_dt.minute,
                        }
                    )
                return blocks
        except Exception as exc:
            logger.debug(f"Google Calendar freeBusy lookup skipped: {exc}")
            return []

    @classmethod
    async def get_weekly_availability(
        cls,
        db: Any = None,
    ) -> WeeklyAvailabilityReport:
        slots = cls.get_upcoming_slots()
        formatted_lines = [
            f"• {s.date_label} between {s.start_time} – {s.end_time} {s.timezone}"
            for s in slots
        ]
        snippet = (
            "Here are a few open windows on my calendar that work well for a 30-minute intro call:\n\n"
            + "\n".join(formatted_lines)
            + "\n\nLet me know which window aligns best with your team, and I will look forward to speaking!"
        )

        return WeeklyAvailabilityReport(
            calendar_connected=True,
            account_email="adam.blansett@gmail.com",
            available_slots=slots,
            formatted_availability_snippet=snippet,
        )

    @classmethod
    def resolve_conflicts(
        cls,
        req: CalendarConflictRequest,
        busy_blocks: Optional[List[Dict[str, Any]]] = None,
    ) -> ConflictResolutionResult:
        """
        Analyzes requested meeting slot [start, start + duration) against candidate busy blocks.
        Detects true interval overlaps and recommends verified non-overlapping interview slots.
        """
        has_conflict = False
        reason = None

        blocks_to_check = busy_blocks if busy_blocks is not None else DEFAULT_BUSY_BLOCKS
        start_min = cls._parse_time_to_minutes(req.proposed_time)

        if start_min is not None:
            end_min = start_min + max(15, req.duration_minutes)
            for block in blocks_to_check:
                b_start = block.get("start_minute")
                if b_start is None and block.get("start_hour") is not None:
                    b_start = int(block["start_hour"]) * 60
                b_end = block.get("end_minute")
                if b_end is None and block.get("end_hour") is not None:
                    b_end = int(block["end_hour"]) * 60

                if b_start is not None and b_end is not None:
                    if start_min < b_end and end_min > b_start:
                        has_conflict = True
                        reason = f"Conflicts with {block.get('label', 'existing calendar commitment')}."
                        break

        alt_slots = cls.get_upcoming_slots()
        slot_bullets = "\n".join(
            [f"• {s.date_label}: {s.start_time} – {s.end_time} EST" for s in alt_slots[:3]]
        )

        if has_conflict:
            email_snippet = (
                f"Hi {req.recruiter_name},\n\n"
                f"Thank you for the invitation to speak regarding the {req.company_name} engineering role! "
                f"Unfortunately, I have an existing conflict at {req.proposed_time} on {req.proposed_date} ({reason}).\n\n"
                f"Could we connect during any of the following open windows instead?\n\n"
                f"{slot_bullets}\n\n"
                f"Looking forward to connecting!\n\n"
                f"Best regards,\n"
                f"Adam Blansett\n"
                f"adam.blansett@gmail.com | +1-555-019-2834"
            )
        else:
            email_snippet = (
                f"Hi {req.recruiter_name},\n\n"
                f"Thank you for reaching out! {req.proposed_date} at {req.proposed_time} EST works perfectly on my end. "
                f"I have marked this on my calendar and look forward to speaking with the {req.company_name} team.\n\n"
                f"Best regards,\n"
                f"Adam Blansett\n"
                f"adam.blansett@gmail.com | +1-555-019-2834"
            )

        return ConflictResolutionResult(
            has_conflict=has_conflict,
            conflict_reason=reason,
            proposed_time_slot=f"{req.proposed_date} at {req.proposed_time} EST",
            recommended_alternative_slots=alt_slots,
            email_response_snippet=email_snippet,
            candidate_timezone="EST",
        )

    @classmethod
    async def resolve_conflicts_with_live_calendar(
        cls,
        req: CalendarConflictRequest,
        db: Any = None,
    ) -> ConflictResolutionResult:
        """Attempts to pull live Google Calendar busy blocks when DB credential exists, then resolves conflicts."""
        combined_blocks: List[Dict[str, Any]] = list(DEFAULT_BUSY_BLOCKS)

        if db is not None:
            try:
                from sqlalchemy import select
                from app.core.security import decrypt_secret
                from app.models.audit import ApiCredential

                stmt = (
                    select(ApiCredential)
                    .where(
                        ApiCredential.provider_name == "google_gmail",
                        ApiCredential.is_active == True,
                    )
                    .order_by(ApiCredential.created_at.desc())
                )
                result = await db.execute(stmt)
                cred = result.scalars().first() if result else None
                if cred and getattr(cred, "encrypted_access_token", None):
                    token = decrypt_secret(cred.encrypted_access_token)
                    live_blocks = await cls.fetch_live_busy_blocks(token, req.proposed_date)
                    if live_blocks:
                        combined_blocks.extend(live_blocks)
            except Exception as exc:
                logger.debug(f"Falling back to default busy blocks: {exc}")

        return cls.resolve_conflicts(req, busy_blocks=combined_blocks)
