from __future__ import annotations

import base64
import html
import io
import json
import re
import sqlite3
import tempfile
import wave
from collections import deque
from datetime import date, datetime, timedelta
from pathlib import Path
from typing import Any

import numpy as np
import pandas as pd
import seaborn as sns
import speech_recognition as sr
import streamlit as st
import streamlit.components.v1 as components
from matplotlib import pyplot as plt
from sklearn.ensemble import RandomForestRegressor
from sklearn.linear_model import LinearRegression

APP_ROOT = Path(__file__).resolve().parent
DB_PATH = APP_ROOT / "qndt_local.db"
LOGO_PATH = APP_ROOT / "assets" / "Logo.png"
PAGE_ICON = str(LOGO_PATH) if LOGO_PATH.exists() else None

st.set_page_config(
    page_title="QNDT Prototype",
    page_icon=PAGE_ICON,
    layout="centered",
    initial_sidebar_state="collapsed",
)

LIGHT_THEME = {
    "bg": "#F8F4ED",
    "panel": "#FFFDF8",
    "panel_alt": "#EEF8F4",
    "text": "#263238",
    "muted": "#52626D",
    "accent": "#4ECDC4",
    "accent_soft": "#A8E6CF",
    "border": "#99CFC7",
    "ring": "#0E8279",
    "shadow": "rgba(38, 50, 56, 0.10)",
    "glow": "rgba(78, 205, 196, 0.18)",
}

DARK_THEME = {
    "bg": "#1C2A3A",
    "panel": "#223446",
    "panel_alt": "#182532",
    "text": "#E0F2F1",
    "muted": "#B7D5D3",
    "accent": "#4ECDC4",
    "accent_soft": "#7FDCD4",
    "border": "#4ECDC4",
    "ring": "#B8FFF9",
    "shadow": "rgba(0, 0, 0, 0.30)",
    "glow": "rgba(78, 205, 196, 0.26)",
}

DEFAULT_SETTINGS = {
    "theme_choice": "Auto",
    "high_contrast": False,
    "auto_read_protocols": True,
    "auto_listen_on_load": False,
    "desktop_tts": False,
}

NAV_ITEMS = ["Dashboard", "Today's Session", "My Digital Twin", "History", "Settings"]

MOVEMENT_LIBRARY = {
    "Finger grasp": {
        "scene": "your fingers curl around a soft towel, starting with the thumb and index finger",
        "cue": "warm pressure gathering in the palm and fingertips",
        "goal": "closing the hand with calm, even control",
        "frequency": 392,
    },
    "Wrist extension": {
        "scene": "the back of your hand floats upward as the forearm steadies",
        "cue": "a light pull through the top of the wrist and forearm",
        "goal": "lifting the wrist with clear alignment",
        "frequency": 432,
    },
    "Elbow flexion": {
        "scene": "your forearm glides toward the shoulder with smooth effort",
        "cue": "firm support through the biceps and inner elbow",
        "goal": "bringing the arm inward with steady confidence",
        "frequency": 448,
    },
    "Shoulder flexion": {
        "scene": "your arm rises forward as if floating through warm water",
        "cue": "space opening across the shoulder and upper chest",
        "goal": "reaching forward without strain",
        "frequency": 468,
    },
    "Trunk activation": {
        "scene": "your torso grows taller and more centered over the spine",
        "cue": "gentle firmness around the abdomen and lower back",
        "goal": "holding upright balance with calm control",
        "frequency": 384,
    },
    "Hip flexion": {
        "scene": "the thigh begins to lift as the pelvis stays grounded and steady",
        "cue": "warm engagement in the front of the hip and lower abdomen",
        "goal": "initiating a clear upward step motion",
        "frequency": 360,
    },
    "Knee extension": {
        "scene": "the knee lengthens forward and the lower leg straightens into space",
        "cue": "steady pressure along the front of the thigh",
        "goal": "extending the knee with smooth control",
        "frequency": 352,
    },
    "Ankle dorsiflexion": {
        "scene": "your toes draw upward and the ankle clears the floor with ease",
        "cue": "a crisp lift at the front of the ankle and shin",
        "goal": "lifting the foot cleanly toward neutral",
        "frequency": 336,
    },
}

MOVEMENT_DESCRIPTIONS = {
    "Finger grasp": "Practice closing the hand around an object, useful for grip imagery and palm activation.",
    "Wrist extension": "Practice lifting the wrist upward with the forearm steady, useful for reach and hand positioning.",
    "Elbow flexion": "Practice bringing the forearm toward the shoulder, useful for self-care and assisted reaching.",
    "Shoulder flexion": "Practice raising the arm forward, useful for reaching toward objects in front of you.",
    "Trunk activation": "Practice upright torso engagement, useful for seated stability, posture, and trunk control.",
    "Hip flexion": "Practice lifting the thigh upward, useful for stepping and transfer-related motor imagery.",
    "Knee extension": "Practice straightening the leg forward, useful for standing preparation and lower-limb control.",
    "Ankle dorsiflexion": "Practice lifting the foot toward neutral, useful for foot clearance and walking imagery.",
}

PAGE_DESCRIPTIONS = {
    "Dashboard": "See your overall progress, streak, and quick explanation of how QNDT works.",
    "Today's Session": "Choose a movement, generate a guided imagery session, and save today's log.",
    "My Digital Twin": "Review your retention trend, current neural-state vector, and risk estimates.",
    "History": "Review previous sessions and export a CSV for a clinician or caregiver.",
    "Settings": "Adjust accessibility, listening, and read-aloud preferences.",
}

SENSORY_TERMS = {
    "warm",
    "tingle",
    "pressure",
    "texture",
    "weight",
    "lift",
    "stretch",
    "smooth",
    "steady",
    "glide",
    "calm",
    "firm",
    "soft",
    "buzz",
    "vibration",
}

SCIENCE_REFERENCES = [
    {
        "citation": "Cramer SC et al. (2007). Effects of motor imagery training after chronic, complete spinal cord injury.",
        "summary": "Motor imagery training improved motor performance and altered brain function even in chronic complete SCI.",
        "link": "https://escholarship.org/uc/item/4hx227x3",
    },
    {
        "citation": "Mateo S et al. (2015). Motor imagery reinforces brain compensation of reach-to-grasp movement after cervical spinal cord injury.",
        "summary": "Task-specific imagery strengthened compensatory reach-to-grasp networks in tetraplegia.",
        "link": "https://pmc.ncbi.nlm.nih.gov/articles/PMC4566051/",
    },
    {
        "citation": "Chen X et al. (2016). Functional Preservation and Reorganization of Brain during Motor Imagery in Incomplete Spinal Cord Injury.",
        "summary": "Motor-imagery networks remain preserved and plastic in incomplete SCI, supporting longer-term rehabilitation.",
        "link": "https://www.frontiersin.org/journals/human-neuroscience/articles/10.3389/fnhum.2016.00046/full",
    },
    {
        "citation": "Thomschewski A et al. (2017). Imagine There Is No Plegia. Mental Motor Imagery in Patients with Spinal Cord Injury.",
        "summary": "Mental motor imagery remains a viable recovery-support tool across the longer SCI journey.",
        "link": "https://www.frontiersin.org/journals/neuroscience/articles/10.3389/fnins.2017.00689/full",
    },
    {
        "citation": "Pizzolato C et al. (2021). Non-invasive approaches to functional recovery after spinal cord injury.",
        "summary": "Personalized digital twins can anchor adaptive, predictive neurorehabilitation planning.",
        "link": "https://www.sciencedirect.com/science/article/abs/pii/S0014488621000170",
    },
    {
        "citation": "Almufareh MF et al. (2023). Leveraging Motor Imagery Rehabilitation for Individuals with Disabilities.",
        "summary": "Motor imagery can improve motor and cognitive rehabilitation outcomes across disability populations.",
        "link": "https://pmc.ncbi.nlm.nih.gov/articles/PMC10572951/",
    },
]


def clamp(value: float, lower: float, upper: float) -> float:
    return max(lower, min(upper, value))


def sanitize(text: Any) -> str:
    return html.escape(str(text))


def logo_data_uri() -> str:
    if not LOGO_PATH.exists():
        return ""
    encoded = base64.b64encode(LOGO_PATH.read_bytes()).decode("ascii")
    return f"data:image/png;base64,{encoded}"


def movement_option_label(name: str) -> str:
    return f"{name} - {MOVEMENT_DESCRIPTIONS.get(name, '')}"


def movement_tooltip_text() -> str:
    lines = ["Choose the movement you want to rehearse today.", ""]
    for name, description in MOVEMENT_DESCRIPTIONS.items():
        lines.append(f"- {name}: {description}")
    return "\n".join(lines)


def get_connection() -> sqlite3.Connection:
    connection = sqlite3.connect(DB_PATH)
    connection.row_factory = sqlite3.Row
    return connection


def init_db() -> None:
    with get_connection() as connection:
        connection.executescript(
            """
            CREATE TABLE IF NOT EXISTS sessions (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                session_date TEXT NOT NULL,
                logged_at TEXT NOT NULL,
                target_movement TEXT NOT NULL,
                intent_text TEXT NOT NULL,
                sensation INTEGER NOT NULL,
                duration_minutes INTEGER NOT NULL,
                fatigue INTEGER NOT NULL,
                spasticity INTEGER NOT NULL,
                confidence INTEGER NOT NULL,
                mood INTEGER NOT NULL,
                notes TEXT DEFAULT ''
            );

            CREATE TABLE IF NOT EXISTS twin_states (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                session_id INTEGER NOT NULL,
                state_date TEXT NOT NULL,
                vector_json TEXT NOT NULL,
                imagery_strength REAL NOT NULL,
                retention_score REAL NOT NULL,
                atrophy_risk REAL NOT NULL,
                spasticity_risk REAL NOT NULL,
                projection_14d REAL NOT NULL,
                projection_delta_pct REAL NOT NULL,
                alert_level TEXT NOT NULL,
                trajectory_summary TEXT NOT NULL,
                coach_message TEXT NOT NULL,
                FOREIGN KEY (session_id) REFERENCES sessions(id)
            );

            CREATE TABLE IF NOT EXISTS settings (
                key TEXT PRIMARY KEY,
                value TEXT NOT NULL
            );
            """
        )


def load_settings() -> dict[str, Any]:
    settings = DEFAULT_SETTINGS.copy()
    with get_connection() as connection:
        rows = connection.execute("SELECT key, value FROM settings").fetchall()
    for row in rows:
        try:
            settings[row["key"]] = json.loads(row["value"])
        except json.JSONDecodeError:
            settings[row["key"]] = row["value"]
    return settings


def save_settings_bundle(settings: dict[str, Any]) -> None:
    pairs = [(key, json.dumps(value)) for key, value in settings.items()]
    with get_connection() as connection:
        connection.executemany(
            """
            INSERT INTO settings (key, value)
            VALUES (?, ?)
            ON CONFLICT(key) DO UPDATE SET value = excluded.value
            """,
            pairs,
        )


