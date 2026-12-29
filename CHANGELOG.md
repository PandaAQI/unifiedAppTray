# Changelog

本项目格式基于 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/)，
版本遵循 [语义化版本](https://semver.org/lang/zh-CN/)。

## [2.8.0] — 2026-12-29

默认外观向 macOS Dock 靠拢：图标略放大，胶囊改成带上下留白的 Dock 玻璃托盘。

### 变更

- 胶囊改为 Dock 风格大圆角玻璃托盘：高度在顶栏内自动扩展，给图标和状态点
  留出上下呼吸空间；圆角从半圆胶囊改为约 32% 胶囊高度的圆角矩形，并随
  胶囊高度自适应。
- 磨砂材质提高通透度，叠加顶部高光与底部压暗渐变；液态玻璃着色器同步
  读取胶囊圆角（新增 `cornerRadius` uniform 并重新编译 `.frag.qsb`）。
- 默认图标大小从 125% 调到 130%；默认悬停放大仍为 140%，放大后的图标
  仍落在胶囊内。设置页默认值、说明与 README 同步更新。

## [2.7.1] — 2026-12-29

修复工作区过滤与溢出菜单两处交互缺陷，清理 2.7 之前遗留的死代码。

### 修复

- 「只显示当前工作区」切换工作区后不重算：给 `windowGroups` 绑定补上
  `_workspaceTrigger` 依赖，切工作区立即刷新窗口列表。
- 溢出菜单超过 12 项时被截断且滚不动：弹窗可视高度仍封顶 6 行，网格和
  Flickable 内容高度改按全部条目行数计算，13 项以上可以滚动查看。
- 托盘 PID 扫描：托盘项变化改为 400ms 防抖；扫描进行中收到新变化会在
  结束后补扫一次，不再直接丢弃；扫描进程非零退出时写警告日志。

### 清理

- 移除未使用的旧托盘着色属性（`trayIconTint*`）、`isDesktopIdPinned`、
  右键菜单的 `entryPinned` / `canPin` / `menuHeight` 以及菜单窗口未用的
  `barX` / `barWidth` / `barHeight`。
- README 配置表补齐 `indicatorSide`，托盘扫描说明同步防抖行为。

## [2.7.0] — 2026-12-25

统一应用托盘改为单胶囊 + 应用三态；所有设置键保留，旧配置继续可用。

### 变更

- 双分区胶囊合并为一条连续胶囊（`CapsuleSurface`）：固定应用、运行窗口和
  后台托盘项共用一层材质、描边与背景模糊，中间只留呼吸间距，不再有接缝和
  第二层玻璃壳。宽度只计一份胶囊内边距，横竖栏、自动收纳与最小宽度同步更新。
- 一套三态取代按分区判断：有窗口＝正常亮度＋实心点（聚焦窗口的点用主题色
  加长）；后台驻留托盘项＝稍暗（被动项可再暗一档）＋空心圈；仅固定未运行＝
  最淡且不显示指示。悬停统一恢复满亮度；`NeedsAttention` 红点与位置设置保留。
- 溢出的 `+N` 固定收在胶囊末端（后台托盘组末尾），一个网格总面板统一管理
  被收起的应用和后台项；隐藏托盘恢复项仍排在其后。`layoutPlan` 不再返回
  `overflowInApp`，溢出槽固定计入末端 `traySlots`。
- 图标统一成同一种语言：`monochromeTray` 保留但默认改为关闭，托盘来源图标
  默认与应用图标一样保留原色；打开后托盘来源图标单色化。胶囊内与溢出网格
  保持一致。
- 右键菜单仍在一个入口里组合窗口列表、原生托盘菜单和底部操作；固定操作文案
  改为「固定到应用栏」。点击、中键、滚轮、拖拽排序等既有交互保留。
- 设置页、README、`plugin.json` 描述同步为单胶囊说法；匹配库宽度与收纳单测
  更新（共 76 条）。

## [2.6.0] — 2026-12-24

液态玻璃折射色改为跟随当前壁纸的动态调色板；磨砂材质与旧配置不变。

### 新增

- 液态玻璃从当前壁纸生成的动态调色板取折射色：胶囊底色混入
  `Theme.secondary` / `Theme.tertiary`，镜面边缘、焦散、流动光泽与扫光在
  `Theme.primary` / `Theme.secondary` / `Theme.tertiary` 之间随相位过渡
  （着色器新增两个颜色 uniform 并重新编译 `.frag.qsb`）。换壁纸并重算
  主题后自动跟着变色；`frosted` 材质不受影响。

## [2.5.0] — 2026-12-24

悬停放大、图标尺寸与胶囊材质增强；保留原有磨砂材质，旧配置继续可用。

### 新增

- 胶囊材质切换（`capsuleStyle`，默认 `frosted`）：保留 2.4.0 的磨砂
  毛玻璃胶囊；新增 `liquid` 液态玻璃，用更清透的主题渐变叠加流动高光、
  移动光泽、镜面边缘和柔和折射感着色层（`shaders/liquidGlass.frag.qsb`，
  关闭系统动画时停住流动效果）。背景仍由 DMS `BlurService` 提供模糊，
  不是采样背景像素的真实光学折射。
- `capsuleStyle` 设置项，以及对应 README 说明与着色器编译步骤。

### 变更

- 悬停放大上限从 120% 提到 160%，默认值改为 140%；旧配置保存的更高
  百分比现在直接生效。悬停中的图标提高 z 序，放大后盖在相邻图标上方。
- 图标大小默认从 100% 提到 125%，设置页文案同步更新。
- `glassBackdrop` 设置标签改为「胶囊背景模糊」，两种胶囊材质都生效。
- 液态玻璃新增第二层低透明度高光着色层（位于图标上方），让高光与移动
  光泽连续覆盖整个胶囊，同时克制透明度以保持图标可读。

## [2.4.0] — 2026-12-23

视觉与收纳增强，新增设置默认开启，旧配置继续可用。

### 新增

- 双分区毛玻璃胶囊（`glassBackdrop`，默认开）：应用区与系统托盘区各一层
  圆角胶囊，跟主题色的半透明渐变 + 细描边；启用毛玻璃时向 DMS 注册
  `BlurService` 模糊区域，不可用时退回更实的半透明底和 outline 描边。
- 托盘图标单色化（`monochromeTray`，默认开）：托盘图标用主题文字色统一，
  只有 `NeedsAttention` 红点保留颜色；彩色应用图标不受影响。
- 状态层级：聚焦/运行中的应用显示主题高亮底（聚焦带细描边），未运行固定
  应用与闲置托盘项淡化；悬停加柔和主题底纹。
- 优先级溢出：放不下时先收起无窗口固定应用和被动托盘项，优先保留活跃
  应用、多窗口应用与需关注项；新增纯函数 `selectOverflow` / `layoutPlan` /
  `fitMaxVisibleItems` 与单测。
- 溢出按钮显示 `+N` 数量，菜单改为带图标与应用名称的双列网格；恢复隐藏
  托盘项的菜单共用同一套网格布局。

### 变更

- 悬停放大默认 120%、上限 120%（旧配置更高值按 120% 渲染），缩放只在
  胶囊剩余边距内轻微上浮，避免相邻图标互相盖住。
- 宽度收纳接入 DMS 弹性布局：插件上报 `naturalPrimarySize` /
  `minimumPrimarySize`，按注入的 `allottedPrimarySize` 动态决定可见数量。
- PID 匹配内核新增分区与优先级纯函数，单测由 31 条增至 71 条。

## [2.1.0] — 2026-11-21

近期路线三项落地。

### 新增

- 按可用宽度自动收纳（`autoOverflow`，默认开）：DMS 会把分区可用尺寸注入
  `sectionAvailablePrimarySize`，插件据此算出能放下几个图标，放不下的收进
  溢出菜单；与内置托盘同一套 DPR 换算。固定数量上限（`maxVisibleItems`）
  仍然生效，两者取较小值。
- 工作区过滤（`filterByWorkspace`，默认关）：只显示当前工作区的窗口，走
  `CompositorService.filterCurrentWorkspace`，与内置运行应用行为一致；
  工作区切换即时重算（监听 `workspaceStateChanged`）。
- 红点点击即清（`attentionClickDismiss`，默认开）：点击带角标的托盘图标，
  角标立即熄灭；应用自己撤销 SNI 状态后，下一次提醒能重新亮起。
- 设置页新增三个对应开关。

### 修复

- 运行中的固定应用无法拖动排序（1.4.x 合并逻辑遗留）：合并体保留窗口
  kind，拖拽判定只认纯固定 kind，应用退出前图标被冻结。改为按
  `isPinned` 判定，运行中 / 有托盘 / 纯固定三种状态都可拖。

## [2.0.0] — 2026-11-21

基于 1.4.1 的重构版本。交互对齐内置 dock，匹配逻辑统一，核心算法抽出可测。

### 新增

- 滚轮切换同应用窗口：鼠标滚轮步进一次，触控板输入按阈值累积（对齐内置 RunningApps）。
- 中键操作：窗口项关闭当前窗口，托盘项调用 SNI `SecondaryActivate`。
- 托盘 `NeedsAttention` 状态：图标角落闪烁红点（`showAttentionDots`，默认开）。
- 托盘 `Passive` 状态：无窗口的闲置项淡化显示（`dimPassiveItems`，默认开）。
- 拖拽排序：按住托盘/固定图标拖动调整顺序；托盘顺序写入 `SessionData.trayItemOrder`，
  与内置系统托盘互通；固定应用顺序写入 `SessionData.barPinnedApps`。
- 托盘 tooltip 带上 `tooltipDescription` 副标题。
- `onlyMenu` 托盘项左键直接开菜单（此前只有右键能开，且依赖硬编码 fallback）。
- `js/Matching.js`：统一匹配核心（norm 缓存、打分、宽松包含），QML 与 Node 共用。
- `tests/test_matching.js`：31 个用例的零依赖单测。

### 修复

- 图标闪烁：ScriptModel 身份 key 不再包含标题/tooltip（改用
  `TrayMenuManager.getTrayItemKey` 稳定 key），托盘应用改标题（VPN 状态、
  传输速率等）不再销毁重建 delegate。
- 去重判定不一致：`entryMatchesPinnedId` 现在与窗口匹配共用宽松包含口径，
  固定 id / 运行窗口 / 托盘图标对「同一应用」判定一致，不再重复渲染。
- 点击行为绕过 DMS：窗口激活统一走 `CompositorService.toggleToplevel` /
  `activateToplevel`，最小化恢复与 Niri overview 关闭由 DMS 统一处理，
  不再直接调 `toplevel.activate()`。
- `skipSwitcher` 窗口不再进入列表（对齐内置 RunningApps）。

### 变更

- PID 扫描脚本外置为 `scripts/tray_pid_scan.py`（逻辑不变，输出逐字节一致）。
- 扫描心跳从 30 秒放缓到 5 分钟（托盘增删仍即时重扫）。
- `norm()` 等热路径函数带 memo 缓存（2000 条上限）。
- 版本号 1.4.1 → 2.0.0；README 重写并新增本 CHANGELOG。

### 移除

- QML 内嵌 Python 脚本字符串（约 110 行）。

## [1.4.1] — 上游

dpxwz/unifiedAppTray 最终发布版，作为本 fork 的基线。

## [2.1.1] — 2026-11-21

### 变更

- 红点位置跟随 bar 边：指示点（运行窗口）贴 bar 那侧不变，红点挪到
  对角——底边 bar 在左上角，顶边 bar 在右下角（垂直 bar 镜像），
  两种状态不再挤同一侧。

### 文档

- 新增 docs/island-integration-design.md：插件与灵动岛联动的可行性
  方案设计（通知流路线 / 岛媒体切换路线 / 不推荐的 Activity 注册路线），
  未实施。

## [2.2.0] — 2026-11-21

### 新增

- 设置项「指示点位置」（indicatorSide）：运行窗口点自动跟 bar 边，
  或由用户固定在上面 / 在下面；红点角标始终镜像到运行点的对角，
  两种状态不挤同一侧。默认 auto，行为与 2.1.1 一致。

## [2.3.0] — 2026-11-21

### 新增

- 红点推送到通知中心（attentionNotifications，默认关）：托盘应用
  首次请求关注（SNI NeedsAttention）时发一条桌面通知，灵动岛时钟
  角标 +1、横幅从岛弹出，与 docs/island-integration-design.md 的
  A 路线对应。同一应用 30 秒节流；红点消退后的新事件会再次提醒；
  打开开关的瞬间只标记存量、不补发历史；点击图标消费红点后
  （attentionClickDismiss）自然不再提醒。

## [2.3.1] — 2026-12-23

### 修复

- 适配 DMS 2.2.1：`TrayMenuManager.filterEnvHidden` 改名为 `filterHidden`，
  优先调用新接口，旧 shell 仍回退到原接口；修复托盘项绑定报
  `TypeError: Property 'filterEnvHidden' ... is not a function`。
