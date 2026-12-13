# -*- coding: utf-8 -*-
"""Question bank generator for the Skill Tree.
Generates ~150+ deterministic questions from PROPHETS data, split into
three difficulty tiers (easy / medium / hard). Levels 1-100 pull 10
questions per level, with rising difficulty as the level increases.
"""
import random
from typing import List, Dict, Any

from prophets_data import PROPHETS, KIDS_QUIZZES


def _build_bank() -> Dict[str, List[Dict[str, Any]]]:
    rng = random.Random(42)
    bank: Dict[str, List[Dict[str, Any]]] = {"easy": [], "medium": [], "hard": []}

    all_eras = sorted({p["era"] for p in PROPHETS})
    all_locations = sorted({p["location"] for p in PROPHETS})

    def add(tier: str, question: str, correct: str, wrongs: List[str], explanation: str):
        wrongs = [w for w in wrongs if w != correct]
        if len(wrongs) < 3:
            return
        pool = list(dict.fromkeys(wrongs))  # dedupe preserve order
        picks = rng.sample(pool, 3)
        opts = [correct] + picks
        rng.shuffle(opts)
        bank[tier].append({
            "question": question,
            "options": opts,
            "answer": opts.index(correct),
            "explanation": explanation,
        })

    for p in PROPHETS:
        # EASY: order among prophets
        wrong_orders = [str(x) for x in range(1, 26) if x != p["order"]]
        add(
            "easy",
            f"ما ترتيب النبي {p['name_short']} بين الأنبياء؟",
            str(p["order"]),
            wrong_orders,
            f"سيدنا {p['name_short']} هو النبي رقم {p['order']}.",
        )

        # EASY: location
        add(
            "easy",
            f"أين عاش النبي {p['name_short']} أو دعا قومه؟",
            p["location"],
            [x for x in all_locations if x != p["location"]],
            f"عاش سيدنا {p['name_short']} في: {p['location']}.",
        )

        # MEDIUM: era matching
        add(
            "medium",
            f"في أي عصر عاش النبي {p['name_short']}؟",
            p["era"],
            [x for x in all_eras if x != p["era"]],
            f"عصر النبي {p['name_short']}: {p['era']}.",
        )

        # MEDIUM: which prophet lived here?
        others_at_loc = [x for x in PROPHETS if x["id"] != p["id"] and x["location"] != p["location"]]
        add(
            "medium",
            f"أيّ نبي عاش أو دعا قومه في «{p['location']}»؟",
            p["name_short"],
            [o["name_short"] for o in others_at_loc],
            f"في «{p['location']}» كان النبي {p['name_short']}.",
        )

        # HARD: pick a real miracle
        if p["miracles"]:
            correct = p["miracles"][0]
            other_miracles = [m for other in PROPHETS if other["id"] != p["id"] for m in other["miracles"]]
            add(
                "hard",
                f"أيّ ممّا يلي من معجزات النبي {p['name_short']}؟",
                correct,
                other_miracles,
                f"من معجزات {p['name_short']}: {correct}.",
            )

        # HARD: pick a real lesson
        if p["lessons"]:
            correct = p["lessons"][0]
            other_lessons = [l for other in PROPHETS if other["id"] != p["id"] for l in other["lessons"]]
            add(
                "hard",
                f"أيّ ممّا يلي من الدروس المستفادة من قصة النبي {p['name_short']}؟",
                correct,
                other_lessons,
                f"من دروس قصة {p['name_short']}: {correct}.",
            )

    # Convert existing KIDS_QUIZZES (curated 10) into easy questions
    for q in KIDS_QUIZZES:
        options = list(q["options"])
        correct = options[q["answer"]]
        bank["easy"].append({
            "question": q["question"],
            "options": options,
            "answer": q["answer"],
            "explanation": q.get("explanation", ""),
        })

    # Assign ids
    counter = 0
    for tier in ("easy", "medium", "hard"):
        for item in bank[tier]:
            item["id"] = f"q{counter}"
            item["tier"] = tier
            counter += 1

    return bank


QUESTION_BANK_BY_TIER: Dict[str, List[Dict[str, Any]]] = _build_bank()


def level_config(level: int):
    """(questions, pass_mark, options) - the first levels are tiny and nearly impossible to fail."""
    if level <= 5:
        return 3, 2, 2
    if level <= 20:
        return 4, 2, 3
    return 5, 3, 3


def questions_for_level(level: int) -> List[Dict[str, Any]]:
    """Return a deterministic set of questions for a level (1..100).

    - Levels 1-50: easy only
    - Levels 51-85: easy + medium (medium share grows 20% -> 60%)
    - Levels 86-100: easy/medium + a little hard (hard share grows 10% -> 40%)
    """
    level = max(1, min(100, level))
    rng = random.Random(1000 + level)
    n, _pass, n_opts = level_config(level)

    easy = QUESTION_BANK_BY_TIER["easy"]
    medium = QUESTION_BANK_BY_TIER["medium"]
    hard = QUESTION_BANK_BY_TIER["hard"]

    def pick(bank, k):
        k = max(0, min(k, len(bank)))
        return rng.sample(bank, k)

    if level <= 50:
        pool = pick(easy, n)
    elif level <= 85:
        n_med = int(round(n * (0.2 + 0.4 * (level - 50) / 35.0)))
        pool = pick(easy, n - n_med) + pick(medium, n_med)
    else:
        n_hard = int(round(n * (0.1 + 0.3 * (level - 85) / 15.0)))
        n_med = int(round((n - n_hard) * 0.6))
        pool = pick(easy, n - n_hard - n_med) + pick(medium, n_med) + pick(hard, n_hard)

    while len(pool) < n:  # tiny banks: top up with easy
        pool.append(rng.choice(easy))
    selected = pool[:n]
    rng.shuffle(selected)

    out = []
    for q in selected:
        correct = q["options"][q["answer"]]
        wrongs = [o for i, o in enumerate(q["options"]) if i != q["answer"]]
        opts = [correct] + rng.sample(wrongs, min(n_opts - 1, len(wrongs)))
        rng.shuffle(opts)
        out.append(
            {
                "id": q["id"],
                "question": q["question"],
                "options": opts,
                "answer": opts.index(correct),
                "explanation": q.get("explanation", ""),
                "tier": q.get("tier"),
            }
        )
    return out

TOTAL_LEVELS = 100
