/* Mesh Guard 灯具守护 — Apple 风格面板（原生 WebComponent，零外部依赖）
 *
 * 关键实现说明：
 * - 本组件以 embed_iframe + Shadow DOM 方式嵌入 HA。Shadow DOM 内 :root / body
 *   选择器均不命中，因此所有 CSS 自定义属性一律定义在 :host 上，基础排版
 *   （背景、文字色、字体栈、min-height）也直接写在 :host。
 * - 暗色：prefers-color-scheme 媒体查询切换同一组变量；另提供 theme="dark|light"
 *   属性作为强制覆盖（与媒体查询共用同一份变量定义）。
 */
/* global customElements, HTMLElement */

const DOMAIN = "mesh_guard";
const PANEL_VERSION = "0.6.16";
const CONTACT_URL = location.protocol==="file:" ?
  new URL("contact.png",document.currentScript?.src || location.href).href : "/api/mesh_guard/contact.png";

/* ---------------- 主题变量 ---------------- */
const VARS_LIGHT = `
  --bg:#f2f2f7; --card:#ffffff; --card2:#f6f6f9;
  --fill:rgba(120,120,128,.12); --fill2:rgba(120,120,128,.20);
  --text:#191b20; --text2:#565b66; --text3:#69707e;
  --accent:#0067d9; --accent-press:#0062d0; --accent-bg:rgba(0,122,255,.11);
  --green:#167343; --green-bg:rgba(52,199,89,.14);
  --orange:#a85400; --orange-bg:rgba(255,149,0,.14);
  --red:#c92f29; --red-bg:rgba(255,59,48,.11);
  --purple:#af52de; --purple-bg:rgba(175,82,222,.13);
  --gray:#8e8e93; --gray-bg:rgba(120,120,128,.15);
  --sep:rgba(60,60,67,.10); --sep2:rgba(60,60,67,.18);
  --shadow:0 .5px 2px rgba(0,0,0,.04), 0 10px 28px rgba(0,0,0,.06);
  --shadow-pop:0 12px 44px rgba(0,0,0,.16);
  --toast-bg:rgba(28,28,30,.94); --toast-text:#f7f7f9;
`;
const VARS_DARK = `
  --bg:#000000; --card:#1c1c1e; --card2:#2c2c2e;
  --fill:rgba(120,120,128,.20); --fill2:rgba(120,120,128,.30);
  --text:#f2f2f7; --text2:#c3c5cc; --text3:#abb1bd;
  --accent:#0a84ff; --accent-press:#3b9bff; --accent-bg:rgba(10,132,255,.20);
  --green:#30d158; --green-bg:rgba(48,209,88,.16);
  --orange:#ff9f0a; --orange-bg:rgba(255,159,10,.16);
  --red:#ff453a; --red-bg:rgba(255,69,58,.15);
  --purple:#bf5af2; --purple-bg:rgba(191,90,242,.18);
  --gray:#98989d; --gray-bg:rgba(120,120,128,.22);
  --sep:rgba(84,84,88,.42); --sep2:rgba(84,84,88,.60);
  --shadow:0 .5px 2px rgba(0,0,0,.5), 0 10px 28px rgba(0,0,0,.34);
  --shadow-pop:0 12px 44px rgba(0,0,0,.55);
  --toast-bg:rgba(238,238,243,.95); --toast-text:#1c1c1e;
`;

