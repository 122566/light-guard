import sys as _sys

if _sys.version_info[:2] not in ((3,12),(3,13),(3,14)):
    raise RuntimeError("请联系安装商更新灯具守护以适配当前 Python 版本")
if _sys.version_info[:2] == (3, 14):
    from .py314 import __pyarmor__  # noqa: F401
elif _sys.version_info[:2] >= (3, 13):
    from .py313 import __pyarmor__  # noqa: F401
else:
    from .py312 import __pyarmor__  # noqa: F401
