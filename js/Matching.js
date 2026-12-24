.pragma library

// Matching.js — unified identity matching for UnifiedAppTray
//
// Pure functions only (no Qt/QML context access, so `.pragma library`
// is safe and the file can be unit-tested under Node.js directly).
//
// One canonical matching vocabulary for all three item sources
// (pinned apps, running windows, tray items). Previously the widget
// carried two subtly different matchers: scoreNamesAgainstAppId() did
// substring matching while entryMatchesPinnedId() did exact-normalized
// matching, which made the same app occasionally render twice.

// ---------------------------------------------------------------------------
// Text normalization
// ---------------------------------------------------------------------------

// Small memo cache. Tray titles churn (VPN status, transfer rates...) and
// norm() is called O(trays x windows) times per rebuild; caching avoids
// re-running the regex chain for repeated inputs.
var _normCache = new Map();

function norm(value) {
    if (value === undefined || value === null)
        return "";
    const raw = value.toString();
    const cached = _normCache.get(raw);
    if (cached !== undefined)
        return cached;
    const result = raw.toLowerCase().replace(/[^a-z0-9]+/g, "");
    if (_normCache.size > 2000)
        _normCache.clear();
    _normCache.set(raw, result);
    return result;
}

// Strip control characters that would corrupt tab-separated PID-scan output
// or one-line tooltips.
function cleanText(value) {
    return (value === undefined || value === null ? "" : value.toString()).replace(/[\u0009\u000a\u000d\u001f]/g, " ");
}

function uniq(values) {
    const seen = new Set();
    const out = [];
    for (let i = 0; i < values.length; i++) {
        const value = values[i];
        if (!value || seen.has(value))
            continue;
        seen.add(value);
        out.push(value);
    }
    return out;
}

// ---------------------------------------------------------------------------
// Identity sets
// ---------------------------------------------------------------------------

// All normalized names a tray item can be matched by:
// SNI id, title, tooltip title, and the icon basename.
function trayNames(item) {
    if (!item)
        return [];
    const names = [
        norm(item.id),
        norm(item.title),
        norm(item.tooltipTitle)
    ];
    const iconBase = norm(((item.icon || "").toString().split("/").pop() || "").replace(/\.(png|svg|xpm|ico)$/i, ""));
    if (iconBase)
        names.push(iconBase);
    return uniq(names).filter(s => s && s.length >= 2);
}

// ---------------------------------------------------------------------------
// Scoring (tray item <-> window app_id)
// ---------------------------------------------------------------------------

// Score a tray item's name set and process-tree hints against one app_id.
// 100 exact id, 95 exact last segment, 90/85 exact process hint,
// 70 substring either way (both >= 4 chars).
function scoreAgainstAppId(names, procHints, appIdValue) {
    const appId = norm(appIdValue);
    if (!appId)
        return 0;
    const lastSeg = norm((appIdValue || "").toString().split(".").pop());
    let score = 0;
    for (let i = 0; i < names.length; i++) {
        const candidate = names[i];
        if (appId === candidate)
            score = Math.max(score, 100);
        else if (lastSeg && lastSeg === candidate)
            score = Math.max(score, 95);
        else if (candidate.length >= 4 && appId.length >= 4 && (appId.includes(candidate) || candidate.includes(appId)))
            score = Math.max(score, 70);
    }
    for (let i = 0; i < procHints.length; i++) {
        const candidate = procHints[i];
        if (appId === candidate)
            score = Math.max(score, 90);
        else if (lastSeg && lastSeg === candidate)
            score = Math.max(score, 85);
    }
    return score;
}

// ---------------------------------------------------------------------------
// Loose matching (pinned id <-> entry ids)
// ---------------------------------------------------------------------------

// The "same vocabulary" half that entryMatchesPinnedId() was missing:
// any target and any id overlapping by inclusion (both >= 4 chars) counts
// as a hit. Used after exact-normalized matching fails, so pinning a tray
// app whose friendly title is "FlClash" still matches the window whose
// app_id is "com.follow.clash" via the desktop entry name.
function looseMatchIds(ids, targets) {
    for (let t = 0; t < targets.length; t++) {
        const target = targets[t];
        if (!target || target.length < 4)
            continue;
        for (let i = 0; i < ids.length; i++) {
            const id = ids[i];
            if (!id || id.length < 4)
                continue;
            if (id === target || id.includes(target) || target.includes(id))
                return true;
        }
    }
    return false;
}