/* ---------------- 样式 ---------------- */
const CSS = `
:host { ${VARS_LIGHT}
  --r:18px; --r-s:12px; --nav-h:54px;
  display:block; min-height:100vh; background:var(--bg); color:var(--text);
  font-family:-apple-system, BlinkMacSystemFont, "SF Pro Text", "PingFang SC",
    "HarmonyOS Sans SC", "Microsoft YaHei", "Segoe UI", sans-serif;
  font-size:15px; line-height:1.5; -webkit-font-smoothing:antialiased;
  text-rendering:optimizeLegibility;
}
@media (prefers-color-scheme: dark) { :host { ${VARS_DARK} } }
:host([theme="dark"]) { ${VARS_DARK} }
:host([theme="light"]) { ${VARS_LIGHT} }

*, *:before, *:after { box-sizing:border-box; -webkit-tap-highlight-color:transparent; }
button { font:inherit; color:inherit; }
button:focus-visible, input:focus-visible { outline:2px solid var(--accent); outline-offset:2px; }
svg { display:block; }

.app { max-width:760px; margin:0 auto; padding:0 16px calc(var(--nav-h) + 36px + env(safe-area-inset-bottom)); }
@media (min-width:641px) { .app { padding-bottom:72px; } }

/* 顶部大标题 */
.hd { padding:26px 2px 4px; }
.hd-top { display:flex; align-items:center; gap:10px; }
.logo { width:38px; height:38px; border-radius:11px; color:#fff;
  background:linear-gradient(140deg,#2f9bff 0%,#0065e0 100%);
  display:flex; align-items:center; justify-content:center;
  box-shadow:0 5px 14px rgba(0,110,255,.30); }
.logo svg { width:22px; height:22px; }
.hd-site { font-size:13px; font-weight:600; color:var(--text2);
  background:var(--fill); border-radius:999px; padding:5px 12px; }
.hd h1 { font-size:34px; font-weight:800; letter-spacing:.2px; margin:12px 0 2px; }
.hd .sub { color:var(--text2); font-size:13.5px; display:flex; align-items:center; gap:6px; flex-wrap:wrap; }
.hd .sub .ldot { width:7px; height:7px; border-radius:50%; background:var(--green); flex-shrink:0; }
.hd .sub .ldot.warn { background:var(--orange); }

/* 分段标签（桌面/平板） */
.tabs { display:flex; gap:3px; background:var(--fill); padding:3px; border-radius:14px;
  margin:18px auto 22px; width:max-content; max-width:100%; overflow-x:auto; }
.tabs button { border:0; background:transparent; color:var(--text2); font-weight:600; font-size:14px;
  min-height:38px; padding:7px 20px; border-radius:11px; cursor:pointer; white-space:nowrap;
  transition:background .16s, color .16s, box-shadow .16s; }
.tabs button.on { background:var(--card); color:var(--text); box-shadow:0 2px 8px rgba(0,0,0,.10), 0 .5px 1px rgba(0,0,0,.05); }

/* 底部导航（手机） */
.bnav { display:none; }
@media (max-width:640px) {
  .tabs { display:none; }
  .bnav { display:flex; position:fixed; left:0; right:0; bottom:0; z-index:40;
    height:calc(var(--nav-h) + env(safe-area-inset-bottom));
    padding:5px 6px calc(5px + env(safe-area-inset-bottom));
    background:var(--card); background:color-mix(in srgb, var(--card) 84%, transparent);
    backdrop-filter:blur(22px) saturate(160%); -webkit-backdrop-filter:blur(22px) saturate(160%);
    border-top:.5px solid var(--sep); }
  .bnav button { flex:1; border:0; background:none; color:var(--text3); cursor:pointer;
    font-size:10px; font-weight:500; display:flex; flex-direction:column; align-items:center;
    justify-content:center; gap:3px; min-height:44px; border-radius:12px; }
  .bnav button.on { color:var(--accent); }
  .bnav button:active { background:var(--fill); }
  .bnav svg { width:23px; height:23px; }
}

/* 视图切换淡入 */
.view.fade { animation:vin .3s ease both; }
@keyframes vin { from { opacity:0; transform:translateY(7px); } }

/* 卡片 */
.card { background:var(--card); border-radius:var(--r); box-shadow:var(--shadow);
  border:.5px solid var(--sep); padding:18px; margin-bottom:16px; }
.card h3 { margin:0 0 12px; font-size:17px; font-weight:700; letter-spacing:.1px; }
.card .hint { color:var(--text2); font-size:12.5px; margin-top:10px; line-height:1.5; }

/* 统计卡 */
.stats { display:grid; grid-template-columns:repeat(4,1fr); gap:12px; margin-bottom:16px; }
@media (max-width:640px) { .stats { grid-template-columns:repeat(2,1fr); } }
.stat { background:var(--card); border-radius:var(--r); box-shadow:var(--shadow);
  border:.5px solid var(--sep); padding:14px 16px; }
.stat .ic { width:34px; height:34px; border-radius:10px; display:flex; align-items:center; justify-content:center; }
.stat .ic svg { width:19px; height:19px; }
.stat .num { font-size:28px; font-weight:800; letter-spacing:-.5px; margin-top:10px; line-height:1.1; }
.stat .lbl { color:var(--text2); font-size:12.5px; margin-top:2px; }
.ic-blue { background:var(--accent-bg); color:var(--accent); }
.ic-green { background:var(--green-bg); color:var(--green); }
.ic-orange { background:var(--orange-bg); color:var(--orange); }
.ic-red { background:var(--red-bg); color:var(--red); }
.ic-purple { background:var(--purple-bg); color:var(--purple); }
.ic-gray { background:var(--gray-bg); color:var(--gray); }

/* 徽标 */
.bd { display:inline-flex; align-items:center; gap:5px; font-size:12px; font-weight:600;
  padding:4px 10px; border-radius:999px; white-space:nowrap; line-height:1.35; }
.bd .d { width:6px; height:6px; border-radius:50%; background:currentColor; flex-shrink:0; }
.bd.pulse .d { animation:pulse 1.15s ease-in-out infinite; }
@keyframes pulse { 50% { opacity:.35; transform:scale(.8); } }
.b-green { background:var(--green-bg); color:var(--green); }
.b-orange { background:var(--orange-bg); color:var(--orange); }
.b-red { background:var(--red-bg); color:var(--red); }
.b-blue { background:var(--accent-bg); color:var(--accent); }
.b-purple { background:var(--purple-bg); color:var(--purple); }
.b-gray { background:var(--gray-bg); color:var(--gray); }

/* 按钮 */
.btn { display:inline-flex; align-items:center; justify-content:center; gap:6px;
  border:0; font-weight:600; font-size:14px; min-height:40px; padding:8px 20px;
  border-radius:999px; background:var(--accent); color:#fff; cursor:pointer;
  transition:transform .12s ease, background .15s, opacity .15s; user-select:none; }
.btn:hover { background:var(--accent-press); }
.btn:active { transform:scale(.96); }
.btn[disabled] { opacity:.4; pointer-events:none; }
.btn svg { width:16px; height:16px; }
.btn.tint { background:var(--accent-bg); color:var(--accent); }
.btn.tint:hover { background:color-mix(in srgb, var(--accent) 20%, transparent); }
.btn.gray { background:var(--fill); color:var(--text); }
.btn.gray:hover { background:var(--fill2); }
.btn.red { background:var(--red-bg); color:var(--red); }
.btn.red:hover { background:color-mix(in srgb, var(--red) 20%, transparent); }
.btn.redsolid { background:var(--red); color:#fff; }
.btn.redsolid:hover { background:color-mix(in srgb, var(--red) 85%, #000); }
.btn.sm { min-height:36px; padding:6px 15px; font-size:13px; }
.btn.sm svg { width:14px; height:14px; }
.btn.block { width:100%; min-height:50px; font-size:16px; }
.btn.xl { min-height:46px; font-size:15px; }

/* 列表行 */
.li { display:flex; align-items:center; gap:12px; padding:12px 0;
  border-bottom:.5px solid var(--sep); min-height:44px; }
.li:last-child { border-bottom:0; }
.li .main { flex:1; min-width:0; }
.li .tt { font-weight:600; font-size:14.5px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.li .ds { color:var(--text2); font-size:12.5px; margin-top:1px;
  overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.acts { display:flex; gap:8px; flex-shrink:0; flex-wrap:wrap; justify-content:flex-end; }

/* 表单控件 */
.inp { width:100%; font:inherit; font-size:15px; color:var(--text);
  background:var(--card2); border:1px solid var(--sep2); border-radius:var(--r-s);
  padding:10px 14px; min-height:44px; outline:none;
  transition:border-color .15s, box-shadow .15s, background .15s; }
.inp::placeholder { color:var(--text3); }
.inp:focus { border-color:var(--accent); background:var(--card);
  box-shadow:0 0 0 3.5px var(--accent-bg); }
input[type="number"].inp { text-align:center; }
input[type="time"].inp { text-align:center; padding:10px 8px; }
.f-lb { display:block; margin:14px 0 6px; font-size:13px; color:var(--text2); font-weight:600; }

/* iOS 开关 */
.sw { position:relative; width:52px; height:32px; flex-shrink:0; cursor:pointer; display:inline-block; }
.sw input { position:absolute; opacity:0; inset:0; margin:0; cursor:pointer; }
.sw i { position:absolute; inset:0; border-radius:999px; background:var(--fill2); transition:background .2s; pointer-events:none; }
.sw i:before { content:""; position:absolute; width:28px; height:28px; left:2px; top:2px;
  background:#fff; border-radius:50%; transition:transform .2s;
  box-shadow:0 2px 6px rgba(0,0,0,.22), 0 .5px 1px rgba(0,0,0,.1); }
.sw input:checked + i { background:var(--green); }
.sw input:checked + i:before { transform:translateX(20px); }

/* 大号分段控件 */
.seg { display:flex; background:var(--fill); border-radius:16px; padding:4px; gap:4px; }
.seg button { flex:1; min-height:56px; border:0; border-radius:12px; background:transparent;
  color:var(--text2); font-weight:600; font-size:14px; cursor:pointer; padding:8px 6px;
  display:flex; flex-direction:column; align-items:center; justify-content:center; gap:2px;
  transition:background .16s, color .16s, box-shadow .16s, transform .12s; }
.seg button:active { transform:scale(.97); }
.seg button.on { background:var(--card); color:var(--text); box-shadow:0 2px 10px rgba(0,0,0,.12); }
.seg button small { font-size:11px; font-weight:500; color:var(--text3); }
.seg button.on small { color:var(--text2); }

/* 分类 chips 按钮组 */
.chips { display:flex; flex-wrap:wrap; gap:8px; }
.chip-b { min-height:36px; padding:6px 15px; border-radius:999px; cursor:pointer;
  border:1px solid var(--sep2); background:var(--card); color:var(--text2);
  font:inherit; font-size:13px; font-weight:600; transition:all .13s; }
.chip-b:hover { border-color:var(--accent); color:var(--accent); }
.chip-b:active { transform:scale(.95); }
.chip-b.on { background:var(--accent); border-color:var(--accent); color:#fff; }
.chip-b.on-auto { background:var(--fill2); border-color:transparent; color:var(--text); }

/* 组标题（可折叠） */
.gt { display:flex; align-items:center; gap:8px; margin:22px 2px 10px; padding:6px 2px;
  font-size:13px; font-weight:700; color:var(--text2); letter-spacing:.3px;
  min-height:36px; border:0; background:none; width:100%; cursor:pointer; text-align:left; }
.gt .cnt { background:var(--fill); border-radius:999px; padding:2px 10px; font-size:11.5px; font-weight:600; }
.gt .chev { margin-left:auto; color:var(--text3); transition:transform .18s; }
.gt .chev svg { width:16px; height:16px; }
.gt.closed .chev { transform:rotate(-90deg); }
div.gt { cursor:default; }

/* 设备卡 */
.dev { padding:16px 18px; }
.dev .top { display:flex; gap:12px; align-items:flex-start; }
.dev .dic { width:42px; height:42px; border-radius:12px; display:flex; align-items:center;
  justify-content:center; flex-shrink:0; }
.dev .dic svg { width:22px; height:22px; }
.dev .nm { font-weight:700; font-size:15.5px; display:flex; align-items:center; gap:6px; flex-wrap:wrap; }
.dev .meta { color:var(--text2); font-size:12.5px; margin-top:2px; }
.dev .rsn { color:var(--text3); font-size:12px; margin-top:3px; line-height:1.45; }
.dev .cls-row { margin-top:14px; padding-top:12px; border-top:.5px solid var(--sep);
  display:flex; align-items:center; gap:8px; flex-wrap:wrap; }
.dev .cls-lb { font-size:12px; color:var(--text3); font-weight:600; }

/* 回路卡 */
.ckt .ckt-top { display:flex; gap:12px; align-items:flex-start; }
.ckt .cic { width:42px; height:42px; border-radius:12px; display:flex; align-items:center;
  justify-content:center; flex-shrink:0; background:var(--accent-bg); color:var(--accent); }
.ckt .cic svg { width:22px; height:22px; }
.ckt .nm { font-weight:700; font-size:16px; }
.ckt .meta { color:var(--text2); font-size:12.5px; margin-top:3px; }
.ckt .lights { display:flex; flex-wrap:wrap; gap:6px; margin-top:10px; }
.lchip { display:inline-flex; align-items:center; gap:5px; background:var(--card2);
  border:.5px solid var(--sep); border-radius:999px; padding:5px 11px; font-size:12.5px; color:var(--text2); }
.lchip svg { width:13px; height:13px; color:var(--text3); }
.ckt .ft { display:flex; align-items:center; gap:8px; flex-wrap:wrap;
  border-top:.5px solid var(--sep); margin-top:14px; padding-top:13px; }
.ckt .ft .acts { flex-shrink:1; }
.ckt .urg { display:flex; align-items:center; gap:9px; margin-right:auto; min-height:36px; }
.ckt .urg span { font-size:13px; font-weight:600; color:var(--text2); }


/* 选择行（向导 radio / checkbox） */
.pick { display:flex; align-items:center; gap:12px; padding:13px 14px; border-radius:14px;
  cursor:pointer; min-height:56px; border:1px solid var(--sep2); background:var(--card);
  margin-bottom:9px; transition:border-color .13s, background .13s, transform .12s; width:100%; text-align:left; }
.pick:active { transform:scale(.985); }
.pick.on { border-color:var(--accent); background:var(--accent-bg); }
.pick .box { width:24px; height:24px; border-radius:50%; border:1.5px solid var(--sep2);
  display:flex; align-items:center; justify-content:center; color:#fff; flex-shrink:0; transition:all .13s; }
.pick .box svg { width:13px; height:13px; opacity:0; }
.pick.on .box { background:var(--accent); border-color:var(--accent); }
.pick.on .box svg { opacity:1; }
.pick .pm { flex:1; min-width:0; }
.pick .pt { display:block; font-weight:600; font-size:14.5px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.pick .pd { display:block; color:var(--text2); font-size:12px; margin-top:1px;
  overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.pick .pic { width:34px; height:34px; border-radius:10px; background:var(--fill);
  color:var(--text2); display:flex; align-items:center; justify-content:center; flex-shrink:0; }
.pick .pic svg { width:18px; height:18px; }
.pick.on .pic { background:var(--card); color:var(--accent); }

/* 设置行 */
.setrow { display:flex; align-items:center; gap:14px; padding:13px 0; border-bottom:.5px solid var(--sep); }
.setrow:last-child { border-bottom:0; }
.setrow .st { flex:1; min-width:0; }
.setrow .st b { font-size:14.5px; font-weight:600; display:block; }
.setrow .st span { font-size:12px; color:var(--text2); display:block; margin-top:2px; line-height:1.45; }
.setrow .uw { display:flex; align-items:center; gap:7px; flex-shrink:0; }
.setrow .uw .inp { width:92px; min-height:40px; }
.setrow .unit { font-size:12.5px; color:var(--text3); width:16px; }

/* 时间窗编辑 */
.winrow { display:flex; align-items:center; gap:8px; padding:7px 0; }
.winrow .inp { flex:1; min-width:0; }
.winrow .dash { color:var(--text3); font-weight:600; }
.winrow .del { width:38px; height:38px; border-radius:50%; background:var(--red-bg); color:var(--red);
  border:0; flex-shrink:0; display:flex; align-items:center; justify-content:center; cursor:pointer;
  transition:transform .12s; }
.winrow .del:active { transform:scale(.9); }
.winrow .del svg { width:15px; height:15px; }

/* 空态 / 提示 */
.empty { text-align:center; padding:40px 22px; color:var(--text2); }
.empty .eic { width:64px; height:64px; border-radius:20px; background:var(--fill);
  color:var(--text3); display:flex; align-items:center; justify-content:center; margin:0 auto 14px; }
.empty .eic svg { width:30px; height:30px; }
.empty h4 { margin:0 0 6px; color:var(--text); font-size:16.5px; font-weight:700; }
.empty p { margin:0 auto 18px; font-size:13.5px; max-width:420px; line-height:1.6; }
.notice { border-radius:14px; padding:12px 15px; font-size:13.5px; margin-bottom:16px;
  background:var(--accent-bg); color:var(--accent); display:flex; gap:9px; align-items:flex-start; line-height:1.5; }
.notice svg { width:17px; height:17px; flex-shrink:0; margin-top:2px; }
.notice.warn { background:var(--orange-bg); color:var(--orange); }
.notice.err { background:var(--red-bg); color:var(--red); }

/* 骨架屏 */
.sk { border-radius:var(--r); border:.5px solid var(--sep); margin-bottom:16px;
  background:linear-gradient(100deg, var(--card) 30%, var(--card2) 50%, var(--card) 70%);
  background-size:200% 100%; animation:sh 1.4s infinite; }
@keyframes sh { to { background-position:-200% 0; } }

/* 弹层 */
.sheet { position:fixed; inset:0; z-index:60; display:flex; align-items:flex-end; justify-content:center; }
.sheet .mask { position:absolute; inset:0; background:rgba(0,0,0,.38); animation:fin .2s ease; border:0; padding:0; cursor:default; }
.sheet .sbox { position:relative; width:100%; max-width:600px; max-height:88vh; overflow-y:auto;
  background:var(--bg); border-radius:24px 24px 0 0;
  padding:12px 18px calc(22px + env(safe-area-inset-bottom));
  animation:up .3s cubic-bezier(.2,.9,.3,1); box-shadow:var(--shadow-pop); }
@media (min-width:641px) {
  .sheet { align-items:center; padding:24px; }
  .sheet .sbox { border-radius:24px; max-height:84vh; padding:20px 22px 24px; }
}
@keyframes up { from { transform:translateY(44px); opacity:.3; } }
@keyframes fin { from { opacity:0; } }
.grabber { width:38px; height:5px; border-radius:999px; background:var(--text3); margin:2px auto 14px; }
@media (min-width:641px) { .grabber { display:none; } }
.sheet h2 { margin:0 0 4px; font-size:20px; font-weight:800; }
.sheet .sheet-sub { color:var(--text2); font-size:13px; margin-bottom:14px; }
.sheet .ft-btns { display:flex; gap:10px; margin-top:16px; }
.sheet .ft-btns .btn { flex:1; }

/* 确认框 */
.cf .sbox { max-width:330px; text-align:center; padding:24px 20px 16px; background:var(--card); }
.cf h2 { font-size:17px; }
.cf .cf-body { color:var(--text2); font-size:13.5px; margin:8px 0 18px; line-height:1.55; }
.cf .cf-btns { display:flex; gap:10px; }
.cf .cf-btns .btn { flex:1; }

/* 修复流水 */
.logline { display:flex; gap:10px; padding:9px 2px; border-bottom:.5px solid var(--sep);
  font-size:13px; align-items:flex-start; }
.logline:last-child { border-bottom:0; }
.logline .ln { width:20px; height:20px; border-radius:50%; background:var(--fill); color:var(--text2);
  font-size:11px; font-weight:700; display:flex; align-items:center; justify-content:center;
  flex-shrink:0; margin-top:1px; }
.res-banner { border-radius:14px; padding:13px 15px; display:flex; align-items:center; gap:10px;
  font-weight:700; font-size:14.5px; margin-bottom:12px; }
.res-banner svg { width:20px; height:20px; }
.res-banner.ok { background:var(--green-bg); color:var(--green); }
.res-banner.err { background:var(--red-bg); color:var(--red); }
.res-banner.warn { background:var(--orange-bg); color:var(--orange); }
.res-banner small { margin-left:auto; font-weight:600; font-size:12.5px; opacity:.85; }

/* 小号 chips（设备卡分类组 / 筛选行） */
.chip-b.xs { min-height:32px; padding:4px 11px; font-size:12px; }
.frow { display:flex; gap:8px; flex-wrap:wrap; margin:2px 0 6px; }
.link-b { border:0; background:none; color:var(--accent); font:inherit; font-size:13px;
  font-weight:600; cursor:pointer; padding:6px 4px; display:inline-flex; align-items:center; gap:4px; }
.link-b svg { width:14px; height:14px; }

/* 自定义分类（灰蓝） */
:host { --steel:#6d7f96; --steel-bg:rgba(109,127,150,.16); }
.ic-steel { background:var(--steel-bg); color:var(--steel); }
.b-steel { background:var(--steel-bg); color:var(--steel); }

/* 房间分组标题（加强层级） */
.gt.room { background:var(--fill); border-radius:12px; padding:8px 12px;
  font-size:14px; color:var(--text); margin:18px 2px 10px; }
.gt.room .cnt { background:var(--card); }

/* 全局控制下的禁用开关 */
.sw input:disabled + i { opacity:.55; }
.ckt .urg em { font-style:normal; color:var(--text3); font-size:11px; margin-left:2px; }

/* 任务运行徽标的计时数字 */
[data-el] { font-variant-numeric:tabular-nums; font-weight:700; }

/* 配方库 */
.prow { display:flex; align-items:flex-start; gap:12px; padding:13px 0; border-bottom:.5px solid var(--sep); }
.prow:last-child { border-bottom:0; }
.prow .pm { flex:1; min-width:0; }
.prow .pmodel { font-weight:700; font-size:14.5px; word-break:break-all; }
.prow .pnote { color:var(--text2); font-size:12px; margin-top:3px; line-height:1.5; }
.prow .pparams { color:var(--text3); font-size:12px; margin-top:3px; line-height:1.5; word-break:break-all; }
.mrow { display:flex; gap:10px; padding:10px 0; border-bottom:.5px solid var(--sep); align-items:flex-start; }
.mrow:last-child { border-bottom:0; }
.mrow .mb { flex-shrink:0; margin-top:1px; }
.mrow .mf { color:var(--text2); font-size:13px; line-height:1.55; }

/* 配方向导 / 听声测试 · 设备选择（区域分组 + 点击展开按键） */
.lr-room { font-size:12.5px; color:var(--text2); font-weight:700; margin:14px 2px 7px; display:flex; align-items:center; gap:7px; }
.lr-room .cnt { background:var(--fill); border-radius:999px; padding:1px 9px; font-size:11px; font-weight:600; color:var(--text3); }
.lr-dev { display:flex; align-items:center; gap:9px; width:100%; text-align:left;
  background:var(--card); border:.5px solid var(--sep); border-radius:12px;
  padding:11px 13px; margin-bottom:7px; cursor:pointer; }
.lr-dev.on { border-color:var(--accent); background:var(--accent-bg); }
.lr-dev .nm { font-size:14px; font-weight:700; color:var(--text); flex:1; min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.lr-dev .mt { font-size:10.5px; color:var(--text3); font-family:ui-monospace,"SF Mono",Menlo,Consolas,monospace; flex-shrink:0; }
.lr-dev .chev { color:var(--text3); flex-shrink:0; transition:transform .18s; display:flex; }
.lr-dev.on .chev { transform:rotate(180deg); }
.lr-keys { display:flex; flex-wrap:wrap; gap:7px; padding:1px 2px 9px; }
.lr-keys .chip-b { font-size:12px; min-height:32px; padding:5px 12px; }

/* 选择行禁用态（上电状态页不支持的灯具） */
.pick[disabled] { opacity:.58; cursor:default; }
.pick[disabled]:active { transform:none; }
.pick .cur-v { font-weight:600; color:var(--text2); }

/* 长任务进度 / 结论卡 */
.tprog { text-align:center; padding:20px 10px 10px; }
.tprog .bigspin { width:44px; height:44px; border-width:4px; }
.tprog .els { font-size:36px; font-weight:800; letter-spacing:-.5px; margin-top:16px;
  font-variant-numeric:tabular-nums; }
.tprog .cap { color:var(--text2); font-size:13px; margin-top:8px; line-height:1.65; }
.vd { border-radius:16px; padding:15px 16px; margin-bottom:12px; }
.vd.ok { background:var(--green-bg); }
.vd.warn { background:var(--orange-bg); }
.vd .vh { display:flex; align-items:center; gap:9px; font-weight:800; font-size:16px; }
.vd.ok .vh { color:var(--green); }
.vd.warn .vh { color:var(--orange); }
.vd .vh svg { width:22px; height:22px; flex-shrink:0; }
.vd .vh .vel { margin-left:auto; font-size:12px; font-weight:700; opacity:.85; white-space:nowrap; }
.vd .vm { color:var(--text2); font-size:13px; margin-top:8px; line-height:1.6; }
.logline.reveal { animation:vin .3s ease both; }

/* 危险区 / 设备信息 */
.danger { border:1px solid var(--red); }
.danger h3 { color:var(--red); }
.kv-row { display:flex; align-items:center; gap:12px; padding:11px 0; border-bottom:.5px solid var(--sep); }
.kv-row:last-child { border-bottom:0; }
.kv-row .kl { width:64px; flex-shrink:0; color:var(--text2); font-size:13px; font-weight:600; }
.kv-row .kval { flex:1; min-width:0; font-family:ui-monospace, "SF Mono", Menlo, Consolas, monospace;
  font-size:14px; font-weight:600; letter-spacing:.3px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.reset-warn { display:flex; gap:10px; padding:10px 0; align-items:flex-start; }
.reset-warn svg { width:17px; height:17px; flex-shrink:0; margin-top:2px; }
.reset-warn .wl { font-size:13px; line-height:1.6; }
.reset-warn .wl b { display:block; margin-bottom:2px; }

/* toast */
.toast { position:fixed; left:50%; transform:translateX(-50%); z-index:90;
  bottom:calc(var(--nav-h) + 18px + env(safe-area-inset-bottom));
  background:var(--toast-bg); color:var(--toast-text); padding:11px 20px; border-radius:999px;
  font-size:13.5px; font-weight:600; box-shadow:var(--shadow-pop); animation:tin .25s ease;
  max-width:88vw; text-align:center; display:flex; align-items:center; gap:7px; }
.toast svg { width:15px; height:15px; flex-shrink:0; }
.toast.ok { background:var(--green); color:#fff; }
.toast.err { background:var(--red); color:#fff; }
@media (min-width:641px) { .toast { bottom:32px; } }
@keyframes tin { from { opacity:0; transform:translate(-50%,10px); } }

/* 其他 */
.spin { display:inline-block; width:16px; height:16px; border:2px solid var(--fill2);
  border-top-color:var(--accent); border-radius:50%; animation:rot .8s linear infinite; }
@keyframes rot { to { transform:rotate(360deg); } }
.mono { font-family:ui-monospace, "SF Mono", Menlo, Consolas, monospace; font-size:.92em; }
.his .hic { width:30px; height:30px; border-radius:50%; display:flex; align-items:center;
  justify-content:center; flex-shrink:0; }
.his .hic svg { width:15px; height:15px; }
.his .rt { text-align:right; flex-shrink:0; }
.his .dur { font-size:12.5px; font-weight:600; color:var(--text2); }
.his .mtag { font-size:12px; color:var(--text2); }
:host{--shadow:none;--r:16px;--nav-h:62px;overflow-wrap:anywhere}
.app{max-width:860px}
.hd{padding:26px 0 12px}
.hd h1{font-size:26px;font-weight:700;margin:0}
.hd .sub{margin:10px 0 0;font-size:14px}
.hd-site{margin-left:auto;max-width:40%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.logo{box-shadow:none;background:var(--accent);width:34px;height:34px}
.tabs{margin:10px 0 22px;width:100%;border-radius:12px}
.tabs button{flex:1;min-height:40px;font-size:15px}
.bnav button{font-size:12px;color:var(--text2)}
.btn,.btn.sm{border-radius:11px;min-height:40px;font-size:14px}
.btn:active{transform:none}
.card,.stat{border:0}
.stats{gap:1px;border-radius:var(--r);background:var(--sep);overflow:hidden}
.stats .stat{border-radius:0}
.stat .num{font-variant-numeric:tabular-nums;font-size:26px}
.card .hint,.hint,.sheet .sheet-sub,.pick .pd,.stat .lbl{font-size:14px;line-height:1.55;color:var(--text2)}
.card .acts,.ckt .ft,.mg-title,.mg-title .acts,.sheet .ft-btns{display:flex;align-items:center;flex-wrap:wrap;gap:8px}
.mg-title{justify-content:space-between;margin:0 0 14px}
.mg-title h2,.mg-title h3{margin:0}
.mg-title small{font-size:15px;color:var(--text2);font-weight:500}
.mg-row{margin:12px 0;padding:12px 0;border-top:1px solid var(--sep)}
.mg-back{margin-bottom:14px}
.mg-lesson h3{font-size:18px;margin-bottom:6px}
.mg-lesson p{color:var(--text2);font-size:15px}
.mg-lesson summary{color:var(--accent)}
.mg-match{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-top:18px;padding:16px;border-radius:16px;background:var(--accent-bg)}
.mg-match>div{min-width:120px;flex:1;overflow-wrap:anywhere}
.mg-match small{color:var(--accent);font-size:13px;display:block;font-weight:600;margin-bottom:4px}
.mg-match b{font-size:16px}
.mg-lesson .ft-btns .btn{flex:1 0 auto}
.mg-lesson .ft-btns{margin-top:8px}
.mg-lesson .hint{overflow-wrap:anywhere}
.mg-lesson .contact{display:block;background:white;border-radius:16px;width:210px;max-width:100%;height:auto;margin:14px auto}
.mg-lesson .listen{color:var(--accent);display:flex;align-items:center;gap:8px;margin:20px 0 12px;font-size:14px}
.mg-lesson .listen svg{width:18px;height:18px}
.mg-lesson .ft-btns .btn:only-child{width:100%}
.pick[disabled]{opacity:.75;cursor:default;background:var(--fill)}
.pick[disabled] .box{display:none}
.pick[disabled] .pd{color:var(--text)}
.chip-b.xs{font-size:14px;min-height:42px;white-space:normal;text-align:left}
.sheet .sbox{overscroll-behavior:contain;animation:none;overflow-anchor:none}
.sheet .mask{animation:none}
.sheet .ft-btns{position:sticky;bottom:-24px;background:var(--bg);padding:12px 0 24px;z-index:2}
.sheet .ft-btns .btn{min-width:104px}
.sheet input,.sheet select,.inp{font-size:16px;min-height:44px}
.b-gray{color:var(--text2)}
.bd{max-width:100%;white-space:normal}
.notice,.toast{white-space:normal;overflow-wrap:anywhere}
.toast{max-width:92%;width:max-content;border-radius:14px}
@media(max-width:640px){
 .app{padding-left:14px;padding-right:14px}
 .card{padding:15px}
 .hd{padding-top:17px}
 .hd h1{font-size:23px}
 .btn,.btn.sm,.chip-b.xs{min-height:44px}
 .stats{grid-template-columns:repeat(4,minmax(0,1fr))}
 .stats .stat{padding:13px 4px;text-align:center}
 .stats .stat .ic{margin:auto;width:29px;height:29px}
 .stats .stat .num{font-size:22px;margin-top:7px}
 .stats .stat .lbl{font-size:12px}
 .mg-title h2{font-size:20px}
 .sheet .sbox{max-height:90dvh;padding-inline:15px}
 .sheet .ft-btns{bottom:calc(-22px - env(safe-area-inset-bottom));padding-bottom:calc(16px + env(safe-area-inset-bottom))}
 .sheet .ft-btns .btn{padding-inline:10px}
 .sheet .sbox{background:var(--card2)}
 .sheet .ft-btns{background:var(--card2)}
 .sheet .inp{background:var(--card)}
 .ckt .ft .acts{flex-wrap:wrap}
}
/* 引导和现场操作共用的导航、正文、操作栏。只有正文滚动。 */
.sheet .sbox.flow{
 --pad:clamp(18px,5vw,28px);--link:var(--accent);--primary:#0065d6;
 background:var(--card);padding:0;display:flex;flex-direction:column;
 max-width:526px;max-height:90vh;max-height:90dvh;overflow:hidden;
}
.sheet .sbox.flow-wide{max-width:600px}
.flow-top,.flow-footer{flex:none;padding-inline:var(--pad)}
.flow-top{padding-top:10px}
.flow-nav,.flow-stage,.flow-back,.flow-alt,.flow-title,.flow-option{
 display:flex;align-items:center
}
.flow-nav,.flow-alt{justify-content:space-between;gap:10px}
.flow-back,.flow-plain,.flow-option{
 background:none;border:0;cursor:pointer;color:var(--link);font-size:15px;
 font-weight:550;min-height:44px;line-height:1.45;padding:6px 0
}
.flow-back,.flow-plain{display:inline-flex;align-items:center;gap:5px}
.flow-back{margin-left:-6px;gap:1px;font-size:16px;min-width:56px}
.flow-back svg{width:22px;height:22px;transform:rotate(180deg)}
.flow-back.exit svg{transform:none;width:18px;height:18px;margin:0 5px}
.flow-back:disabled,.flow-plain:disabled{cursor:default;opacity:.5}
.flow-stage{color:var(--text2);font-size:14px;font-weight:550;gap:10px}
.flow-stage b{font-size:14px;color:var(--link);font-weight:600;font-variant-numeric:tabular-nums}
.flow-progress{display:flex;gap:5px;margin-top:5px}
.flow-progress i{height:3px;background:var(--fill2);border-radius:4px;flex:1}
.flow-progress .on{background:var(--accent)}
.flow-main{min-height:0;overflow:auto;overscroll-behavior:contain;overflow-anchor:none;padding:22px var(--pad) 6px;scroll-padding-block:12px}
.flow h2[tabindex="-1"]:focus{outline:none}
.flow-main{scrollbar-width:thin;scrollbar-color:var(--sep2) transparent}
.flow-main .directions span,.flow-main .tip{text-wrap:pretty}
.flow-main .directions strong{white-space:nowrap}
.flow .flow-nav .flow-back,.flow-stage,.flow .flow-plain{white-space:nowrap}
.flow .flow-nav,.flow .flow-alt{flex-wrap:wrap}
.flow .flow-main>.flow-review .li:last-child{border-bottom:0}
.flow-title{gap:12px;margin:0 0 17px}
.flow-title .mark{flex:none;width:42px;height:42px;display:grid;place-items:center;background:var(--accent-bg);color:var(--link);border-radius:13px}
.flow-title .mark svg{width:25px;height:25px}
.flow-title .mark.good{background:var(--green-bg);color:var(--green)}
.sheet .flow h2{font-size:clamp(20px,4.8vw,23px);line-height:1.35;letter-spacing:-.3px;font-weight:700;margin:0}
.flow .directions{list-style:none;margin:0;padding:0;display:grid;gap:11px;counter-reset:instruction}
.directions li{display:flex;align-items:flex-start;gap:11px;counter-increment:instruction;font-size:15px;line-height:1.64}
.directions li:before{content:counter(instruction);flex-shrink:0;display:grid;place-items:center;width:22px;height:22px;border-radius:50%;font-variant-numeric:tabular-nums;font-weight:600;font-size:13px;margin-top:1px;background:var(--fill);color:var(--text2)}
.directions strong{font-weight:650}
.flow .tip{font-size:14px;line-height:1.6;color:var(--text2);margin:14px 0 0}
.flow .btn{transition:none;white-space:normal;line-height:1.4;min-height:46px;padding:10px 14px;text-align:center;font-size:15px;border-radius:13px;max-width:100%}
.flow a{text-decoration:none}
.flow a:focus-visible{outline:2px solid var(--link);outline-offset:2px}
.flow .btn:not(.gray):not(.tint):not(.red){background:var(--primary)}
.flow .btn.tint{color:var(--link)}
.flow .btn:active,.flow-option:active,.flow-back:active,.flow-plain:active{opacity:.72}
.flow .inp{background:var(--card2);min-height:46px}
.flow .notice{margin:14px 0 0}
.hd .sub .mg-health{flex:1 1 120px;line-height:1.5}
.hd .sub .mg-update-link{margin-left:auto;white-space:nowrap}
.mg-update .mg-title{margin:0 0 8px}
.mg-update .hint{margin-bottom:0;line-height:1.55}
.mg-update .sources{margin-top:6px;font-size:13px;color:var(--text2);line-height:1.5}
.mg-update .mg-title h3{margin:0}
.mg-update .acts{margin-top:14px;justify-content:flex-start}
.mg-update .acts .btn{flex:1 1 auto;min-height:44px}
.mg-update .update-notes{white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.6;margin-top:10px}
.mg-update .notice{margin:10px 0 0;overflow-wrap:anywhere}
.mg-update input[hidden]{display:none}
.mg-find{position:relative;display:flex;align-items:center;margin:0 0 13px}
.mg-find>.inp{padding-inline:38px 42px;min-width:0;background:var(--card)}
.mg-find>.inp:focus-visible{outline:none}
.mg-find>.inp::-webkit-search-cancel-button{-webkit-appearance:none}
.mg-find>svg{position:absolute;left:12px;width:18px;height:18px;color:var(--text2);pointer-events:none}
.mg-find button{position:absolute;right:0;width:42px;height:44px;display:grid;place-items:center;
 border:0;background:none;cursor:pointer;color:var(--text2);border-radius:12px}
.mg-find button svg{width:20px;height:20px;padding:2px;background:var(--fill2);border-radius:50%}
.mg-find input:placeholder-shown+button{visibility:hidden}
.flow .mg-find{position:sticky;top:0;z-index:2;background:var(--card);padding:5px 0 7px;margin:-5px 0 1px}
.flow .mg-find>.inp{background:var(--card2)}
.flow .mg-find>.inp:focus{background:var(--card)}
.mg-results{display:flex;align-items:center;gap:12px;flex-wrap:wrap;min-height:32px}
.mg-results .hint{margin:0 auto 0 0}
.mg-results .flow-plain{font-size:14px;min-height:40px;padding:0}
.mg-no-results{text-align:center;padding:28px 8px;color:var(--text2);font-size:15px}
.mg-selected{max-width:45%;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;align-self:center}
@media(min-height:421px){
 .sheet .sbox.flow.mg-choosing{height:min(740px,90vh);height:min(740px,90dvh)}
 .mg-choosing .flow-main{flex:1;scroll-padding-top:64px}
}
@media(max-height:420px){.flow .mg-find{position:relative}}
.flow .flow-cta{display:flex;width:100%;margin:18px 0 0}
.flow .flow-cta svg,.flow-option svg,.flow-plain svg{width:18px;height:18px;flex:none}
.flow-option{gap:10px;text-align:left;width:100%;padding:12px 15px;border-radius:13px;background:var(--fill);justify-content:space-between}
.flow-links{display:grid;margin-top:16px;gap:7px}
.flow-footer{padding-top:14px;padding-bottom:calc(20px + env(safe-area-inset-bottom))}
.flow-actions{display:flex;gap:10px;flex-wrap:wrap;align-items:stretch}
.flow-actions .btn{flex:1 1 auto;padding-inline:12px}
.flow-actions.equal{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))}
.flow-actions.equal .btn{font-size:15px;padding-inline:6px}
.flow-alt{border-top:1px solid var(--sep);margin-top:17px;padding-top:7px;margin-bottom:-9px}
.flow-alt .muted{color:var(--text2)}
.flow-alt .flow-plain:only-child{margin:auto}
.flow-plain .arr{margin-left:-5px}
.flow-plain .arr svg{width:16px}
.flow .question{color:var(--text2);font-weight:500;font-size:14px;margin:0 0 10px}
.flow .flow-device{color:var(--text2);font-size:14px;line-height:1.5;margin:6px 0 15px}
.flow .flow-review{background:var(--card2);margin:14px 0 0;padding:10px 16px}
.flow .mg-match{margin-top:14px}
.flow .mg-match small{color:var(--link)}
.flow .flow-main>.hint:first-child{margin:0 0 10px}
.flow .flow-main p{margin:10px 0 0;line-height:1.65}
.flow .flow-main p+.hint{margin-top:10px}
.flow .flow-main h3{margin:14px 0 0}
.flow [data-k="recipeName"]{margin-bottom:1px}
@media(hover:hover){
 .flow .btn:not(.gray):not(.tint):not(.red):hover{background:#0057bf}
 .flow-option:hover{background:var(--fill2)}
 .flow-plain:hover,.flow-back:hover{text-decoration:underline;text-underline-offset:4px}
}
@media(prefers-color-scheme:dark){:host(:not([theme="light"])) .flow{--link:#77baff}}
:host([theme="dark"]) .flow{--link:#77baff}
@media(max-width:360px){
 .flow .flow-actions.equal .btn{font-size:14px;padding-inline:4px}
 .flow-alt .flow-plain{font-size:14px}
 .flow .flow-title{gap:9px;margin-bottom:14px}
 .flow-main{padding-top:16px}
 .flow-stage{gap:7px}
 .flow-footer{padding-top:10px}
}
@media(max-height:625px){
 .flow .flow-title{margin-bottom:12px}
 .flow .flow-main{padding-top:15px}
 .flow .directions{gap:7px}
 .flow .flow-footer{padding-top:10px}
 .flow .flow-alt{margin-top:12px}
}
@media(max-height:540px){
 .sheet:has(.flow){padding-block:4px}
 .sheet .sbox.flow{max-height:96vh;max-height:96dvh}
 .flow .flow-top{padding-top:2px}
 .flow .flow-main{padding-top:12px}
 .flow .flow-progress{margin-top:0}
 .flow .flow-footer{padding-top:8px;padding-bottom:calc(12px + env(safe-area-inset-bottom))}
 .flow .flow-alt{margin-top:8px;padding-top:2px;margin-bottom:-8px}
}
@media(max-height:420px){
 .sheet .sbox.flow{display:block;overflow-y:auto}
 .flow .flow-main{overflow:visible}
 .flow .flow-top{position:sticky;z-index:3;top:0;background:var(--card);padding-bottom:5px}
}
`;

