"""RF disturbance episode extraction (pure logic, no radio/camera/network).

Folds a timestamped active/inactive sample stream into contiguous
disturbance episodes, so the UI can log one row per through-wall event
instead of flickering per poll.
"""

from __future__ import annotations

from typing import Any, Dict, List, Optional, Tuple


def extract_episodes(
    samples: Any,
    min_samples: int = 1,
) -> List[Dict[str, Any]]:
    """Group ``(timestamp, active[, label])`` samples into episodes.

    A new episode starts on a False->True transition and closes on the
    next True->False transition (or at stream end, marked ``open``).
    Runs shorter than ``min_samples`` active samples are dropped as noise.
    Malformed entries are skipped, never raised.
    """
    try:
        min_len = max(1, int(min_samples))
    except (TypeError, ValueError):
        min_len = 1
    episodes: List[Dict[str, Any]] = []
    current: Optional[Dict[str, Any]] = None
    if not isinstance(samples, (list, tuple)):
        return []
    for entry in samples:
        if not isinstance(entry, (list, tuple)) or len(entry) < 2:
            continue
        ts, active = entry[0], entry[1]
        label = entry[2] if len(entry) > 2 else ""
        try:
            t = float(ts)
        except (TypeError, ValueError):
            continue
        on = bool(active)
        if on and current is None:
            current = {"start": t, "end": t, "count": 1,
                       "peak": str(label or ""), "open": True}
        elif on and current is not None:
            current["end"] = t
            current["count"] += 1
            if label and len(str(label)) > len(current["peak"]):
                current["peak"] = str(label)
        elif not on and current is not None:
            current["open"] = False
            if current["count"] >= min_len:
                current["duration_s"] = round(current["end"] - current["start"], 1)
                episodes.append(current)
            current = None
    if current is not None and current["count"] >= min_len:
        current["duration_s"] = round(current["end"] - current["start"], 1)
        episodes.append(current)
    return episodes
