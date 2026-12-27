import os
import re
from typing import Literal

import httpx
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

load_dotenv()

app = FastAPI(title="DevPilot AI Service", version="1.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

Mode = Literal["explain", "review", "debug", "improve"]


class AnalyzeRequest(BaseModel):
    code: str = Field(min_length=1, max_length=20000)
    language: str = Field(default="auto", max_length=40)
    mode: Mode = "review"


class AnalyzeResponse(BaseModel):
    mode: str
    language: str
    result: str
    provider: str


SYSTEM_PROMPTS = {
    "explain": "Explain the supplied code clearly. Describe its purpose, flow, important variables/functions, and complexity when possible. Do not claim to execute it.",
    "review": "Review the supplied code for correctness, readability, maintainability, performance, and security. Separate confirmed observations from potential concerns. Give actionable suggestions.",
    "debug": "Inspect the supplied code for likely bugs, edge cases, and failure points. Explain why each issue may occur and show a corrected snippet when practical. Do not claim to execute the code.",
    "improve": "Suggest practical improvements to the supplied code. Preserve its intended behavior. Provide a revised version and explain the most important changes.",
}


def local_analysis(req: AnalyzeRequest) -> str:
    code = req.code
    lines = code.splitlines()
    nonempty = [line for line in lines if line.strip()]
    findings = []
    if len(code) > 5000:
        findings.append("- The snippet is fairly long; consider reviewing it in smaller functions or modules.")
    if re.search(r"\b(eval|exec)\s*\(", code):
        findings.append("- Potential security concern: dynamic execution (`eval`/`exec`) can run untrusted input.")
    if re.search(r"password\s*=\s*['\"]", code, re.I):
        findings.append("- Possible hard-coded credential: move secrets to environment variables or a secret manager.")
    if re.search(r"except\s*:\s*(pass)?", code):
        findings.append("- Broad exception handling detected; catch specific exceptions and log useful context.")
    if re.search(r"TODO|FIXME", code, re.I):
        findings.append("- TODO/FIXME marker found; confirm the unfinished behavior before release.")
    if req.mode == "explain":
        return (
            f"## What this snippet contains\n"
            f"- Language: {req.language}\n- Total lines: {len(lines)}\n"
            f"- Non-empty lines: {len(nonempty)}\n\n"
            "## How to understand it\n"
            "1. Identify the entry point (top-level statements, main method, or exported function).\n"
            "2. Trace inputs into each function or method.\n"
            "3. Follow the returned values and any state changes.\n\n"
            "This local mode provides structural guidance only. Configure an LLM provider for a code-specific natural-language explanation."
        )
    if req.mode == "debug":
        return "## Potential debugging checks\n" + ("\n".join(findings) if findings else "- No common risk pattern was detected by the lightweight local scanner.") + (
            "\n\n## Next steps\n- Test empty, boundary, and invalid inputs.\n- Check null/None values and error paths.\n- Add a focused unit test for each suspected issue.\n\nThis is a heuristic scan, not program execution or proof that the code is bug-free."
        )
    if req.mode == "improve":
        return "## Improvement checklist\n- Split large functions into small, single-purpose units.\n- Use descriptive names and consistent formatting.\n- Validate external inputs at the boundary.\n- Add tests for normal, boundary, and failure cases.\n" + (
            "\n## Detected considerations\n" + "\n".join(findings) if findings else "\n## Detected considerations\n- No common risk pattern was detected by the lightweight local scanner."
        ) + "\n\nA configured LLM can provide a rewritten version tailored to this snippet."
    return "## Review summary\n" + (
        "\n".join(findings) if findings else "- No common risk pattern was detected by the lightweight local scanner."
    ) + (
        f"\n\n## Basic metrics\n- Lines: {len(lines)}\n- Non-empty lines: {len(nonempty)}\n- Characters: {len(code)}"
        "\n\n## Recommended checks\n- Run the project's formatter and linter.\n- Add unit tests for edge cases.\n- Validate inputs and handle expected errors explicitly."
        "\n\nThis local scanner is intentionally lightweight; it does not prove correctness."
    )


async def llm_analysis(req: AnalyzeRequest) -> str | None:
    api_key = os.getenv("LLM_API_KEY", "").strip()
    base_url = os.getenv("LLM_BASE_URL", "https://api.openai.com/v1").rstrip("/")
    model = os.getenv("LLM_MODEL", "gpt-4o-mini")
    if not api_key:
        return None
    payload = {
        "model": model,
        "temperature": 0.2,
        "messages": [
            {"role": "system", "content": SYSTEM_PROMPTS[req.mode]},
            {"role": "user", "content": f"Language: {req.language}\n\nCode:\n```\n{req.code}\n```"},
        ],
    }
    async with httpx.AsyncClient(timeout=60) as client:
        response = await client.post(
            f"{base_url}/chat/completions",
            headers={"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"},
            json=payload,
        )
        response.raise_for_status()
        data = response.json()
        return data["choices"][0]["message"]["content"]


@app.get("/health")
async def health():
    return {"status": "ok", "llm_configured": bool(os.getenv("LLM_API_KEY", "").strip())}


@app.post("/analyze", response_model=AnalyzeResponse)
async def analyze(req: AnalyzeRequest):
    try:
        result = await llm_analysis(req)
        provider = "llm"
        if not result:
            result = local_analysis(req)
            provider = "local"
        return AnalyzeResponse(mode=req.mode, language=req.language, result=result, provider=provider)
    except httpx.HTTPStatusError as exc:
        raise HTTPException(status_code=502, detail=f"LLM provider returned HTTP {exc.response.status_code}. Check provider settings.") from exc
    except (httpx.HTTPError, KeyError, IndexError, TypeError) as exc:
        raise HTTPException(status_code=502, detail="Could not get a valid response from the LLM provider. Check the base URL, key, and model.") from exc