/* ---------------- 图标（内联 SVG，stroke 风格统一） ---------------- */
const _s = (p) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
const I = {
  house: _s('<path d="m3 10 9-7 9 7v9a2 2 0 0 1-2 2h-5v-7h-4v7H5a2 2 0 0 1-2-2z"/>'),
  download: _s('<path d="M12 3v12m-5-5 5 5 5-5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/>'),
  external: _s('<path d="M6 18 18 6M7 6h11v11"/>'),
  dash: _s('<rect x="3" y="3" width="7.5" height="9" rx="2"/><rect x="13.5" y="3" width="7.5" height="5.5" rx="2"/><rect x="13.5" y="12" width="7.5" height="9" rx="2"/><rect x="3" y="15.5" width="7.5" height="5.5" rx="2"/>'),
  dev: _s('<path d="M9 2v3M15 2v3M9 19v3M15 19v3M5 9H2M5 15H2M22 9h-3M22 15h-3"/><rect x="6" y="6" width="12" height="12" rx="2.5"/>'),
  link: _s('<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>'),
  bolt: _s('<path d="M13 2 4.5 13.5H11L9.5 22 19 10h-6.5L13 2z"/>'),
  gear: _s('<circle cx="12" cy="12" r="3.2"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.2a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.2a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.3h.1a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.2a1.7 1.7 0 0 0 1 1.5h.1a1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9v.1a1.7 1.7 0 0 0 1.5 1h.2a2 2 0 1 1 0 4h-.2a1.7 1.7 0 0 0-1.5 1z"/>'),
  shield: _s('<path d="M12 3 5 6v5c0 4.5 3 8.2 7 10 4-1.8 7-5.5 7-10V6l-7-3z"/><path d="m9 11.6 2.1 2.1 4-4.3"/>'),
  bulb: _s('<path d="M9.5 18h5M10.5 21h3"/><path d="M12 3a6 6 0 0 0-3.5 10.9c.7.5 1.1 1.3 1.3 2.1h4.4c.2-.8.6-1.6 1.3-2.1A6 6 0 0 0 12 3z"/>'),
  swt: _s('<rect x="3" y="7" width="18" height="10" rx="5"/><circle cx="8.5" cy="12" r="2.3"/>'),
  plug: _s('<path d="M9 7V3.5M15 7V3.5"/><path d="M7 7h10v3.5a5 5 0 0 1-10 0V7z"/><path d="M12 15.5V21"/>'),
  help: _s('<circle cx="12" cy="12" r="8.5"/><path d="M9.6 9.3a2.5 2.5 0 1 1 3.3 2.9c-.6.3-.9.8-.9 1.5"/><path d="M12 16.9v.1"/>'),
  minus: _s('<circle cx="12" cy="12" r="8.5"/><path d="M8 12h8"/>'),
  search: _s('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.6-3.6"/>'),
  plus: _s('<path d="M12 5v14M5 12h14"/>'),
  chevR: _s('<path d="m9 6 6 6-6 6"/>'),
  chevD: _s('<path d="m6 9 6 6 6-6"/>'),
  check: _s('<path d="m4.5 12.5 5 5 10-11"/>'),
  x: _s('<path d="M6 6l12 12M18 6 6 18"/>'),
  trash: _s('<path d="M4 7h16M9.5 7V5.2A1.2 1.2 0 0 1 10.7 4h2.6a1.2 1.2 0 0 1 1.2 1.2V7M6.5 7l.8 12a2 2 0 0 0 2 1.9h5.4a2 2 0 0 0 2-1.9l.8-12"/><path d="M10 11v6M14 11v6"/>'),
  edit: _s('<path d="M4 20h4.2L19.7 8.5a2.05 2.05 0 0 0-2.9-2.9L5.3 17.1 4 20z"/><path d="m13.8 7.5 2.9 2.9"/>'),
  wrench: _s('<path d="M14.9 6.1a4.3 4.3 0 0 0-5.7 5.3L3.6 17a2.4 2.4 0 0 0 3.4 3.4l5.6-5.6a4.3 4.3 0 0 0 5.3-5.7l-2.9 2.9-2.6-2.6 2.5-3.2z"/>'),
  pulse: _s('<path d="M3 12h4l2.5-6.5 4 13L16 12h5"/>'),
  clock: _s('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3.2 1.9"/>'),
  alert: _s('<path d="M12 3.5 2.8 19.5h18.4L12 3.5z"/><path d="M12 10v4.2M12 17.4v.1"/>'),
  refresh: _s('<path d="M20 12a8 8 0 1 1-2.34-5.66M20 3.5V8h-4.5"/>'),
  info: _s('<circle cx="12" cy="12" r="8.5"/><path d="M12 11.2V16M12 7.9v.1"/>'),
  bell: _s('<path d="M6.2 9.2a5.8 5.8 0 1 1 11.6 0c0 4.6 1.9 5.8 1.9 5.8H4.3s1.9-1.2 1.9-5.8"/><path d="M10.2 19a1.9 1.9 0 0 0 3.6 0"/>'),
  okc: _s('<circle cx="12" cy="12" r="8.5"/><path d="m8.2 12.4 2.6 2.6 5-5.4"/>'),
  errc: _s('<circle cx="12" cy="12" r="8.5"/><path d="M9 9l6 6M15 9l-6 6"/>'),
  curtain: _s('<path d="M4 3.5h16"/><path d="M5.5 3.5v17M18.5 3.5v17"/><path d="M5.5 3.5c2.8 2 2.8 15 0 17M18.5 3.5c-2.8 2-2.8 15 0 17"/>'),
  sensor: _s('<circle cx="12" cy="13" r="2"/><path d="M8 9a5.6 5.6 0 0 0 0 8M16 9a5.6 5.6 0 0 1 0 8M5 6a9.6 9.6 0 0 0 0 14M19 6a9.6 9.6 0 0 1 0 14"/>'),
  tv: _s('<rect x="3" y="5" width="18" height="12" rx="2"/><path d="M9 21h6"/>'),
  speaker: _s('<rect x="7" y="3" width="10" height="18" rx="2.5"/><circle cx="12" cy="14.5" r="3"/><path d="M12 7.2v.1"/>'),
  ac: _s('<rect x="3" y="4" width="18" height="8" rx="2"/><path d="M7 8h7"/><path d="M7 16c0 1.4-.8 1.8-.8 3.2M12 16c0 1.4-.8 1.8-.8 3.2M17 16c0 1.4-.8 1.8-.8 3.2"/>'),
  appliance: _s('<rect x="5" y="3" width="14" height="18" rx="2.5"/><path d="M5 8.5h14"/><circle cx="12" cy="14.5" r="3.2"/><path d="M8 5.8h2"/>'),
  wand: _s('<path d="m6 21 9.5-9.5M14 4l1 2.5L17.5 7 15 8l-1 2.5L13 8l-2.5-1L13 5.5 14 4zM19 11l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7.7-1.8z"/>'),
  tag: _s('<path d="M3.5 12.5V5a1.5 1.5 0 0 1 1.5-1.5h7.5a2 2 0 0 1 1.4.6l6.5 6.5a2 2 0 0 1 0 2.8l-5.6 5.6a2 2 0 0 1-2.8 0l-6.5-6.5a2 2 0 0 1-.5-1.4z"/><circle cx="8.5" cy="8.5" r="1.4"/>'),
  book: _s('<path d="M5 4.5A2.5 2.5 0 0 1 7.5 2H19v17.5H7.5A2.5 2.5 0 0 0 5 22V4.5z"/><path d="M5 19.5A2.5 2.5 0 0 1 7.5 17H19"/><path d="M9 7h6"/>'),
  copy: _s('<rect x="9" y="9" width="11" height="11" rx="2.5"/><path d="M5.5 15h-.3A2.2 2.2 0 0 1 3 12.8V5.2A2.2 2.2 0 0 1 5.2 3h7.6A2.2 2.2 0 0 1 15 5.2v.3"/>'),
};

/* ---------------- 常量 ---------------- */
const TABS = [
  ["dash", "总览", "总览", I.dash],
  ["circuits", "回路", "回路", I.link],
  ["profiles", "配方库", "配方库", I.book],
  ["settings", "设置", "设置", I.gear],
];

const CLASS_LABEL = {
  light: "灯具", wall_switch: "墙开", actuator: "执行器", uncertain: "待确认",
  curtain: "窗帘", sensor: "传感器", tv: "电视", speaker: "音箱",
  ac: "空调", appliance: "家用电器", ignore: "忽略",
};
const CLASS_ORDER = ["light", "wall_switch", "actuator", "uncertain", "curtain", "sensor", "tv", "speaker", "ac", "appliance", "ignore"];
const OTHER_CLASSES = ["curtain", "sensor", "tv", "speaker", "ac", "appliance", "ignore"];
const CLS_FILTERS = [["all", "全部"], ["light", "灯具"], ["wall_switch", "墙开"], ["actuator", "执行器"], ["uncertain", "待确认"], ["other", "其他"]];
const CLASS_ICON = {
  light: I.bulb, wall_switch: I.swt, actuator: I.plug, uncertain: I.help,
  curtain: I.curtain, sensor: I.sensor, tv: I.tv, speaker: I.speaker,
  ac: I.ac, appliance: I.appliance, ignore: I.minus,
};
const CLASS_IC = {
  light: "ic-blue", wall_switch: "ic-purple", actuator: "ic-orange", uncertain: "ic-red",
  curtain: "ic-orange", sensor: "ic-green", tv: "ic-gray", speaker: "ic-purple",
  ac: "ic-blue", appliance: "ic-gray", ignore: "ic-gray",
};

const GU_MODES = [
  ["follow", "跟随单回路", "默认"],
  ["on", "全部开启", "掉线立即修复"],
  ["off", "全部关闭", "仅排队等时间窗"],
];

const STATE_META = {
  ok: ["正常", "b-green", false],
  offline: ["已掉线", "b-red", false],
  queued: ["排队修复", "b-orange", false],
  repairing: ["修复中", "b-blue", true],
  failed: ["需人工", "b-red", false],
};
const CONF_META = { high: ["高置信", "b-green"], medium: ["中置信", "b-orange"], low: ["低置信", "b-gray"] };
const HIST_META = {
  success: ["恢复成功", "ic-green", I.okc],
  failed: ["恢复失败", "ic-red", I.errc],
  mode_restore_failed: ["已恢复·模式还原失败", "ic-orange", I.alert],
};
const POWER_MODES = [
  ["断电记忆", "推荐 · 修复无感"],
  ["来电开灯", "复电即点亮"],
  ["来电关灯", "复电保持熄灭"],
];


/* ---------------- 工具 ---------------- */
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const splitWin = (w) => { const p = String(w || "").split("-"); return [p[0] || "13:00", p[1] || "14:00"]; };

// 名称可按顺序跳字。编号要连续，避免搜 41 时误选 401 或实体编号碰巧相同的另一盏灯。
const foldSearch = value => String(value ?? "").normalize("NFKC").toLowerCase();
const compactSearch = value => foldSearch(value).replace(/[\s_.·－\-/]+/g, "");
function makeSearch(value, numbersFromNames = false) {
  const query = foldSearch(value).trim();
  if (!query) return null;
  const terms = query.split(/\s+/).map(t => {
    const term = compactSearch(t) || t;
    return {term, parts:term.match(/\d+|\D/gu), numeric:/^\d+$/.test(term)};
  });
  return (...devices) => {
    const names = [], details = [];
    for (const d of devices) {
      if (!d) continue;
      const room = compactSearch(d.area_name), name = compactSearch(d.name);
      names.push(!room || name.startsWith(room) ? name : room + " " + name);
      for (const v of [d.model, d.model_id, d.manufacturer, d.light_entity, d.relay_entity])
        if (v) details.push(compactSearch(v));
      for (const b of d.buttons || []) if (b.relay) details.push(compactSearch(b.relay));
    }
    return terms.every(({term, parts, numeric}) => {
      if (names.some(s => s.includes(term))) return true;
      if (numeric && numbersFromNames) return false;
      if (details.some(s => s.includes(term))) return true;
      return names.some(s => {
        let at = 0;
        for (const part of parts) {
          const i = s.indexOf(part, at);
          if (i < 0) return false;
          at = i + part.length;
        }
        return true;
      });
    });
  };
}

/* ================= 组件 ================= */
class MeshGuardPanel extends HTMLElement {
  constructor() {
    super();
    this._tab = "dash";
    this._devices = null; this._scanMeta = null;
    this._circuits = null;
    this._scheduler = null;
    this._history = [];
    this._settings = null;
    this._scanning = false;
    this._search = "";
    this._circuitQuery = "";
    this._collapsed = {};
    this._pmode = "断电记忆";
    this._pResults = null;
    this._pBusy = false;
    this._lamps = null;        // 上电状态清单
    this._lampsLoading = false;
    this._lampSel = new Set(); // 上电状态页勾选的 device_id
    this._clsFilter = "all";   // 设备识别分类筛选
    this._tasks = [];          // 后台维护任务（verify/probe）
    this._tasksInit = false;
    this._dismissed = new Set();  // 已见过的终态任务 id
    this._doneCards = {};      // circuit_id -> 任务结论卡
    this._profiles = null;     // {switch_profiles, lamp_profiles}
    this._customClasses = [];  // [{key,label}]
    this._clsMgr = false;      // 分类管理弹层
    this._prof = null;         // 配方编辑弹层
    this._learn = null;        // 配方向导弹层
    this._test = null;         // 听声测试弹层
    this._xiaomiMissing = false; // Xiaomi Home 集成缺失
    this._resetAsk = false; this._logs = null;    // 危险区确认弹层
    this._wiz = null;        // 回路向导（新建/编辑）
    this._log = null;        // 修复执行流水
    this._cf = null;         // 确认框
    this._toast = null;      // {msg, kind}
    this._setDraft = {};     // 设置页未保存草稿
    this._guide=null;this._offered=false;
    this._wins = null;       // 时间窗草稿
    this._unsub = null;
    this._fade = false;
  }

  connectedCallback() {
    if (!this.shadowRoot) {
      this.attachShadow({ mode: "open" });
      this.shadowRoot.addEventListener("click", (e) => this._onClick(e));
      this.shadowRoot.addEventListener("input", (e) => this._onInput(e));
      this.shadowRoot.addEventListener("compositionend", e => {
        if (e.target.matches(".mg-find input")) this._updateFind(e.target);
      });
      this.shadowRoot.addEventListener("change", (e) => this._onChange(e));
      this.shadowRoot.addEventListener("keydown",e=>{
        if(e.key!=="Escape"||e.defaultPrevented||e.isComposing||e.repeat)return;
        if (e.target.matches(".mg-find input") && e.target.value) {
          e.preventDefault();e.stopPropagation();
          this._clearFind(e.target);
          return;
        }
        const back=this.shadowRoot.querySelector("#mg-overlays > :last-child .flow-back");
        if(back&&!back.disabled){
          e.preventDefault();e.stopPropagation();back.click();
        }
      });
    }
    this._render();
    this._boot();
  }
  disconnectedCallback() {
    if (this._elt) { clearInterval(this._elt); this._elt = null; }
    clearTimeout(this._bt);
    if (this._unsub) { try { this._unsub(); } catch (_) {} this._unsub=null; }
  }

  async _boot() {
    if (!this.isConnected)return;
    if (!this.hass) { this._bt = setTimeout(() => this._boot(), 300); return; }
    clearTimeout(this._bt);
    await this._refreshAll();
    // 只读本机状态，管理员按下“检查更新”后才联网。
    this._updateAction("status");
    this._subscribe();
    this._loadProfiles();
  }

  _call(payload) { return this.hass.callWS(payload); }

  async _refreshAll() {
    await Promise.all([this._loadStatus(), this._loadCircuits(), this._loadSettings()]);
    if(!this._offered&&this._settings&&!this._connectError){
      this._offered=true;
      // HA 的内嵌面板可能位于 about:blank，部署助手的选择在外层 HA 路由中。
      let page=window;
      try{
        const parent=window.parent;
        if(parent!==window&&/^\/mesh-guard\/?$/.test(parent.location.pathname))page=parent;
      }catch{/* 跨域嵌入时只使用当前页面 */}
      const address=new URL(page.location.href), setup=address.searchParams.get("setup");
      let seen=false;
      try{seen=!!localStorage.getItem(this._guideKey())}catch{}
      if(setup==="later"||setup==="xiaomi"){
        address.searchParams.delete("setup");
        try{page.history.replaceState(page.history.state,"",address.href)}catch{}
      }
      if(setup==="later"){
        try{localStorage.setItem(this._guideKey(),"later")}catch{}
      }else if(!this._wiz&&!this._learn&&this._tab==="dash"&&
               (setup==="xiaomi"||(!seen&&this._circuits?.length===0))){
        this._startGuide();
      }
    }
    this._render();
  }
  async _loadStatus() {
    try {
      const r = await this._call({ type: `${DOMAIN}/status` });
      this._scheduler = r.scheduler; this._history = r.history || [];
      if (r.circuits) this._circuits = r.circuits;
      this._syncXiaomi(r);
      this._syncTasks(r.tasks || []);
      this._connectError="";
    } catch(e){this._connectError="灯具守护连接失败。若刚升级 HA，请联系安装商并提供 Core 版本 "+(this.hass?.config?.version||"")+"。"+(e.message||"")}
  }
  async _loadCircuits() {
    try {
      const r = await this._call({ type: `${DOMAIN}/get_circuits` });
      this._circuits = r.circuits || [];
      if (r.scheduler) this._scheduler = r.scheduler;
    } catch (e) { console.warn("mesh_guard circuits:", e); }
  }
  async _loadSettings() {
    try {
      this._settings = await this._call({ type: `${DOMAIN}/get_settings` });
      if (!this._wins) this._wins = [...(this._settings.repair_windows || [])];
      this._customClasses = Array.isArray(this._settings.custom_classes) ? this._settings.custom_classes : [];
      this._syncXiaomi(this._settings);
    } catch (e) { console.warn("mesh_guard settings:", e); }
  }
  async _loadProfiles() {
    try {
      const r = await this._call({ type: `${DOMAIN}/profiles_list` });
      this._legacy=r.legacy_models||[];
      this._profiles = { switch: r.switch_profiles || {}, lamp: r.lamp_profiles || {} };
      this._render();
    } catch (e) { this._profileError=true;this._render(); }
  }

  /* ---------------- 后台任务（verify/probe） ---------------- */
  _syncTasks(list) {
    const now = Date.now();
    for (const t of list) {
      if (t.status === "running") { t._elBase = t.elapsed || 0; t._elAt = now; }
    }
    this._tasks = list;
    if (!this._tasksInit) {  // 首次同步：终态任务不弹结论卡
      this._tasksInit = true;
      for (const t of list) if (t.status !== "running") this._dismissed.add(t.id);
    } else {
      for (const t of list) {
        if (t.status !== "running" && !this._dismissed.has(t.id)) {
          this._dismissed.add(t.id);
          this._doneCards[t.circuit_id] = { kind: t.kind, status: t.status, result: t.result || {} };
        }
      }
    }
    this._ensureElTimer();
  }
  _upsertTask(t) {
    if (!t) return;
    const i = this._tasks.findIndex((x) => x.id === t.id);
    if (i >= 0) this._tasks[i] = t; else this._tasks.unshift(t);
    if (t.status === "running") { t._elBase = t.elapsed || 0; t._elAt = Date.now(); }
    this._ensureElTimer();
  }
  _runningTask(cid) {
    return (this._tasks || []).find((t) => t.circuit_id === cid && t.status === "running");
  }
  _ensureElTimer() {
    const running = (this._tasks || []).some((t) => t.status === "running");
    if (running && !this._elt) {
      this._elt = setInterval(() => this._tickElapsed(), 1000);
    } else if (!running && this._elt) {
      clearInterval(this._elt); this._elt = null;
    }
  }
  _tickElapsed() {
    // 仅更新计时文本节点，不做整页重绘（消除频闪）
    const now = Date.now();
    for (const t of this._tasks || []) {
      if (t.status !== "running") continue;
      const el = Math.floor((t._elBase || 0) + (now - (t._elAt || now)) / 1000);
      const txt = `${Math.floor(el / 60)}:${String(el % 60).padStart(2, "0")}`;
      this.shadowRoot.querySelectorAll(`[data-el="${t.id}"]`).forEach((n) => { n.textContent = txt; });
    }
  }
  async _scan(silent) {
    if (this._scanning) return;
    this._scanning = true; if (!silent) this._render();
    try {
      const r = await this._call({ type: `${DOMAIN}/scan` });
      this._devices = r.devices || []; this._scanMeta = r.meta || null;
    } catch (e) { this._toastMsg("扫描失败：" + (e.message || e), "err"); }
    if(this._wiz?.step===3)this._refreshMatch();
    this._scanning = false; if(!silent||this._tab!=="devices")this._render();
  }

  _subscribe() {
    try {
      this.hass.connection.subscribeMessage(
        (ev) => {
          if (!ev) return;
          this._syncXiaomi(ev);
          if(ev.circuits)this._circuits=ev.circuits;
          if(ev.history)this._history=ev.history;
          if (ev.scheduler) { this._scheduler = ev.scheduler; }
          if (ev.tasks) this._syncTasks(ev.tasks);
          this._maybeRender();
        },
        { type: `${DOMAIN}/subscribe` }
      ).then((unsub) => { this._unsub = unsub; }).catch(() => {});
    } catch (_) {}
  }

  _toastMsg(msg, kind) {
    // 纯 DOM 挂载/更新 toast，不触发整页重绘（消灭闪烁）
    clearTimeout(this._tt);
    let el = this.shadowRoot.querySelector(".toast");
    if (!el) { el = document.createElement("div"); this.shadowRoot.appendChild(el); }
    el.className = `toast ${kind || ""}`;
    el.innerHTML = `${kind === "ok" ? I.check : kind === "err" ? I.alert : ""}${esc(msg)}`;
    this._tt = setTimeout(() => { el.remove(); }, 2800);
  }

  _maybeRender() {
    // 弹层（向导/配方/分类管理/确认框/流水）打开期间，推送仅静默更新数据；
    // 弹层关闭时各 close 路径会立即 _render，自然应用最新数据。
    if (this._guide || this._wiz || this._prof || this._learn || this._test || this._clsMgr || this._cf || this._log || this._resetAsk) { this._dirty = true; return; }
    this._render();
  }

  _confirm({ title, body, okText = "确认", danger = false, hideCancel = false }) {
    return new Promise((res) => {
      this._cf = { title, body, okText, danger, hideCancel, res };
      this._render();
    });
  }
  _cfDone(v) {
    const cf = this._cf; this._cf = null;
    this._render();
    if (cf) cf.res(v);
  }

  _setTab(t) {
    if (t === this._tab) return;
    this.shadowRoot.querySelector(".toast")?.remove();
    this._scroll ||= {};
    this._scroll[this._tab]=window.scrollY;
    this._tab=t;
    this._nextScroll=this._scroll[t]||0;
    if (t === "devices" && !this._devices && !this._scanning) this._scan();
    if (t === "circuits" && !this._devices && !this._scanning) this._scan(true);
    if (t === "poweron" && !this._lamps && !this._lampsLoading) this._loadLamps();
    if (t === "profiles") this._loadProfiles();
    if (t === "settings") this._updateAction("status");
    this._render();
  }

  async _loadLamps() {
    if (this._lampsLoading) return;
    this._lampsLoading = true; this._render();
    try {
      const r = await this._call({ type: `${DOMAIN}/poweron_list` });
      this._lamps = r.lamps || [];
      const valid = new Set(this._lamps.filter((l) => l.supported).map((l) => l.device_id));
      this._lampSel = new Set([...this._lampSel].filter((id) => valid.has(id)));
    } catch (e) { this._toastMsg("加载灯具清单失败：" + (e.message || e), "err"); }
    this._lampsLoading = false; this._render();
  }

