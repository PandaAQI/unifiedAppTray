import QtQuick
import qs.Common
import qs.DCommon.Widgets
import qs.Modules.Plugins

PluginSettings {
    id: root

    pluginId: "unifiedAppTray"

    StyledText {
        width: parent.width
        text: I18n.tr("统一应用托盘")
        font.pixelSize: Theme.fontSizeLarge
        font.weight: Theme.fontWeightMedium
        color: Theme.surfaceText
    }

    StyledText {
        width: parent.width
        text: I18n.tr("把固定应用、运行中的窗口和系统托盘合并到同一条连续胶囊里。有窗口＝正常亮度＋实心点，后台驻留＝稍暗＋空心圈，仅固定未运行＝最淡无点。左键点击聚焦或启动，中键关闭窗口或执行托盘备用操作，滚轮切换同应用的多个窗口，按住拖动可调整图标顺序，右键在一个菜单里管理窗口、托盘项和固定状态。")
        font.pixelSize: Theme.fontSizeSmall
        color: Theme.surfaceVariantText
        wrapMode: Text.WordWrap
    }

    Rectangle {
        width: parent.width
        height: 1
        color: Theme.outline
        opacity: 0.3
    }

    StyledText {
        width: parent.width
        text: I18n.tr("显示内容")
        font.pixelSize: Theme.fontSizeMedium
        font.weight: Theme.fontWeightMedium
        color: Theme.surfaceText
    }

    ToggleSetting {
        settingKey: "showPinnedApps"
        label: I18n.tr("固定应用")
        description: I18n.tr("显示固定到应用栏的应用。右键任意应用图标即可固定或取消固定。")
        defaultValue: true
    }

    ToggleSetting {
        settingKey: "showRunningApps"
        label: I18n.tr("运行中的窗口")
        description: I18n.tr("显示当前打开的窗口应用，点击可聚焦或切换窗口。")
        defaultValue: true
    }

    ToggleSetting {
        settingKey: "showTrayItems"
        label: I18n.tr("系统托盘")
        description: I18n.tr("显示后台驻留的托盘项，例如 Steam、FlClash 和输入法；它们以稍暗图标和空心圈区分。")
        defaultValue: true
    }

    ToggleSetting {
        settingKey: "dedupeApps"
        label: I18n.tr("合并重复应用")
        description: I18n.tr("同一个应用同时是固定应用、运行窗口或托盘图标时只显示一次，固定应用优先。")
        defaultValue: true
    }

    ToggleSetting {
        settingKey: "showAttentionDots"
        label: I18n.tr("需要关注角标")
        description: I18n.tr("托盘应用报告需要关注时（如新消息、同步失败），在图标角落显示闪烁圆点。")
        defaultValue: true
    }

    ToggleSetting {
        settingKey: "dimPassiveItems"
        label: I18n.tr("淡化闲置托盘")
        description: I18n.tr("后台托盘项本身已略压暗；打开后处于被动状态的托盘项再暗一档，让活跃应用更醒目。")
        defaultValue: true
    }

    ToggleSetting {
        settingKey: "attentionClickDismiss"
        label: I18n.tr("点击即清除角标")
        description: I18n.tr("点击带红点的托盘图标时，红点立即熄灭，不用等应用自己撤销提醒状态。")
        defaultValue: true
    }

    ToggleSetting {
        settingKey: "attentionNotifications"
        label: I18n.tr("红点推送到通知中心")
        description: I18n.tr("托盘应用首次请求关注时发一条桌面通知：灵动岛时钟角标加一、横幅弹出。同一应用半分钟内不重复，红点消退后的新事件会再次提醒。")
        defaultValue: false
    }

    ToggleSetting {
        settingKey: "autoOverflow"
        label: I18n.tr("按可用宽度自动收纳")
        description: I18n.tr("整条空间变窄时自动把图标收进末端的 +N，优先保留活跃应用与需要关注的后台项；关闭后只按固定数量上限收纳。")
        defaultValue: true
    }

    ToggleSetting {
        settingKey: "filterByWorkspace"
        label: I18n.tr("只显示当前工作区")
        description: I18n.tr("仅显示当前工作区的窗口，切到别的工作区时隐藏其余窗口；与内置运行应用行为一致。")
        defaultValue: false
    }

    ToggleSetting {
        settingKey: "showLauncherButton"
        label: I18n.tr("启动器按钮")
        description: I18n.tr("在胶囊最前面显示应用启动器按钮。面板已有启动器时可以保持关闭。")
        defaultValue: false
    }

    ToggleSetting {
        settingKey: "showOverflowBadge"
        label: I18n.tr("溢出数量角标")
        description: I18n.tr("有图标放不下时，在胶囊末端显示 +N；点开一个网格菜单统一管理被收起的所有应用和后台项。")
        defaultValue: true
    }

    Rectangle {
        width: parent.width
        height: 1
        color: Theme.outline
        opacity: 0.3
    }

    StyledText {
        width: parent.width
        text: I18n.tr("外观与布局")
        font.pixelSize: Theme.fontSizeMedium
        font.weight: Theme.fontWeightMedium
        color: Theme.surfaceText
    }

    SelectionSetting {
        settingKey: "capsuleStyle"
        label: I18n.tr("胶囊材质")
        description: I18n.tr("整条胶囊的材质：磨砂毛玻璃是均匀磨砂加细描边和高光，默认像经典 Dock 的深色玻璃托盘；液态玻璃更清透，带流动高光与镜面边缘，折射色取自当前壁纸的动态调色板。")
        options: [
            { value: "frosted", label: I18n.tr("磨砂毛玻璃") },
            { value: "liquid", label: I18n.tr("液态玻璃") }
        ]
        defaultValue: "frosted"
    }

    ToggleSetting {
        settingKey: "glassBackdrop"
        label: I18n.tr("胶囊背景模糊")
        description: I18n.tr("给整条应用胶囊请求合成器模糊，两种材质都生效；关闭后换成更实的半透明底和细描边，图标仍然清楚。")
        defaultValue: true
    }

    ToggleSetting {
        settingKey: "monochromeTray"
        label: I18n.tr("托盘图标单色化")
        description: I18n.tr("默认关闭：托盘来源的图标保留原色，与应用图标保持同一套观感；打开后托盘来源图标统一成跟随主题的单色，需要关注的红点仍保留颜色。")
        defaultValue: false
    }

    ToggleSetting {
        settingKey: "showIndicators"
        label: I18n.tr("状态指示点")
        description: I18n.tr("在图标靠近屏幕边缘的一侧显示状态点：实心点表示有窗口（聚焦窗口用主题色加长），空心圈表示后台驻留，仅固定未运行不亮灯。")
        defaultValue: true
    }

    SelectionSetting {
        settingKey: "indicatorSide"
        label: I18n.tr("状态点位置")
        description: I18n.tr("状态点/空心圈贴哪一侧：自动跟随 bar 所在边，或固定在上/下。红点角标始终待在它的对角，两种状态不挤同一侧。")
        options: [
            { value: "auto", label: I18n.tr("自动（跟 bar 边）") },
            { value: "top", label: I18n.tr("在上面") },
            { value: "bottom", label: I18n.tr("在下面") }
        ]
        defaultValue: "auto"
    }

    ToggleSetting {
        settingKey: "enlargeOnHover"
        label: I18n.tr("悬停放大")
        description: I18n.tr("鼠标悬停时放大并抬亮图标；放大后的图标会浮到相邻图标上方。")
        defaultValue: true
    }

    SliderSetting {
        settingKey: "enlargePercentage"
        label: I18n.tr("悬停放大比例")
        description: I18n.tr("悬停时图标相对原始大小的百分比，最高 160%；超过 130% 会明显叠到相邻图标上方。")
        defaultValue: 140
        minimum: 105
        maximum: 160
        unit: "%"
    }

    SliderSetting {
        settingKey: "iconSizePercent"
        label: I18n.tr("图标大小")
        description: I18n.tr("相对于面板默认图标大小的百分比，默认 130%；胶囊按 Dock 风格在图标上下留出呼吸空间，调太大仍会贴近胶囊边缘。")
        defaultValue: 130
        minimum: 50
        maximum: 200
        unit: "%"
    }

    SliderSetting {
        settingKey: "itemSpacing"
        label: I18n.tr("图标间距")
        description: I18n.tr("相邻图标之间的像素间距。")
        defaultValue: Theme.spacingXS
        minimum: 0
        maximum: 24
        unit: "px"
    }

    SliderSetting {
        settingKey: "maxVisibleItems"
        label: I18n.tr("最大显示数量")
        description: I18n.tr("0 表示全部显示。超出数量时优先保留活跃窗口、多窗口应用和需要关注的项，空闲固定应用与被动托盘项先收进末端统一的溢出菜单。")
        defaultValue: 0
        minimum: 0
        maximum: 30
        unit: ""
    }
}
