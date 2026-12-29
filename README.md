# Unified App Tray（统一应用托盘）

[![DMS Plugin](https://img.shields.io/badge/DankMaterialShell-plugin-4f7cff)](#)
[![Niri](https://img.shields.io/badge/Niri-focused-22a06b)](#)
[![License: MIT](https://img.shields.io/badge/license-MIT-lightgrey)](./LICENSE)
[![Tests](https://img.shields.io/badge/tests-node%20js/Matching.js-2ea44f)](./tests)

DankMaterialShell DankBar 小部件：把「固定应用」「运行窗口」「系统托盘」合并进同一条连续胶囊，
点击即可聚焦或启动。Unified App Tray merges DMS's pinned apps, running
windows and StatusNotifier tray into one continuous capsule.

> Fork of dpxwz/unifiedAppTray 1.4.1 (upstream no longer published), rebuilt
> with dock-grade interaction, a unified matching core and tests.

## 功能一览

| 操作 | 行为 |
| --- | --- |
| 左键（有窗口） | 单窗口聚焦/最小化切换；多窗口循环切换 |
| 左键（托盘应用） | 聚焦已有窗口，否则激活托盘；只有菜单的托盘项直接开菜单 |
| 左键（固定应用） | 启动应用；已有窗口时先聚焦 |
| 中键 | 窗口项：关闭当前窗口；托盘项：调用 SNI `SecondaryActivate` |
| 右键 | 一体化菜单：窗口列表 + 原生托盘菜单 + 新建窗口 / 固定 / 关闭 |
| 滚轮 | 在同应用的多个窗口间切换（支持触控板累积阈值） |
| 按住拖动 | 调整托盘图标 / 固定应用顺序，与内置托盘顺序互通 |
| 三态 | 有窗口＝正常亮度＋实心点（聚焦点主题色加长）；后台驻留＝稍暗＋空心圈；仅固定未运行＝最淡无点 |
| 角标 | 托盘报告 `NeedsAttention` 时图标角落闪烁红点 |
| 淡化 | 后台托盘项略压暗，被动托盘项可再暗一档；悬停恢复满亮度 |

外观与收纳：

- **单胶囊 + 双材质**：固定应用、运行窗口和后台托盘项共用同一条 Dock 风格的连续圆角玻璃托盘（大圆角矩形、图标上下留出呼吸空间、顶部高光与柔和压暗），中间只留一段呼吸间距，没有第二层玻璃壳或分隔线；用 `capsuleStyle` 在「磨砂毛玻璃」（默认，均匀磨砂 + 细描边 + 玻璃高光）和「液态玻璃」（更清透，叠加流动高光、移动光泽、镜面边缘与柔和折射感）之间切换。背景模糊只向 `BlurService` 注册一次，模糊不可用时自动退回更实的半透明底；液态玻璃是在模糊背景上加着色层，不采样背景像素做真实光学折射。液态玻璃的折射色取自当前壁纸生成的动态主题调色板（`Theme.primary` / `Theme.secondary` / `Theme.tertiary`）：胶囊底色混入次要色与第三色，镜面边缘、焦散、流动光泽和扫光在三种颜色间随相位过渡；换壁纸并重算主题后自动跟着变色，`frosted` 材质不受影响。
- **悬停放大**：默认按 140% 放大（105–160% 可调），悬停图标会抬到相邻图标上方，不再受旧的 120% 上限约束；旧配置里保存的比例现在直接生效。
- **一套三态**：有窗口的应用正常亮度并显示实心点；仅后台驻留的托盘项略压暗并显示空心圈；仅固定未运行的应用最淡且不亮灯。悬停统一恢复满亮度，`NeedsAttention` 仍只在角落显示红点。
- **同一种图标语言**：默认托盘图标也保留原色，与应用图标同一套观感；打开 `monochromeTray` 后托盘来源图标统一成主题单色，只有需要关注的红点保留颜色。
- **统一收纳**：放不下时先收无窗口固定应用和被动托盘项，尽量保住活跃应用、多窗口应用和需关注项；所有被收起的项汇总到末端一个 `+N`，点开是带图标和名称的双列总面板，隐藏托盘项的恢复也用同一套网格，不再按应用/托盘两段各自缩。

其他能力：

- 托盘项与窗口的去重共用同一套匹配口径（精确 + 宽松包含），不再出现同一应用画两次。
- 图标身份 key 与 DMS 内置托盘一致（`TrayMenuManager.getTrayItemKey`），标题变化不再导致闪烁。
- 尊重 `skip_switcher` 的窗口不进列表（与内置 RunningApps 相同）。
- 托盘图标着色、悬停放大、状态指示点、溢出菜单、隐藏项恢复等原有能力全部保留。
- PID 扫描脚本外置为 `scripts/tray_pid_scan.py`（`python3` + `busctl`），可独立运行与调试。

## 环境要求

- DankMaterialShell（含插件系统）+ Quickshell
- Niri（聚焦/最小化走 `CompositorService`，窗口聚焦在其他合成器上由 Quickshell toplevel 后端兜底）
- `python3`、`busctl`（托盘→窗口 PID 匹配）
- Node.js（仅跑测试时需要）

## 安装

```bash
git clone https://github.com/PandaAQI/unifiedAppTray.git \
  ~/.config/dms/plugins/unifiedAppTray

dms ipc plugins enable unifiedAppTray
```

在 DMS 设置里把 `unifiedAppTray` 加进 DankBar 任意分区；建议关掉同栏的内置
`runningApps` 与 `systemTray`：

```json
{ "id": "runningApps", "enabled": false }
```

```json
{ "id": "systemTray", "enabled": false }
```

改完不生效就重启：

```bash
dms restart
```

## 配置项

设置入口：DMS 设置 → 插件 → 统一应用托盘。

| 键 | 默认 | 说明 |
| --- | --- | --- |
| `showPinnedApps` | true | 显示固定应用 |
| `showRunningApps` | true | 显示运行窗口 |
| `showTrayItems` | true | 显示后台托盘/输入法图标 |
| `dedupeApps` | true | 三源去重，固定优先 |
| `showAttentionDots` | true | NeedsAttention 闪烁角标 |
| `dimPassiveItems` | true | 被动托盘项再暗一档 |
| `showIndicators` | true | 状态指示点/空心圈 |
| `indicatorSide` | `auto` | 状态点/空心圈贴哪一侧：`auto` 跟随 bar 边，或固定 `top` / `bottom` |
| `enlargeOnHover` / `enlargePercentage` | true / 140 | 悬停放大（105–160%，悬停项浮到邻位上方） |
| `capsuleStyle` | `frosted` | 胶囊材质：`frosted` 磨砂玻璃托盘（经典 Dock 感）/ `liquid` 液态玻璃 |
| `glassBackdrop` | true | 单胶囊是否请求 DMS 背景模糊（两种材质通用，关闭后换更实底） |
| `monochromeTray` | false | 托盘来源图标单色化（默认关闭，保留原色；仅关注红点保留颜色） |
| `iconSizePercent` | 130 | 图标大小（50–200%，默认按 Dock 风格略放大） |
| `itemSpacing` | 4 | 图标间距（px） |
| `autoOverflow` | true | 按 DMS 分给插件的实际宽度自动收进末端 `+N` |
| `filterByWorkspace` | false | 只显示当前工作区的窗口 |
| `attentionClickDismiss` | true | 点击托盘图标即清除红点 |
| `attentionNotifications` | false | 红点首次出现时发桌面通知（岛角标 + 横幅） |
| `maxVisibleItems` | 0 | 固定数量上限（0 = 不限，与自动收纳取小；超限时按优先级收起） |
| `showOverflowBadge` | true | 末端溢出按钮 +N 角标 |
| `showLauncherButton` | false | 在最前显示启动器按钮 |

## 工作原理

三个数据源合成一条列表：

1. **固定应用**：`SessionData.barPinnedApps`（与内置 dock 共用）。
2. **运行窗口**：`CompositorService.sortedToplevels`（过滤 `skipSwitcher`）。
3. **托盘**：`SystemTray.items.values`（尊重 `SessionData.trayItemOrder` 顺序与手动隐藏）。

托盘项与窗口的关联链：PID 子树精确匹配 → 进程名/托盘名打分 → desktop entry
兜底，全部实现在 `js/Matching.js`（纯函数、零 Qt 依赖）。固定应用判定在精确
匹配之上增加宽松包含匹配，保证「固定 id ↔ 窗口 ↔ 托盘图标」对同一应用判定一致。

点击行为统一走 `CompositorService.activateToplevel` / `toggleToplevel`（自动处理
最小化恢复与 Niri overview 关闭）；Niri 独有窗口走 `NiriService.focusWindow`。

托盘 PID 扫描：`scripts/tray_pid_scan.py` 通过 `busctl` 枚举 SNI 项、解析
连接 PID 并展开进程子树。心跳间隔 5 分钟；托盘增删经 400ms 防抖后重扫，
扫描进行中再次变化会在结束后补扫一次。单项约 0.1s。

调试开关：`DMS_TRAY_NO_FOCUS=1` 环境变量可禁用「聚焦已有窗口」覆盖逻辑。

## 开发

```bash
# 匹配库单测（Node，零依赖）
node tests/test_matching.js

# 独立运行 PID 扫描脚本
python3 scripts/tray_pid_scan.py

# 修改液态玻璃着色器后重新编译（Qt6 qsb；产物已随仓库提交）
/usr/lib/qt6/bin/qsb --qt6 -b -o shaders/liquidGlass.frag.qsb shaders/liquidGlass.frag

# 改动后热重载
dms ipc plugins reload unifiedAppTray

# 看 DMS 日志
qs -p /run/user/$(id -u)/dms-shell/*/log | tail -n 50
```

目录结构：

```
UnifiedAppTrayWidget.qml     交互主体（列表、菜单、拖拽、点击/滚轮语义）
UnifiedAppTraySettings.qml    设置页
js/Matching.js                统一匹配核心（QML 与 Node 共用）
shaders/liquidGlass.frag      液态玻璃高光/镜面/流动光泽/壁纸调色板折射着色器源码
shaders/liquidGlass.frag.qsb  编译产物（ShaderEffect 加载）
scripts/tray_pid_scan.py      托盘 PID/进程名扫描（QML Process 调用）
tests/test_matching.js         Matching.js 单测
```

## 版本管理

遵循[语义化版本 2.0.0](https://semver.org/lang/zh-CN/)。每次发版前先判断改动性质，再决定递增哪一位：

- **主版本号**：任何不兼容的修改（设置键删除/改名、行为对旧用户不可恢复地变化）；
- **次版本号**：向下兼容的新功能、新设置项、行为增强；
- **修订号**：向下兼容的缺陷修正（不含新功能、不含行为变更）。

次版本号或主版本号递增时，后面的位归零。已发行的版本不再改内容，
修正一律走新版本。试验性预览可发先行版本号（如 `2.3.0-rc.1`），
排序低于对应的标准版本。

## 许可

MIT，见 [LICENSE](./LICENSE)。基于 dpxwz/unifiedAppTray 1.4.1，原作者署名保留于 LICENSE 与本节。