// ---------------------------------------------------------------------------
// Section grouping (apps vs tray)
// ---------------------------------------------------------------------------

// One visual section per entry: pinned/running apps on the left (or top),
// pure tray/input-method items on the right. Entries may carry an explicit
// section (overflow/hidden helpers); otherwise derive it from live state.
function sectionForEntry(entry) {
    if (!entry)
        return "tray";
    if (entry.section === "app" || entry.section === "tray")
        return entry.section;
    const kind = entry.kind || "";
    if (entry.isPinned === true || kind === "pinned" || kind === "window" || kind === "overflow")
        return "app";
    if (kind === "hidden" || kind === "hiddenTrayItem")
        return "tray";
    if ((kind === "tray" || kind === "input") && entry.isPinned !== true) {
        if (kind !== "input" && Number(entry.windowCount || 0) > 0)
            return "app";
        return "tray";
    }
    return "tray";
}

// ---------------------------------------------------------------------------
// Importance-priority overflow
// ---------------------------------------------------------------------------

// Higher scores survive first. Always keep attention, focused, multi-window
// and running entries when possible; no-window pinned apps and passive tray
// items are the first to fold into the overflow menu.
function entryPriority(entry) {
    if (!entry)
        return 0;
    const kind = entry.kind || "";
    if (kind === "overflow" || kind === "hidden" || kind === "hiddenTrayItem")
        return -1;
    const count = Math.max(0, Number(entry.windowCount || 0));
    let score = 0;
    if (entry.needsAttention === true)
        score = Math.max(score, 1000);
    if (count >= 2)
        score = Math.max(score, 800 + Math.min(count, 99) * 2);
    if (entry.isFocused === true)
        score = Math.max(score, 760);
    if (count === 1)
        score = Math.max(score, 700);
    if (entry.isPinned === true && count === 0) {
        score = Math.max(score, 200);
    } else if (kind === "tray" || kind === "input") {
        score = Math.max(score, entry.isPassive === true ? 50 : 300);
    }
    return score;
}

// Keep the most important entries up to `maxVisible`, reserving the last
// slot for the overflow button when something is hidden. `visible` and
// `hidden` both preserve the original relative order; equal-priority ties
// drop the later item first, matching the old tail-truncation behavior.
function selectOverflow(items, maxVisible) {
    const list = Array.isArray(items) ? items : [];
    const numeric = Number(maxVisible);
    const limit = Number.isFinite(numeric) ? Math.floor(numeric) : 0;
    if (limit <= 0 || list.length <= limit)
        return { "visible": list.slice(), "hidden": [] };
    const keep = Math.max(0, limit - 1);
    const ranked = list.map((entry, index) => ({
        "entry": entry,
        "index": index,
        "priority": entryPriority(entry)
    }));
    const hideOrder = ranked.slice().sort((a, b) => (a.priority - b.priority) || (b.index - a.index));
    const hiddenIndices = new Set();
    const hideCount = list.length - keep;
    for (let i = 0; i < hideCount; i++)
        hiddenIndices.add(hideOrder[i].index);
    const visible = [];
    const hidden = [];
    for (let i = 0; i < list.length; i++) {
        if (hiddenIndices.has(i))
            hidden.push(ranked[i].entry);
        else
            visible.push(ranked[i].entry);
    }
    return { "visible": visible, "hidden": hidden };
}

// ---------------------------------------------------------------------------
// Capsule layout width helpers
// ---------------------------------------------------------------------------

// Main-axis width of a standalone capsule holding `count` equal slots.
// Kept as a building block and public helper; the real widget is one
// continuous capsule, so layoutWidth() below does not simply add two of these.
function slotWidth(count, options) {
    const slots = Math.max(0, Math.floor(Number(count) || 0));
    if (slots <= 0)
        return 0;
    const opts = options || {};
    const icon = Math.max(0, Number(opts.iconSize) || 0);
    const spacing = Math.max(0, Number(opts.spacing) || 0);
    const padding = Math.max(0, Number(opts.capsulePadding) || 0);
    return padding * 2 + slots * icon + Math.max(0, slots - 1) * spacing;
}