  /* ================= 渲染 ================= */
  _render() {
    if (!this.shadowRoot) return;
    const root=this.shadowRoot;
    if(!this._built){
      root.innerHTML=`<style>${CSS}</style><div class="app">
        <header class="hd"><div class="hd-top"><div class="logo">${I.shield}</div><h1>灯具守护</h1><span class="hd-site"></span></div><div class="sub"></div></header>
        <nav class="tabs">${TABS.map(([id,lb])=>`<button data-tab="${id}">${lb}</button>`).join("")}</nav>
        <main class="view"></main></div><nav class="bnav">${TABS.map(([id,,slb,icon])=>`<button data-tab="${id}">${icon}<span>${slb}</span></button>`).join("")}</nav>
        <div id="mg-overlays"></div>`;
      this._built=true;
    }
    const site=root.querySelector(".hd-site");
    site.textContent=this._settings?.site_name||"";site.hidden=!site.textContent;
    const tab=({devices:"circuits",poweron:"settings"})[this._tab]||this._tab;
    for(const n of root.querySelectorAll("nav [data-tab]")) n.classList.toggle("on",n.dataset.tab===tab);
    const patch=(el,html)=>{
      if(el._markup===html)return;
      const tpl=document.createElement("template");tpl.innerHTML=html;
      this._syncNodes(el,tpl.content);el._markup=html;
    };
    const before=window.scrollY;
    patch(root.querySelector(".sub"),this._subLine());
    const back=this._tab==="devices"?'<button class="btn tint sm mg-back" data-tab="circuits">‹ 供电回路</button>':this._tab==="poweron"?'<button class="btn tint sm mg-back" data-tab="settings">‹ 设置</button>':"";
    const alerts=(this._scheduler?.pending||[]).map(eid=>`<div class="notice err"><div>请检查供电和原模式 · ${esc(this._circuits?.find(c=>c.relay_entity===eid)?.name||eid)}
       <button class="btn sm gray" data-act="ack" data-id="${esc(eid)}">人工恢复后核对</button></div></div>`).join("");
    const old=(this._circuits||[]).filter(c=>!c.configured&&!c.profile_id);
    const migration=old.length&&["dash","circuits"].includes(tab)?`<div class="notice warn">${I.alert}<div>${old.length} 条旧回路正在仅监测。旧版配方已存档，请逐路匹配并验证配方以恢复自动修复。</div></div>`:"";
    const err=this._connectError?`<div class="notice err">${esc(this._connectError)}<button class="btn gray sm" data-act="retry-connect">重试</button></div>`:"";
    const main=root.querySelector(".view");
    const conflicts=Object.entries(this._scheduler?.conflicts||{}).map(([eid,names])=>`<div class="notice err">重复接线已暂停 · ${esc(this._lampName(eid))} 同时出现在 ${esc(names.join("、"))}，请编辑回路，只保留实际接线。</div>`).join("");
    patch(main,back+err+conflicts+alerts+migration+this._view());
    const overlays=root.querySelector("#mg-overlays");
    const layers=[["guide",this._guide&&this._guideSheet(),this._guide?.mi!=null?"mi"+this._guide.mi:this._guide?.step],["wiz",this._wiz&&this._wizardSheet(),this._wiz?.step],["log",this._log&&this._logSheet()],
      ["class",this._clsMgr&&this._clsMgrSheet()],["profile",this._prof&&this._profSheet()],
      ["learn",this._learn&&this._learnSheet(),this._learn?.step],["reset",this._resetAsk&&this._resetSheet()],["confirm",this._cf&&this._cfSheet()]];
    let opener;
    for(const [id,html,step] of layers){
      let el=overlays.querySelector("#mg-"+id);
      if(!html){
        if(el){
          if(el._opener?.isConnected)opener=el._opener;
          el.remove();
        }
        continue;
      }
      if(!el){
        el=document.createElement("div");el.id="mg-"+id;
        if(["guide","wiz","learn"].includes(id))el._opener=root.activeElement;
        overlays.append(el);
      }
      el._positions ||= {};
      const scroller=()=>{
        const body=el.querySelector(".flow-main");
        return body&&getComputedStyle(body).overflowY!=="visible"?body:el.querySelector(".sbox");
      };
      const moved=el._step!==step;
      if(el._step!==undefined)el._positions[el._step]=scroller()?.scrollTop||0;
      const y=el._positions[step]||0;
      patch(el,html);el._step=step;
      const box=scroller();if(box&&box.scrollTop!==y)box.scrollTop=y;
      if(moved&&["guide","wiz","learn"].includes(id))el.querySelector("h2")?.focus({preventScroll:true});
      const alert=el.querySelector('.flow-main [role="alert"]');
      if(alert&&box&&alert.getBoundingClientRect().bottom>box.getBoundingClientRect().bottom)
        box.scrollTop+=alert.getBoundingClientRect().bottom-box.getBoundingClientRect().bottom+8;
    }
    const modal=overlays.lastElementChild;
    for(const el of [...overlays.children,root.querySelector(".app"),root.querySelector(".bnav")])el.inert=!!modal&&el!==modal;
    if(opener?.isConnected&&!opener.closest("[inert]"))opener.focus({preventScroll:true});
    if(window.scrollY!==before||this._nextScroll!=null) window.scrollTo(0,this._nextScroll??before);
    this._nextScroll=null;
  }

  _syncNodes(parent,desired){
    // 保留未变化的节点、焦点、文本选择和面板滚动容器。
    const next=[...desired.childNodes];
    next.forEach((node,i)=>{
      const old=parent.childNodes[i];
      if(!old){parent.append(node);return}
      if(old.nodeName!==node.nodeName||old.namespaceURI!==node.namespaceURI){old.replaceWith(node);return}
      if(old.nodeType!==1){if(old.nodeValue!==node.nodeValue)old.nodeValue=node.nodeValue;return}
      if(old.isEqualNode(node))return;
      for(const a of [...old.attributes])if(!node.hasAttribute(a.name)&&a.name!=="open")old.removeAttribute(a.name);
      for(const a of node.attributes)if(old.getAttribute(a.name)!==a.value)old.setAttribute(a.name,a.value);
      if(old.tagName==="INPUT"&&old!==this.shadowRoot.activeElement){
        if(old.type==="checkbox")old.checked=node.checked;
        else if(old.value!==node.value)old.value=node.value;
      }
      const value=node.tagName==="SELECT"?node.value:null;
      this._syncNodes(old,node);
      if(value!==null)old.value=value;
    });
    while(parent.childNodes.length>next.length)parent.lastChild.remove();
  }

  _subLine() {
    const sch = this._scheduler;
    if (!sch) return `<span class="ldot warn"></span>正在连接 Home Assistant…`;
    const bad = Object.values(sch.states || {}).filter((s) => ["offline", "failed"].includes(s)).length;
    const q = (sch.queue || []).length;
    const parts = [`${(this._circuits || []).length} 条回路`];
    if (bad) parts.push(`${bad} 条异常`);
    if (q) parts.push(`${q} 条排队`);
    const dot = `<span class="ldot${bad ? " warn" : ""}"></span>`;
    if (this._tab === "dash" && this.hass?.user?.is_admin) {
      const u = this._updateState;
      const label = u?.pending ? "待重启" : u?.available ? "有新版本" : "集成更新";
      if (!bad && !q && parts.length && this._circuits?.length) parts.push("运行正常");
      return `${dot}<span class="mg-health">${parts.join(" · ")}</span>
        <button class="btn sm tint mg-update-link" data-act="update-open">${I.download}${label}</button>`;
    }
    return `${dot}米家 BLE Mesh 掉线自愈 · ${parts.join(" · ")}`;
  }

  _view() {
    switch (this._tab) {
      case "devices": return this._vDevices();
      case "circuits": return this._vCircuits();
      case "poweron": return this._vPowerOn();
      case "profiles": return this._vProfiles();
      case "settings": return this._vSettings();
      default: return this._vDash();
    }
  }

  _syncXiaomi(r) {
    if(r.xiaomi_missing===undefined)return;
    const before=this._xiaomiMissing;
    this._xiaomiMissing=!!r.xiaomi_missing;
    this._miState=r.xiaomi_state||(this._xiaomiMissing?"not_configured":"connected");
    if(before!==this._xiaomiMissing){
      this._devices=null;
      if(!this._xiaomiMissing){
        const g=this._guide;
        if(g?.mi!=null){
          g.mi=null;g.step=g.step===4?4:0;g.error="";g.path=[];
          this._render();
        }else if(g){
          // 米家在后台连接成功后，返回时不再重复引导登录。
          const first=g.path.findIndex(p=>p.mi!=null);
          if(first>=0)g.path=[{mi:null,step:0},...g.path.slice(first).filter(p=>p.mi==null)];
        }
        if(["devices","circuits"].includes(this._tab)&&!this._scanning)this._scan();
      }
    }
  }
  _xmBanner() {
    if (!this._xiaomiMissing) return "";
    const reconnect=this._miState==="unavailable"||this._circuits?.length>0;
    return `<div class="notice ${reconnect?"warn":""}">${I.link}<div><b>${reconnect?"米家连接待恢复":"灯具守护已激活"}</b>
      <div style="margin:5px 0 10px">${reconnect?"请检查米家集成的登录和加载状态。设备控制与自动修复已暂停。":"接入 Xiaomi Home 后，即可识别灯具、添加回路。也可以先设置群通知。"}</div>
      <button class="btn tint sm" data-act="guide-open">${reconnect?"检查米家连接":"接入 Xiaomi Home"}</button></div></div>`;
  }

  _skeleton() {
    return `<div class="sk" style="height:96px"></div><div class="sk" style="height:64px"></div>
      <div class="sk" style="height:140px"></div><div class="sk" style="height:140px"></div>`;
  }

  /* ---------------- 总览 ---------------- */
  _vDash() {
    if (!this._scheduler) return this._skeleton();
    const sch = this._scheduler;
    const circuits = this._circuits || [];
    const states = sch.states || {};
    const nLights = circuits.reduce((a, c) => a + (c.lights || []).length, 0);
    const nBad = Object.values(states).filter((s) => ["offline", "failed"].includes(s)).length;
    const nQueue = (sch.queue || []).length;
    const inWin = !!sch.in_window;
    const stat = (ic, icon, num, lbl, numStyle = "") => `
      <div class="stat"><div class="ic ${ic}">${icon}</div>
        <div class="num" style="${numStyle}">${num}</div><div class="lbl">${lbl}</div></div>`;
    return `
      ${this._xmBanner()}
      <div class="stats">
        ${stat("ic-blue", I.bulb, nLights, "监测灯具")}
        ${stat("ic-purple", I.link, circuits.length, "供电回路")}
        ${stat(nBad ? "ic-red" : "ic-green", nBad ? I.alert : I.okc, nBad, "异常回路", nBad ? "color:var(--red)" : "")}
        ${stat(nQueue ? "ic-orange" : "ic-gray", I.clock, nQueue, "修复队列")}
      </div>
      ${nQueue && !inWin ? `<div class="notice warn">${I.clock}<div>${nQueue} 条修复排队中，将在 ${esc(sch.next_window || "下一时间窗")} 自动执行。点亮「随时修复」的回路不受时间窗限制。</div></div>` : ""}
      <div class="card">
        <div class="li" style="padding-top:2px">
          <div class="stat" style="padding:0;border:0;box-shadow:none;background:none">
            <div class="ic ${inWin ? "ic-green" : "ic-gray"}">${I.clock}</div>
          </div>
          <div class="main" style="flex:1;min-width:0">
            <div class="tt">修复时间窗</div>
            <div class="ds">${(sch.windows || []).length ? (sch.windows || []).map(esc).join("　·　") : "未设置"}</div>
          </div>
          <span class="bd ${inWin ? "b-green pulse" : "b-gray"}"><span class="d"></span>${inWin ? "窗口进行中" : "窗口外"}</span>
        </div>
        <div class="li" style="padding-bottom:2px">
          <div class="main"><div class="tt" style="font-weight:500;color:var(--text2)">下一窗口</div></div>
          <span style="font-weight:600;font-size:14px">${esc(sch.next_window || "-")}</span>
        </div>
      </div>
      <div id="cktwrap">${this._cktSection()}</div>
      <div class="gt" as="div"><span>最近修复记录</span>
        ${(this._history || []).length ? `<span style="margin-left:auto"><button class="btn gray sm" data-act="clearhist">${I.trash} 清空</button></span>` : ""}
      </div>
      <div class="card his" style="padding-top:6px;padding-bottom:6px">
        ${(this._history || []).length ? this._history.slice().reverse().map((h) => this._histRow(h)).join("") : `
          <div class="empty" style="padding:28px 12px">
            <div class="eic" style="width:52px;height:52px">${I.clock}</div>
            <p style="margin:0">暂无修复记录</p>
          </div>`}
      </div>`;
  }

  _cktSection() {
    const circuits = this._circuits || [];
    const states = (this._scheduler || {}).states || {};
    return `<button class="gt${this._collapsed["dash-ckts"] ? " closed" : ""}" data-act="fold" data-id="dash-ckts">
        <span>回路状态</span><span class="cnt">${circuits.length}</span><span class="chev">${I.chevD}</span>
      </button>
      ${this._collapsed["dash-ckts"] ? this._cktsSummary(circuits, states) :
        circuits.length ? circuits.map((c) => this._circuitCard(c, states[c.id], "dash")).join("") : `
        <div class="card empty">
          <div class="eic">${I.link}</div>
          <h4>还没有供电回路</h4>
          <p>前往「回路」，把灯具指派给控制它供电的开关按键，守护才能生效。</p>
          <button class="btn" data-act="goto-circuits">${I.plus} 去建回路</button>
        </div>`}`;
  }

  _cktsSummary(circuits, states) {
    const cnt = { ok: 0, queued: 0, repairing: 0, bad: 0 };
    for (const c of circuits) {
      const s = states[c.id] || "ok";
      if (s === "ok") cnt.ok++;
      else if (s === "queued") cnt.queued++;
      else if (s === "repairing") cnt.repairing++;
      else cnt.bad++;
    }
    return `<div class="card" style="display:flex;gap:8px;flex-wrap:wrap;padding:13px 16px">
      <span class="bd b-green"><span class="d"></span>正常 ${cnt.ok}</span>
      <span class="bd b-orange"><span class="d"></span>排队 ${cnt.queued}</span>
      <span class="bd b-blue"><span class="d"></span>修复中 ${cnt.repairing}</span>
      <span class="bd b-red"><span class="d"></span>异常 ${cnt.bad}</span>
      ${!circuits.length ? '<span style="color:var(--text3);font-size:12.5px">暂无回路</span>' : ""}
    </div>`;
  }

  _histRow(h) {
    const [lb, ic, icon] = HIST_META[h.status] || [h.status, "ic-gray", I.info];
    return `<div class="li">
      <div class="hic ${ic}">${icon}</div>
      <div class="main">
        <div class="tt">${esc(h.circuit)} <span style="font-weight:500;color:var(--text2);font-size:12.5px">· ${lb}</span></div>
        <div class="ds">${esc(h.ts)}${h.manual ? " · 手动触发" : ""}</div>
      </div>
      <div class="rt"><div class="dur">${Math.round(h.duration || 0)}s</div>${h.manual ? `<div class="mtag">手动</div>` : ""}</div>
    </div>`;
  }

  _methodBadge(c) {
    const p=this._profiles?.switch[c.profile_id];
    if (!p) return ["仅监测","b-gray",c.configured?"":"旧回路，请确认配方"];
    return [p.alias,"b-blue","已验证"];
  }

  _circuitCard(c, state, ctx) {
    const pending=this._scheduler?.pending?.includes(c.relay_entity);
    if(pending)state="failed";
    const [lb, badge, pulse] = STATE_META[state || "ok"] || STATE_META.ok;
    const lampNames = (c.lights || []).map((le) => this._lampName(le));
    const [mLb, mBd, mNote] = this._methodBadge(c);
    const gu = (this._scheduler || {}).global_urgent || "follow";
    const forced = gu !== "follow";
    const urgOn = forced ? gu === "on" : !!c.urgent;
    const urgSwitch = !c.profile_id?"":`<label class="urg">
        <span class="sw"><input type="checkbox" data-urgent="${esc(c.id)}" ${urgOn ? "checked" : ""} ${forced ? "disabled" : ""}><i></i></span>
        <span>随时修复${forced ? "<em>由全局设置控制</em>" : ""}</span>
      </label>`;
    const methodRow = `<div style="display:flex;align-items:center;gap:6px;margin-top:6px;flex-wrap:wrap">
        <span class="bd ${mBd}" style="font-size:11px;padding:3px 9px">${esc(mLb)}</span>
        ${mNote ? `<span style="color:var(--text2);font-size:13px">${esc(mNote)}</span>` : ""}
        ${state==="repairing"?`<div class="hint" role="status">${esc(this._scheduler?.progress?.[c.id]||"准备修复")}</div>`:""}
      </div>`;
    const actions=pending?`<button class="btn sm red" data-act="ack" data-id="${esc(c.relay_entity)}">检查供电和模式</button>`:
      state==="repairing"?`<button class="btn sm red" data-act="repair-cancel" data-id="${esc(c.id)}">停止修复</button>`:
      `${c.profile_id?`<button class="btn sm tint" data-act="repair" data-id="${esc(c.id)}">${I.wrench} 立即修复</button>`:""}
       <button class="btn sm gray" data-act="bind" data-id="${esc(c.id)}">${c.profile_id?"查看配方":"匹配配方"}</button>
       <button class="btn sm gray" data-act="edit" data-id="${esc(c.id)}">编辑</button>
       ${ctx==="map"?`<button class="btn sm red" data-act="del" data-id="${esc(c.id)}">删除</button>`:""}`;
    let card;
    if (ctx === "dash") {
      card = `<div class="card ckt">
        <div class="ckt-top">
          <div class="cic">${I.link}</div>
          <div class="main" style="flex:1;min-width:0">
            <div class="nm">${esc(c.name)}</div>
            <div class="meta">${(c.lights || []).length} 盏灯 · 第 ${esc(c.button)} 键</div>
            ${methodRow}
          </div>
          <span class="bd ${badge}${pulse ? " pulse" : ""}"><span class="d"></span>${lb}</span>
        </div>
        <div class="acts" style="justify-content:flex-start;margin-top:12px">
          ${actions}
        </div>
      </div>`;
    } else {
      card = `<div class="card ckt">
        <div class="ckt-top">
          <div class="cic">${I.link}</div>
          <div class="main" style="flex:1;min-width:0">
            <div class="nm">${esc(c.name)}</div>
            <div class="meta">${esc(this._devices?.find(d=>d.device_id===c.device_id)?.name||c.switch_model||"")} · 第 ${c.button ?? "-"} 键</div>
            ${methodRow}
          </div>
          <span class="bd ${badge}${pulse ? " pulse" : ""}"><span class="d"></span>${lb}</span>
        </div>
        <div class="lights">${lampNames.map((n) => `<span class="lchip">${I.bulb}${esc(n)}</span>`).join("")}</div>
        <div class="ft">
          ${urgSwitch}
          <div class="acts">
            ${actions}
          </div>
        </div>
      </div>`;
    }
    return card;
  }

  _lampName(le) {
    const d = (this._devices || []).find((x) => x.light_entity === le);
    return d ? d.name : le;
  }

  /* ---------------- 设备识别 ---------------- */
  _vDevices() {
    const B = this._xmBanner();
    if (this._scanning && !this._devices) {
      return `${B}<div class="card empty"><div class="eic"><span class="spin" style="width:26px;height:26px;border-width:3px"></span></div>
        <h4>正在扫描设备</h4><p style="margin-bottom:0">从 Xiaomi Home / Xiaomi Miot Auto 拉取全部 BLE Mesh 设备并自动分类…</p></div>`;
    }
    if (!this._devices) {
      return `${B}<div class="card empty">
        <div class="eic">${I.search}</div>
        <h4>先扫描一次设备</h4>
        <p>扫描 xiaomi_home 接入的全部设备，按「灯具 / 墙开 / 执行器 / 忽略」自动分类，人工可再校正。</p>
        <button class="btn xl" data-act="scan">${I.search} 开始扫描</button>
      </div>`;
    }
    return `
      ${B}
      <div style="display:flex;gap:10px;margin-bottom:8px;align-items:stretch">
        <div style="position:relative;flex:1">
          <span style="position:absolute;left:13px;top:50%;transform:translateY(-50%);color:var(--text3);width:16px;height:16px">${I.search}</span>
          <input class="inp" style="padding-left:38px" type="text" data-k="search" placeholder="搜索名称 / 型号 / 厂商 / 房间" value="${esc(this._search)}">
        </div>
        <button class="btn tint" data-act="scan" ${this._scanning ? "disabled" : ""}>${this._scanning ? '<span class="spin"></span>' : I.refresh} 重扫</button>
      </div>
      <div class="frow">${CLS_FILTERS.map(([v, lb]) =>
        `<button class="chip-b${this._clsFilter === v ? " on" : ""}" data-filter="${v}">${lb}</button>`).join("")}
        <span style="margin-left:auto"></span>
        <button class="link-b" data-act="clsmgr-open">${I.gear} 管理分类</button>
      </div>
      <div id="devwrap">${this._devGroups()}</div>`;
  }

  _clsLabel(cls) {
    if (CLASS_LABEL[cls]) return CLASS_LABEL[cls];
    const cc = this._customClasses.find((x) => x.key === cls);
    return cc ? cc.label : cls;
  }
  _clsOrderIdx(cls) {
    const i = CLASS_ORDER.indexOf(cls);
    if (i >= 0) return i;
    const j = this._customClasses.findIndex((x) => x.key === cls);
    return j >= 0 ? 100 + j : 999;
  }
  _clsIcon(cls) {
    if (CLASS_ICON[cls]) return CLASS_ICON[cls];
    return this._customClasses.some((x) => x.key === cls) ? I.tag : I.help;
  }
  _clsIc(cls) {
    if (CLASS_IC[cls]) return CLASS_IC[cls];
    return this._customClasses.some((x) => x.key === cls) ? "ic-steel" : "ic-gray";
  }

  _matchDev(d, q, f) {
    if (q && !q(d)) return false;
    if (f === "all") return true;
    if (f === "other") return OTHER_CLASSES.includes(d.classification) || !CLASS_LABEL[d.classification];
    return d.classification === f;
  }

  _devGroups() {
    const q = makeSearch(this._search);
    if (!q && this._clsFilter === "all" && !(this._devices || []).length) {
      let diag = "";
      const m = this._scanMeta;
      if (m) {
        const es = (m.entries || []).map((e) => `${e.domain}「${e.title}」`).join("、") || "无";
        diag = `<p style="margin:6px 0 0;font-size:12.5px;color:var(--text2)">已检查集成：${esc(m.domains_checked.join(" / "))}；现有条目：${esc(es)}；其中 BLE Mesh 设备 ${m.devices_total} 台</p>`;
      }
      return `<div class="card empty"><div class="eic">${I.search}</div><h4>没有扫描到设备</h4>
        <p style="margin-bottom:0">请确认 Xiaomi Home / Xiaomi Miot Auto 集成已接入米家 BLE Mesh 设备，然后重新扫描。</p>${diag}</div>`;
    }
    const rooms = {};
    for (const d of this._devices || []) {
      if (!this._matchDev(d, q, this._clsFilter)) continue;
      const r = d.area_name || "未分配房间";
      (rooms[r] = rooms[r] || []).push(d);
    }
    const names = Object.keys(rooms).sort((a, b) =>
      (a === "未分配房间") - (b === "未分配房间") || a.localeCompare(b, "zh-Hans-CN"));
    if (!names.length) {
      return `<div class="card empty"><div class="eic">${I.search}</div><h4>没有匹配的设备</h4><p style="margin-bottom:0">换个关键词或分类筛选试试</p></div>`;
    }
    return names.map((r) => {
      const devs = rooms[r].sort((a, b) =>
        (a.online === false) - (b.online === false) ||
        this._clsOrderIdx(a.classification) - this._clsOrderIdx(b.classification) ||
        String(a.name).localeCompare(String(b.name), "zh-Hans-CN"));
      const key = `rm:${r}`;
      const closed = !!this._collapsed[key];
      return `<button class="gt room${closed ? " closed" : ""}" data-act="fold" data-id="${esc(key)}">
          <span>${esc(r)}</span><span class="cnt">${devs.length}</span>
          <span class="chev">${I.chevD}</span>
        </button>
        ${closed ? "" : devs.map((d) => this._devCard(d)).join("")}`;
    }).join("");
  }