def initialize_session_state(loaded_settings: dict[str, Any]) -> None:
    defaults = {
        "nav": "Dashboard",
        "theme_choice": loaded_settings.get("theme_choice", "Auto"),
        "high_contrast": loaded_settings.get("high_contrast", False),
        "auto_read_protocols": loaded_settings.get("auto_read_protocols", True),
        "auto_listen_on_load": loaded_settings.get("auto_listen_on_load", False),
        "desktop_tts": loaded_settings.get("desktop_tts", False),
        "target_movement": "Wrist extension",
        "session_minutes": 10,
        "intent_text": "I want to rehearse a calm, precise movement with clear sensory detail.",
        "sensation": 5,
        "fatigue": 3,
        "spasticity": 2,
        "confidence": 6,
        "mood": 6,
        "notes": "",
        "voice_text": "",
        "last_audio_signature": "",
        "last_voice_transcript": "",
        "last_voice_notice": "",
        "pending_save_session": False,
        "auto_listen_done": False,
        "autoplay_protocol": False,
        "save_success": "",
        "active_protocol_text": "",
        "active_protocol_title": "",
        "last_autoplay_hash": "",
    }
    for key, value in defaults.items():
        st.session_state.setdefault(key, value)


def fetch_sessions_df() -> pd.DataFrame:
    with get_connection() as connection:
        query = "SELECT * FROM sessions ORDER BY session_date ASC, logged_at ASC"
        dataframe = pd.read_sql_query(query, connection)
    if dataframe.empty:
        return pd.DataFrame(
            columns=[
                "id",
                "session_date",
                "logged_at",
                "target_movement",
                "intent_text",
                "sensation",
                "duration_minutes",
                "fatigue",
                "spasticity",
                "confidence",
                "mood",
                "notes",
            ]
        )
    numeric_columns = ["sensation", "duration_minutes", "fatigue", "spasticity", "confidence", "mood"]
    dataframe[numeric_columns] = dataframe[numeric_columns].apply(pd.to_numeric, errors="coerce").fillna(0)
    return dataframe


def fetch_snapshots_df() -> pd.DataFrame:
    with get_connection() as connection:
        query = "SELECT * FROM twin_states ORDER BY state_date ASC, id ASC"
        dataframe = pd.read_sql_query(query, connection)
    if dataframe.empty:
        return pd.DataFrame(
            columns=[
                "id",
                "session_id",
                "state_date",
                "vector_json",
                "imagery_strength",
                "retention_score",
                "atrophy_risk",
                "spasticity_risk",
                "projection_14d",
                "projection_delta_pct",
                "alert_level",
                "trajectory_summary",
                "coach_message",
            ]
        )
    return dataframe


def insert_session_record(payload: dict[str, Any]) -> int:
    with get_connection() as connection:
        cursor = connection.execute(
            """
            INSERT INTO sessions (
                session_date,
                logged_at,
                target_movement,
                intent_text,
                sensation,
                duration_minutes,
                fatigue,
                spasticity,
                confidence,
                mood,
                notes
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                payload["session_date"],
                payload["logged_at"],
                payload["target_movement"],
                payload["intent_text"],
                payload["sensation"],
                payload["duration_minutes"],
                payload["fatigue"],
                payload["spasticity"],
                payload["confidence"],
                payload["mood"],
                payload["notes"],
            ),
        )
        return int(cursor.lastrowid)


def insert_snapshot_record(session_id: int, snapshot: dict[str, Any]) -> None:
    with get_connection() as connection:
        connection.execute(
            """
            INSERT INTO twin_states (
                session_id,
                state_date,
                vector_json,
                imagery_strength,
                retention_score,
                atrophy_risk,
                spasticity_risk,
                projection_14d,
                projection_delta_pct,
                alert_level,
                trajectory_summary,
                coach_message
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                session_id,
                snapshot["state_date"],
                json.dumps(snapshot["vector"], ensure_ascii=True),
                snapshot["imagery_strength"],
                snapshot["retention_score"],
                snapshot["atrophy_risk"],
                snapshot["spasticity_risk"],
                snapshot["projection_14d"],
                snapshot["projection_delta_pct"],
                snapshot["alert_level"],
                snapshot["trajectory_summary"],
                snapshot["coach_message"],
            ),
        )


def calculate_intent_specificity(intent_text: str, target_movement: str) -> float:
    tokens = re.findall(r"[a-zA-Z]+", (intent_text or "").lower())
    target_tokens = set(re.findall(r"[a-zA-Z]+", target_movement.lower()))
    sensory_hits = sum(token in SENSORY_TERMS for token in tokens)
    movement_hits = sum(token in target_tokens for token in tokens)
    word_bonus = min(len(tokens), 24) * 2.0
    score = word_bonus + sensory_hits * 10.0 + movement_hits * 8.0
    return round(clamp(score, 0.0, 100.0), 1)


def calculate_imagery_strength(row: pd.Series) -> float:
    duration_score = clamp((float(row["duration_minutes"]) / 15.0) * 100.0, 0.0, 100.0)
    sensation_score = clamp((float(row["sensation"]) / 10.0) * 100.0, 0.0, 100.0)
    confidence_score = clamp((float(row["confidence"]) / 10.0) * 100.0, 0.0, 100.0)
    fatigue_score = 100.0 - clamp((float(row["fatigue"]) / 10.0) * 100.0, 0.0, 100.0)
    spasticity_score = 100.0 - clamp((float(row["spasticity"]) / 10.0) * 100.0, 0.0, 100.0)
    intent_score = calculate_intent_specificity(str(row["intent_text"]), str(row["target_movement"]))
    imagery_strength = (
        0.28 * sensation_score
        + 0.22 * duration_score
        + 0.18 * confidence_score
        + 0.16 * intent_score
        + 0.10 * fatigue_score
        + 0.06 * spasticity_score
    )
    return round(clamp(imagery_strength, 0.0, 100.0), 1)


def build_enriched_sessions(sessions_df: pd.DataFrame) -> pd.DataFrame:
    if sessions_df.empty:
        return sessions_df.copy()
    dataframe = sessions_df.copy()
    dataframe["session_date"] = pd.to_datetime(dataframe["session_date"])
    dataframe["logged_at"] = pd.to_datetime(dataframe["logged_at"])
    dataframe["intent_specificity"] = dataframe.apply(
        lambda row: calculate_intent_specificity(row["intent_text"], row["target_movement"]), axis=1
    )
    dataframe["imagery_strength"] = dataframe.apply(calculate_imagery_strength, axis=1)
    dataframe = dataframe.sort_values(["session_date", "logged_at"]).reset_index(drop=True)
    dataframe["session_index"] = np.arange(len(dataframe))
    dataframe["days_from_start"] = (
        dataframe["session_date"] - dataframe["session_date"].min()
    ).dt.days.astype(float)
    dataframe["days_since_previous"] = dataframe["session_date"].diff().dt.days.fillna(1.0).clip(lower=1.0)
    dataframe["rolling_strength_3"] = dataframe["imagery_strength"].rolling(3, min_periods=1).mean()
    dataframe["rolling_duration_3"] = dataframe["duration_minutes"].rolling(3, min_periods=1).mean()
    dataframe["rolling_sensation_3"] = dataframe["sensation"].rolling(3, min_periods=1).mean()
    dataframe["trend_3"] = dataframe["imagery_strength"].diff().rolling(3, min_periods=1).mean().fillna(0.0)
    return dataframe


def build_daily_summary(enriched_df: pd.DataFrame) -> pd.DataFrame:
    if enriched_df.empty:
        return pd.DataFrame()
    summary = (
        enriched_df.groupby(enriched_df["session_date"].dt.normalize())
        .agg(
            imagery_strength=("imagery_strength", "mean"),
            sensation=("sensation", "mean"),
            duration_minutes=("duration_minutes", "sum"),
            fatigue=("fatigue", "mean"),
            spasticity=("spasticity", "mean"),
            confidence=("confidence", "mean"),
            session_count=("id", "count"),
        )
        .reset_index()
        .rename(columns={"session_date": "session_date"})
    )
    return summary


def compute_streak(sessions_df: pd.DataFrame) -> int:
    if sessions_df.empty:
        return 0
    unique_dates = {timestamp.date() for timestamp in pd.to_datetime(sessions_df["session_date"]).tolist()}
    today = date.today()
    if today not in unique_dates and (today - timedelta(days=1)) in unique_dates:
        current_day = today - timedelta(days=1)
    elif today in unique_dates:
        current_day = today
    else:
        return 0
    streak = 0
    while current_day in unique_dates:
        streak += 1
        current_day -= timedelta(days=1)
    return streak


def compute_adherence(sessions_df: pd.DataFrame, days: int = 14) -> float:
    if sessions_df.empty:
        return 0.0
    normalized_dates = pd.to_datetime(sessions_df["session_date"]).dt.normalize()
    window_start = pd.Timestamp.today().normalize() - pd.Timedelta(days=days - 1)
    unique_days = normalized_dates[normalized_dates >= window_start].nunique()
    return round(float(unique_days) / float(days), 3)


def build_trajectory_summary(projected_change_pct: float, projected_strength: float) -> str:
    if projected_change_pct >= 5.0:
        return f"+{projected_change_pct:.0f}% imagery strength projected in 14 days, reaching about {projected_strength:.0f}/100."
    if projected_change_pct <= -5.0:
        return f"{projected_change_pct:.0f}% imagery strength projected in 14 days, so shorter and more frequent imagery may help."
    return f"Stable imagery strength projected in 14 days at about {projected_strength:.0f}/100."


def build_coach_message(projected_change_pct: float, atrophy_risk: float, spasticity_risk: float) -> str:
    if max(atrophy_risk, spasticity_risk) >= 70.0:
        return "Your signal looks more fragile today. Favor shorter vivid sessions, longer breathing pauses, and clinician review if stiffness is climbing."
    if projected_change_pct >= 0.0:
        return "You're rewiring today - great work. Consistency is helping protect your motor map."
    return "A gentle reset still counts. Keep the imagery precise, reduce pressure, and aim for regular practice over intensity."


