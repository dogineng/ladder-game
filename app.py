"""Flask web server for the interactive Ladder Game (사다리타기 게임)."""

from __future__ import annotations

import os
import threading
import webbrowser
from flask import Flask, jsonify, render_template, request

from ladder_logic import (
    MAX_PARTICIPANTS,
    MIN_PARTICIPANTS,
    create_ladder_game,
)

app = Flask(__name__)


@app.route("/")
def index() -> str:
    """Render the main ladder game interface."""
    return render_template(
        "index.html",
        min_participants=MIN_PARTICIPANTS,
        max_participants=MAX_PARTICIPANTS,
    )


@app.route("/api/generate", methods=["POST"])
def api_generate():
    """Generate a new randomized ladder and return paths and matched outcomes."""
    payload = request.get_json(silent=True) or {}
    raw_count = payload.get("count")
    participants = payload.get("participants", [])
    results = payload.get("results", [])

    try:
        count = int(raw_count) if raw_count is not None else len(participants)
    except (TypeError, ValueError):
        return jsonify({"error": "참여자 인원수는 숫자로 입력해주세요."}), 400

    if not isinstance(participants, list) or not isinstance(results, list):
        return jsonify({"error": "참여자 및 결과 목록 형식이 올바르지 않습니다."}), 400

    try:
        game_data = create_ladder_game(
            participants=participants,
            results=results,
            count=count,
        )
    except ValueError as exc:
        return jsonify({"error": str(exc)}), 400

    return jsonify(game_data)


@app.route("/health")
def health():
    """Simple healthcheck endpoint."""
    return jsonify({"status": "ok"})


def _open_browser_once(url: str) -> None:
    """Open the default browser automatically when running directly."""
    threading.Timer(1.0, lambda: webbrowser.open(url)).start()


if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5000))
    url = f"http://127.0.0.1:{port}"
    print(f"\n🎲 사다리타기 게임 서버가 시작되었습니다: {url}\n")
    if os.environ.get("LADDER_NO_BROWSER") != "1":
        _open_browser_once(url)
    app.run(host="127.0.0.1", port=port, debug=True, use_reloader=False)