  _devCard(d) {
    const [confLb, confBd] = CONF_META[d.confidence] || ["", "b-gray"];
    const cur = d.manual ? d.classification : "auto";
    const chip = (val, lb) => `<button class="chip-b xs${cur === val ? " on" : ""}${val === "auto" && cur === "auto" ? " on-auto" : ""}"
      data-cls-dev="${esc(d.device_id)}" data-cls-val="${val}">${lb}</button>`;
    return `<div class="card dev">
      <div class="top">
        <div class="dic ${this._clsIc(d.classification)}">${this._clsIcon(d.classification)}</div>
        <div class="main" style="flex:1;min-width:0">
          <div class="nm">${esc(d.name)}
            <span class="bd ${CLASS_LABEL[d.classification] ? (CLASS_IC[d.classification] === "ic-gray" ? "b-gray" : "b-blue") : "b-steel"}" style="font-size:10.5px;padding:2px 8px">${esc(this._clsLabel(d.classification))}</span>
            ${d.manual ? `<span class="bd b-blue" style="font-size:10.5px;padding:2px 8px">人工</span>` : ""}
            ${d.online === false ? `<span class="bd b-gray" style="font-size:10.5px;padding:2px 8px"><span class="d"></span>离线</span>` : ""}
          </div>
          <div class="meta mono">${esc(d.model)} · ${esc(d.manufacturer)}</div>
          ${(d.reasons || []).length ? `<div class="rsn">${d.reasons.map(esc).join("；")}</div>` : ""}
        </div>
        <span class="bd ${confBd}">${confLb}</span>
      </div>
      <div class="cls-row">
        <span class="cls-lb">分类</span>
        ${CLASS_ORDER.map((c) => chip(c, CLASS_LABEL[c])).join("")}${this._customClasses.map((c) => chip(c.key, c.label)).join("")}${chip("auto", "自动")}
      </div>
    </div>`;
  }

  /* ---------------- 接线映射 ---------------- */
  _findField(key, label, hint, value) {
    return `<div class="mg-find">${I.search}
      <input class="inp" type="search" data-k="${key}" autocomplete="off" autocapitalize="off" spellcheck="false"
        aria-label="${label}" placeholder="${hint}" value="${esc(value)}">
      <button type="button" data-act="clear-find" aria-label="清空${label}">${I.x}</button>
    </div>`;
  }

  _circuitResults() {
    const match = makeSearch(this._circuitQuery, true);
    let rows = this._circuits;
    if (match) {
      const byId = new Map(), byLight = new Map();
      for (const d of this._devices || []) {
        byId.set(d.device_id, d);
        if (d.light_entity) byLight.set(d.light_entity, d);
      }
      rows = rows.filter(c => {
        const sw = byId.get(c.device_id);
        const lights = (c.lights || []).map(id => byLight.get(id) || {name:id});
        return match({name:c.name, model:c.switch_model, relay_entity:c.relay_entity},
          {name:sw?.name, area_name:sw?.area_name, model:sw?.model, model_id:sw?.model_id, manufacturer:sw?.manufacturer},
          ...lights);
      });
    }
    if (!rows.length) return '<div class="card mg-no-results" role="status">没有匹配的回路，试试开关名或灯具编号</div>';
    const states = this._scheduler?.states || {};
    return (match ? `<div class="hint" style="margin-bottom:8px" role="status">找到 ${rows.length} 条回路</div>` : "") +
      rows.map(c => this._circuitCard(c, states[c.id], "map")).join("");
  }

  _vCircuits() {
    if (!this._circuits) return this._skeleton();
    const circuits = this._circuits;
    const gu = (this._scheduler || {}).global_urgent || "follow";
    return `
      ${this._xmBanner()}
      <div class="mg-title"><h2>供电回路 <small>${circuits.length}</small></h2>
        <div class="acts"><button class="btn tint sm" data-tab="devices">设备识别</button>
        <button class="btn sm" data-act="new">${I.plus} 新建回路</button></div></div>
      <div class="card">
        <h3>随时修复（全局）</h3>
        <div class="seg">
          ${GU_MODES.map(([v, lb, sub]) => `<button data-gu="${v}" class="${gu === v ? "on" : ""}">${lb}<small>${sub}</small></button>`).join("")}
        </div>
        <div class="hint">全局设置优先于各回路下方的「随时修复」开关。</div>
      </div>
      ${circuits.length ? `
        ${this._findField("circuitQuery","搜索回路","搜索回路、开关或灯具",this._circuitQuery)}
        <div data-find-results>${this._circuitResults()}</div>` : `
        <div class="card empty">
          <div class="eic">${I.bulb}</div>
          <h4>从第一条回路开始</h4>
          <p>例如：玄关射灯 1、玄关射灯 2 →「玄关四开 · 按键 1」。向导会带你四步完成。</p>
        </div>`}
      `;
  }

  /* ---------------- 上电状态 ---------------- */
  _vPowerOn() {
    const lamps = this._lamps;
    if (this._lampsLoading && !lamps) {
      return `<div class="card empty"><div class="eic"><span class="spin" style="width:26px;height:26px;border-width:3px"></span></div>
        <h4>正在加载灯具清单</h4><p style="margin-bottom:0">逐个探测灯具的上电状态属性…</p></div>`;
    }
    if (!lamps) {
      return `<div class="card empty"><div class="eic">${I.bolt}</div><h4>尚未加载灯具清单</h4>
        <p>加载全部灯具的上电状态支持度与当前值。</p>
        <button class="btn xl" data-act="lamps-reload">${I.refresh} 加载清单</button></div>`;
    }
    const r = this._pResults;
    const sup = lamps.filter((l) => l.supported);
    const selCount = this._lampSel.size;
    return `
      <div class="notice">${I.info}<div>批量设置灯具「断电恢复后」的行为。<b>断电记忆</b>（默认）让守护修复过程对客户完全无感。</div></div>
      <div class="card">
        <h3>目标模式</h3>
        <div class="seg">
          ${POWER_MODES.map(([m, sub]) => `<button data-pmode="${m}" class="${this._pmode === m ? "on" : ""}">${m}<small>${sub}</small></button>`).join("")}
        </div>
        <div style="display:flex;gap:10px;margin-top:16px;flex-wrap:wrap">
          <button class="btn" style="flex:1;min-width:160px" data-act="apply-sel" ${!selCount || this._pBusy ? "disabled" : ""}>
            ${this._pBusy ? '<span class="spin" style="border-color:rgba(255,255,255,.4);border-top-color:#fff"></span>' : I.check} 应用到选中（${selCount}）</button>
          <button class="btn tint" style="flex:1;min-width:160px" data-act="apply" ${this._pBusy ? "disabled" : ""}>${I.bolt} 应用到全部灯具</button>
          <button class="btn gray" data-act="restore" ${this._pBusy ? "disabled" : ""}>${I.refresh} 还原上次</button>
        </div>
      </div>
      <div style="display:flex;align-items:center;gap:10px;margin:2px 2px 10px">
        <span data-pcount style="font-size:13px;color:var(--text2);font-weight:600">已选 ${selCount} / ${sup.length} 个可设置灯具</span>
        <span style="margin-left:auto"></span>
        <button class="btn gray sm" data-act="lamp-all">全选</button>
        <button class="btn gray sm" data-act="lamp-none">清空</button>
        <button class="btn gray sm" data-act="lamps-reload" ${this._lampsLoading ? "disabled" : ""}>${I.refresh} 刷新</button>
      </div>
      <div id="powrap">${this._lampGroups()}</div>
      ${r ? `
        <div class="gt" as="div"><span>执行结果</span><span class="cnt">${r.length}</span></div>
        <div class="card" style="padding-top:6px;padding-bottom:6px">
          ${r.map((x) => {
            const meta = { success: ["成功", "b-green"], failed: ["失败", "b-red"], unsupported: ["无此类选项", "b-gray"] }[x.status] || [x.status, "b-gray"];
            return `<div class="li">
              <div class="main">
                <div class="tt">${esc(x.name)}</div>
                <div class="ds">${esc(x.detail || "")}${x.current_before !== undefined && x.current_after !== undefined ?
                  ` · <span class="mono">${esc(String(x.current_before))} → ${esc(String(x.current_after))}</span>` : ""}</div>
              </div>
              <span class="bd ${meta[1]}">${meta[0]}</span>
            </div>`;
          }).join("")}
        </div>` : ""}`;
  }

  _lampGroups() {
    const lamps = this._lamps || [];
    const rooms = {};
    for (const l of lamps) { const k = l.area_name || "未分配房间"; (rooms[k] = rooms[k] || []).push(l); }
    const roomNames = Object.keys(rooms).sort((a, b) =>
      (a === "未分配房间") - (b === "未分配房间") || a.localeCompare(b, "zh-Hans-CN"));
    if (!roomNames.length) {
      return `<div class="card empty"><div class="eic">${I.bulb}</div><h4>没有灯具</h4><p style="margin-bottom:0">请先在「设备识别」扫描并确认灯具分类。</p></div>`;
    }
    return roomNames.map((rm) => {
      const key = `po:${rm}`;
      const closed = !!this._collapsed[key];
      const list = rooms[rm].slice().sort((a, b) =>
        (a.online === false) - (b.online === false) ||
        String(a.name).localeCompare(String(b.name), "zh-Hans-CN"));
      return `<button class="gt room${closed ? " closed" : ""}" data-act="fold" data-id="${esc(key)}">
          <span>${esc(rm)}</span><span class="cnt">${list.length}</span><span class="chev">${I.chevD}</span>
        </button>
        ${closed ? "" : list.map((l) => this._lampRow(l)).join("")}`;
    }).join("");
  }

  _lampSelSyncDOM() {
    // 勾选变化只同步行高亮 / 计数文本 / 应用按钮，不整页重绘
    const n = this._lampSel.size;
    const supN = (this._lamps || []).filter((l) => l.supported).length;
    this.shadowRoot.querySelectorAll("[data-lamp-sel]").forEach((el) =>
      el.classList.toggle("on", this._lampSel.has(el.dataset.lampSel)));
    const cnt = this.shadowRoot.querySelector("[data-pcount]");
    if (cnt) cnt.textContent = `已选 ${n} / ${supN} 个可设置灯具`;
    const ab = this.shadowRoot.querySelector('[data-act="apply-sel"]');
    if (ab && !this._pBusy) {
      ab.disabled = !n;
      ab.innerHTML = `${I.check} 应用到选中（${n}）`;
    }
  }

  _lampRow(l) {
    const on = this._lampSel.has(l.device_id);
    const cur = l.current === null || l.current === undefined ? "—" : String(l.current);
    return `<button class="pick${on ? " on" : ""}" data-lamp-sel="${esc(l.device_id)}" ${l.supported ? "" : "disabled"}>
      <span class="pic">${I.bulb}</span>
      <span class="pm">
        <span class="pt">${esc(l.name)}${l.supported ? "" : ' <span class="bd b-gray" style="font-size:10.5px;padding:2px 8px">可能不支持上电状态</span>'}${l.online === false ? ' <span class="bd b-gray" style="font-size:10.5px;padding:2px 8px">离线</span>' : ""}</span>
        <span class="pd"><span class="mono">${esc(l.model)}</span> · 当前: <span class="cur-v">${esc(cur)}</span></span>
      </span>
      <span class="box">${I.check}</span>
    </button>`;
  }

  /* ---------------- 自定义分类管理 ---------------- */
  _clsMgrSheet() {
    return `<div class="sheet">
      <button class="mask" data-act="clsmgr-close" aria-label="关闭"></button>
      <div class="sbox"><div class="grabber"></div>
        <h2>管理自定义分类</h2>
        <div class="sheet-sub">自定义分类会出现在每台设备的「分类」胶囊组中（内置 11 类之后）</div>
        ${(this._customClasses || []).length ? `<div class="card" style="box-shadow:none;background:var(--card2);margin:0 0 12px;padding:6px 14px">
          ${this._customClasses.map((c) => `<div class="li">
            <span class="bd b-steel">${esc(c.label)}</span>
            <span class="main"><span class="ds mono" style="margin-left:6px">${esc(c.key)}</span></span>
            <button class="btn red sm" data-act="cls-del" data-id="${esc(c.key)}">${I.trash}</button>
          </div>`).join("")}
        </div>` : `<div class="empty" style="padding:20px 12px"><p style="margin:0">还没有自定义分类</p></div>`}
        <label class="f-lb" style="margin-top:0">新增分类名称</label>
        <div style="display:flex;gap:10px">
          <input class="inp" style="flex:1" type="text" data-k="clsnew" placeholder="如：氛围灯组" maxlength="12">
          <button class="btn" data-act="cls-add">${I.plus} 新增</button>
        </div>
        <div class="hint" style="margin-top:8px">名称即分组标签，键名自动生成；删除分类不会改动已归类设备（其分类标签将回退显示为键名）。</div>
        <div class="ft-btns"><button class="btn gray" data-act="clsmgr-close">完成</button></div>
      </div></div>`;
  }

  async _saveCustomClasses(arr, msg) {
    this._customClasses = arr;
    this._render();
    try {
      await this._call({ type: `${DOMAIN}/set_settings`, settings: { custom_classes: arr } });
      if (msg) this._toastMsg(msg, "ok");
    } catch (e) { this._toastMsg("保存失败：" + (e.message || e), "err"); await this._loadSettings(); }
    this._render();
  }

  /* ---------------- 配方库 ---------------- */
  _vProfiles() {
    if (!this._profiles) return this._profileError?`<div class="notice err">配方加载失败 <button class="btn gray sm" data-act="reload-profiles">再试一次</button></div>`:this._skeleton();
    const profiles = Object.entries(this._profiles.switch);
    return `<div class="mg-title"><h2>配方库 <small>${profiles.length}</small></h2>
      <button class="btn" data-act="learn-open">${I.plus} 添加配方</button></div>
      ${profiles.length ? profiles.map(([id,p]) => {
        const used = (this._circuits||[]).filter(c=>c.profile_id===id);
        const desc=[p.manufacturer,p.model_id||p.model].filter(v=>v&&v!==p.alias);
        return `<section class="card"><div class="mg-title"><h3>${esc(p.alias)}</h3><span class="bd b-green">听声通过</span></div>
          <div class="hint">${desc.length?esc(desc.join(" "))+" · ":""}已验证 ${Object.keys(p.verified||{}).length} 个按键</div>
          <div class="mg-row">${used.length?esc(used.map(c=>c.name).join("、")):"尚未绑定回路"}</div>
          <div class="acts"><button class="btn sm tint" data-tab="circuits">管理回路</button>
          <button class="btn sm gray" data-act="rename-recipe" data-id="${id}">改名</button>
          <button class="btn sm red" data-act="delete-recipe" data-id="${id}" ${used.length?"disabled":""}>删除</button></div></section>`
      }).join("") : `<div class="card empty"><div class="eic">${I.book}</div><h4>还没有现场配方</h4>
      <p>选一个开关，记录日常和普通两种模式。切回原模式后听声验证，即可保存到本户。</p></div>`}
      ${this._legacy?.length?`<details class="card"><summary>旧版配方存档 · ${this._legacy.length}</summary><p class="hint">旧版混有预装条目，已保留原始记录。请现场学习后再选择启用。</p>${this._legacy.map(esc).join("、")}</details>`:""}`;
  }

  async _match(d,b,preferred) {
    const result=await this._work({op:"match",device:d.device_id,relay:b.relay,profile_id:preferred||undefined});
    return result.matches[0]||null;
  }

  _work(data) { return this._call({type:DOMAIN+"/workshop",data}); }

  async _manageRecipe(op,id) {
    const p=this._profiles.switch[id];
    if(op==="rename"){
      this._prof={id,alias:p.alias}; this._render();return;
    }
    if(op==="delete" && !await this._confirm({title:"删除这条配方？",body:p.alias,okText:"删除",danger:true}))return;
    try{
      await this._work({op:op==="commit"?"rename":op,profile_id:id,alias:this._prof?.alias||""});
      this._prof=null;await this._loadProfiles();
    }catch(e){this._toastMsg(e.message||String(e),"err")}
  }

  _profSheet(){
    return `<div class="sheet"><div class="mask"></div><div class="sbox"><h2>修改配方名称</h2>
      <input class="inp" aria-label="配方名称" maxlength="80" data-prof="alias" value="${esc(this._prof.alias)}">
      <div class="ft-btns"><button class="btn gray" data-act="prof-close">取消</button>
      <button class="btn" data-act="prof-save">保存</button></div></div></div>`;
  }

  async _openLearn(reuse=false) {
    if(this._learn)return;
    if(this._xiaomiMissing&&!this._wiz)return this._startGuide();
    this.shadowRoot.querySelector(".toast")?.remove();
    if(!this._devices?.length) await this._scan(true);
    if(!this._devices?.length)return this._toastMsg("请先在回路页扫描设备","err");
    const w=this._wiz;
    const dev=this._devices.find(d=>d.device_id===w?.device_id);
    const b=dev?.buttons.find(b=>b.index===w.button);
    if(w&&!b)return this._toastMsg("请重新选择按键","err");
    const match=reuse?w.recommendation:null;
    this._learn={step:match?4:b?1:0,deviceId:dev?.device_id,button:b?.index,
      match,tried:w?.tried||[],alias:"",busy:false,error:"",path:[]};
    this._render();
  }

  _devPickerHtml(sel, prefix) {
    return `<input class="inp" data-psearch="${prefix}" aria-label="搜索开关" placeholder="搜索开关名称，如「玄关」" value="${esc(sel.search || "")}" style="margin:10px 0 4px">
      <div data-pwrap="${prefix}">${this._devPickerBody(sel, prefix)}</div>`;
  }

  _devPickerBody(sel, prefix) {
    const q = makeSearch(sel.search);
    const devs = (this._devices || []).filter((d) => ["wall_switch","actuator"].includes(d.classification) && d.buttons?.length);
    const rooms = {};
    for (const d of devs) {
      if (q && !q(d)) continue;
      const r = d.area_name || "未分配房间";
      (rooms[r] = rooms[r] || []).push(d);
    }
    const names = Object.keys(rooms).sort((a, b) =>
      (a === "未分配房间") - (b === "未分配房间") || a.localeCompare(b, "zh-Hans-CN"));
    if (!names.length) return q
      ? `<div class="hint">没有匹配「${esc(sel.search)}」的开关</div>`
      : `<div class="hint">没有扫描到带按键的开关设备，请先到设备页扫描。</div>`;
    return names.map((r) => `
      <div class="lr-room">${esc(r)}<span class="cnt">${rooms[r].length}</span></div>
      ${rooms[r].map((d) => {
        const on = sel.deviceId === d.device_id;
        return `<button class="lr-dev${on ? " on" : ""}" data-act="${prefix}-dev" data-id="${esc(d.device_id)}">
          <span class="nm">${esc(d.name || d.model || d.device_id)}</span>
          ${d.online === false ? `<span class="bd b-gray" style="font-size:10px;padding:1px 7px;flex-shrink:0">离线</span>` : ""}
          <span class="mt">${esc(d.model || "")}</span>
          <span class="chev">${I.chevD}</span>
        </button>
        <div class="lr-keys" data-keys="${esc(d.device_id)}" style="${on ? "" : "display:none"}">${(d.buttons || []).map((b) =>
          `<button class="chip-b xs${on && sel.button === b.index ? " on" : ""}" data-act="${prefix}-btn" data-id="${b.index}">按键${b.index} · ${esc(b.label)}</button>`).join("")}</div>`;
      }).join("")}`).join("");
  }

  _learnSheet(){
    const l=this._learn,d=this._devices?.find(d=>d.device_id===l.deviceId);
    const b=d?.buttons.find(b=>b.index===l.button);
    const sw=(op,t,secondary=false,disabled=false)=>`<button class="btn ${secondary?"gray":""}" data-act="lesson" data-id="${op}" ${disabled||l.busy?"disabled":""}>${t}</button>`;
    const step=l.step,learning=step>=1&&step<=3;
    let title="添加配方",body="",foot="";
    if(step===0){
      body=this._devPickerHtml(l,"learn");
      foot=sw("pick","下一步",false,!b);
    }else if(step===6){
      title="已自动匹配";
      body=`<h3>${esc(l.match.alias)}</h3><p>测试通过后，这个按键就能使用该配方。</p>`;
      foot=sw("ready","测试");
    }else if(step===7){
      title="试试现场学习";
      body="<p>配方库里没有其他合适的配方了。打开米家，按提示切换两次按键模式，我们会记录变化。</p>";
      foot=sw("fresh","开始现场学习");
    }else if(step===8){
      title="联系开发者";
      const info=`灯具守护 v${PANEL_VERSION} · HA Core ${this.hass?.config?.version||"—"} · ${d.manufacturer||""} ${d.model_id||d.model} · 固件 ${d.firmware||"未知"} · 第 ${b.index} 键 · 现场验证未通过`;
      body=`<p>暂时没有找到可用的配方。请用微信扫码联系开发者，并把下方信息发给他。</p>
        <img class="contact" src="${esc(CONTACT_URL)}" alt="开发者微信二维码">
        <div class="hint">${esc(info)}</div>`;
      foot=`<button class="btn" data-act="copy" data-v="${esc(info)}">${I.copy} 复制设备信息</button>`;
    }else if(step===9){
      title="请先检查开关";
      body="<p>测试已暂停。请在米家检查供电和日常模式，再返回回路查看状态。</p>";
      foot=sw("help","联系开发者");
    }else if(step<=3){
      title=["","确认日常模式","切换到普通开关","切回日常模式"][step];
      if(step===1){
        body="<p>在米家确认这个按键处于无线或场景模式，灯具保持常供电。</p>";
        foot=sw("start","记录日常模式");
      }else if(step===2){
        body=`<p>在米家把第 ${b.index} 键切到普通开关模式，其他按键保持不变。</p>
          ${l.noChange?sw("back","仍未识别，先切回日常模式",true):""}`;
        foot=sw("diff","已切换");
      }else{
        body=`<p>在米家把第 ${b.index} 键切回原来的无线或场景模式，然后回来确认。</p>`;
        foot=sw("restore","已切回，确认");
      }
    }else if(step===4){
      title="请到开关旁，听继电器的声音";
      const lamps=this._wiz?.lights||this._circuits?.find(c=>c.relay_entity===b?.relay)?.lights;
      body=`<p>确认按键处于日常模式。这一路会短暂断电再恢复，请听是否有断开和吸合两声。</p>
        ${lamps?.length?`<div class="hint">将断电约 1.5 秒 · ${esc(lamps.slice(0,3).map(id=>this._lampName(id)).join("、"))}${lamps.length>3?" 等 "+lamps.length+" 盏":""}</div>`:""}`;
      foot=sw("test","我已就位，验证");
    }else if(step===5){
      title=l.ok?"听到断开和吸合两声了吗？":"这次测试未通过";
      body=`<p>${l.ok?"请确认声音来自这个按键，无需等待灯具上线。":"开关未完成验证，不能保存本次结果。"}
        ${l.more?"继续测试会让这一路再次短暂断电。":""}</p>
        ${!l.ok||l.match?"":`<label class="f-lb">配方名称</label><input class="inp" maxlength="80" data-k="recipeName" value="${esc(l.alias)}">`}
        `;
      foot=sw("retry",l.more?(l.ok?"没听到，继续测试":"继续测试"):l.ok?"没听到":l.match?"现场学习":"联系开发者",l.ok)
        +(l.ok?sw("save","听到了，保存"):"");
    }
    const back=`data-act="lesson" data-id="close" ${l.busy?"disabled":""}`;
    const section=learning?"现场学习":step===4||step===5?"听声验证":"配方库";
    return `<div class="sheet"><div class="mask"></div><div class="sbox flow mg-lesson" role="dialog" aria-modal="true" aria-labelledby="learn-heading">
      ${this._flowHeader(section,step,learning?3:0,back,!!l.session||[5,7,8,9].includes(step))}
      <div class="flow-main">
        <h2 id="learn-heading" tabindex="-1">${title}</h2>
        <div class="flow-device">${step?esc(d?.name)+" · 第 "+l.button+" 键":"选择开关和供电按键，自动匹配配方。"}</div>
        ${l.busy?`<div class="mg-row" role="status"><span class="spin"></span> ${l.testing?"正在测试，请留意开关声音…":"正在处理…"}</div>`:body}
        ${l.error?`<div class="notice err" role="alert">${esc(l.error)}</div>`:""}
      </div>
      <div class="flow-footer"><div class="flow-actions">${foot}</div></div></div></div>`;
  }

