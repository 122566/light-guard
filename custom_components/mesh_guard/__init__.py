import sys
from importlib import import_module

try:
    if sys.version_info[:2] not in ((3,12),(3,13),(3,14)):
        raise RuntimeError("当前 Python 版本需要更新灯具守护")
    _module = import_module(f"._py3{sys.version_info.minor}", __package__)
    async_setup_entry = _module.async_setup_entry
    async_unload_entry = _module.async_unload_entry
except Exception as error:
    _reason = type(error).__name__
    async def async_setup_entry(hass, entry):
        from homeassistant.components import persistent_notification
        from homeassistant.const import __version__
        from homeassistant.exceptions import ConfigEntryError
        msg = (f"灯具守护无法加载（{_reason}）。HA Core {__version__}，"
               f"Python {sys.version_info.major}.{sys.version_info.minor}。"
               "若刚升级系统，请联系安装商更新灯具守护，请勿删除集成。")
        persistent_notification.async_create(hass, msg, title="灯具守护", notification_id="mesh_guard_compat")
        raise ConfigEntryError(msg)
