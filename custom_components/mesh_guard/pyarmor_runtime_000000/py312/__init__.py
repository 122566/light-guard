from importlib import import_module
from importlib.machinery import EXTENSION_SUFFIXES
from platform import machine
import sys

_arch = machine().lower()
_arch = {"amd64": "x86_64", "arm64": "aarch64"}.get(_arch, _arch)
if sys.platform != "linux" or _arch not in ("x86_64", "aarch64"):
    raise ImportError("灯具守护需要 64 位 Linux（x86_64 或 ARM64）")
_abi = " ".join(EXTENSION_SUFFIXES + [getattr(sys.implementation, "_multiarch", "") or ""]).lower()
_order = ("alpine", "linux") if "musl" in _abi else ("linux", "alpine")
try:
    _runtime = import_module(f".{_order[0]}_{_arch}.pyarmor_runtime", __package__)
except (ImportError, OSError):
    _runtime = import_module(f".{_order[1]}_{_arch}.pyarmor_runtime", __package__)
__pyarmor__ = _runtime.__pyarmor__
