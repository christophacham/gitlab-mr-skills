#!/usr/bin/env python3
"""Build the two GitHub-readable SVGs from the map and sequence in docs/arch.json."""

from html import escape
import json
from pathlib import Path


DOCS = Path(__file__).resolve().parents[1] / "docs"
WIDTH = 960
INK = "#eff5ff"
MUTED = "#b8c9e1"
BLUE = "#8bbdff"
GREEN = "#6ce6c3"
LINE = "#849ab7"


def label(x, y, content, size=16, color=INK, weight=400, align="middle"):
    return (f'<text x="{x}" y="{y}" text-anchor="{align}" font-size="{size}" '
            f'font-weight="{weight}" fill="{color}">{escape(content)}</text>')


def box(x, y, width, height, fill, stroke="none", radius=12):
    return (f'<rect x="{x}" y="{y}" width="{width}" height="{height}" rx="{radius}" '
            f'fill="{fill}" stroke="{stroke}" stroke-width="1.6"/>')


def arrow(path, kind="sync", both=False):
    color = BLUE if kind == "async" else LINE
    dashed = ' stroke-dasharray="6 5"' if kind in {"async", "return"} else ""
    back = ' marker-start="url(#arrow)"' if both else ""
    return (f'<path d="{path}" fill="none" stroke="{color}" stroke-width="2"'
            f'{dashed}{back} marker-end="url(#arrow)"/>')


def write(name, diagram, height, parts):
    svg = [
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {WIDTH} {height}" width="{WIDTH}" height="{height}" role="img">',
        f'<title>{escape(diagram["title"])}</title>',
        f'<desc>{escape(diagram["subtitle"])}</desc>',
        '<defs><marker id="arrow" markerWidth="6" markerHeight="6" orient="auto-start-reverse" refX="5" refY="3">',
        f'<path d="M0 0 L6 3 L0 6 Z" fill="{LINE}"/></marker></defs>',
        box(0, 0, WIDTH, height, "#0e1726", radius=18),
        '<g font-family="Inter, -apple-system, BlinkMacSystemFont, Segoe UI, Arial, sans-serif">',
        *parts, "</g></svg>"
    ]
    (DOCS / name).write_text("\n".join(svg) + "\n", encoding="utf-8")


def workflow(diagram):
    # This illustration uses the three-by-three layout of the delivery map.
    parts, centers = [], {}
    for n in diagram["nodes"]:
        x, y = 146 + n["col"] * 334, 72 + n["row"] * 150
        centers[n["id"]] = x, y
        stroke, fill, title = {
            "focal": (BLUE, "#172f51", BLUE),
            "data": (GREEN, "#103536", GREEN),
            "ext": ("#b09cf9", "#282442", "#cec0ff"),
        }.get(n.get("kind"), ("#465c79", "#18253a", INK))
        parts.extend([box(x-116, y-43, 232, 86, fill, stroke),
                      label(x, y-5, n["label"], 20, title, 650),
                      label(x, y+21, n["sub"], 16, MUTED)])
    for e in diagram["edges"]:
        a, b = centers[e["from"]], centers[e["to"]]
        x, y = (a[0]+b[0])//2, (a[1]+b[1])//2
        if a[1] == b[1]:
            dx, dy = (120 if a[0] < b[0] else -120), 0
            parts.append(label(x, y-11, e["label"], 15, MUTED))
        elif a[0] == b[0]:
            dx, dy = 0, (47 if a[1] < b[1] else -47)
            parts.append(label(x+12, y+5, e["label"], 15, MUTED, align="start"))
        else:
            raise ValueError("Expected adjacent nodes on one row or column")
        parts.append(arrow(f"M{a[0]+dx} {a[1]+dy} L{b[0]-dx} {b[1]-dy}",
                           e.get("kind"), e.get("both", False)))
    write("workflow.svg", diagram, 444, parts)


def sequence(diagram):
    parts = []
    xs = {p["id"]: 105 + 250*i for i, p in enumerate(diagram["parts"])}
    for p in diagram["parts"]:
        x = xs[p["id"]]
        color = GREEN if p.get("kind") == "data" else BLUE if p.get("kind") == "focal" else INK
        parts.extend([box(x-78, 20, 156, 42, "#192b42", "#465c79"),
                      label(x, 47, p["label"], 18, color, 650)])
    phases = {p["fromStep"]: p for p in diagram["phases"]}
    y = 76
    for i, step in enumerate(diagram["steps"], 1):
        if i in phases:
            phase = phases[i]
            parts.extend([box(20, y, WIDTH-40, 36, "#192b42", radius=7),
                          label(34, y+24, phase["label"], 15, BLUE, 650, "start"),
                          label(WIDTH-34, y+24, phase["meta"], 15, MUTED, align="end")])
            y += 45
        x1, x2 = xs[step["from"]], xs[step["to"]]
        y += 28
        if x1 == x2:
            parts.extend([arrow(f"M{x1} {y-16} h32 v18 h-29"),
                          label(x1+45, y-2, step["label"], 15, align="start")])
        else:
            parts.extend([arrow(f"M{x1} {y} H{x2}", step.get("kind")),
                          label((x1+x2)//2, y-8, step["label"], 15)])
        y += 16
    for x in xs.values():
        parts.insert(0, f'<path d="M{x} 62 V{y}" stroke="#3b5068" stroke-dasharray="4 6"/>')
    write("landing.svg", diagram, y+8, parts)


if __name__ == "__main__":
    graph, flow = json.loads((DOCS / "arch.json").read_text(encoding="utf-8"))["diagrams"]
    for item in graph["nodes"] + graph["edges"] + flow["steps"]:
        file, span = item["ref"].rsplit(":", 1)
        lines = (DOCS.parent / file).read_text(encoding="utf-8").splitlines()
        start, end = map(int, span.split("-"))
        if not 1 <= start <= end <= len(lines):
            raise ValueError(item["ref"])
    workflow(graph)
    sequence(flow)