// Main-axis width of the single unified capsule: one padding pair, app
// slots first, one slightly wider breathing gap, then tray/overflow slots.
// `appSlots` is pinned/windowed apps (plus launcher); `traySlots` is
// background tray items, hidden restore and the trailing overflow button.
function layoutWidth(appSlots, traySlots, options) {
    const opts = options || {};
    const app = Math.max(0, Math.floor(Number(appSlots) || 0));
    const tray = Math.max(0, Math.floor(Number(traySlots) || 0));
    const total = app + tray;
    if (total <= 0)
        return 0;
    const icon = Math.max(0, Number(opts.iconSize) || 0);
    const spacing = Math.max(0, Number(opts.spacing) || 0);
    const padding = Math.max(0, Number(opts.capsulePadding) || 0);
    const bothSides = app > 0 && tray > 0;
    const gap = bothSides ? Math.max(0, Number(opts.sectionGap) || 0) : 0;
    const normalGaps = bothSides ? Math.max(0, total - 2) : Math.max(0, total - 1);
    return padding * 2 + total * icon + normalGaps * spacing + gap;
}

// Decide how a displayed item list maps onto the unified capsule for a given
// maxVisible cap. `extraAppSlots` is the launcher button, `extraTraySlots`
// is the hidden-tray restore button; both are visual slots outside the cap.
// The single overflow button always trails the whole strip in the tray group,
// so one `+N` manages everything that did not fit.
function layoutPlan(items, maxVisible, options) {
    const list = Array.isArray(items) ? items : [];
    const opts = options || {};
    const extraApp = Math.max(0, Math.floor(Number(opts.extraAppSlots) || 0));
    const extraTray = Math.max(0, Math.floor(Number(opts.extraTraySlots) || 0));
    const selection = selectOverflow(list, maxVisible);
    const hasOverflow = selection.hidden.length > 0;
    let visibleApp = 0;
    let visibleTray = 0;
    for (let i = 0; i < selection.visible.length; i++) {
        if (sectionForEntry(selection.visible[i]) === "app")
            visibleApp++;
        else
            visibleTray++;
    }
    return {
        "visible": selection.visible,
        "hidden": selection.hidden,
        "overflow": hasOverflow,
        "appSlots": visibleApp + extraApp,
        "traySlots": visibleTray + extraTray + (hasOverflow ? 1 : 0)
    };
}

// Largest maxVisible cap whose resulting unified-capsule plan fits the
// available content width. Returns 0 if even one overflow slot is too wide.
function fitMaxVisibleItems(availableWidth, items, options) {
    const list = Array.isArray(items) ? items : [];
    if (list.length === 0)
        return 0;
    const budget = Math.max(0, Number(availableWidth) || 0);
    const opts = options || {};
    for (let cap = list.length; cap >= 1; cap--) {
        const plan = layoutPlan(list, cap, opts);
        if (layoutWidth(plan.appSlots, plan.traySlots, opts) <= budget + 0.01)
            return cap;
    }
    return 0;
}

// ---------------------------------------------------------------------------
// Node.js export shim (unit tests only; inert inside the QML engine)
// ---------------------------------------------------------------------------

if (typeof module !== "undefined" && typeof module.exports !== "undefined") {
    module.exports = {
        "norm": norm,
        "cleanText": cleanText,
        "uniq": uniq,
        "trayNames": trayNames,
        "scoreAgainstAppId": scoreAgainstAppId,
        "looseMatchIds": looseMatchIds,
        "sectionForEntry": sectionForEntry,
        "entryPriority": entryPriority,
        "selectOverflow": selectOverflow,
        "slotWidth": slotWidth,
        "layoutWidth": layoutWidth,
        "layoutPlan": layoutPlan,
        "fitMaxVisibleItems": fitMaxVisibleItems
    };
}