  async _lesson(op){
    const l=this._learn;if(!l||l.busy)return;
    const d=this._devices?.find(d=>d.device_id===l.deviceId),b=d?.buttons.find(b=>b.index===l.button);
    const release=async()=>{
      if(l.session)await this._work({op:"close",session:l.session}).catch(()=>{});
      l.session=null;
    };
    if(op==="close"){
      // 只回退纯页面步骤。记录模式或测试供电后须结束本次会话。
      if(!l.session&&l.path.length){
        l.step=l.path.pop();l.error="";
        if(l.step===0)l.match=null;
        this._render();return;
      }
      if([2,3].includes(l.step)&&!await this._confirm({title:"确认已切回原模式？",body:"退出前，请在米家把该按键恢复到原来的日常模式。",okText:"已恢复，退出"}))return;
      l.busy=true;await release();
      this._learn=null;this._render();return;
    }
    if(!b)return;
    l.error="";
    l.busy=true;l.testing=op==="test"||(op==="retry"&&l.more);
    this._render();
    const action=(cmd,extra={})=>this._work({op:cmd,session:l.session,device:d.device_id,relay:b.relay,...extra});
    try{
      if(op==="pick"){
        l.match=await this._match(d,b);
        l.path.push(0);l.step=l.match?6:1;
      }else if(op==="ready"){l.path.push(l.step);l.step=4}
      else if(op==="fresh"){l.path.push(l.step);l.match=null;l.step=1}
      else if(op==="help"){await release();l.step=8}
      else if(op==="start"){
        l.session=(await action("start",{tried:l.tried})).session;l.path=[];
        const model=(d.model_id||d.model||"开关").slice(0,65);
        const names=new Set(Object.values(this._profiles?.switch||{}).map(p=>p.alias));
        l.alias=model;
        for(let i=2;names.has(l.alias);i++)l.alias=model+" · "+i;
        l.step=2;
      }else if(op==="diff"){
        await action("diff");l.direct=false;l.step=3;
      }else if(op==="back"){
        l.direct=true;l.step=3;
      }else if(op==="restore"){
        const result=await action(l.direct?"direct":"restore");
        if(result.total)l.step=4;
        else{await release();l.step=8}
      }else if(op==="retry"&&!l.more){
        await release();
        if(l.match&&this._wiz)Object.assign(this._wiz,{recommendation:null,profile_id:"",matchError:"",tried:l.tried,detached:true});
        l.step=l.match?7:8;
      }else if(l.testing){
        if(!l.session){l.session=(await action("start",{profile_id:l.match.id})).session;l.path=[];}
        const result=await action(op==="test"?"test":"next");
        if(result.profile_id)l.tried.push(result.profile_id);
        if(l.match&&this._wiz&&(!result.ok||op==="retry")){
          Object.assign(this._wiz,{recommendation:null,profile_id:"",matchError:"",tried:l.tried,detached:true});
        }
        Object.assign(l,{step:5,ok:result.ok,more:result.more,error:result.error||""});
      }else if(op==="save"){
        const result=await action("save",{alias:l.alias,heard:true});
        this._learn=null;
        await this._loadProfiles();
        const id=result.profile_id;
        if(this._wiz)Object.assign(this._wiz,{profile_id:id,detached:false,matchError:"",tried:[],
          recommendation:{id,alias:this._profiles?.switch[id]?.alias||l.alias||l.match?.alias,verified:true}});
        this._toastMsg(this._wiz?"验证通过，请保存回路":l.match?"按键验证已保存":"已保存到配方库","ok");
      }
    }catch(e){
      l.error=e.message||String(e);
      if(op==="diff")l.noChange=l.error.includes("未检测到切换");
      if(l.testing)l.step=9;
    }finally{l.busy=false;l.testing=false;this._render()}
  }

  _guideKey(){return "mesh-guard:guide:"+ (this._settings?.device_fingerprint||"local")}
  _startGuide(){
    this._guide={step:0,path:[],mi:this._xiaomiMissing?(this._miState==="unavailable"?2:0):null,url:this._setDraft.wework_webhook??this._settings?.wework_webhook??"",busy:false};
    this._render();
  }
  _flowHeader(label,index,total,back,exit=false){
    const meter=total?`<div class="flow-progress" aria-hidden="true">${Array.from({length:total},(_,i)=>`<i class="${i<index?"on":""}"></i>`).join("")}</div>`:"";
    return `<div class="flow-top"><div class="flow-nav">
      <button class="flow-back${exit?" exit":""}" ${back}>${exit?I.x:I.chevR}${exit?"退出":"返回"}</button>
      <div class="flow-stage" aria-live="polite">${label}${total?`<b>${index} / ${total}</b>`:""}</div>
    </div>${meter}</div>`;
  }

  _guideSheet(){
    const g=this._guide,mi=g.mi!=null;
    const attrs=id=>`data-act="guide" data-id="${id}" ${g.busy?"disabled":""}`;
    const button=(id,label,style="btn")=>`<button class="${style}" ${attrs(id)}>${label}</button>`;
    const link=(url,label,primary=false)=>`<a class="${primary?"btn flow-cta":"flow-option"}" target="_blank" rel="noopener noreferrer" href="${url}">${label}${I.external}</a>`;
    const openHA=()=>link("/config/integrations","打开设备与服务");
    const list=(...rows)=>`<ol class="directions">${rows.map(t=>`<li><span>${t}</span></li>`).join("")}</ol>`;
    const links=(...items)=>`<div class="flow-links">${items.join("")}</div>`;
    const alt=(id,t)=>button(id,t,"flow-plain muted");
    const notify=mi&&!g.saved?button("mi-notify",I.bell+'先设置群通知<span class="arr">'+I.chevR+'</span>',"flow-plain"):"";
    let section="接入米家",index=g.mi+1,total=3,icon=I.house,title="",body="",tip="",actions="",extras="",question="",pair=false;
    if(mi){
      extras=alt("end","稍后接入")+notify;
      if(g.mi===0){
        title="接入 Xiaomi Home";
        body=list("在电脑上打开<strong>灯具守护部署助手</strong>，选择下方这台 HA。","选择<strong>接入米家</strong>。助手会检查并自动安装 Xiaomi Home，无需 HACS 或 GitHub 账号。","在小米页面登录，按提示完成验证，再选择家庭。")+
          `<div class="flow-device" style="margin-top:14px">当前 HA　<strong>${esc(location.host||"离线演示")}</strong></div>`;
        tip="在助手中授权会自动返回所选 HA。已完成登录时，回到这里检查连接。";
        question="需要在 HA 中自行设置？";
        pair=true;
        actions=button("mi-next","手动安装说明","btn gray")+button("mi-login","检查接入情况","btn tint");
      }else if(g.mi===1){
        icon=I.download;title="手动安装 Xiaomi Home";
        body=list("可以优先使用部署助手自动安装。如需手动安装，在 <strong>HACS</strong> 搜索 <strong>Xiaomi Home</strong>。",
          "确认作者是 <strong>XiaoMi</strong>，打开详情点「<strong>下载</strong>」。",
          "按提示重启 HA，再打开灯具守护。")+
          links(link("https://github.com/XiaoMi/ha_xiaomi_home","查看小米官方安装说明"),
                link("https://www.hacs.xyz/docs/use/download/download/","侧边栏没有 HACS？查看安装方法"));
        actions=button("mi-next","已安装，去登录");
      }else{
        const reconnect=this._miState==="unavailable";
        icon=I.link;title=reconnect?"重新连接米家":"检查米家连接";
        body=(reconnect?list("在<strong>设备与服务</strong>中找到 <strong>Xiaomi Home</strong> 或 <strong>Xiaomi Miot Auto</strong>。",
           "根据页面提示启用集成、重新登录或重新加载。"):
          list("在「<strong>添加集成</strong>」里选择 <strong>Xiaomi Home</strong>。",
               "选择与米家 App 相同的地区，登录小米账号并授权。",
               "回到 HA，勾选要接入的家庭，完成设备同步。"))+links(openHA());
        tip="若授权后无法返回，请回到电脑上的部署助手，选择「接入米家」重新授权，无需改网址。";
        actions=button("mi-check",g.busy?"正在检查…":"检查连接");
      }
    }else if(g.step===0){
      section="新手引导";total=0;icon=I.okc;title="米家已连接";
      body=list("在 HA 的<strong>设备与服务</strong>里查看同步的灯具，核对家庭和房间。","下一步可设置企业微信群通知，接收掉线提醒和修复结果。");
      actions=button("next","设置群通知");
      extras=alt("skip","稍后设置");
    }else if(g.step===4){
      section="新手引导";total=0;icon=this._xiaomiMissing?I.house:I.bulb;
      title=this._xiaomiMissing?"接入米家后再创建回路":"创建第一条回路";
      body=this._xiaomiMissing?`<p>${g.saved?"群通知已保存。":""}接入 Xiaomi Home 后，就可以选择供电开关、按键和灯具。也可以稍后从总览继续。</p>`:
        list("选择给灯具供电的<strong>开关和按键</strong>，未接线的按键留空。","勾选这个按键控制的<strong>灯具</strong>。每盏灯只能加入一条回路。",
             "核对自动匹配的配方。没有合适的配方时，跟着提示现场学习。");
      actions=this._xiaomiMissing?button("mi-start","继续接入米家"):button("circuit","新建回路");
      extras=alt("skip","稍后再说");
    }else{
      section="设置群通知";index=g.step;icon=I.bell;
      extras=alt("skip","跳过群通知");
      if(g.step===1){
        title="选择企业微信群";
        body=list("打开电脑版<strong>企业微信</strong>，选一个企业内部群。",
          "点群聊右上角的「<strong>…</strong>」。也可右键群聊，选「<strong>管理聊天信息</strong>」。");
        tip="普通微信群不支持群机器人。没有管理权限时，可联系企业管理员。";
        actions=button("next","已打开群设置");
        extras+=button("paste","已有地址"+I.chevR,"flow-plain");
      }else if(g.step===2){
        icon=I.dev;title="添加群机器人";
        body=list("在群设置里找「<strong>消息推送</strong>」或「<strong>群机器人</strong>」。",
          "点「<strong>添加</strong>」，选「<strong>自定义消息推送</strong>」。起名为「灯具守护」并保存。",
          "找到 <strong>Webhook 地址</strong>，点「<strong>复制</strong>」。");
        tip="如果群里已有机器人，也可以直接复制它的地址。";
        actions=button("next","已复制地址");
      }else{
        icon=I.link;title="测试群通知";
        body=`<p>粘贴群机器人的完整地址，发送一条测试消息。确认群里收到后再保存。</p>
          <label class="f-lb" for="mg-hook">Webhook 地址</label>
          <input id="mg-hook" type="password" class="inp" data-k="guideUrl" value="${esc(g.url)}" placeholder="粘贴 Webhook 地址" autocomplete="off" ${g.busy?"disabled":""}>
          ${g.sent?'<div class="notice" role="status">已发送测试请求，请在群里查看「灯具守护 · 通知测试」。</div>':""}`;
        tip="地址仅用于这台 HA，请勿分享给他人。";
        actions=g.sent?button("save",g.busy?"正在保存…":"已收到，保存"):button("test",g.busy?"正在发送…":"发送测试消息");
        if(g.sent)extras+=button("test","重新发送","flow-plain");
      }
    }
    return `<div class="sheet"><div class="mask"></div><div class="sbox flow" role="dialog" aria-modal="true" aria-labelledby="guide-heading">
      ${this._flowHeader(section,index,total,attrs("prev"))}
      <div class="flow-main">
        <div class="flow-title"><span class="mark${icon===I.okc?" good":""}" aria-hidden="true">${icon}</span><h2 id="guide-heading" tabindex="-1">${title}</h2></div>
        ${body}${tip?`<div class="tip">${tip}</div>`:""}
        ${g.error?`<div class="notice ${mi?"warn":"err"}" role="alert">${esc(g.error)}</div>`:""}
      </div>
      <div class="flow-footer">${question?`<div class="question">${question}</div>`:""}
        <div class="flow-actions${pair?" equal":""}">${actions}</div>
        <div class="flow-alt">${extras}</div>
      </div>
    </div></div>`;
  }
  async _guideAction(op){
    const g=this._guide;if(!g||g.busy)return;
    g.error="";
    if(op==="prev"&&!g.path.length)op="end";
    if(op==="end"||op==="circuit"||(op==="skip"&&[0,4].includes(g.step))){
      try{localStorage.setItem(this._guideKey(),"done")}catch{}
      this._guide=null;
      if(op==="circuit"){this._setTab("circuits");this._openWiz()}
      this._render();return;
    }
    if(op==="mi-check"){
      g.busy=true;this._render();
      await this._loadStatus();
      if(this._guide!==g)return;
      g.busy=false;
      if(this._xiaomiMissing)g.error=this._connectError||"还没检测到已加载的米家集成。请确认已完成配置，并等待 HA 加载。";
      this._render();return;
    }
    const visit=(step,mi=null)=>{
      g.path.push({step:g.step,mi:g.mi});
      g.step=step;g.mi=mi;
    };
    if(op==="prev"){
      const previous=g.path.pop();
      if(previous)Object.assign(g,previous);
    }
    if(op==="mi-start")visit(g.step,this._miState==="unavailable"?2:0);
    if(op==="mi-login")visit(g.step,2);
    if(op==="mi-next"&&g.mi!=null&&g.mi<2)visit(g.step,g.mi+1);
    if(op==="mi-notify")visit(1);
    if(op==="skip")visit(4);
    if(op==="paste")visit(3);
    if(op==="next"&&g.step<3)visit(g.step+1);
    if(op==="test"||op==="save"){
      g.busy=true;this._render();
      try{
        const url=g.url.trim();
        if(op==="test"){
          g.sent=false;
          if(!url)throw Error("请先粘贴群机器人的 Webhook 地址");
          await this._call({type:DOMAIN+"/test_hook",url});
          g.sent=url;
        }else if(g.sent===url&&url){
          await this._call({type:DOMAIN+"/set_settings",settings:{wework_webhook:url}});
          this._settings.wework_webhook=url;
          delete this._setDraft.wework_webhook;
          g.saved=true;visit(4);this._toastMsg("群通知已保存","ok");
        }
      }catch(e){g.error=e.message||String(e)}
      finally{g.busy=false}
    }
    this._render();
  }

  /* ---------------- 设置 ---------------- */
  _updateCard() {
    const u = this._updateState || {}, busy = this._updateBusy;
    const button = (op, label, primary=false) =>
      `<button class="btn sm${primary ? "" : " tint"}" data-act="update-${op}" ${busy?"disabled":""}>${label}</button>`;
    const stale = u.current && u.current !== PANEL_VERSION;
    const pending = !!u.pending, ready = !!u.available;
    const sources = u.mirrors || [];
    const primary = sources.filter(s => s === "Gitee" || s === "GitHub");
    const via = primary.length === 2 ? "Gitee 和 GitHub 版本一致" :
      primary.length ? "已验证来源 · " + primary[0] : "仅获取到备用分发版本";
    const status = stale ? "请刷新页面，加载新版灯具守护。" :
      pending ? (u.restarting ? "已请求重启，HA 恢复连接后请刷新页面。" : "新版已安装。重启 HA 时，全屋自动化会短暂停止。") :
      ready ? (u.offline ? "离线更新包已验证" : "发现新版本，已验证发布签名。") :
      u.offline ? (u.latest === u.current ? "所选更新包与当前版本相同，无需安装。" : "所选更新包版本较低，已保留当前版本。") :
      u.latest ? (u.latest === u.current ? (primary.length ? "已是最新正式版" : "暂未发现新版，可稍后再检查。") : "当前版本高于发布渠道的版本") :
      "自动比对 Gitee 和 GitHub，优先从国内下载。HA 无法联网时可选择离线包。";
    const target = u.pending || (ready && u.latest);
    return `<div class="card mg-update">
      <div class="mg-title"><h3>集成更新</h3><span class="bd b-blue">v${esc(u.current || PANEL_VERSION)}${target ? " → v"+esc(target) : ""}</span></div>
      <div class="hint" role="status">${esc(busy || status)}</div>
      ${u.latest && !busy && !pending && !stale && !u.offline ? `<div class="sources">${esc(via)}</div>` : ""}
      ${ready && !pending && !busy && u.notes ? `<div class="update-notes">${esc(u.notes)}</div>` : ""}
      ${this._updateError ? `<div class="notice warn" role="alert">${esc(this._updateError)}</div>` : ""}
      <div class="acts">
        ${stale || u.restarting ? button("reload", "刷新页面", true) :
          pending ? button("restart", "重启 HA", true) :
          ready ? button("install", "安装更新", true) + button("discard", "暂不更新") +
            (this._updateError && !u.offline ? button("file", "选择离线包") : "") :
          button("check", this._updateError ? "重新检查" : "检查更新", true) + button("file", "选择离线包")}
      </div>
      <input type="file" data-update-file hidden accept=".zip,application/zip" aria-label="选择灯具守护更新 ZIP 文件">
    </div>`;
  }

  _updateCall(op, extra={}) {
    return this._call({type: DOMAIN+"/update", data:{op, ...extra}});
  }

  async _updateAction(op, file) {
    if (this._updateBusy || !this.hass?.user?.is_admin) return;
    const u = this._updateState || {};
    const unsaved = Object.keys(this._setDraft).length > 0 ||
      JSON.stringify(this._wins || []) !== JSON.stringify(this._settings?.repair_windows || []);
    if (op === "install" && !await this._confirm({
      title:"安装灯具守护 v"+u.latest+"？", okText:"确认安装",
      body:"将备份当前集成并保留授权、配方和回路。安装完成后，由你选择何时重启 HA。"
    })) return;
    if (op === "restart" && !await this._confirm({
      title:"现在重启 Home Assistant？", okText:"确认重启",
      body:(unsaved ? "本页有未保存的修改，重启后将丢失。建议先取消并保存设置。" : "")+"重启期间全屋自动化会短暂停止，请确认现在可以中断服务。"
    })) return;
    const progress = text => { this._updateBusy=text; this._render(); };
    this._updateError = "";
    if (op !== "status") progress({
      check:"正在检查最新版本…", upload:"正在读取离线包…", discard:"正在取消…",
      install:u.offline ? "正在备份并安装…" : "正在下载、校验并安装，请稍候…", restart:"正在请求重启…"
    }[op]);
    const request = this._updateRequest = Symbol();
    try {
      let result;
      if (op === "upload") {
        if (!file?.size || file.size > 16*1024*1024) throw Error("请选择不超过 16 MB 的灯具守护更新 ZIP。");
        const {ticket} = await this._updateCall("begin");
        for (let offset=0; offset<file.size; offset+=196608) {
          const bytes = new Uint8Array(await file.slice(offset, offset+196608).arrayBuffer());
          let binary = "";
          for (let i=0;i<bytes.length;i+=8192) binary += String.fromCharCode(...bytes.subarray(i,i+8192));
          const reply = await this._updateCall("chunk", {ticket,offset,data:btoa(binary)});
          if (reply.received !== offset+bytes.length) throw Error("文件传输中断，请重新选择。");
          progress("正在传到本机 HA · "+Math.floor(reply.received*100/file.size)+"%");
        }
        progress("正在验证离线包…");
        result = await this._updateCall("finish", {ticket});
      } else {
        const args = op==="install" ? {ticket:u.ticket,version:u.latest} :
          op==="restart" ? {version:u.pending} : op==="discard" ? {ticket:u.ticket} : {};
        result = await this._updateCall(op,args);
      }
      if (request === this._updateRequest) this._updateState=result;
    } catch (err) {
      if (request !== this._updateRequest) return;
      this._updateError = err?.message || "更新服务暂时不可用，请刷新后重试。";
      if (op !== "status") {
        try { this._updateState = await this._updateCall("status"); }
        catch { this._updateState = null; }
      }
    } finally {
      if (request === this._updateRequest) {
        this._updateBusy = "";
        this._render();
      }
    }
  }

  _reloadPanel() {
    try { window.parent.location.reload(); } catch { location.reload(); }
  }

