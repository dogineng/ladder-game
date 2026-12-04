"""Core ladder generation and path-tracing engine for the Ghost Leg (사다리타기) game."""

from __future__ import annotations

import random
from typing import Any

MIN_PARTICIPANTS = 2
MAX_PARTICIPANTS = 12


def sanitize_labels(
    items: list[str] | None,
    count: int,
    prefix: str,
) -> list[str]:
    """Normalize participant or result labels to match the requested count."""
    cleaned: list[str] = []
    source = items or []
    for idx in range(count):
        raw = source[idx] if idx < len(source) else ""
        text = str(raw).strip()
        cleaned.append(text if text else f"{prefix} {idx + 1}")
    return cleaned


def generate_rungs(
    num_participants: int,
    rows: int | None = None,
    seed: int | None = None,
) -> tuple[int, list[list[int]]]:
    """Generate valid non-adjacent horizontal rungs across all ladder rows.

    A rung value `c` on a row represents a horizontal bridge between vertical
    line `c` and `c + 1`. Adjacent rungs (`c` and `c + 1`) on the same row are
    forbidden so paths never collide.
    """
    if not (MIN_PARTICIPANTS <= num_participants <= MAX_PARTICIPANTS):
        raise ValueError(
            f"참여자 수는 {MIN_PARTICIPANTS}명에서 {MAX_PARTICIPANTS}명 사이여야 합니다."
        )

    rng = random.Random(seed)
    total_rows = rows if rows is not None else max(10, min(16, num_participants * 2 + 2))
    if total_rows < 2:
        raise ValueError("사다리 행(row) 수는 최소 2 이상이어야 합니다.")

    rungs: list[list[int]] = []
    for _ in range(total_rows):
        row_rungs: list[int] = []
        col = 0
        while col < num_participants - 1:
            if rng.random() < 0.45:
                row_rungs.append(col)
                col += 2  # Skip adjacent gap to prevent touching rungs
            else:
                col += 1
        rungs.append(row_rungs)

    # Ensure every adjacent pair of poles has at least one bridge somewhere
    for gap in range(num_participants - 1):
        if any(gap in row for row in rungs):
            continue
        candidate_rows = [
            r_idx
            for r_idx, row in enumerate(rungs)
            if (gap - 1) not in row and (gap + 1) not in row
        ]
        if candidate_rows:
            chosen_row = rng.choice(candidate_rows)
            rungs[chosen_row].append(gap)
            rungs[chosen_row].sort()

    return total_rows, rungs


def trace_path(start_col: int, rungs: list[list[int]], rows: int) -> dict[str, Any]:
    """Trace the exact normalized (x, y) path from a starting column to the bottom."""
    col = start_col
    waypoints: list[dict[str, float | int]] = [{"x": col, "y": 0.0}]

    for r_idx in range(rows):
        y_pos = round((r_idx + 1) / (rows + 1), 6)
        waypoints.append({"x": col, "y": y_pos})

        row_rungs = rungs[r_idx]
        if col in row_rungs:
            col += 1
            waypoints.append({"x": col, "y": y_pos})
        elif (col - 1) in row_rungs:
            col -= 1
            waypoints.append({"x": col, "y": y_pos})

    waypoints.append({"x": col, "y": 1.0})
    return {
        "start_col": start_col,
        "end_col": col,
        "path": waypoints,
    }


def create_ladder_game(
    participants: list[str] | None,
    results: list[str] | None,
    count: int | None = None,
    seed: int | None = None,
) -> dict[str, Any]:
    """Build a complete ladder game payload with rungs and pre-computed traces."""
    num_participants = count if count is not None else len(participants or [])
    if not (MIN_PARTICIPANTS <= num_participants <= MAX_PARTICIPANTS):
        raise ValueError(
            f"참여자 인원수는 {MIN_PARTICIPANTS}~{MAX_PARTICIPANTS}명 범위로 입력해주세요."
        )

    clean_participants = sanitize_labels(participants, num_participants, "참여자")
    clean_results = sanitize_labels(results, num_participants, "결과")
    rows, rungs = generate_rungs(num_participants=num_participants, seed=seed)

    traces: list[dict[str, Any]] = []
    for idx in range(num_participants):
        traced = trace_path(idx, rungs, rows)
        end_idx = traced["end_col"]
        traced["participant"] = clean_participants[idx]
        traced["result"] = clean_results[end_idx]
        traces.append(traced)

    return {
        "count": num_participants,
        "participants": clean_participants,
        "results": clean_results,
        "rows": rows,
        "rungs": rungs,
        "traces": traces,
    }