def compute_twin_snapshot(enriched_df: pd.DataFrame) -> dict[str, Any]:
    if enriched_df.empty:
        empty_vector = {
            "sensation_avg_7d": 0.0,
            "duration_avg_7d": 0.0,
            "confidence_avg_7d": 0.0,
            "adherence_14d": 0.0,
            "intent_specificity": 0.0,
            "streak_days": 0.0,
            "fatigue_inverse": 0.0,
            "spasticity_inverse": 0.0,
        }
        return {
            "state_date": date.today().isoformat(),
            "vector": empty_vector,
            "imagery_strength": 0.0,
            "retention_score": 0.0,
            "atrophy_risk": 0.0,
            "spasticity_risk": 0.0,
            "projection_14d": 0.0,
            "projection_delta_pct": 0.0,
            "alert_level": "Low",
            "trajectory_summary": "Log your first session to build your digital twin.",
            "coach_message": "Your twin will begin learning as soon as you save a session.",
        }

    recent = enriched_df.tail(7)
    current_strength = float(enriched_df["imagery_strength"].iloc[-1])
    adherence_14 = compute_adherence(enriched_df, days=14)
    streak_days = compute_streak(enriched_df)
    vector = {
        "sensation_avg_7d": round(float(recent["sensation"].mean()), 1),
        "duration_avg_7d": round(float(recent["duration_minutes"].mean()), 1),
        "confidence_avg_7d": round(float(recent["confidence"].mean()), 1),
        "adherence_14d": round(adherence_14 * 100.0, 1),
        "intent_specificity": round(float(recent["intent_specificity"].mean()), 1),
        "streak_days": float(streak_days),
        "fatigue_inverse": round(10.0 - float(recent["fatigue"].mean()), 1),
        "spasticity_inverse": round(10.0 - float(recent["spasticity"].mean()), 1),
    }

    recent_strength_mean = float(recent["imagery_strength"].mean())
    recent_duration_mean = float(recent["duration_minutes"].mean())
    recent_spasticity_mean = float(recent["spasticity"].mean())
    recent_fatigue_mean = float(recent["fatigue"].mean())
    trend_mean = float(enriched_df["trend_3"].iloc[-1])

    # Lightweight local digital twin for adaptive coaching, inspired by personalized
    # neurorehabilitation and digital twin concepts discussed by Pizzolato et al. (2021).
    projected_strength = current_strength
    if len(enriched_df) >= 5:
        model_df = enriched_df.copy()
        model_df["next_strength"] = model_df["imagery_strength"].shift(-1)
        train_df = model_df.dropna(subset=["next_strength"]) 
        feature_columns = [
            "days_from_start",
            "sensation",
            "duration_minutes",
            "fatigue",
            "spasticity",
            "confidence",
            "mood",
            "intent_specificity",
            "days_since_previous",
            "rolling_strength_3",
            "rolling_duration_3",
            "rolling_sensation_3",
        ]
        rf_prediction = current_strength
        if len(train_df) >= 4:
            model = RandomForestRegressor(n_estimators=160, min_samples_leaf=2, random_state=42)
            model.fit(train_df[feature_columns], train_df["next_strength"])
            rf_prediction = float(model.predict(model_df[feature_columns].iloc[[-1]])[0])

        linear_model = LinearRegression()
        linear_model.fit(enriched_df[["days_from_start"]], enriched_df["imagery_strength"])
        future_day = np.array([[float(enriched_df["days_from_start"].iloc[-1]) + 14.0]])
        trend_prediction = float(linear_model.predict(future_day)[0])
        adherence_scale = max(0.55, min(1.15, 0.60 + adherence_14))
        projected_strength = 0.55 * trend_prediction + 0.45 * (current_strength + (rf_prediction - current_strength) * adherence_scale)
    else:
        projected_strength = current_strength + (recent_strength_mean - 50.0) * 0.08 + adherence_14 * 12.0
        projected_strength += max(0.0, recent_duration_mean - 8.0) * 0.9
        projected_strength -= max(0.0, recent_spasticity_mean - 4.0) * 1.3

    projected_strength = round(clamp(projected_strength, 0.0, 100.0), 1)
    projected_change_pct = round(((projected_strength - current_strength) / max(current_strength, 1.0)) * 100.0, 1)

    atrophy_risk = clamp(
        (1.0 - adherence_14) * 55.0
        + max(0.0, 55.0 - recent_strength_mean) * 0.6
        + max(0.0, 8.0 - recent_duration_mean) * 3.0
        + max(0.0, -trend_mean) * 4.0,
        0.0,
        100.0,
    )
    spasticity_risk = clamp(
        recent_spasticity_mean * 8.5
        + max(0.0, recent_fatigue_mean - 5.0) * 5.0
        + max(0.0, -trend_mean) * 2.5,
        0.0,
        100.0,
    )

    if max(atrophy_risk, spasticity_risk) >= 70.0:
        alert_level = "High"
    elif max(atrophy_risk, spasticity_risk) >= 45.0:
        alert_level = "Moderate"
    else:
        alert_level = "Low"

    trajectory_summary = build_trajectory_summary(projected_change_pct, projected_strength)
    coach_message = build_coach_message(projected_change_pct, atrophy_risk, spasticity_risk)
    return {
        "state_date": date.today().isoformat(),
        "vector": vector,
        "imagery_strength": round(current_strength, 1),
        "retention_score": projected_strength,
        "atrophy_risk": round(atrophy_risk, 1),
        "spasticity_risk": round(spasticity_risk, 1),
        "projection_14d": projected_strength,
        "projection_delta_pct": projected_change_pct,
        "alert_level": alert_level,
        "trajectory_summary": trajectory_summary,
        "coach_message": coach_message,
    }


def get_latest_target(enriched_df: pd.DataFrame) -> str:
    if enriched_df.empty:
        return "Wrist extension"
    latest_target = str(enriched_df["target_movement"].iloc[-1])
    return latest_target if latest_target in MOVEMENT_LIBRARY else "Wrist extension"