  _vSettings() {
    if (!this._settings) return this._skeleton();
    const s = { ...this._settings, ...this._setDraft };
    const wins = this._wins || [];
    const tm = (k, lb, ds, unit) => `
      <div class="setrow">
        <div class="st"><b>${lb}</b><span>${ds}</span></div>
        <div class="uw"><input class="inp" type="number" min="0" data-k="set_${k}" data-set="${k}" value="${esc(s[k] ?? "")}"><span class="unit">${unit}</span></div>
      </div>`;
    return `
      ${this.hass?.user?.is_admin ? this._updateCard() : ""}
      <div class="card">
        <div class="mg-title"><h3>设备信息</h3><button class="btn tint sm" data-tab="poweron">灯具上电状态</button></div>
        <div class="hint">灯具守护 v${PANEL_VERSION} · HA Core ${esc(this.hass?.config?.version||"—")}</div>
        <div class="kv-row">
          <span class="kl">设备ID</span>
          <span class="kval">${esc(s.device_fingerprint || "—")}</span>
          <button class="btn gray sm" data-act="copy" data-v="${esc(s.device_fingerprint || "")}">${I.copy} 复制</button>
        </div>
        <div class="kv-row">
          <span class="kl">授权码</span>
          <span class="kval">${esc(s.activation_code || "—")}</span>
          <button class="btn gray sm" data-act="copy" data-v="${esc(s.activation_code || "")}">${I.copy} 复制</button>
        </div>
        <div class="hint">同一台设备删除并重装集成，设备ID不变，原授权码仍可激活。</div>
      </div>
      <div class="card">
        <div class="mg-title"><h3>站点与告警</h3><button class="btn tint sm" data-act="guide-open">新手引导</button></div>
        <label class="f-lb" style="margin-top:2px">站点名称</label>
        <input class="inp" type="text" data-k="set_site_name" data-set="site_name" value="${esc(s.site_name || "")}" placeholder="如：杭州·云栖小筑">
        <label class="f-lb">企业微信机器人 Webhook</label>
        <input class="inp mono" type="password" autocomplete="off" data-k="set_hook" data-set="wework_webhook" value="${esc(s.wework_webhook || "")}" placeholder="https://qyapi.weixin.qq.com/cgi-bin/webhook/send?key=…">
        <div class="hint">掉线排队、修复成功/失败都会推送到该群机器人；留空则不推送。</div>
        <label class="f-lb">智能机器人 BotID（可选）</label>
        <input class="inp mono" type="text" data-k="set_aibot_id" data-set="aibot_bot_id" value="${esc(s.aibot_bot_id || "")}" placeholder="智能机器人 BotID（API 模式-长连接）">
        <label class="f-lb">智能机器人 Secret（可选）</label>
        <input class="inp mono" type="password" data-k="set_aibot_sec" data-set="aibot_secret" value="${esc(s.aibot_secret || "")}" placeholder="长连接专用 Secret">
        <div class="hint">群内 @机器人 并回复「站点名称立即修复」（如「展厅立即修复」），仅当站点名称与本站设置一致时，跳过排队与时间窗立即修复该站点全部待修回路，其他站点不受影响；留空则此功能关闭。</div>
      </div>
      <div class="card">
        <h3>修复时间窗</h3>
        <div id="wins">
          ${wins.length ? wins.map((w, i) => { const [a, b] = splitWin(w); return `
            <div class="winrow">
              <input class="inp" type="time" data-win="${i}" data-which="0" value="${esc(a)}">
              <span class="dash">–</span>
              <input class="inp" type="time" data-win="${i}" data-which="1" value="${esc(b)}">
              <button class="del" data-act="delwin" data-id="${i}" title="删除该时间窗">${I.x}</button>
            </div>`; }).join("") : `
            <div class="hint" style="margin:0 0 6px">尚未设置时间窗。窗口外的掉线会排队并推送通知，到点自动执行。</div>`}
        </div>
        <button class="btn tint sm" data-act="addwin" style="margin-top:10px">${I.plus} 添加时间窗</button>
        <div class="hint">建议设在客户不在场或午休时段（如 13:00–14:00）；点亮「随时修复」的回路不受时间窗限制。</div>
      </div>
      <div class="card">
        <h3>时序参数</h3>
        ${tm("offline_confirm", "掉线确认时长", "持续离线超过该时长才判定掉线，防止抖动误报", "秒")}
        ${tm("power_off_wait", "断电保持时长", "修复时继电器断开后，等待该时长再复电", "秒")}
        ${tm("rejoin_window", "回网等待窗口", "复电后等待灯具重新入网的最长时间", "秒")}
        ${tm("max_retry", "最多尝试次数", "包含首次尝试", "次")}
        ${tm("cooldown", "修复冷却", "同一回路两次自动修复之间的最小间隔", "秒")}
      </div>
      <button class="btn block" data-act="saveset">保存设置</button>
      <div class="card" style="margin-top:16px">
        <h3>运行日志</h3>
        <div class="hint" style="margin:0 0 10px">记录扫描、修复、异常等运行过程，用于问题排查。日志条数上限 800，超出自动滚动丢弃。</div>
        <div class="acts" style="justify-content:flex-start">
          <button class="btn sm" data-act="logs-reload">${I.refresh} 刷新</button>
          <button class="btn sm tint" data-act="logs-download">${I.copy} 下载日志</button>
          <button class="btn sm red" data-act="logs-clear">${I.trash} 清空日志</button>
        </div>
        <div id="logwrap" style="margin-top:10px">${this._logsView()}</div>
      </div>
      <div class="card danger" style="margin-top:16px">
        <h3>危险区</h3>
        <div class="hint" style="margin:0 0 12px">把集成还原到默认状态。授权码、站点名称、企业微信 Webhook 与配方库会保留。</div>
        <button class="btn redsolid" data-act="reset-open">${I.alert} 还原所有设置</button>
      </div>`;
  }

  _logsView() {
    if (!this._logs) return `<div class="hint" style="margin:0">点击「刷新」加载日志。</div>`;
    const logs = this._logs || [];
    if (!logs.length) return `<div class="hint" style="margin:0">暂无日志。</div>`;
    const tail = logs.slice(-60);
    return `<div style="max-height:320px;overflow-y:auto;border-radius:12px;background:var(--card2);padding:10px 12px;font-family:ui-monospace,Menlo,Consolas,monospace;font-size:12px;line-height:1.7">${
      tail.map((l) => `<div style="display:flex;gap:8px"><span style="color:var(--text3);flex-shrink:0">${esc(l.ts)}</span><span class="${l.level === "error" ? "mono" : ""}" style="${l.level === "error" ? "color:var(--red);word-break:break-all" : l.level === "warn" ? "color:var(--orange);word-break:break-all" : "color:var(--text2);word-break:break-all"}">${esc(l.msg)}</span></div>`).join("")
    }${logs.length > 60 ? `<div class="hint" style="margin:6px 0 0">共 ${logs.length} 条，仅显示最近 60 条。</div>` : ""}</div>`;
  }

  async _logsLoad() {
    try {
      const r = await this._call({ type: `${DOMAIN}/get_logs` });
      this._logs = r.logs || [];
    } catch (e) { this._toastMsg("日志加载失败：" + (e.message || e), "err"); }
    const w = this.shadowRoot.querySelector("#logwrap");
    if (w) w.innerHTML = this._logsView(); else this._render();
  }

