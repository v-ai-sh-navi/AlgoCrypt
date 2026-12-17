
import ast
import os
import re
import subprocess
import sys
import tempfile

from .config import s

ALLOWED = {
    "json", "math", "statistics", "datetime", "time",
    "decimal", "re", "requests", "httpx"
}

BLOCK = [
    "os.system",
    "subprocess.",
    "socket.",
    "eval(",
    "exec(",
    "__import__("
]

# Detect common errors that code may print without raising an exception.
ERROR_PATTERN = re.compile(
    r"(?im)^\s*(?:error|exception|traceback)\s*:"
)


def run(code):
    if len(code.encode("utf-8")) > s.max_bytes:
        return {
            "passed": False,
            "stage": "precheck",
            "error": "Code exceeds size limit"
        }

    try:
        tree = ast.parse(code)
        imports = []

        for node in ast.walk(tree):
            if isinstance(node, ast.Import):
                imports.extend(a.name for a in node.names)
            elif isinstance(node, ast.ImportFrom):
                imports.append(node.module or "")

        bad = [
            name for name in imports
            if name.split(".")[0] not in ALLOWED
        ]

        if bad:
            return {
                "passed": False,
                "stage": "static-analysis",
                "error": f"Disallowed imports: {bad}"
            }

        if any(item in code for item in BLOCK):
            return {
                "passed": False,
                "stage": "static-analysis",
                "error": "Blocked operation detected"
            }

    except SyntaxError as e:
        return {
            "passed": False,
            "stage": "syntax",
            "error": f"{e.msg} at line {e.lineno}"
        }

    with tempfile.TemporaryDirectory() as directory:
        script_path = os.path.join(directory, "snippet.py")

        with open(script_path, "w", encoding="utf-8") as file:
            file.write(code)

        env = {
            key: os.environ[key]
            for key in (
                "PATH", "SYSTEMROOT", "WINDIR",
                "TEMP", "TMP", "SYSTEMDRIVE",
                "COMSPEC", "PATHEXT"
            )
            if key in os.environ
        }

        env["PYTHONIOENCODING"] = "utf-8"

        try:
            result = subprocess.run(
                [sys.executable, "-I", script_path],
                cwd=directory,
                env=env,
                capture_output=True,
                text=True,
                encoding="utf-8",
                errors="replace",
                timeout=s.timeout,
                stdin=subprocess.DEVNULL
            )

            stdout = result.stdout[-5000:]
            stderr = result.stderr[-5000:]

            # A zero exit code alone is not enough.
            reported_error = bool(
                ERROR_PATTERN.search(stdout)
                or ERROR_PATTERN.search(stderr)
            )

            passed = result.returncode == 0 and not reported_error

            error = None

            if not passed:
                error = (
                    stderr[-2000:]
                    or stdout[-2000:]
                    or f"Process exited with code {result.returncode}"
                )

                if reported_error and result.returncode == 0:
                    error = (
                        "The script printed an error but exited normally. "
                        "Treating this execution as failed.\n" + error
                    )

            return {
                "passed": passed,
                "stage": "execution",
                "exit_code": result.returncode,
                "stdout": stdout,
                "stderr": stderr,
                "error": error
            }

        except subprocess.TimeoutExpired:
            return {
                "passed": False,
                "stage": "execution",
                "error": f"Execution timed out after {s.timeout} seconds"
            }

        except Exception as e:
            return {
                "passed": False,
                "stage": "execution",
                "error": f"{type(e).__name__}: {str(e)}"
            }