def generate_protocol(
    target_movement: str,
    minutes: int,
    intent_text: str,
    sensation: int,
    fatigue: int,
    spasticity: int,
    confidence: int,
    snapshot: dict[str, Any],
) -> dict[str, Any]:
    # Vivid task-specific motor imagery is kept central because SCI studies such as
    # Cramer et al. (2007), Mateo et al. (2015), and Thomschewski et al. (2017)
    # support motor-imagery practice as a neuroplasticity and retention strategy.
    movement = MOVEMENT_LIBRARY.get(target_movement, MOVEMENT_LIBRARY["Wrist extension"])
    sensory_style = (
        "lean more on visual detail, timing, and gentle imagined weight shifts"
        if sensation <= 3
        else "follow the sensations you already notice, especially warmth, pressure, or tingling"
        if sensation <= 7
        else "use fine-grain texture, joint position, and the exact speed of the motion"
    )
    pacing_style = "Keep each repetition brief and easy." if fatigue >= 7 else "Hold each imagined repetition for one calm breath."
    stiffness_style = (
        "Picture the movement staying loose and smooth so you do not reinforce stiffness."
        if spasticity >= 6
        else "Let the movement feel smooth and spacious rather than forced."
    )
    confidence_style = (
        "Begin with a smaller, safer version of the movement and let the image grow clearer."
        if confidence <= 4
        else "Trust the most vivid version of the movement you can comfortably picture."
    )

    arrival_minutes = max(1, min(2, minutes // 5))
    echo_minutes = 1
    closing_minutes = 2 if minutes >= 8 else 1
    main_minutes = max(3, minutes - arrival_minutes - echo_minutes - closing_minutes)

    target_prompt = intent_text.strip() or f"Rehearse {target_movement.lower()} with a clear internal picture."
    progress_context = snapshot.get("trajectory_summary", "")
    blocks = [
        {
            "title": "Settle and breathe",
            "minutes": f"{arrival_minutes} min",
            "script": (
                f"Notice your breathing, soften your jaw and shoulders, and imagine your nervous system waking up gently. "
                f"Your focus today is {target_movement.lower()}, with attention on {movement['cue']}."
            ),
        },
        {
            "title": "Prime the sensory map",
            "minutes": "2 min",
            "script": (
                f"Repeat this internal cue: {target_prompt}. As you breathe, {sensory_style}. "
                f"{confidence_style}"
            ),
        },
        {
            "title": f"Rehearse {target_movement.lower()}",
            "minutes": f"{main_minutes} min",
            "script": (
                f"Picture this moment in detail: {movement['scene']}. Feel {movement['cue']}. "
                f"The goal is {movement['goal']}. {pacing_style} {stiffness_style}"
            ),
        },
        {
            "title": "Echo pulses",
            "minutes": f"{echo_minutes} min",
            "script": (
                f"Match three gentle tone pulses with three imagined repetitions of {target_movement.lower()}. "
                f"Keep the movement quiet, precise, and repeatable."
            ),
        },
        {
            "title": "Consolidate and close",
            "minutes": f"{closing_minutes} min",
            "script": (
                f"Finish by holding the clearest image for one slow breath. {progress_context} "
                f"End with this phrase: I can keep this signal alive with steady practice."
            ),
        },
    ]
    full_script = " ".join(block["script"] for block in blocks)
    return {
        "title": f"{minutes}-minute {target_movement.lower()} imagery session",
        "subtitle": f"Tailored to today's sensation {sensation}/10, fatigue {fatigue}/10, spasticity {spasticity}/10.",
        "blocks": blocks,
        "full_script": full_script,
        "tone_frequency": int(movement["frequency"]),
    }


def generate_echo_tone(frequency: int, total_seconds: float = 3.6, pulses: int = 3) -> dict[str, Any]:
    sample_rate = 44100
    pulse_seconds = max(0.35, (total_seconds / pulses) * 0.58)
    gap_seconds = max(0.12, (total_seconds - pulse_seconds * pulses) / max(pulses - 1, 1))
    segments: list[np.ndarray] = []
    for pulse_index in range(pulses):
        timeline = np.linspace(0.0, pulse_seconds, int(sample_rate * pulse_seconds), False)
        waveform = np.sin(2.0 * np.pi * frequency * timeline)
        envelope = np.linspace(1.0, 0.2, waveform.size)
        segments.append((waveform * envelope * 0.35).astype(np.float32))
        if pulse_index < pulses - 1:
            segments.append(np.zeros(int(sample_rate * gap_seconds), dtype=np.float32))
    merged = np.concatenate(segments)
    if np.max(np.abs(merged)) > 0:
        merged = merged / np.max(np.abs(merged))
    pcm = np.int16(merged * 32767)
    buffer = io.BytesIO()
    with wave.open(buffer, "wb") as wav_file:
        wav_file.setnchannels(1)
        wav_file.setsampwidth(2)
        wav_file.setframerate(sample_rate)
        wav_file.writeframes(pcm.tobytes())
    return {"wav_bytes": buffer.getvalue(), "raw_audio": pcm, "sample_rate": sample_rate}


def speak_text_desktop(text: str) -> tuple[bool, str]:
    try:
        import pyttsx3

        engine = pyttsx3.init()
        engine.setProperty("rate", 168)
        engine.setProperty("volume", 1.0)
        engine.say(text)
        engine.runAndWait()
        engine.stop()
        return True, "Desktop read-aloud started on this device."
    except Exception as exc:  # pragma: no cover - hardware dependent
        return False, f"Desktop speech is unavailable: {exc}"


def transcribe_audio_bytes(audio_bytes: bytes) -> tuple[str, str]:
    recognizer = sr.Recognizer()
    temp_path = None
    try:
        with tempfile.NamedTemporaryFile(delete=False, suffix=".wav") as temp_file:
            temp_file.write(audio_bytes)
            temp_path = temp_file.name
        with sr.AudioFile(temp_path) as source:
            audio_data = recognizer.record(source)
        transcript = recognizer.recognize_sphinx(audio_data)
        transcript = transcript.strip()
        if not transcript:
            return "", "The local speech engine heard audio but could not decode clear words. Try slower speech or the text fallback."
        return transcript, ""
    except sr.UnknownValueError:
        return "", "The local speech engine could not understand that recording."
    except sr.RequestError as exc:
        return "", f"Offline speech recognition is unavailable: {exc}"
    except Exception as exc:  # pragma: no cover - hardware dependent
        return "", f"Voice transcription is unavailable right now: {exc}"
    finally:
        if temp_path:
            Path(temp_path).unlink(missing_ok=True)


def audio_level(chunk: np.ndarray) -> float:
    if chunk.size == 0:
        return 0.0
    normalized = chunk.astype(np.float32).reshape(-1) / 32768.0
    return float(np.sqrt(np.mean(np.square(normalized))))


def desktop_microphone_backend() -> tuple[Any | None, int | None, str]:
    try:
        import sounddevice as sd
    except Exception as exc:
        return (
            None,
            None,
            f"Desktop microphone capture is unavailable because the local audio backend could not be loaded: {exc}. Use the browser microphone recorder or typed commands for voice navigation.",
        )

    try:
        devices = sd.query_devices()
    except Exception as exc:  # pragma: no cover - hardware dependent
        return None, None, f"Desktop microphone capture is unavailable: {exc}. Use the browser microphone recorder or typed commands."

    default_input = None
    try:
        default_devices = sd.default.device
        if isinstance(default_devices, (list, tuple)) and default_devices:
            default_input = default_devices[0]
        elif isinstance(default_devices, int):
            default_input = default_devices
    except Exception:
        default_input = None

    if isinstance(default_input, (int, np.integer)) and default_input >= 0:
        return sd, int(default_input), ""

    for index, device in enumerate(devices):
        if int(device.get("max_input_channels", 0)) > 0:
            return sd, index, ""

    return None, None, "No desktop microphone device was detected. Use the browser microphone recorder or typed commands for voice navigation."


def desktop_microphone_status() -> tuple[bool, str]:
    backend, _, message = desktop_microphone_backend()
    return backend is not None, message


def record_desktop_microphone_audio_bytes(
    listen_timeout_seconds: float = 6.0,
    phrase_time_limit_seconds: float = 10.0,
) -> tuple[bytes, str]:
    backend, device_index, message = desktop_microphone_backend()
    if backend is None or device_index is None:
        return b"", message

    blocksize = 1024
    try:
        device_info = backend.query_devices(device_index, kind="input")
        sample_rate = int(round(float(device_info.get("default_samplerate") or 16000)))
        pre_roll = deque(maxlen=max(2, int((sample_rate * 0.25) / blocksize)))
        max_wait_blocks = max(1, int((sample_rate * listen_timeout_seconds) / blocksize))
        max_phrase_blocks = max(1, int((sample_rate * phrase_time_limit_seconds) / blocksize))
        silence_hold_blocks = max(3, int((sample_rate * 0.85) / blocksize))
        speech_frames: list[np.ndarray] = []
        noise_floor = 0.0035

        with backend.InputStream(
            device=device_index,
            samplerate=sample_rate,
            channels=1,
            dtype="int16",
            blocksize=blocksize,
        ) as stream:
            speech_started = False

            for _ in range(max_wait_blocks):
                chunk, overflowed = stream.read(blocksize)
                if overflowed:
                    continue
                chunk = chunk.copy()
                level = audio_level(chunk)
                pre_roll.append(chunk)
                threshold = max(noise_floor * 3.2, 0.015)
                if level >= threshold:
                    speech_frames.extend(list(pre_roll))
                    speech_started = True
                    break
                noise_floor = (noise_floor * 0.85) + (level * 0.15)

            if not speech_started:
                return b"", "No speech was detected before the listening window timed out."

            silent_blocks = 0
            for _ in range(max_phrase_blocks):
                chunk, overflowed = stream.read(blocksize)
                if overflowed:
                    continue
                chunk = chunk.copy()
                speech_frames.append(chunk)
                level = audio_level(chunk)
                silence_threshold = max(noise_floor * 1.8, 0.008)
                if level <= silence_threshold:
                    silent_blocks += 1
                    noise_floor = (noise_floor * 0.92) + (level * 0.08)
                else:
                    silent_blocks = 0
                if silent_blocks >= silence_hold_blocks:
                    break

        if not speech_frames:
            return b"", "The microphone did not capture usable audio. Use the browser microphone recorder or typed commands instead."

        audio_pcm = np.concatenate(speech_frames, axis=0)
        if audio_pcm.ndim == 2:
            audio_pcm = audio_pcm[:, 0]

        buffer = io.BytesIO()
        with wave.open(buffer, "wb") as wav_file:
            wav_file.setnchannels(1)
            wav_file.setsampwidth(2)
            wav_file.setframerate(sample_rate)
            wav_file.writeframes(audio_pcm.astype(np.int16).tobytes())
        return buffer.getvalue(), ""
    except Exception as exc:  # pragma: no cover - hardware dependent
        return b"", f"Desktop microphone access is unavailable: {exc}. Use the browser microphone recorder or typed commands instead."


def transcribe_from_microphone() -> tuple[str, str]:
    audio_bytes, error = record_desktop_microphone_audio_bytes()
    if error:
        return "", error
    return transcribe_audio_bytes(audio_bytes)


def apply_voice_command(transcript: str) -> str:
    text = transcript.lower().strip()
    notices: list[str] = []

    if not text:
        return "No voice command was detected."

    navigation_commands = {
        "dashboard": "Dashboard",
        "today": "Today's Session",
        "session": "Today's Session",
        "twin": "My Digital Twin",
        "history": "History",
        "settings": "Settings",
    }
    for keyword, destination in navigation_commands.items():
        if f"go to {keyword}" in text or f"show {keyword}" in text:
            st.session_state.nav = destination
            notices.append(f"Opening {destination}.")
            break
    if "show my twin" in text:
        st.session_state.nav = "My Digital Twin"
        notices.append("Opening My Digital Twin.")
    if "start session" in text:
        st.session_state.nav = "Today's Session"
        notices.append("Opening Today's Session.")
    if "save session" in text or "log session" in text:
        st.session_state.nav = "Today's Session"
        st.session_state.pending_save_session = True
        notices.append("Saving the current session.")

    for movement_name in MOVEMENT_LIBRARY:
        if movement_name.lower() in text:
            st.session_state.target_movement = movement_name
            notices.append(f"Target movement set to {movement_name}.")
            break

    numeric_patterns = {
        "sensation": [r"(?:tingle|sensation) level (\d+)", r"(?:tingle|sensation) (\d+)"],
        "fatigue": [r"fatigue level (\d+)", r"fatigue (\d+)"],
        "spasticity": [r"spasticity level (\d+)", r"spasticity (\d+)"],
        "confidence": [r"confidence level (\d+)", r"confidence (\d+)"],
        "mood": [r"mood level (\d+)", r"mood (\d+)"],
    }
    for key, patterns in numeric_patterns.items():
        for pattern in patterns:
            match = re.search(pattern, text)
            if match:
                st.session_state[key] = int(clamp(int(match.group(1)), 0, 10))
                notices.append(f"{key.capitalize()} set to {st.session_state[key]}/10.")
                break

    duration_match = re.search(r"(?:duration|for) (\d+)\s*(?:minute|minutes|min)", text)
    if duration_match:
        st.session_state.session_minutes = int(clamp(int(duration_match.group(1)), 5, 15))
        notices.append(f"Duration set to {st.session_state.session_minutes} minutes.")

    if "dark mode" in text:
        st.session_state.theme_choice = "Dark"
        notices.append("Dark mode enabled.")
    elif "light mode" in text:
        st.session_state.theme_choice = "Light"
        notices.append("Light mode enabled.")
    elif "auto mode" in text or "system theme" in text:
        st.session_state.theme_choice = "Auto"
        notices.append("System-aware theme enabled.")

    if "high contrast" in text:
        if "off" in text or "disable" in text:
            st.session_state.high_contrast = False
            notices.append("High contrast mode disabled.")
        else:
            st.session_state.high_contrast = True
            notices.append("High contrast mode enabled.")

    if "read protocol" in text or "read aloud" in text or "speak protocol" in text:
        st.session_state.nav = "Today's Session"
        st.session_state.autoplay_protocol = True
        notices.append("Protocol readout is ready.")

    structured_command = bool(notices)
    if not structured_command:
        st.session_state.intent_text = transcript
        notices.append("Intent description updated from voice input.")

    return " ".join(dict.fromkeys(notices))


def current_theme_tokens(theme_choice: str, high_contrast: bool) -> tuple[dict[str, str], dict[str, str]]:
    light_tokens = LIGHT_THEME.copy()
    dark_tokens = DARK_THEME.copy()
    if high_contrast:
        light_tokens["border"] = "#0E4D47"
        light_tokens["ring"] = "#004D47"
        light_tokens["text"] = "#132126"
        dark_tokens["border"] = "#C9FFFB"
        dark_tokens["ring"] = "#FFFFFF"
        dark_tokens["text"] = "#F2FFFE"
    if theme_choice == "Light":
        return light_tokens, light_tokens
    if theme_choice == "Dark":
        return dark_tokens, dark_tokens
    return light_tokens, dark_tokens


def theme_token_block(tokens: dict[str, str]) -> str:
    return "\n".join(f"--{name}: {value};" for name, value in tokens.items())


def inject_css(theme_choice: str, high_contrast: bool) -> None:
    light_tokens, dark_tokens = current_theme_tokens(theme_choice, high_contrast)
    css = f"""
    <style>
    :root {{
        {theme_token_block(light_tokens)}
    }}
    {'' if theme_choice != 'Auto' else f'@media (prefers-color-scheme: dark) {{ :root {{ {theme_token_block(dark_tokens)} }} }}'}
    html, body, [data-testid="stAppViewContainer"], [data-testid="stHeader"] {{
        background:
            radial-gradient(circle at top right, var(--glow), transparent 30%),
            linear-gradient(180deg, color-mix(in srgb, var(--bg) 88%, white) 0%, var(--bg) 55%, color-mix(in srgb, var(--bg) 92%, var(--panel_alt)) 100%);
        color: var(--text);
    }}
    [data-testid="stHeader"] {{
        background: transparent !important;
        height: 0 !important;
    }}
    [data-testid="stHeader"] > div {{
        height: 0 !important;
    }}
    [data-testid="stMainBlockContainer"] {{
        max-width: 980px;
        padding-top: 1.35rem;
        padding-bottom: 4rem;
    }}
    [data-testid="stToolbar"] {{
        visibility: hidden;
        height: 0;
        position: fixed;
    }}
    .hero-panel {{
        background: linear-gradient(135deg, color-mix(in srgb, var(--panel) 78%, var(--accent_soft)) 0%, var(--panel) 48%, color-mix(in srgb, var(--panel_alt) 82%, var(--accent)) 100%);
        border: 1px solid var(--border);
        border-radius: 22px;
        box-shadow: 0 18px 45px var(--shadow);
        padding: 1.4rem;
        overflow: hidden;
        position: relative;
        margin-bottom: 1rem;
    }}
    .hero-panel::after {{
        content: '';
        position: absolute;
        right: -18px;
        top: 12px;
        width: 160px;
        height: 160px;
        background: radial-gradient(circle, var(--glow), transparent 70%);
        border-radius: 999px;
        pointer-events: none;
    }}
    .hero-kicker {{
        font-size: 0.9rem;
        letter-spacing: 0.08em;
        text-transform: uppercase;
        color: var(--muted);
        margin-bottom: 0.35rem;
    }}
    .hero-title {{
        font-size: clamp(1.8rem, 4vw, 2.8rem);
        font-weight: 700;
        line-height: 1.05;
        margin: 0 0 0.6rem 0;
        color: var(--text);
    }}
    .hero-copy {{
        font-size: 1.08rem;
        line-height: 1.6;
        color: var(--text);
        max-width: 44rem;
    }}
    .privacy-pill {{
        display: inline-flex;
        align-items: center;
        gap: 0.5rem;
        margin-top: 0.9rem;
        background: color-mix(in srgb, var(--accent_soft) 55%, var(--panel));
        border: 1px solid var(--border);
        border-radius: 999px;
        padding: 0.5rem 0.85rem;
        font-weight: 600;
        color: var(--text);
    }}
    .hero-chip-row {{
        display: flex;
        flex-wrap: wrap;
        gap: 0.65rem;
        margin-top: 1rem;
    }}
    .hero-chip {{
        display: inline-flex;
        align-items: center;
        min-height: 44px;
        padding: 0.55rem 0.85rem;
        border-radius: 999px;
        border: 1px solid var(--border);
        background: color-mix(in srgb, var(--panel_alt) 75%, var(--panel));
        color: var(--text);
        font-weight: 600;
    }}
    .overview-copy {{
        margin: 0;
        font-size: 1rem;
        line-height: 1.65;
        color: var(--text);
    }}
    .step-card {{
        min-height: 220px;
        background: var(--panel);
        border: 1px solid var(--border);
        border-radius: 18px;
        padding: 1rem;
        box-shadow: 0 12px 28px var(--shadow);
    }}
    .step-kicker {{
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 36px;
        height: 36px;
        border-radius: 999px;
        margin-bottom: 0.75rem;
        background: linear-gradient(135deg, var(--accent_soft), var(--accent));
        color: #0b1e23;
        font-weight: 800;
    }}
    .step-title {{
        margin: 0 0 0.45rem 0;
        font-size: 1.15rem;
        color: var(--text);
    }}
    .step-copy {{
        margin: 0;
        color: var(--muted);
        line-height: 1.6;
    }}
    .brand-title {{
        margin: 0;
        color: var(--text);
        font-size: 1.55rem;
        line-height: 1.1;
        font-weight: 800;
    }}
    .brand-lockup {{
        display: flex;
        align-items: center;
        gap: 1.35rem;
        min-height: 108px;
        padding-bottom: 0.45rem;
        position: relative;
        z-index: 2;
        overflow: visible;
    }}
    .brand-logo-shell {{
        flex: 0 0 clamp(92px, 10vw, 108px);
        width: clamp(92px, 10vw, 108px);
        height: clamp(92px, 10vw, 108px);
        padding: 0.35rem;
        border-radius: 20px;
        background: color-mix(in srgb, var(--panel) 88%, white);
        border: 1px solid color-mix(in srgb, var(--border) 68%, transparent);
        box-shadow: 0 16px 34px var(--shadow);
        display: flex;
        align-items: center;
        justify-content: center;
        overflow: hidden;
        isolation: isolate;
        box-sizing: border-box;
    }}
    .brand-logo {{
        width: 100%;
        height: 100%;
        max-width: 100%;
        object-fit: contain;
        object-position: center center;
        transform: scale(1.67);
        transform-origin: center center;
        display: block;
    }}
    .brand-copy {{
        min-width: 0;
        padding-left: 0.1rem;
    }}
    .brand-subtitle {{
        margin: 0.35rem 0 0 0;
        color: var(--muted);
        font-size: 0.98rem;
        line-height: 1.5;
        max-width: 34rem;
    }}
    .header-inline-label {{
        margin-bottom: 0.3rem;
        color: var(--muted);
        font-size: 0.8rem;
        font-weight: 700;
        letter-spacing: 0.04em;
        text-transform: uppercase;
    }}
    .selected-movement-card {{
        background: color-mix(in srgb, var(--panel_alt) 70%, var(--panel));
        border: 1px solid var(--border);
        border-radius: 16px;
        padding: 0.9rem 1rem;
        margin-bottom: 1rem;
        box-shadow: 0 10px 22px var(--shadow);
    }}
    .selected-movement-title {{
        margin: 0 0 0.25rem 0;
        color: var(--text);
        font-size: 1rem;
        font-weight: 700;
    }}
    .selected-movement-copy {{
        margin: 0;
        color: var(--muted);
        line-height: 1.55;
    }}
    .wave-band {{
        position: absolute;
        left: 0;
        right: 0;
        bottom: -10px;
        height: 52px;
        opacity: 0.5;
        background:
            radial-gradient(circle at 12% 40%, var(--accent_soft) 0 12%, transparent 13%),
            radial-gradient(circle at 36% 62%, var(--accent) 0 10%, transparent 11%),
            radial-gradient(circle at 62% 45%, var(--accent_soft) 0 12%, transparent 13%),
            radial-gradient(circle at 82% 62%, var(--accent) 0 10%, transparent 11%);
        filter: blur(12px);
        animation: drift 8s ease-in-out infinite;
    }}
    .metric-card, .panel-card, .protocol-card, .science-card {{
        background: var(--panel);
        border: 1px solid var(--border);
        border-radius: 18px;
        padding: 1rem;
        box-shadow: 0 12px 28px var(--shadow);
    }}
    .metric-label {{
        margin: 0;
        color: var(--muted);
        font-size: 0.95rem;
    }}
    .metric-value {{
        margin: 0.15rem 0 0.2rem 0;
        font-size: 2rem;
        line-height: 1.1;
        color: var(--text);
    }}
    .metric-caption {{
        margin: 0;
        color: var(--muted);
        font-size: 0.95rem;
        line-height: 1.5;
    }}
    .protocol-step {{
        padding: 0.95rem;
        border-radius: 16px;
        border: 1px solid var(--border);
        background: color-mix(in srgb, var(--panel_alt) 72%, var(--panel));
        margin-bottom: 0.8rem;
    }}
    .protocol-step-title {{
        display: flex;
        justify-content: space-between;
        gap: 0.75rem;
        align-items: center;
        margin-bottom: 0.35rem;
        font-weight: 700;
        color: var(--text);
    }}
    .protocol-step-time {{
        font-size: 0.9rem;
        color: var(--muted);
        white-space: nowrap;
    }}
    .insight-list {{
        margin: 0;
        padding-left: 1.1rem;
        color: var(--text);
        line-height: 1.65;
    }}
    .nav-label {{
        font-size: 0.9rem;
        color: var(--muted);
        margin-bottom: 0.45rem;
    }}
    .nav-helper {{
        margin-top: -0.15rem;
        margin-bottom: 0.85rem;
        color: var(--muted);
        font-size: 0.95rem;
        line-height: 1.55;
    }}
    button, [data-baseweb="input"] input, textarea, [data-baseweb="select"] > div,
    [data-testid="stAudioInput"] button {{
        min-height: 60px !important;
        border-radius: 14px !important;
    }}
    button {{
        background: color-mix(in srgb, var(--panel) 90%, white) !important;
        border: 2px solid var(--border) !important;
        box-shadow: 0 10px 20px var(--shadow) !important;
        color: var(--text) !important;
    }}
    button * {{
        color: inherit !important;
        font-weight: 700 !important;
    }}
    div[data-testid="stBaseButton-primary"] > button {{
        background: linear-gradient(135deg, var(--accent_soft), var(--accent)) !important;
        border-color: var(--accent) !important;
        color: #0b1e23 !important;
    }}
    div[data-testid="stBaseButton-secondary"] > button {{
        background: color-mix(in srgb, var(--panel) 92%, white) !important;
        color: var(--text) !important;
    }}
    button:hover {{
        border-color: var(--accent) !important;
    }}
    div[data-baseweb="select"] > div {{
        min-height: 60px !important;
        background: color-mix(in srgb, var(--panel_alt) 72%, var(--panel)) !important;
        border: 2px solid var(--border) !important;
        box-shadow: 0 10px 20px var(--shadow) !important;
    }}
    div[data-baseweb="select"] span,
    div[data-baseweb="select"] input,
    div[data-baseweb="select"] div {{
        color: var(--text) !important;
        -webkit-text-fill-color: var(--text) !important;
        opacity: 1 !important;
    }}
    div[data-baseweb="select"] svg {{
        fill: var(--text) !important;
        color: var(--text) !important;
    }}
    textarea, [data-baseweb="input"] input {{
        background: color-mix(in srgb, var(--panel_alt) 72%, var(--panel)) !important;
        color: var(--text) !important;
        border: 2px solid var(--border) !important;
    }}
    button:focus, input:focus, textarea:focus, [data-baseweb="select"] > div:focus-within {{
        outline: 3px solid var(--ring) !important;
        outline-offset: 2px !important;
    }}
    [data-testid="stAudioInput"] {{
        padding: 0.6rem;
        border-radius: 18px;
        border: 2px solid var(--border);
        background: color-mix(in srgb, var(--panel_alt) 78%, var(--panel));
        box-shadow: 0 14px 24px var(--shadow);
    }}
    label, .stSlider p, .stTextInput p, .stTextArea p, .stSelectbox p, .stMarkdown p, .stCaption,
    div[data-testid="stWidgetLabel"] p, div[data-testid="stWidgetLabel"] span,
    div[data-testid="stMarkdownContainer"] li, div[data-testid="stMarkdownContainer"] strong,
    div[data-baseweb="select"] *, div[data-baseweb="checkbox"] *, div[role="switch"] *,
    div[role="radiogroup"] p, div[role="radiogroup"] span {{
        color: var(--text) !important;
        opacity: 1 !important;
    }}
    ul[role="listbox"], ul[role="listbox"] li, ul[role="listbox"] li * {{
        color: var(--text) !important;
        background: var(--panel) !important;
    }}
    [data-testid="stDataFrame"] * {{
        color: var(--text) !important;
    }}
    [data-testid="stNotification"] {{
        border-radius: 16px;
    }}
    @keyframes drift {{
        0%, 100% {{ transform: translateX(0px); }}
        50% {{ transform: translateX(8px); }}
    }}
    @media (max-width: 768px) {{
        .hero-panel {{ padding: 1rem; }}
        .hero-title {{ font-size: 1.9rem; }}
        .step-card {{ min-height: auto; }}
        .brand-lockup {{
            align-items: flex-start;
            min-height: 0;
            gap: 0.95rem;
            padding-bottom: 0.35rem;
        }}
        .brand-logo-shell {{
            flex-basis: 82px;
            width: 82px;
            height: 82px;
            padding: 0.28rem;
        }}
        .brand-logo {{
            width: 100%;
            height: 100%;
        }}
    }}
    </style>
    """
    st.markdown(css, unsafe_allow_html=True)


def plot_progress_chart(daily_df: pd.DataFrame, theme_choice: str) -> plt.Figure | None:
    if daily_df.empty:
        return None
    tokens = DARK_THEME if theme_choice == "Dark" else LIGHT_THEME
    sns.set_theme(style="darkgrid" if theme_choice == "Dark" else "whitegrid")
    figure, axis = plt.subplots(figsize=(10, 4.2))
    figure.patch.set_facecolor(tokens["panel"])
    axis.set_facecolor(tokens["panel"])
    axis.plot(
        daily_df["session_date"],
        daily_df["imagery_strength"],
        color=tokens["accent"],
        linewidth=3,
        marker="o",
        label="Imagery strength",
    )
    axis.plot(
        daily_df["session_date"],
        daily_df["sensation"] * 10.0,
        color=tokens["accent_soft"],
        linewidth=2.3,
        marker="s",
        label="Sensation x 10",
    )
    axis.set_title("Motor-imagery progress", color=tokens["text"], fontsize=14, pad=12)
    axis.set_ylabel("Score", color=tokens["text"])
    axis.set_xlabel("Session date", color=tokens["text"])
    axis.tick_params(colors=tokens["text"])
    for spine in axis.spines.values():
        spine.set_color(tokens["border"])
    axis.grid(alpha=0.2)
    legend = axis.legend(frameon=False)
    for text in legend.get_texts():
        text.set_color(tokens["text"])
    figure.autofmt_xdate()
    return figure


def plot_projection_chart(daily_df: pd.DataFrame, snapshot: dict[str, Any], theme_choice: str) -> plt.Figure | None:
    if daily_df.empty:
        return None
    tokens = DARK_THEME if theme_choice == "Dark" else LIGHT_THEME
    figure, axis = plt.subplots(figsize=(10, 4.2))
    figure.patch.set_facecolor(tokens["panel"])
    axis.set_facecolor(tokens["panel"])
    current_strength = float(daily_df["imagery_strength"].iloc[-1])
    last_day = pd.to_datetime(daily_df["session_date"].iloc[-1])
    future_day = last_day + pd.Timedelta(days=14)
    axis.plot(daily_df["session_date"], daily_df["imagery_strength"], color=tokens["accent"], linewidth=3)
    axis.scatter([future_day], [snapshot["projection_14d"]], color=tokens["accent_soft"], s=110, zorder=3)
    axis.plot(
        [last_day, future_day],
        [current_strength, snapshot["projection_14d"]],
        color=tokens["accent_soft"],
        linestyle="--",
        linewidth=2.2,
    )
    axis.set_title("14-day retention projection", color=tokens["text"], fontsize=14, pad=12)
    axis.set_ylabel("Imagery strength", color=tokens["text"])
    axis.tick_params(colors=tokens["text"])
    for spine in axis.spines.values():
        spine.set_color(tokens["border"])
    axis.grid(alpha=0.18)
    figure.autofmt_xdate()
    return figure


def plot_state_vector(snapshot: dict[str, Any], theme_choice: str) -> plt.Figure:
    tokens = DARK_THEME if theme_choice == "Dark" else LIGHT_THEME
    vector = snapshot["vector"]
    chart_df = pd.DataFrame(
        {
            "metric": [
                "Adherence 14d",
                "Intent specificity",
                "Sensation 7d",
                "Duration 7d",
                "Confidence 7d",
                "Low spasticity signal",
            ],
            "value": [
                vector["adherence_14d"],
                vector["intent_specificity"],
                vector["sensation_avg_7d"] * 10.0,
                min(vector["duration_avg_7d"] * 6.5, 100.0),
                vector["confidence_avg_7d"] * 10.0,
                vector["spasticity_inverse"] * 10.0,
            ],
        }
    )
    figure, axis = plt.subplots(figsize=(10, 4.6))
    figure.patch.set_facecolor(tokens["panel"])
    axis.set_facecolor(tokens["panel"])
    sns.barplot(data=chart_df, x="value", y="metric", palette=[tokens["accent"]] * len(chart_df), ax=axis)
    axis.set_xlim(0, 100)
    axis.set_xlabel("Relative score", color=tokens["text"])
    axis.set_ylabel("")
    axis.set_title("Current neural-state vector", color=tokens["text"], fontsize=14, pad=12)
    axis.tick_params(colors=tokens["text"])
    for spine in axis.spines.values():
        spine.set_color(tokens["border"])
    return figure


def render_metric_card(title: str, value: str, caption: str) -> None:
    st.markdown(
        f"""
        <div class="metric-card">
            <p class="metric-label">{sanitize(title)}</p>
            <h3 class="metric-value">{sanitize(value)}</h3>
            <p class="metric-caption">{sanitize(caption)}</p>
        </div>
        """,
        unsafe_allow_html=True,
    )


def render_protocol(protocol: dict[str, Any], autoplay: bool) -> None:
    st.markdown(
        f"""
        <div class="protocol-card">
            <h3 style="margin-top:0;">{sanitize(protocol['title'])}</h3>
            <p style="margin-top:0.3rem;color:var(--muted);">{sanitize(protocol['subtitle'])}</p>
        </div>
        """,
        unsafe_allow_html=True,
    )
    for block in protocol["blocks"]:
        st.markdown(
            f"""
            <div class="protocol-step">
                <div class="protocol-step-title">
                    <span>{sanitize(block['title'])}</span>
                    <span class="protocol-step-time">{sanitize(block['minutes'])}</span>
                </div>
                <div>{sanitize(block['script'])}</div>
            </div>
            """,
            unsafe_allow_html=True,
        )

    browser_autoplay = autoplay and not st.session_state.desktop_tts
    render_browser_tts_widget(protocol["full_script"], "protocol_tts", autoplay=browser_autoplay)

    autoplay_hash = f"{protocol['title']}::{hash(protocol['full_script'])}"
    if autoplay and st.session_state.desktop_tts and autoplay_hash != st.session_state.last_autoplay_hash:
        success, message = speak_text_desktop(protocol["full_script"])
        st.session_state.last_autoplay_hash = autoplay_hash
        if success:
            st.success(message)
        else:
            st.warning(message)

    desktop_cols = st.columns(1)
    with desktop_cols[0]:
        if st.button(
            "Read aloud on this device",
            key="desktop_protocol_tts",
            help="Speak the current protocol using desktop text-to-speech.",
            use_container_width=True,
        ):
            success, message = speak_text_desktop(protocol["full_script"])
            if success:
                st.success(message)
            else:
                st.warning(message)
    echo_tone = generate_echo_tone(protocol["tone_frequency"])
    st.audio(echo_tone["wav_bytes"], format="audio/wav")
    st.caption("Use the soft echo pulses to time vivid imagined repetitions.")


def render_browser_tts_widget(text: str, key: str, autoplay: bool = False) -> None:
    if not text.strip():
        return
    button_background = "#4ECDC4"
    button_text = "#0B1E23"
    stop_background = "#E7F7F5"
    stop_text = "#163037"
    autoplay_script = "setTimeout(speakText, 280);" if autoplay else ""
    html_block = f"""
    <div style="display:flex;gap:12px;flex-wrap:wrap;align-items:center;font-family:Arial,sans-serif;margin:4px 0 12px 0;">
        <button aria-label="Read aloud" onclick="speakText()" style="min-height:56px;padding:12px 18px;border:none;border-radius:14px;background:{button_background};color:{button_text};font-size:16px;font-weight:700;cursor:pointer;">Read aloud</button>
        <button aria-label="Stop reading" onclick="window.speechSynthesis.cancel()" style="min-height:56px;padding:12px 18px;border:1px solid #7dcfc8;border-radius:14px;background:{stop_background};color:{stop_text};font-size:16px;font-weight:700;cursor:pointer;">Stop</button>
    </div>
    <script>
        const qndtText = {json.dumps(text)};
        function speakText() {{
            const synth = window.speechSynthesis;
            synth.cancel();
            const utterance = new SpeechSynthesisUtterance(qndtText);
            utterance.rate = 0.92;
            utterance.pitch = 1.0;
            utterance.lang = 'en-US';
            synth.speak(utterance);
        }}
        {autoplay_script}
    </script>
    """
    components.html(html_block, height=82, scrolling=False)


def render_header(snapshot: dict[str, Any], streak_days: int) -> None:
    header_cols = st.columns([1.8, 1.05], vertical_alignment="center")
    with header_cols[0]:
        logo_uri = logo_data_uri()
        if logo_uri:
            st.markdown(
                f"""
                <div class="brand-lockup">
                    <div class="brand-logo-shell">
                        <img class="brand-logo" src="{logo_uri}" alt="IntentBloom logo" />
                    </div>
                    <div class="brand-copy">
                        <h2 class="brand-title">IntentBloom QNDT</h2>
                        <p class="brand-subtitle">A local digital twin for guided motor-imagery practice, trend tracking, and clinician-ready export.</p>
                    </div>
                </div>
                """,
                unsafe_allow_html=True,
            )
        else:
            st.markdown(
                """
                <div class="brand-copy">
                    <h2 class="brand-title">IntentBloom QNDT</h2>
                    <p class="brand-subtitle">A local digital twin for guided motor-imagery practice, trend tracking, and clinician-ready export.</p>
                </div>
                """,
                unsafe_allow_html=True,
            )
    with header_cols[1]:
        control_cols = st.columns(2, vertical_alignment="center")
        with control_cols[0]:
            st.markdown('<div class="header-inline-label">Color mode</div>', unsafe_allow_html=True)
            st.selectbox(
                "Color mode",
                ["Auto", "Light", "Dark"],
                key="theme_choice",
                help="Choose automatic, light, or dark appearance.",
                label_visibility="collapsed",
            )
        with control_cols[1]:
            st.markdown('<div class="header-inline-label">Preferences</div>', unsafe_allow_html=True)
            if st.button(
                "Open Settings",
                help="Adjust accessibility, voice listening, and read-aloud preferences.",
                use_container_width=True,
            ):
                st.session_state.nav = "Settings"
                st.rerun()

    streak_label = f"{streak_days} day streak" if streak_days else "First session ready"
    chips = [streak_label, "Guided imagery", "14-day forecast", "Doctor-ready CSV export"]
    chips_markup = "".join(f"<span class='hero-chip'>{sanitize(chip)}</span>" for chip in chips)
    st.markdown(
        f"""
        <div class="hero-panel">
            <div class="hero-kicker">Patient-owned local neurorehabilitation companion</div>
            <h1 class="hero-title">QuadRetain Neuro-Intent Digital Twin</h1>
            <div class="hero-copy">
                QNDT helps you practice motor imagery, track how vivid and consistent it feels, and build a simple local forecast of your recovery signal over time.
            </div>
            <div class="privacy-pill">Your data never leaves this device</div>
            <div class="hero-chip-row">{chips_markup}</div>
            <div class="wave-band"></div>
        </div>
        """,
        unsafe_allow_html=True,
    )
    if snapshot["coach_message"]:
        st.info(snapshot["coach_message"])


def render_overview(has_sessions: bool) -> None:
    st.markdown(
        """
        <div class="panel-card" style="margin-bottom:1rem;">
            <h3 style="margin-top:0;">What QNDT actually does</h3>
            <p class="overview-copy">
                QNDT is a local practice coach for motor imagery after spinal cord injury. You describe a movement you want to strengthen,
                rate what you feel today, and save the session. The app then creates a guided imagery script, estimates how strong your
                current imagery signal is, and tracks whether your recent pattern looks stable, improving, or slipping.
            </p>
        </div>
        """,
        unsafe_allow_html=True,
    )

    step_columns = st.columns(3)
    step_cards = [
        (
            "1",
            "Log today's target",
            "Choose a movement like wrist extension or finger grasp and describe the sensation or intent you want to rehearse.",
        ),
        (
            "2",
            "Get a guided session",
            "QNDT builds a 5 to 15 minute script with sensory cues, pacing, and read-aloud support so you can start immediately.",
        ),
        (
            "3",
            "Track your digital twin",
            "Each session updates a simple local model that estimates imagery strength, retention trend, and atrophy or spasticity risk.",
        ),
    ]
    for column, (number, title, copy) in zip(step_columns, step_cards):
        with column:
            st.markdown(
                f"""
                <div class="step-card">
                    <div class="step-kicker">{sanitize(number)}</div>
                    <h4 class="step-title">{sanitize(title)}</h4>
                    <p class="step-copy">{sanitize(copy)}</p>
                </div>
                """,
                unsafe_allow_html=True,
            )

    action_cols = st.columns(2)
    with action_cols[0]:
        primary_label = "Start my first session" if not has_sessions else "Open today's session"
        if st.button(
            primary_label,
            key="overview_primary_action",
            type="primary",
            help="Open the session page to choose a movement and generate a protocol.",
            use_container_width=True,
        ):
            st.session_state.nav = "Today's Session"
            st.rerun()
    with action_cols[1]:
        secondary_label = "Read science and settings" if not has_sessions else "Show my digital twin"
        secondary_page = "Settings" if not has_sessions else "My Digital Twin"
        if st.button(
            secondary_label,
            key="overview_secondary_action",
            help="Open the page with supporting science or digital twin details.",
            use_container_width=True,
        ):
            st.session_state.nav = secondary_page
            st.rerun()


def render_voice_hub() -> None:
    desktop_mic_ready, desktop_mic_message = desktop_microphone_status()
    st.markdown(
        """
        <div class="panel-card" style="margin-bottom:0.8rem;">
            <h3 style="margin-top:0;">Voice and Text Control</h3>
            <p style="margin-bottom:0;">Try: start session, go to twin, log tingle level 7, duration 10 minutes, read protocol, save session.</p>
        </div>
        """,
        unsafe_allow_html=True,
    )
    if desktop_mic_ready:
        st.caption("Use the browser microphone recorder or the desktop microphone button below for voice navigation.")
    else:
        st.warning(desktop_mic_message)

    browser_audio = st.audio_input("Browser microphone recorder", key="browser_voice")

    if st.session_state.auto_listen_on_load and not st.session_state.auto_listen_done:
        st.session_state.auto_listen_done = True
        if desktop_mic_ready:
            with st.spinner("Listening on this device..."):
                transcript, error = transcribe_from_microphone()
            if transcript:
                st.session_state.last_voice_transcript = transcript
                st.session_state.last_voice_notice = apply_voice_command(transcript)
                st.rerun()
            elif error:
                st.session_state.last_voice_notice = error
        else:
            st.session_state.last_voice_notice = desktop_mic_message

    if browser_audio is not None:
        audio_bytes = browser_audio.getvalue()
        signature = f"{len(audio_bytes)}-{hash(audio_bytes[:128])}"
        if signature != st.session_state.last_audio_signature:
            with st.spinner("Transcribing your voice locally..."):
                transcript, error = transcribe_audio_bytes(audio_bytes)
            st.session_state.last_audio_signature = signature
            if transcript:
                st.session_state.last_voice_transcript = transcript
                st.session_state.last_voice_notice = apply_voice_command(transcript)
                st.rerun()
            elif error:
                st.session_state.last_voice_notice = error

    action_cols = st.columns(2)
    with action_cols[0]:
        if st.button(
            "Listen on this device",
            key="desktop_microphone",
            help=desktop_mic_message or "Use the desktop microphone for a short local voice command capture.",
            disabled=not desktop_mic_ready,
            use_container_width=True,
        ):
            with st.spinner("Listening on this device..."):
                transcript, error = transcribe_from_microphone()
            if transcript:
                st.session_state.last_voice_transcript = transcript
                st.session_state.last_voice_notice = apply_voice_command(transcript)
                st.rerun()
            else:
                st.session_state.last_voice_notice = error
    with action_cols[1]:
        if st.button(
            "Run typed command",
            key="typed_command_button",
            help="Run a typed command such as show my twin, wrist extension, or save session.",
            use_container_width=True,
        ):
            transcript = st.session_state.voice_text.strip()
            if transcript:
                st.session_state.last_voice_transcript = transcript
                st.session_state.last_voice_notice = apply_voice_command(transcript)
                st.session_state.voice_text = ""
                st.rerun()
            else:
                st.session_state.last_voice_notice = "Type a command or use the microphone to continue."

    st.text_input(
        "Voice or text command",
        key="voice_text",
        placeholder="Example: show my twin, wrist extension, log sensation level 6",
    )
    if st.session_state.last_voice_transcript:
        st.caption(f"Last heard: {st.session_state.last_voice_transcript}")
    if st.session_state.last_voice_notice:
        notice_text = st.session_state.last_voice_notice
        if any(
            marker in notice_text.lower()
            for marker in ("unavailable", "could not", "timed out", "no speech", "failed")
        ):
            st.warning(notice_text)
        else:
            st.success(notice_text)


def render_navigation() -> str:
    st.markdown('<div class="nav-label">Navigation</div>', unsafe_allow_html=True)
    st.markdown(
        '<div class="nav-helper">Choose where you want to work next. All controls below are keyboard, pointer, and voice compatible.</div>',
        unsafe_allow_html=True,
    )
    nav_columns = st.columns(len(NAV_ITEMS))
    for column, page_name in zip(nav_columns, NAV_ITEMS):
        with column:
            button_type = "primary" if st.session_state.nav == page_name else "secondary"
            key_suffix = page_name.lower().replace("'", "").replace(" ", "_")
            button_key = f"nav_{key_suffix}"
            if st.button(
                page_name,
                key=button_key,
                type=button_type,
                help=PAGE_DESCRIPTIONS.get(page_name, ""),
                use_container_width=True,
            ):
                st.session_state.nav = page_name
                st.rerun()
    return st.session_state.nav


def build_export_frame(sessions_df: pd.DataFrame, snapshots_df: pd.DataFrame) -> pd.DataFrame:
    export_df = sessions_df.copy()
    if export_df.empty:
        return export_df
    if snapshots_df.empty:
        return export_df
    reduced_snapshots = snapshots_df[
        [
            "session_id",
            "imagery_strength",
            "retention_score",
            "atrophy_risk",
            "spasticity_risk",
            "projection_14d",
            "projection_delta_pct",
            "alert_level",
        ]
    ]
    export_df = export_df.merge(reduced_snapshots, how="left", left_on="id", right_on="session_id")
    export_df = export_df.drop(columns=["session_id"], errors="ignore")
    return export_df


def render_dashboard(enriched_df: pd.DataFrame, daily_df: pd.DataFrame, snapshot: dict[str, Any]) -> None:
    st.markdown("## Dashboard")
    render_overview(has_sessions=not enriched_df.empty)

    streak_days = compute_streak(enriched_df)
    if enriched_df.empty:
        st.markdown(
            """
            <div class="panel-card">
                <h3 style="margin-top:0;">What you should do first</h3>
                <p>Open Today&#39;s Session, choose one movement, describe what you are trying to feel or imagine, then save the session.</p>
                <p style="margin-bottom:0;">After that, QNDT will show your first guided protocol, imagery-strength estimate, and progress history.</p>
            </div>
            """,
            unsafe_allow_html=True,
        )
        return

    metric_cols = st.columns(4)
    with metric_cols[0]:
        render_metric_card("Daily streak", f"{streak_days} day(s)", "Steady repetition helps retain the motor map.")
    with metric_cols[1]:
        render_metric_card("Current imagery strength", f"{snapshot['imagery_strength']:.0f}/100", "Estimated from sensation, duration, clarity, and recent consistency.")
    with metric_cols[2]:
        change_prefix = "+" if snapshot["projection_delta_pct"] > 0 else ""
        render_metric_card("14-day projection", f"{change_prefix}{snapshot['projection_delta_pct']:.0f}%", snapshot["trajectory_summary"])
    with metric_cols[3]:
        render_metric_card("Risk alert", snapshot["alert_level"], f"Atrophy {snapshot['atrophy_risk']:.0f}% | Spasticity {snapshot['spasticity_risk']:.0f}%")

    chart = plot_progress_chart(daily_df, st.session_state.theme_choice)
    if chart is not None:
        st.pyplot(chart, use_container_width=True)

    insight_cols = st.columns(2)
    adherence_pct = snapshot["vector"]["adherence_14d"]
    insights = [
        f"Recent adherence is {adherence_pct:.0f}% over the last 14 days.",
        f"Average sensation over the last week is {snapshot['vector']['sensation_avg_7d']:.1f}/10.",
        f"Average planned duration over the last week is {snapshot['vector']['duration_avg_7d']:.1f} minutes.",
    ]
    with insight_cols[0]:
        st.markdown(
            f"""
            <div class="panel-card">
                <h3 style="margin-top:0;">Today's insight</h3>
                <p>{sanitize(snapshot['coach_message'])}</p>
                <ul class="insight-list">
                    {''.join(f'<li>{sanitize(item)}</li>' for item in insights)}
                </ul>
            </div>
            """,
            unsafe_allow_html=True,
        )
    with insight_cols[1]:
        next_target = get_latest_target(enriched_df)
        preview_protocol = generate_protocol(
            next_target,
            max(st.session_state.session_minutes, 8),
            st.session_state.intent_text,
            int(st.session_state.sensation),
            int(st.session_state.fatigue),
            int(st.session_state.spasticity),
            int(st.session_state.confidence),
            snapshot,
        )
        st.markdown(
            f"""
            <div class="panel-card">
                <h3 style="margin-top:0;">Next recommended focus</h3>
                <p><strong>{sanitize(next_target)}</strong></p>
                <p>{sanitize(preview_protocol['blocks'][2]['script'])}</p>
            </div>
            """,
            unsafe_allow_html=True,
        )


def render_today_session(enriched_df: pd.DataFrame, snapshot: dict[str, Any]) -> None:
    st.markdown("## Today's Session")
    st.markdown(
        """
        <div class="panel-card" style="margin-bottom:1rem;">
            <h3 style="margin-top:0;">How to use this page</h3>
            <p style="margin-bottom:0;">Pick one movement, describe how you want it to feel, adjust the sliders for sensation, fatigue, stiffness, and confidence, then save. QNDT will turn that into a read-aloud imagery session and update your digital twin.</p>
        </div>
        """,
        unsafe_allow_html=True,
    )
    if st.session_state.save_success:
        st.success(st.session_state.save_success)
        st.session_state.save_success = ""

    protocol = generate_protocol(
        st.session_state.target_movement,
        int(st.session_state.session_minutes),
        st.session_state.intent_text,
        int(st.session_state.sensation),
        int(st.session_state.fatigue),
        int(st.session_state.spasticity),
        int(st.session_state.confidence),
        snapshot,
    )
    st.session_state.active_protocol_text = protocol["full_script"]
    st.session_state.active_protocol_title = protocol["title"]

    render_protocol(protocol, autoplay=bool(st.session_state.autoplay_protocol))
    st.session_state.autoplay_protocol = False

    st.selectbox(
        "Target movement",
        list(MOVEMENT_LIBRARY.keys()),
        key="target_movement",
        format_func=movement_option_label,
        help=movement_tooltip_text(),
    )
    st.markdown(
        f"""
        <div class="selected-movement-card">
            <p class="selected-movement-title">Current target: {sanitize(st.session_state.target_movement)}</p>
            <p class="selected-movement-copy">{sanitize(MOVEMENT_DESCRIPTIONS.get(st.session_state.target_movement, 'Choose the movement you want to rehearse today.'))}</p>
        </div>
        """,
        unsafe_allow_html=True,
    )

    with st.form("today_session_form", clear_on_submit=False):
        st.slider(
            "Protocol length in minutes",
            5,
            15,
            key="session_minutes",
            help="Choose how long the guided imagery session should last.",
        )
        st.text_area(
            "Describe the movement you want to strengthen",
            key="intent_text",
            height=120,
            help="Add sensory details such as warmth, pressure, timing, texture, or tingling.",
        )
        st.slider("Sensation vividness", 0, 10, key="sensation", help="How vivid or noticeable the imagined sensation feels right now.")
        st.slider("Fatigue", 0, 10, key="fatigue", help="How tired or mentally taxed you feel before or during imagery.")
        st.slider("Spasticity or stiffness", 0, 10, key="spasticity", help="How much stiffness, tightness, or spasticity is present today.")
        st.slider("Confidence", 0, 10, key="confidence", help="How confident you feel that you can picture the movement clearly.")
        st.slider("Mood", 0, 10, key="mood", help="Your current mood or readiness to engage with the session.")
        st.text_area(
            "Optional notes for you or your clinician",
            key="notes",
            height=90,
            help="Add anything worth remembering, such as pain, timing, triggers, or what felt easier today.",
        )
        submitted = st.form_submit_button(
            "Save this session",
            help="Store this session locally and update your guided protocol, digital twin, and history.",
            use_container_width=True,
        )

    should_save = submitted or st.session_state.pending_save_session

    if should_save:
        st.session_state.pending_save_session = False
        payload = {
            "session_date": date.today().isoformat(),
            "logged_at": datetime.now().isoformat(timespec="seconds"),
            "target_movement": st.session_state.target_movement,
            "intent_text": st.session_state.intent_text.strip(),
            "sensation": int(st.session_state.sensation),
            "duration_minutes": int(st.session_state.session_minutes),
            "fatigue": int(st.session_state.fatigue),
            "spasticity": int(st.session_state.spasticity),
            "confidence": int(st.session_state.confidence),
            "mood": int(st.session_state.mood),
            "notes": st.session_state.notes.strip(),
        }
        session_id = insert_session_record(payload)
        updated_sessions = fetch_sessions_df()
        updated_enriched = build_enriched_sessions(updated_sessions)
        updated_snapshot = compute_twin_snapshot(updated_enriched)
        insert_snapshot_record(session_id, updated_snapshot)
        if st.session_state.auto_read_protocols:
            st.session_state.autoplay_protocol = True
        st.session_state.save_success = f"Session saved. {updated_snapshot['trajectory_summary']}"
        st.rerun()


def render_digital_twin(enriched_df: pd.DataFrame, daily_df: pd.DataFrame, snapshot: dict[str, Any]) -> None:
    st.markdown("## My Digital Twin")
    if enriched_df.empty:
        st.info("Your digital twin appears after your first saved session.")
        return

    twin_cols = st.columns(2)
    with twin_cols[0]:
        render_metric_card("Retention score", f"{snapshot['retention_score']:.0f}/100", "Projected imagery retention over the next two weeks.")
    with twin_cols[1]:
        render_metric_card("Alert level", snapshot["alert_level"], snapshot["trajectory_summary"])

    projection_chart = plot_projection_chart(daily_df, snapshot, st.session_state.theme_choice)
    if projection_chart is not None:
        st.pyplot(projection_chart, use_container_width=True)

    state_vector_chart = plot_state_vector(snapshot, st.session_state.theme_choice)
    st.pyplot(state_vector_chart, use_container_width=True)

    vector_df = pd.DataFrame(
        {"Metric": list(snapshot["vector"].keys()), "Value": list(snapshot["vector"].values())}
    )
    st.dataframe(vector_df, use_container_width=True, hide_index=True)

    st.markdown(
        f"""
        <div class="panel-card">
            <h3 style="margin-top:0;">Interpretation</h3>
            <p>{sanitize(snapshot['trajectory_summary'])}</p>
            <p style="margin-bottom:0;">This prototype is a self-management coach, not a diagnostic system. Use the trend view and exported history to support conversations with your clinician.</p>
        </div>
        """,
        unsafe_allow_html=True,
    )


def render_history(sessions_df: pd.DataFrame, snapshots_df: pd.DataFrame) -> None:
    st.markdown("## History")
    if sessions_df.empty:
        st.info("History will appear here after you save your first session.")
        return

    export_df = build_export_frame(sessions_df, snapshots_df)
    ordered_df = export_df.sort_values(["session_date", "logged_at"], ascending=False)
    st.dataframe(ordered_df, use_container_width=True, hide_index=True)
    st.download_button(
        "Export CSV for clinician",
        data=ordered_df.to_csv(index=False).encode("utf-8"),
        file_name=f"qndt_history_{date.today().isoformat()}.csv",
        mime="text/csv",
        use_container_width=True,
    )


def render_settings() -> None:
    st.markdown("## Settings")
    st.markdown(
        """
        <div class="panel-card" style="margin-bottom:1rem;">
            <h3 style="margin-top:0;">What these settings change</h3>
            <p style="margin-bottom:0;">Use these controls to make the app easier to read, turn on automatic read-aloud, or let QNDT start listening for voice input when the page opens.</p>
        </div>
        """,
        unsafe_allow_html=True,
    )
    st.toggle("High contrast mode", key="high_contrast", help="Increase visual separation and make edges and text stronger.")
    st.toggle("Auto-read protocols after save", key="auto_read_protocols", help="Automatically start read-aloud after a session is saved.")
    st.toggle("Auto-listen on load", key="auto_listen_on_load", help="Try to begin desktop microphone listening when the page first opens. Requires desktop microphone support.")
    st.toggle("Prefer desktop text-to-speech", key="desktop_tts", help="Use desktop speech synthesis instead of browser speech when possible.")

    st.markdown(
        f"""
        <div class="panel-card">
            <h3 style="margin-top:0;">Privacy</h3>
            <p>All logs, predictions, and neural-state snapshots stay inside a local SQLite file on this device.</p>
            <p style="margin-bottom:0;">Database location: {sanitize(DB_PATH)}</p>
        </div>
        """,
        unsafe_allow_html=True,
    )

    st.markdown("### About / Science")
    st.markdown(
        "Motor imagery helps preserve and strengthen movement-related brain networks after spinal cord injury by repeatedly activating the motor map even when overt movement is limited. A lightweight digital twin adds value by translating daily self-report patterns into personalized forecasts and adaptive imagery scripts that can respond early to fading consistency, rising stiffness, or lower sensory vividness."
    )
    for reference in SCIENCE_REFERENCES:
        st.markdown(
            f"""
            <div class="science-card" style="margin-bottom:0.8rem;">
                <strong>{sanitize(reference['citation'])}</strong>
                <p style="margin:0.45rem 0;">{sanitize(reference['summary'])}</p>
                <a href="{reference['link']}" target="_blank">Open study</a>
            </div>
            """,
            unsafe_allow_html=True,
        )


def persist_preferences() -> None:
    save_settings_bundle(
        {
            "theme_choice": st.session_state.theme_choice,
            "high_contrast": st.session_state.high_contrast,
            "auto_read_protocols": st.session_state.auto_read_protocols,
            "auto_listen_on_load": st.session_state.auto_listen_on_load,
            "desktop_tts": st.session_state.desktop_tts,
        }
    )


def main() -> None:
    init_db()
    settings = load_settings()
    initialize_session_state(settings)
    inject_css(st.session_state.theme_choice, st.session_state.high_contrast)

    sessions_df = fetch_sessions_df()
    enriched_df = build_enriched_sessions(sessions_df)
    daily_df = build_daily_summary(enriched_df)
    snapshot = compute_twin_snapshot(enriched_df)
    streak_days = compute_streak(enriched_df)

    render_header(snapshot, streak_days)
    render_voice_hub()
    current_page = render_navigation()

    if current_page == "Dashboard":
        render_dashboard(enriched_df, daily_df, snapshot)
    elif current_page == "Today's Session":
        render_today_session(enriched_df, snapshot)
    elif current_page == "My Digital Twin":
        render_digital_twin(enriched_df, daily_df, snapshot)
    elif current_page == "History":
        snapshots_df = fetch_snapshots_df()
        render_history(sessions_df, snapshots_df)
    else:
        render_settings()

    persist_preferences()


if __name__ == "__main__":
    main()