  async _logsDownload() {
    if (!this._logs) await this._logsLoad();
    const lines = (this._logs || []).map((l) => `[${l.ts}] [${l.level}] ${l.msg}`);
    const text = `mesh_guard 运行日志\n导出时间：${new Date().toLocaleString()}\n设备ID：${this._settings?.device_fingerprint || ""}\n\n` + lines.join("\n") + "\n";
    const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `mesh_guard_log_${Date.now()}.txt`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 3000);
  }

  async _logsClear() {
    const ok1 = await this._confirm({ title: "清空运行日志？", body: "日志将全部删除，用于释放存储空间。", okText: "继续", danger: true });
    if (!ok1) return;
    const ok2 = await this._confirm({ title: "再次确认清空日志", body: "此操作不可恢复，确定要删除全部运行日志吗？", okText: "确认清空", danger: true });
    if (!ok2) return;
    try {
      await this._call({ type: `${DOMAIN}/clear_logs` });
      this._logs = [];
      this._toastMsg("日志已清空", "ok");
    } catch (e) { this._toastMsg("清空失败：" + (e.message || e), "err"); }
    const w = this.shadowRoot.querySelector("#logwrap");
    if (w) w.innerHTML = this._logsView(); else this._render();
  }

  _resetSheet() {
    return `<div class="sheet">
      <button class="mask" data-act="reset-close" aria-label="取消"></button>
      <div class="sbox"><div class="grabber"></div>
        <h2 style="color:var(--red)">还原所有设置？</h2>
        <div class="sheet-sub">此操作立即生效，不可撤销</div>
        <div class="card" style="box-shadow:none;background:var(--card2);margin:0 0 14px;padding:6px 16px">
          <div class="reset-warn" style="border-bottom:.5px solid var(--sep)">
            <span style="color:var(--red)">${I.errc}</span>
            <div class="wl"><b style="color:var(--red)">将清除</b>全部回路映射、设备人工分类裁定、历史记录；时序参数与修复时间窗恢复默认。</div>
          </div>
          <div class="reset-warn">
            <span style="color:var(--green)">${I.okc}</span>
            <div class="wl"><b style="color:var(--green)">将保留</b>授权码、站点名称、企业微信 Webhook、配方库。</div>
          </div>
        </div>
        <label class="f-lb" style="margin-top:0">输入「还原」以确认</label>
        <input class="inp" type="text" data-k="resetword" placeholder="还原" autocomplete="off">
        <div class="ft-btns">
          <button class="btn gray" data-act="reset-close">取消</button>
          <button class="btn redsolid" data-act="reset-go" data-resetgo disabled>${I.alert} 确认还原</button>
        </div>
      </div></div>`;
  }

  async _doReset() {
    try {
      await this._call({ type: `${DOMAIN}/reset_all` });
      this._resetAsk = false; this._logs = null;
      this._circuits = null; this._devices = null; this._scanMeta = null; this._history = [];
      this._circuitQuery = "";
      this._settings = null; this._wins = null; this._setDraft = {};
      this._doneCards = {}; this._dismissed = new Set(); this._tasksInit = false;
      this._profiles = null; this._lamps = null; this._lampSel = new Set();
      await this._refreshAll();
      this._loadProfiles();
      this._toastMsg("已还原到默认状态", "ok");
    } catch (e) { this._toastMsg("还原失败：" + (e.message || e), "err"); }
    this._render();
  }

  /* ---------------- 回路向导 ---------------- */
  _wizChoices() {
    const w = this._wiz, lamps = w.step === 2;
    const match = makeSearch(lamps ? w.lampQuery : w.switchQuery, lamps);
    return (this._devices || []).filter(d =>
      (lamps ? d.classification === "light" && d.light_entity :
        ["wall_switch","actuator"].includes(d.classification) && d.buttons?.length)
      && (!match || match(d)));
  }

  _wizResults() {
    const w = this._wiz, lamps = w.step === 2, items = this._wizChoices();
    const searching = !!(lamps ? w.lampQuery : w.switchQuery)?.trim();
    if (!items.length) {
      const what = lamps ? "灯具" : "开关";
      return `<div class="mg-no-results" role="status">${searching
        ? "没有匹配的"+what+"，试试更短的关键词"
        : "没有可用的"+what+"，请在「设备识别」中检查分类"}</div>`;
    }
    const count = (searching ? "找到 " : "共 ") + items.length + (lamps ? " 盏灯" : " 台开关");
    const summary = lamps || searching ? `<div class="mg-results">
      <span class="hint" role="status">${count}</span>
      ${lamps ? `<button class="flow-plain" data-act="wiz-all">全选可用</button>
        <button class="flow-plain" data-act="wiz-none">${searching ? "取消匹配项" : "取消全选"}</button>` : ""}
    </div>` : "";
    return summary + this._wizRooms(items, lamps ? "wz2:" : "wz0:", d => {
      const id = lamps ? d.light_entity : d.device_id;
      const selected = lamps ? w.lights.includes(id) : w.device_id === id;
      const owner = lamps && this._occupied(id);
      const desc = lamps ? (owner ? "已归属 "+owner.name : id) : [d.model, d.buttons.length+" 个按键"].filter(Boolean).join(" · ");
      return `<button class="pick${selected ? " on" : ""}" data-wpick="${lamps ? "light" : "dev"}"
          data-v="${esc(id)}" aria-pressed="${selected}" ${owner && !selected ? "disabled" : ""}>
        <span class="pic">${lamps ? I.bulb : d.classification === "actuator" ? I.plug : I.swt}</span>
        <span class="pm"><span class="pt">${esc(d.name || id)}${d.online === false ? ' <span class="bd b-gray" style="font-size:10.5px;padding:2px 8px">离线</span>' : ""}</span>
          <span class="pd${lamps ? "" : " mono"}">${esc(desc)}</span></span>
        <span class="box">${I.check}</span>
      </button>`;
    });
  }

  _wizPicker() {
    const w = this._wiz;
    const field = w.step === 2
      ? this._findField("lampQuery", "搜索灯具", "搜索灯名、房间或编号", w.lampQuery)
      : this._findField("switchQuery", "搜索开关", "搜索开关、房间或型号", w.switchQuery);
    return field + `<div data-find-results>${this._wizResults()}</div>`;
  }

  _wizFolds() {
    const w = this._wiz;
    if (!(w.step === 2 ? w.lampQuery : w.switchQuery)?.trim()) return this._collapsed;
    return w.searchFolds ||= {};
  }

  _selectLights(all) {
    const w = this._wiz;
    const selected = new Set(w.lights);
    if (!all && !w.lampQuery?.trim()) selected.clear();
    else for (const d of this._wizChoices()) {
      if (!all) selected.delete(d.light_entity);
      else if (!this._occupied(d.light_entity)) selected.add(d.light_entity);
    }
    w.lights = [...selected];
    for (const row of this.shadowRoot.querySelectorAll('[data-wpick="light"]')) {
      const on = selected.has(row.dataset.v);
      row.classList.toggle("on", on);
      row.setAttribute("aria-pressed", String(on));
      if (!on && this._occupied(row.dataset.v)) row.disabled = true;
    }
    this._wizAutoName();
    this._wizCountSync();
  }

  _occupied(eid,relay=false){
    return (this._circuits||[]).find(c=>c.id!==this._wiz?.id && (relay?c.relay_entity===eid:c.lights.includes(eid)));
  }
  _openWiz(circuit,bind=false) {
    if(this._xiaomiMissing&&!circuit)return this._startGuide();
    this.shadowRoot.querySelector(".toast")?.remove();
    this._wiz = circuit
      ? { step: bind?3:0, direct:bind, profile_id:circuit.profile_id||"", id: circuit.id, device_id: circuit.device_id || "", button: circuit.button ?? null,
          name: circuit.name || "", nameDirty: true, lights: [...(circuit.lights || [])], urgent: !!circuit.urgent }
      : { step: 0, id: null, device_id: "", button: null, name: "", nameDirty: false, lights: [], urgent: false };
    if (!this._devices && !this._scanning) this._scan(true);
    else if(bind&&this._devices)this._refreshMatch();
    this._render();
  }

  _wizRooms(list, keyPfx, renderItem) {
    const rooms = Object.create(null);
    for (const d of list) { const r = d.area_name || "未分配房间"; (rooms[r] = rooms[r] || []).push(d); }
    const names = Object.keys(rooms).sort((a, b) =>
      (a === "未分配房间") - (b === "未分配房间") || a.localeCompare(b, "zh-Hans-CN"));
    return names.map((r) => {
      const key = keyPfx + r;
      const closed = !!this._wizFolds()[key];
      const items = rooms[r].slice().sort((a, b) =>
        (a.online === false) - (b.online === false) ||
        String(a.name).localeCompare(String(b.name), "zh-Hans-CN"));
      return `<button class="gt room${closed ? " closed" : ""}" style="margin:12px 2px 6px" data-act="fold" data-id="${esc(key)}">
          <span>${esc(r)}</span><span class="cnt">${items.length}</span><span class="chev">${I.chevD}</span>
        </button>
        ${closed ? "" : items.map(renderItem).join("")}`;
    }).join("");
  }

  _wizAutoName() {
    const w = this._wiz;
    if (!w || w.nameDirty) return;
    const dev = (this._devices || []).find((d) => d.device_id === w.device_id);
    const lamps = w.lights.map((le) => (this._devices || []).find((d) => d.light_entity === le)).filter(Boolean);
    if (!dev || w.button === null || !lamps.length) return;
    const room = (x) => (x && x.area_name && x.area_name !== "未分配房间") ? x.area_name : "";
    const area = room(lamps[0]);
    const label = lamps[0].name;
    const prefix = area && !label.startsWith(area) ? area+" · " : "";
    w.name = prefix + label + (lamps.length>1 ? " 等 "+lamps.length+" 盏" : "");
  }

  _wizardSheet() {
    return `<div class="sheet">
      <button class="mask" data-act="wiz-close" aria-label="关闭" ${this._wiz.saving?"disabled":""}></button>
      <div class="sbox flow flow-wide${[0,2].includes(this._wiz.step) ? " mg-choosing" : ""}" id="wizbody" role="dialog" aria-modal="true" aria-labelledby="wiz-heading">
        ${this._wizBodyHTML()}
      </div></div>`;
  }

  _renderWizBody() {this._render()}

  async _refreshMatch(){
    const w=this._wiz;
    if(!w||w.step!==3)return;
    const d=this._devices?.find(d=>d.device_id===w.device_id);
    const b=d?.buttons.find(b=>b.index===w.button);
    const token=w.matchToken=Symbol();
    w.matching=true;w.matchError="";this._render();
    try{
      if(!b)throw new Error("找不到此按键，请重新扫描开关");
      const best=await this._match(d,b,w.profile_id);
      if(w.matchToken!==token)return;
      if(best&&w.tried?.includes(best.id)){w.recommendation=null;return}
      w.recommendation=best;
      if(w.profile_id&&(!best?.verified||best.id!==w.profile_id)){
        w.matchError="原配方需要重新验证";
      }else if(!w.id&&!w.detached&&best?.verified)w.profile_id=best.id;
    }catch(e){
      if(w.matchToken===token){w.recommendation=null;w.matchError=e.message||String(e)}
    }finally{
      if(this._wiz===w&&w.matchToken===token){w.matching=false;this._render()}
    }
  }

  _recipeChoices(dev,btn) {
    const w=this._wiz,p=w.recommendation;
    if(w.matching)return '<div class="mg-row" role="status">正在匹配配方…</div>';
    const enabled=w.profile_id&&p?.verified&&p.id===w.profile_id;
    const use=p?.verified&&!enabled&&!w.profile_id;
    return `${w.matchError?`<div class="notice warn">${esc(w.matchError)} <button class="btn sm gray" data-act="match-retry">重试</button></div>`:""}
      ${btn?`<div class="mg-match">
        ${p?`<div><small>${enabled?"已验证 · 自动修复":"已自动匹配"}</small><b>${esc(p.alias)}</b></div>
        ${use?'<button class="btn tint" data-act="apply-match">使用</button>':""}
        <button class="btn" data-act="reuse">测试</button>`:
        `<div><small>自动修复</small><b>学习这个按键</b></div>
        <button class="btn" data-act="learn-open">现场学习</button>`}
      </div>`:""}
      ${w.profile_id?`<button class="btn sm gray" style="margin-top:8px" data-act="unbind">解除绑定</button>`:""}`;
  }

  _wizBodyHTML() {
    const w = this._wiz;
    const devs = this._devices;
    const dev = (devs || []).find((d) => d.device_id === w.device_id);
    const sub=["选择供电开关","选择对应的按键","选择这一路的灯具","确认回路信息"][w.step];
    const detail=["选择实际给这组灯供电的开关。",esc(dev?.name)+" · 只选接了灯具的按键。",
      esc(dev?.name)+" · 第 "+w.button+" 键 · 可多选，已分配的灯具不可选。",""][w.step];
    let body = "";
    if (w.step === 0) {
      if (!devs) {
        body = `<div class="empty" style="padding:24px 12px"><div class="eic"><span class="spin" style="width:24px;height:24px"></span></div>
          <p style="margin-bottom:12px">正在加载设备列表…若尚未扫描过，请先扫描。</p>
          <button class="btn tint" data-act="wiz-scan">${I.search} 立即扫描</button></div>`;
      } else body = this._wizPicker();
    } else if (w.step === 1) {
      body = (dev && (dev.buttons || []).length ? dev.buttons.map((b) => `
          <button class="pick${w.button === b.index ? " on" : ""}" data-wpick="btn" data-v="${b.index}" ${this._occupied(b.relay,true)?"disabled":""}>
            <span class="pic">${I.bolt}</span>
            <span class="pm"><span class="pt">按键 ${b.index} · ${esc(b.label || "")}</span>
              <span class="pd mono">${this._occupied(b.relay,true)?"已用于 "+esc(this._occupied(b.relay,true).name):"可选 · "+esc(b.relay)}</span></span>
            <span class="box">${I.check}</span>
          </button>`).join("")
        : `<div class="empty" style="padding:24px 12px"><p style="margin:0">该开关没有可用的按键信息</p></div>`);
    } else if (w.step === 2) {
      body = this._wizPicker();
    } else {
      const btn = dev && (dev.buttons || []).find((b) => b.index === w.button);
      body = `
        <label class="f-lb" style="margin-top:15px">回路名称</label>
        <input class="inp" type="text" data-k="wizname" value="${esc(w.name)}" placeholder="如：玄关射灯回路">
        ${this._recipeChoices(dev,btn)}
        ${w.profile_id?`<div class="setrow" style="margin-top:14px">
          <div class="st"><b>允许随时修复</b><span>开启后此回路掉线立即修复，不等待时间窗</span></div>
          <label class="sw"><input type="checkbox" data-k="wizurgent" ${w.urgent ? "checked" : ""}><i></i></label>
        </div>`:""}
        <div class="card flow-review">
          <div class="li" style="padding:6px 0"><div class="main"><div class="ds">供电开关</div><div class="tt">${esc(dev ? dev.name : "-")}</div></div></div>
          <div class="li" style="padding:6px 0"><div class="main"><div class="ds">按键</div><div class="tt">${btn ? `按键 ${btn.index} · ${esc(btn.label || "")}` : "-"}</div></div></div>
          <div class="li" style="padding:6px 0"><div class="main"><div class="ds">灯具（${w.lights.length}）</div>
            <div class="lights" style="margin-top:6px">${w.lights.map((le) => `<span class="lchip">${I.bulb}${esc(this._lampName(le))}</span>`).join("")}</div>
          </div></div>
        </div>`;
    }

    const back=`data-act="${w.step&&!w.direct?"wiz-prev":"wiz-close"}" ${w.saving?"disabled":""}`;
    const next=["下一步，选按键","下一步，选灯具","核对回路"][w.step];
    return `${this._flowHeader(w.id?"编辑回路":"新建回路",w.step+1,4,back)}
      <div class="flow-main">
        <h2 id="wiz-heading" tabindex="-1">${sub}</h2>
        ${detail?`<div class="flow-device">${detail}</div>`:""}
        ${body}
      </div>
      <div class="flow-footer"><div class="flow-actions">
        ${w.step===0?`<span class="hint mg-selected" data-wselected aria-live="polite" ${dev ? "" : "hidden"}>${dev ? "已选 "+esc(dev.name) : ""}</span>`:""}
        ${w.step===2?`<span data-wcount class="hint" style="align-self:center;min-width:32%" aria-live="polite">已选 ${w.lights.length} 盏</span>`:""}
        ${w.step<3?`<button class="btn" data-act="wiz-next">${next}</button>`:`<button class="btn" data-act="wiz-save" ${w.matching||w.saving||w.profile_id&&w.matchError?"disabled":""}>${I.check} ${w.saving?"保存中…":w.id?"保存修改":w.profile_id?"保存回路":"先保存回路"}</button>`}
      </div></div>`;
  }

  _wizPick(t) {
    // 纯 DOM 局部更新：只切换行高亮与计数文本，零整页重绘
    const w = this._wiz, kind = t.dataset.wpick, v = t.dataset.v;
    if (kind === "dev") {
      if(w.device_id!==v){Object.assign(w,{device_id:v,button:null,profile_id:"",matchToken:null,tried:[],detached:false})}
      this.shadowRoot.querySelectorAll('[data-wpick="dev"]').forEach(n => {
        n.classList.toggle("on", n === t);
        n.setAttribute("aria-pressed", String(n === t));
      });
      const selected = this.shadowRoot.querySelector("[data-wselected]");
      selected.hidden = false;
      selected.textContent = "已选 " + this._devices.find(d => d.device_id === v).name;
    } else if (kind === "btn") {
      if(w.button!==Number(v))Object.assign(w,{profile_id:"",matchToken:null,tried:[],detached:false});
      w.button = Number(v);
      this.shadowRoot.querySelectorAll('[data-wpick="btn"]').forEach((n) => n.classList.toggle("on", n === t));
    } else if (kind === "light") {
      const i = w.lights.indexOf(v);
      if(i<0&&this._occupied(v))return;
      if (i >= 0) w.lights.splice(i, 1); else w.lights.push(v);
      t.classList.toggle("on", i < 0);
      t.setAttribute("aria-pressed", String(i < 0));
      if(i>=0&&this._occupied(v))t.disabled=true;
      this._wizCountSync();
    }
    this._wizAutoName();
    const ni = this.shadowRoot.querySelector('[data-k="wizname"]');
    if (ni && !w.nameDirty) ni.value = w.name;
  }

  _wizCountSync() {
    const cnt = this.shadowRoot.querySelector("[data-wcount]");
    if (cnt) cnt.textContent = `已选 ${this._wiz.lights.length} 盏`;
  }

  _wizNext() {
    const w = this._wiz;
    if (w.step === 0 && !w.device_id) return this._toastMsg("请先选择一个开关设备", "err");
    if (w.step === 1 && w.button === null) return this._toastMsg("请选择一个按键", "err");
    if (w.step === 2 && !w.lights.length) return this._toastMsg("请至少勾选一个灯具", "err");
    this._wizAutoName();
    w.step += 1;
    if(w.step===3)return this._refreshMatch();
    this._renderWizBody();
  }

  async _saveCircuit() {
    const w = this._wiz;
    w.name = (w.name || "").trim();
    if (!w.name) return this._toastMsg("请填写回路名称", "err");
    const dev = (this._devices || []).find((d) => d.device_id === w.device_id);
    const btn = dev && (dev.buttons || []).find((b) => b.index === w.button);
    const circuit = {
      name: w.name, device_id: w.device_id, switch_model: dev ? dev.model : "",
      button: w.button, relay_entity: btn ? btn.relay : "", mode_entity: btn ? (btn.mode_entity || null) : null,
      lights: w.lights, urgent: w.urgent, profile_id:w.profile_id||null,
    };
    if(!btn)return this._toastMsg("请选择可用按键","err");
    if(w.matching||this._learn)return;
    if(w.profile_id && (!w.recommendation?.verified||w.recommendation.id!==w.profile_id))
      return this._toastMsg("请完成听声验证再保存回路","err");
    if(w.saving)return;
    w.saving=true;this._render();
    if (w.id) circuit.id = w.id;
    try {
      await this._call({ type: `${DOMAIN}/save_circuit`, circuit }).finally(()=>{w.saving=false});
      this._wiz = null;
      this._circuitQuery = "";
      await this._loadCircuits();
      this._toastMsg(w.profile_id?"已保存，自动修复已启用":"回路已保存","ok");
    } catch (e) { this._toastMsg("保存失败：" + (e.message || e), "err"); }
    this._render();
  }

  /* ---------------- 修复流水 / 确认框 ---------------- */
  _logSheet() {
    const l = this._log;
    const ok = l.status === "success", warn = l.status === "mode_restore_failed";
    return `<div class="sheet">
      <button class="mask" data-act="log-close" aria-label="关闭"></button>
      <div class="sbox"><div class="grabber"></div>
        <h2>修复执行流水</h2>
        <div class="sheet-sub">回路断电重启自愈的完整过程</div>
        <div class="res-banner ${ok ? "ok" : warn ? "warn" : "err"}">
          ${ok ? I.okc : warn ? I.alert : I.errc}
          ${ok ? "修复成功，灯具已恢复在线" : warn ? "已恢复，但模式还原失败，请现场检查" : "修复失败，需人工处理"}
          <small>耗时 ${Math.round(l.duration || 0)}s</small>
        </div>
        <div class="card" style="box-shadow:none;background:var(--card2);margin:0 0 4px;padding:8px 14px">
          ${(l.steps || []).map((s, i) => `<div class="logline"><span class="ln">${i + 1}</span><span>${esc(s)}</span></div>`).join("")}
        </div>
        <div class="ft-btns"><button class="btn" data-act="log-close">关闭</button></div>
      </div></div>`;
  }

  _cfSheet() {
    const c = this._cf;
    return `<div class="sheet cf">
      <button class="mask" data-act="cf-cancel" aria-label="取消"></button>
      <div class="sbox">
        <h2>${esc(c.title)}</h2>
        ${c.body ? `<div class="cf-body">${esc(c.body)}</div>` : ""}
        <div class="cf-btns">
          ${c.hideCancel ? "" : `<button class="btn gray" data-act="cf-cancel">取消</button>`}
          <button class="btn ${c.danger ? "redsolid" : ""}" data-act="cf-ok">${esc(c.okText)}</button>
        </div>
      </div></div>`;
  }

  /* ================= 事件 ================= */
  _onClick(e) {
    const t = e.target.closest("[data-tab],[data-act],[data-cls-dev],[data-pmode],[data-wpick],[data-filter],[data-gu],[data-lamp-sel],[data-profmethod]");
    if (!t || t.disabled || !this.shadowRoot.contains(t)) return;
    if (t.dataset.tab) return this._setTab(t.dataset.tab);
    if (t.dataset.clsDev) return this._setClass(t.dataset.clsDev, t.dataset.clsVal);
    if (t.dataset.pmode) { this._pmode = t.dataset.pmode; return this._render(); }
    if (t.dataset.wpick) return this._wizPick(t);
    if (t.dataset.profmethod) { if (this._prof) { this._prof.method = t.dataset.profmethod; this._render(); } return; }
    if (t.dataset.filter) {
      this._clsFilter = t.dataset.filter;
      const w = this.shadowRoot.querySelector("#devwrap");
      if (w) { w.innerHTML = this._devGroups(); this.shadowRoot.querySelectorAll("[data-filter]").forEach((b) => b.classList.toggle("on", b.dataset.filter === this._clsFilter)); }
      return;
    }
    if (t.dataset.gu) return this._setGU(t.dataset.gu);
    if (t.dataset.lampSel) {
      const id2 = t.dataset.lampSel;
      if (this._lampSel.has(id2)) this._lampSel.delete(id2); else this._lampSel.add(id2);
      return this._lampSelSyncDOM();
    }

    const act = t.dataset.act, id = t.dataset.id;
    const A = {
      "reload-profiles":()=>this._loadProfiles(),
      "retry-connect":()=>this._refreshAll(),
      "scan": () => this._scan(),
      "fold": () => {
        if (id.startsWith("wz")) {
          const folds = this._wizFolds();
          folds[id] = !folds[id];
          return this._renderWizBody();
        }
        this._collapsed[id] = !this._collapsed[id];
        if (id.startsWith("rm:")) { const w = this.shadowRoot.querySelector("#devwrap"); if (w) w.innerHTML = this._devGroups(); return; }
        if (id.startsWith("po:")) { const w = this.shadowRoot.querySelector("#powrap"); if (w) w.innerHTML = this._lampGroups(); return; }
        if (id === "dash-ckts") { const w = this.shadowRoot.querySelector("#cktwrap"); if (w) w.innerHTML = this._cktSection(); return; }
        this._render();
      },
      "goto-circuits": () => this._setTab("circuits"),
      "clear-find": () => this._clearFind(t.closest(".mg-find").querySelector("input")),
      "new": () => this._openWiz(),
      "edit": () => { const c = (this._circuits || []).find((x) => x.id === id); if (c) this._openWiz(c); },
      "wiz-close": () => { this._wiz = null; this._render(); },
      "wiz-prev": () => { this._wiz.step -= 1; this._renderWizBody(); },
      "wiz-next": () => this._wizNext(),
      "wiz-save": () => this._saveCircuit(),
      "wiz-scan": () => this._scan(),
      "wiz-all": () => this._selectLights(true),
      "wiz-none": () => this._selectLights(false),
      "repair": () => this._repair(id),
      "repair-cancel": () => this._repairCancel(id),
      "bind": () => {const c=this._circuits.find(x=>x.id===id);if(c)this._openWiz(c,true)},
            "task-stop": async () => {
        const ok = await this._confirm({ title: "停止该任务？", body: "停止后开关的继电器与模式将由后端自动恢复。", okText: "停止任务", danger: true });
        if (!ok) return;
        try {
          await this._call({ type: `${DOMAIN}/task_stop`, task_id: id });
          this._toastMsg("已发送停止指令", "ok");
        } catch (e2) { this._toastMsg("停止失败：" + (e2.message || e2), "err"); }
        this._render();
      },
      "dcard": () => { delete this._doneCards[id]; this._render(); },
      "clsmgr-open": () => { this._clsMgr = true; this._render(); },
      "clsmgr-close": () => { this._clsMgr = false; this._render(); },
      "logs-reload": () => this._logsLoad(),
      "update-open": () => {
        this._scroll ||= {};
        this._scroll.settings = 0;
        this._setTab("settings");
        this.shadowRoot.querySelector(".mg-update button")?.focus({preventScroll:true});
      },
      "update-check": () => this._updateAction("check"),
      "update-file": () => t.closest(".mg-update").querySelector("[data-update-file]").click(),
      "update-install": () => this._updateAction("install"),
      "update-restart": () => this._updateAction("restart"),
      "update-discard": () => this._updateAction("discard"),
      "update-reload": () => this._reloadPanel(),
      "logs-download": () => this._logsDownload(),
      "logs-clear": () => this._logsClear(),
      "cls-add": () => {
        const inp = this.shadowRoot.querySelector('[data-k="clsnew"]');
        const label = (inp?.value || "").trim();
        if (!label) return this._toastMsg("请输入分类名称", "err");
        if (CLASS_LABEL[label] || this._customClasses.some((c) => c.label === label)) return this._toastMsg("该名称已存在", "err");
        const key = `cc_${Date.now().toString(36)}`;
        if (inp) inp.value = "";
        return this._saveCustomClasses([...this._customClasses, { key, label }], "分类已新增");
      },
      "cls-del": async () => {
        const cc = this._customClasses.find((c) => c.key === id);
        const ok = await this._confirm({ title: `删除分类「${cc ? cc.label : id}」？`, body: "已归类为该类别的设备不受影响，但分类标签将回退显示为键名。", okText: "删除", danger: true });
        if (!ok) return;
        return this._saveCustomClasses(this._customClasses.filter((c) => c.key !== id), "分类已删除");
      },
      "rename-recipe": () => this._manageRecipe("rename",id),
      "delete-recipe": () => this._manageRecipe("delete",id),
      "prof-save": () => this._manageRecipe("commit",this._prof.id),
      "prof-close": () => { this._prof=null;this._render(); },
      "learn-open": () => this._openLearn(),
      "reuse": () => this._openLearn(true),
      "lesson": () => this._lesson(id),
      "match-retry":()=>this._refreshMatch(),
      "apply-match":()=>{const w=this._wiz;if(w?.recommendation?.verified){w.profile_id=w.recommendation.id;w.detached=false;this._render()}},
      "unbind":()=>{Object.assign(this._wiz,{profile_id:"",detached:true,matchError:""});this._render()},
      "learn-dev": () => {this._learn.deviceId=id;this._learn.button=null;this._render()},
      "learn-btn": () => {this._learn.button=Number(id);this._render()},
      "ack": async () => {
        if(!await this._confirm({title:"确认已人工恢复？",body:"请检查该路供电和原模式，确认后系统将再次回读。",okText:"核对状态"}))return;
        try{await this._work({op:"ack",relay:id});await this._loadStatus();this._render()}
        catch(e){this._toastMsg(e.message||String(e),"err")}
      },
      "del": () => this._delCircuit(id),
      "clearhist": async () => {
        const ok = await this._confirm({ title: "清空修复记录？", body: "全部历史修复记录将被删除，不可恢复。", okText: "清空", danger: true });
        if (!ok) return;
        try {
          await this._call({ type: `${DOMAIN}/clear_history` });
          this._history = [];
          this._toastMsg("记录已清空", "ok");
          await this._loadStatus();
        } catch (e2) { this._toastMsg("清空失败：" + (e2.message || e2), "err"); }
        this._render();
      },
      "apply": () => this._powerApply(),
      "apply-sel": () => this._powerApply([...this._lampSel]),
      "restore": () => this._powerRestore(),
      "lamp-all": () => { this._lampSel = new Set((this._lamps || []).filter((l) => l.supported).map((l) => l.device_id)); this._lampSelSyncDOM(); },
      "lamp-none": () => { this._lampSel.clear(); this._lampSelSyncDOM(); },
      "lamps-reload": () => this._loadLamps(),
      "addwin": () => { this._wins = [...(this._wins || []), "13:00-14:00"]; this._render(); },
      "delwin": () => { this._wins = (this._wins || []).filter((_, i) => i !== Number(id)); this._render(); },
      "guide-open":()=>this._startGuide(),
      "guide":()=>this._guideAction(id),
      "saveset": () => this._saveSettings(),
      "cf-ok": () => this._cfDone(true),
      "cf-cancel": () => this._cfDone(false),
      "log-close": () => { this._log = null; this._render(); },
      "copy": () => {
        const v = t.dataset.v || "";
        const ok2 = () => this._toastMsg("已复制", "ok");
        const fail = () => this._toastMsg("复制失败，请手动选择复制", "err");
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(v).then(ok2, () => { this._copyFallback(v) ? ok2() : fail(); });
        } else if (!this._copyFallback(v)) fail();
      },
      "reset-open": () => { this._resetAsk = true; this._render(); },
      "reset-close": () => { this._resetAsk = false; this._logs = null; this._render(); },
      "reset-go": () => this._doReset(),
    };
    if (A[act]) return A[act]();
  }

  _copyFallback(v) {
    try {
      const ta = document.createElement("textarea");
      ta.value = v; ta.style.cssText = "position:fixed;opacity:0";
      this.shadowRoot.appendChild(ta); ta.select();
      const ok = document.execCommand("copy");
      ta.remove();
      return ok;
    } catch (_) { return false; }
  }

  _clearFind(input) {
    input.value = "";
    input.focus({preventScroll:true});
    this._updateFind(input);
  }

  _updateFind(input) {
    // 只替换结果，保持输入法、光标和对话框位置不变。
    const key = input.dataset.k, value = input.value;
    const field = input.closest(".mg-find");
    const results = field.parentElement.querySelector("[data-find-results]");
    if (key === "circuitQuery") {
      if (this._circuitQuery === value) return;
      this._circuitQuery = value;
      results.innerHTML = this._circuitResults();
    } else {
      const w = this._wiz;
      if (!w || (w[key] || "") === value) return;
      w[key] = value;
      w.searchFolds = {};
      const box = field.closest(".flow-main");
      // 筛选长列表时，首条匹配项应紧跟搜索框，不让整页跳回顶部。
      if (box.scrollTop > 0) {
        const heading = field.previousElementSibling;
        const top = heading.getBoundingClientRect().bottom - box.getBoundingClientRect().top;
        if (top < 0) box.scrollTop += top + 10;
      }
      results.innerHTML = this._wizResults();
    }
    // 下次 HA 推送时按当前搜索条件同步，不复用输入前的缓存。
    field.closest("#mg-wiz, .view")._markup = null;
  }

  _onInput(e) {
    const t = e.target;
    if (!t.dataset) return;
    if (t.matches(".mg-find input")) {
      if (!e.isComposing) this._updateFind(t);
      return;
    }
    if(t.dataset.k==="guideUrl"&&this._guide){
      this._guide.url=t.value;
      if(this._guide.sent||this._guide.error){this._guide.sent=false;this._guide.error="";this._render()}
      return;
    }
    if(t.dataset.k==="recipeName" && this._learn){this._learn.alias=t.value;return;}
    if (t.dataset.k === "search") {
      this._search = t.value;
      const w = this.shadowRoot.querySelector("#devwrap");
      if (w) w.innerHTML = this._devGroups();
      return;
    }
    if (t.dataset.psearch !== undefined) {
      const sel = t.dataset.psearch === "learn" ? this._learn : this._test;
      if (!sel) return;
      sel.search = t.value;
      const w = this.shadowRoot.querySelector(`[data-pwrap="${t.dataset.psearch}"]`);
      if (w) w.innerHTML = this._devPickerBody(sel, t.dataset.psearch);
      return;
    }
    if (t.dataset.k === "wizname" && this._wiz) { this._wiz.name = t.value; this._wiz.nameDirty = true; return; }
    if (t.dataset.k === "resetword") {
      // 输入「还原」才可点确认（纯 DOM 直写，不重绘）
      const go = this.shadowRoot.querySelector("[data-resetgo]");
      if (go) go.disabled = t.value.trim() !== "还原";
      return;
    }
    if (t.dataset.prof && this._prof) { this._prof[t.dataset.prof] = t.value; return; }
    if (t.dataset.set !== undefined) {
      this._setDraft[t.dataset.set] = t.type === "number" ? (t.value === "" ? "" : Number(t.value)) : t.value;
    }
  }

  _onChange(e) {
    const t = e.target;
    if (!t.dataset) return;

    if (t.hasAttribute("data-update-file")) {
      const file = t.files?.[0];
      t.value = "";
      if (file) this._updateAction("upload", file);
      return;
    }
    if (t.dataset.urgent !== undefined) return this._toggleUrgent(t.dataset.urgent, t.checked);
    if (t.dataset.win !== undefined) {
      const i = Number(t.dataset.win);
      const [a, b] = splitWin((this._wins || [])[i]);
      const v = t.value || "00:00";
      this._wins[i] = t.dataset.which === "0" ? `${v}-${b}` : `${a}-${v}`;
      return;
    }
    if (t.dataset.k === "wizurgent" && this._wiz) { this._wiz.urgent = t.checked; return; }
    if (t.dataset.set !== undefined) {
      this._setDraft[t.dataset.set] = t.type === "number" ? (t.value === "" ? "" : Number(t.value)) : t.value;
    }
  }

  async _setClass(devId, val) {
    const d = (this._devices || []).find((x) => x.device_id === devId);
    if (!d) return;
    if ((d.manual ? d.classification : "auto") === val) return;
    try {
      await this._call({ type: `${DOMAIN}/set_class`, device_id: devId, classification: val });
      d.manual = val !== "auto";
      if (val !== "auto") d.classification = val;
      // 仅局部刷新该设备卡的分类胶囊高亮，不整页重绘
      const cur = d.manual ? d.classification : "auto";
      this.shadowRoot.querySelectorAll(`[data-cls-dev="${window.CSS.escape(devId)}"]`).forEach((n) => {
        n.classList.toggle("on", n.dataset.clsVal === cur && cur !== "auto");
        n.classList.toggle("on-auto", cur === "auto" && n.dataset.clsVal === "auto");
      });
      this._toastMsg("分类已更新", "ok");
      this._scan(true); // 静默同步后端重新归类的结果
    } catch (e) { this._toastMsg("更新失败：" + (e.message || e), "err"); }
  }

  async _toggleUrgent(cid, val) {
    const c = (this._circuits || []).find((x) => x.id === cid);
    if (!c) return;
    try {
      await this._call({ type: `${DOMAIN}/save_circuit`, circuit: { ...c, urgent: val } });
      c.urgent = val;
      this._toastMsg(val ? "已开启随时修复" : "已关闭随时修复", "ok");
    } catch (e) { this._toastMsg("保存失败：" + (e.message || e), "err"); }
    this._render();
  }

  async _repairCancel(id) {
    const c = (this._circuits || []).find((x) => x.id === id);
    if (!c) return;
    const ok = await this._confirm({
      title: `取消修复「${c.name}」？`,
      body: "系统将尝试恢复供电和原模式。结束后请核对回路状态。",
      okText: "取消修复", danger: true,
    });
    if (!ok) return;
    try {
      await this._call({ type: `${DOMAIN}/repair_cancel`, circuit_id: id });
      this._toastMsg("修复已取消", "ok");
    } catch (e) { this._toastMsg("取消失败：" + (e.message || e), "err"); }
    await this._loadStatus();
    this._render();
  }

  async _repair(id) {
    const c = (this._circuits || []).find((x) => x.id === id);
    if (!c) return;
    const ok = await this._confirm({
      title: `立即修复「${c.name}」？`,
      body: "将按本回路配方短暂断电、复电并等待灯具上线，期间请勿手动操作开关。",
      okText: "立即修复", danger: true,
    });
    if (!ok) return;
    this._toastMsg("修复执行中，请稍候…");
    try {
      const r = await this._call({ type: `${DOMAIN}/repair_now`, circuit_id: id });
      if (r.result?.status==="cancelled")this._toastMsg("已停止修复");
      else if (r.result) this._log = r.result;
      else this._toastMsg("正在修复或处于冷却期，未重复执行");
    } catch (e) { this._toastMsg("修复失败：" + (e.message || e), "err"); }
    await this._loadStatus();
    this._render();
  }

  /* ---------------- 长任务：验证通断 / 自动探型（后台运行） ---------------- */
  async _delCircuit(id) {
    const c = (this._circuits || []).find((x) => x.id === id);
    if (!c) return;
    const ok = await this._confirm({
      title: "删除该回路？",
      body: `「${c.name}」的接线映射将被移除，守护不再覆盖这些灯具。`,
      okText: "删除", danger: true,
    });
    if (!ok) return;
    try {
      await this._call({ type: `${DOMAIN}/delete_circuit`, circuit_id: id });
      await this._loadCircuits();
      this._toastMsg("回路已删除", "ok");
    } catch (e) { this._toastMsg("删除失败：" + (e.message || e), "err"); }
    this._render();
  }

  async _powerApply(deviceIds) {
    const isSel = Array.isArray(deviceIds);
    if (isSel && !deviceIds.length) return;
    const ok = await this._confirm({
      title: `应用「${this._pmode}」？`,
      body: isSel
        ? `将写入选中的 ${deviceIds.length} 个灯具的上电状态。`
        : "将批量写入全部灯具的上电状态；不支持的设备会标记为「无此类选项」，不影响其他灯具。",
      okText: "开始应用",
    });
    if (!ok) return;
    this._pBusy = true; this._render();
    try {
      const payload = { type: `${DOMAIN}/power_on_apply`, target_label: this._pmode };
      if (isSel) payload.device_ids = deviceIds;
      const r = await this._call(payload);
      this._pResults = r.results || [];
      this._toastMsg("应用完成", "ok");
      this._loadLamps();
    } catch (e) { this._toastMsg("执行失败：" + (e.message || e), "err"); }
    this._pBusy = false; this._render();
  }

  async _setGU(v) {
    const cur = (this._scheduler || {}).global_urgent || "follow";
    if (cur === v) return;
    if (this._scheduler) this._scheduler.global_urgent = v;
    this._render();
    try {
      await this._call({ type: `${DOMAIN}/set_settings`, settings: { global_urgent: v } });
      this._toastMsg("全局随时修复已更新", "ok");
    } catch (e) {
      if (this._scheduler) this._scheduler.global_urgent = cur;
      this._toastMsg("保存失败：" + (e.message || e), "err");
    }
    this._render();
  }

  async _powerRestore() {
    const ok = await this._confirm({
      title: "还原上电状态？",
      body: "将按备份把上次批量修改前的上电状态写回各灯具。",
      okText: "还原",
    });
    if (!ok) return;
    this._pBusy = true; this._render();
    try {
      const r = await this._call({ type: `${DOMAIN}/power_on_restore` });
      this._toastMsg(`已还原 ${r.restored} 个灯具`, "ok");
    } catch (e) { this._toastMsg("还原失败：" + (e.message || e), "err"); }
    this._pBusy = false; this._render();
  }

  async _saveSettings() {
    const s = { ...this._setDraft };
    ["offline_confirm", "power_off_wait", "rejoin_window", "cut_observe_window", "max_retry", "cooldown"]
      .forEach((k) => { if (s[k] !== undefined) s[k] = Number(s[k]) || 0; });
    const wins = (this._wins || []).map((w) => String(w).trim()).filter(Boolean);
    s.repair_windows = wins.length ? wins : ["13:00-14:00"];
    try {
      await this._call({ type: `${DOMAIN}/set_settings`, settings: s });
      this._setDraft = {};
      this._wins = [...s.repair_windows];
      await this._loadSettings();
      this._toastMsg("设置已保存", "ok");
    } catch (e) { this._toastMsg("保存失败：" + (e.message || e), "err"); }
    this._render();
  }
}

if(!customElements.get("mesh-guard-panel")) customElements.define("mesh-guard-panel", MeshGuardPanel);
