# 灯具守护 · Mesh Guard

适用于 Home Assistant 的米家智能灯具离线监测与供电回路修复集成。

## 安装和激活

首次安装可以使用安装人员提供的 Windows 部署助手。如果已有 HACS，可以在自定义仓库添加 [GitHub 仓库](https://github.com/122566/light-guard)，类别选择 Integration。手动安装时，请将本仓库的 `custom_components/mesh_guard` 完整放入 HA 配置目录的 `custom_components`，然后重启 Home Assistant。

进入「设置 → 设备与服务 → 添加集成」，搜索「灯具守护」。向安装人员提供设备识别码并填写对应的授权码。尚未接入 Xiaomi Home 时也可以先完成安装和激活。

## 第一次使用

1. 在引导页按提示登录小米官方账号，选择正确的家庭。再次检查 HA 中是否能看到对应的设备。
2. 在「回路」中新建回路，按房间或名称搜索实际供电的开关，选择按键和灯具。每盏灯只能分配给一条回路。未接线的按键可以跳过。
3. 选择已匹配的配方，或根据指引学习日常、普通、恢复日常三种状态下的变化。配方保存在当前家庭的 HA 中。验证会实际断开并恢复供电，请先确认回路上只有适合此操作的灯具。
4. 在现场确认继电器断开、吸合后再保存配方。未配置配方的回路只监测和告警。可在「设置」调整修复时间窗和企业微信通知。

## 更新

HA 管理员可在灯具守护的「总览」点击「集成更新」，也可从「设置」顶部进入。点击「检查更新」，系统会比较 Gitee、GitHub 和备用分发站的签名版本。同一版本优先从 Gitee 下载，一个来源不可用时自动切换。无需登录代码仓库。

确认版本和更新说明后点击「安装更新」。安装前会备份旧版，保留授权、回路和配方。请选择方便短暂停止自动化的时间，单独确认「重启 HA」。重启完成后刷新页面，核对版本号。

如果 HA 无法联网，或 0.6.14、0.6.15 检查不到新版，请在手机或电脑下载 [Gitee 签名更新包](https://raw.giteeusercontent.com/apollo1018/ha-mesh-guard/raw/main/updates/mesh_guard-0.6.16.zip) 或 [GitHub 签名更新包](https://raw.githubusercontent.com/122566/light-guard/main/updates/mesh_guard-0.6.16.zip)。打开「灯具守护 → 设置 → 集成更新 → 选择离线包」，选择原 ZIP 文件，无需解压。早于 0.6.14 的版本请先用部署助手升级。

- [Gitee 发布仓库](https://gitee.com/apollo1018/ha-mesh-guard)
- [GitHub 发布仓库](https://github.com/122566/light-guard)
- [反馈问题](https://github.com/122566/light-guard/issues)

反馈时请附 HA Core、集成版本和操作步骤。请遮盖账号、授权码、设备识别码、Webhook 及家庭隐私信息。

本软件为商业授权软件。未经授权不得复制、逆向或二次分发。
