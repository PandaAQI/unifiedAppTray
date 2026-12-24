#!/usr/bin/env node
// Unit tests for js/Matching.js — zero dependencies, run: node tests/test_matching.js
//
// Matching.js carries a `.pragma library` line (QML dialect) that plain
// Node cannot parse, so the loader strips it before compiling the rest,
// which is standard ES that both the V4 engine and Node accept. The
// module.exports shim at the bottom of Matching.js handles the export.

"use strict";

const fs = require("fs");
const path = require("path");
const Module = require("module");

const libPath = path.join(__dirname, "..", "js", "Matching.js");
const source = fs.readFileSync(libPath, "utf8")
    .replace(/^\s*\.pragma\s+library\s*$/m, "");
const mod = new Module("matching", null);
mod.filename = libPath;
mod._compile(source, libPath);
const M = mod.exports;

let passed = 0;
let failed = 0;

function eq(actual, expected, label) {
    const a = JSON.stringify(actual);
    const b = JSON.stringify(expected);
    if (a === b) {
        passed++;
    } else {
        failed++;
        console.error(`FAIL ${label}\n  expected: ${b}\n  actual:   ${a}`);
    }
}

// --- norm -------------------------------------------------------------
eq(M.norm(undefined), "", "norm(undefined) -> empty");
eq(M.norm(null), "", "norm(null) -> empty");
eq(M.norm("FlClash"), "flclash", "norm lowercases");
eq(M.norm("com.follow.clash"), "comfollowclash", "norm strips dots");
eq(M.norm("KDE Connect"), "kdeconnect", "norm strips spaces");
eq(M.norm("蒸汽平台"), "", "norm strips non-alnum (CJK)");
eq(M.norm("Steam-WebHelper_2"), "steamwebhelper2", "norm strips - and _");

// --- cleanText --------------------------------------------------------
eq(M.cleanText(null), "", "cleanText(null) -> empty");
eq(M.cleanText("a\tb\nc\rd\x1fe"), "a b c d e", "cleanText flattens separators");

// --- uniq -------------------------------------------------------------
eq(M.uniq(["a", "b", "a", "", "b"]), ["a", "b"], "uniq drops dups and empty");
eq(M.uniq([]), [], "uniq of empty");

// --- trayNames --------------------------------------------------------
eq(M.trayNames(null), [], "trayNames(null) -> empty");
eq(
    M.trayNames({ "id": "flclash", "title": "FlClash", "tooltipTitle": "FlClash", "icon": "" }),
    ["flclash"],
    "trayNames collapses identical id/title/tooltip"
);
eq(
    M.trayNames({ "id": "steam", "title": "Steam", "tooltipTitle": "", "icon": "file:///x/steam_tray_mono.png" }),
    ["steam", "steamtraymono"],
    "trayNames includes icon basename without extension"
);
eq(
    M.trayNames({ "id": "x", "title": "y", "tooltipTitle": "z" }),
    [],
    "trayNames drops one-char names"
);

// --- scoreAgainstAppId ------------------------------------------------
const names = M.trayNames({ "id": "FlClash", "title": "FlClash", "tooltipTitle": "FlClash", "icon": "" });
eq(M.scoreAgainstAppId(names, [], "flclash"), 100, "score exact id");
eq(M.scoreAgainstAppId(names, [], "com.follow.clash.FlClash"), 95, "score exact last segment");
eq(M.scoreAgainstAppId(names, [], "com.follow.clash.flclash"), 95, "score exact last segment (lowercase)");
eq(M.scoreAgainstAppId(names, [], "flclash-gui"), 70, "score substring");
eq(M.scoreAgainstAppId(names, [], "unrelated"), 0, "score no match");
eq(M.scoreAgainstAppId([], ["flclash"], "flclash"), 90, "score proc hint exact");
eq(M.scoreAgainstAppId([], ["flclash"], "FlClash.desktop"), 0, "score proc hint requires exact match (no substring)");
eq(M.scoreAgainstAppId(names, [], ""), 0, "score empty appId");
// regression guard: generic short names must not substring-match
eq(M.scoreAgainstAppId(["app"], [], "appstream"), 0, "score short name cannot substring");

// --- looseMatchIds ----------------------------------------------------
eq(M.looseMatchIds(["comfollowclash"], ["followclash"]), true, "loose containment both >= 4");
eq(M.looseMatchIds(["steam"], ["steamwebhelper"]), true, "loose containment steam");
eq(M.looseMatchIds(["qq"], ["qqmusic"]), false, "loose rejects < 4 char id");
eq(M.looseMatchIds(["discord"], ["spotifysomething"]), false, "loose rejects unrelated");
eq(M.looseMatchIds([], ["anything"]), false, "loose empty ids");
eq(M.looseMatchIds(["anything"], []), false, "loose empty targets");

// --- unified vocabulary scenario ---------------------------------------
// The original bug: pinning "com.follow.clash" failed to dedupe with a
// tray item titled "FlClash" because entryMatchesPinnedId only did exact
// normalized equality. With looseMatchIds in the chain it must now hit.
const trayIds = M.trayNames({ "id": "FlClash", "title": "FlClash", "tooltipTitle": "FlClash", "icon": "" });
const pinnedVariants = [M.norm("com.follow.clash")];
const desktopName = M.norm("FlClash");
eq(
    M.looseMatchIds(trayIds, pinnedVariants.concat(desktopName ? [desktopName] : [])),
    true,
    "scenario: pinned desktop id dedupes with friendly tray title"
);

// --- sectionForEntry / entryPriority ----------------------------------
eq(M.sectionForEntry(null), "tray", "section null -> tray");
eq(M.sectionForEntry({ "kind": "pinned", "isPinned": true }), "app", "section pinned -> app");
eq(M.sectionForEntry({ "kind": "window", "windowCount": 1 }), "app", "section window -> app");
eq(M.sectionForEntry({ "kind": "tray", "windowCount": 0 }), "tray", "section idle tray -> tray");
eq(M.sectionForEntry({ "kind": "tray", "windowCount": 2 }), "app", "section tray with windows -> app");
eq(M.sectionForEntry({ "kind": "tray", "isPinned": true, "windowCount": 0 }), "app", "section pinned tray -> app");
eq(M.sectionForEntry({ "kind": "input", "windowCount": 3 }), "tray", "section input method -> tray");
eq(M.sectionForEntry({ "kind": "overflow", "section": "tray" }), "tray", "section explicit overflow tray");
eq(M.sectionForEntry({ "kind": "hiddenTrayItem" }), "tray", "section hidden tray -> tray");

const pAttention = M.entryPriority({ "kind": "tray", "needsAttention": true });
const pMulti = M.entryPriority({ "kind": "window", "windowCount": 2 });
const pFocused = M.entryPriority({ "kind": "window", "windowCount": 1, "isFocused": true });
const pRunning = M.entryPriority({ "kind": "window", "windowCount": 1 });
const pTrayActive = M.entryPriority({ "kind": "tray", "windowCount": 0, "isPassive": false });
const pPinnedIdle = M.entryPriority({ "kind": "tray", "windowCount": 0, "isPinned": true });
const pTrayPassive = M.entryPriority({ "kind": "tray", "windowCount": 0, "isPassive": true });
eq(pAttention > pMulti && pMulti > pFocused && pFocused > pRunning && pRunning > pTrayActive && pTrayActive > pPinnedIdle && pPinnedIdle > pTrayPassive, true, "priority ordering attention > multi > focused > running > active tray > idle pinned > passive tray");
eq(M.entryPriority({ "kind": "overflow" }), -1, "priority special overflow");
eq(M.entryPriority({ "kind": "window", "windowCount": 1, "isPinned": true }) > pPinnedIdle, true, "priority running pinned is not demoted");

// --- selectOverflow ----------------------------------------------------
const mixed = [
    { "name": "pinnedIdle", "kind": "pinned", "isPinned": true, "windowCount": 0 },
    { "name": "focused", "kind": "window", "windowCount": 1, "isFocused": true },
    { "name": "passive", "kind": "tray", "windowCount": 0, "isPassive": true },
    { "name": "attention", "kind": "tray", "windowCount": 0, "needsAttention": true },
    { "name": "multi", "kind": "window", "windowCount": 2 },
    { "name": "activeTray", "kind": "tray", "windowCount": 0, "isPassive": false }
];
const noCap = M.selectOverflow(mixed, 0);
eq(noCap.visible.length === mixed.length && noCap.hidden.length === 0, true, "selectOverflow cap 0 keeps all");
const underCap = M.selectOverflow(mixed, 6);
eq(underCap.hidden.length === 0 && underCap.visible.length === 6, true, "selectOverflow at cap keeps all");
const tight = M.selectOverflow(mixed, 4);
eq(tight.hidden.map(e => e.name), ["pinnedIdle", "passive", "activeTray"], "selectOverflow folds idle pinned passive tray and plain active tray first");
eq(tight.visible.map(e => e.name), ["focused", "attention", "multi"], "selectOverflow preserves visible order");
const oneSlot = M.selectOverflow(mixed, 1);
eq(oneSlot.visible.length === 0 && oneSlot.hidden.length === 6, true, "selectOverflow cap 1 leaves only overflow slot");

const equalItems = [{ "kind": "window", "windowCount": 1, "name": "a" }, { "kind": "window", "windowCount": 1, "name": "b" }, { "kind": "window", "windowCount": 1, "name": "c" }, { "kind": "window", "windowCount": 1, "name": "d" }];
const equalCut = M.selectOverflow(equalItems, 3);
eq(equalCut.visible.map(e => e.name), ["a", "b"], "selectOverflow tie keeps earlier entries");
eq(equalCut.hidden.map(e => e.name), ["c", "d"], "selectOverflow tie hides tail first");

const passiveFirst = M.selectOverflow([
    { "name": "pinnedIdle", "kind": "pinned", "isPinned": true, "windowCount": 0 },
    { "name": "passiveTray", "kind": "tray", "windowCount": 0, "isPassive": true },
    { "name": "activeTray", "kind": "tray", "windowCount": 0 },
    { "name": "multi", "kind": "window", "windowCount": 2 }
], 3);
eq(passiveFirst.hidden.map(e => e.name), ["pinnedIdle", "passiveTray"], "selectOverflow hides both lows, passive first");
eq(passiveFirst.visible.map(e => e.name), ["activeTray", "multi"], "selectOverflow keeps active entries");

// --- unified capsule layout width helpers ------------------------------
const L = { "iconSize": 30, "spacing": 6, "capsulePadding": 6, "sectionGap": 4 };
eq(M.slotWidth(0, L), 0, "slotWidth empty");
eq(M.slotWidth(1, L), 42, "slotWidth one slot");
eq(M.slotWidth(3, L), 114, "slotWidth three slots");
eq(M.layoutWidth(0, 0, L), 0, "layoutWidth empty");
eq(M.layoutWidth(6, 3, L), 328, "layoutWidth single capsule with breathing gap");
eq(M.layoutWidth(0, 3, L), 114, "layoutWidth tray only");
eq(M.layoutWidth(2, 0, L), 78, "layoutWidth app only");
eq(M.layoutWidth(1, 1, L), 76, "layoutWidth app and tray share one capsule padding");

const planAll = M.layoutPlan(mixed, 0, { ...L, "extraAppSlots": 1, "extraTraySlots": 1 });
eq([planAll.appSlots, planAll.traySlots, planAll.overflow], [4, 4, false], "layoutPlan counts groups plus extras");
const planCapped = M.layoutPlan(mixed, 4, { ...L, "extraAppSlots": 1, "extraTraySlots": 1 });
eq([planCapped.appSlots, planCapped.traySlots, planCapped.overflow], [3, 3, true], "layoutPlan puts overflow at the tail of the unified strip");
const trayOnlyPlan = M.layoutPlan([{ "kind": "tray" }, { "kind": "tray" }, { "kind": "tray" }], 2, L);
eq([trayOnlyPlan.appSlots, trayOnlyPlan.traySlots, trayOnlyPlan.overflow], [0, 2, true], "layoutPlan keeps tray overflow in place");
const appOnlyPlan = M.layoutPlan([
    { "kind": "pinned", "isPinned": true, "windowCount": 0 },
    { "kind": "pinned", "isPinned": true, "windowCount": 0 },
    { "kind": "pinned", "isPinned": true, "windowCount": 0 }
], 2, L);
eq([appOnlyPlan.appSlots, appOnlyPlan.traySlots, appOnlyPlan.overflow], [1, 1, true], "layoutPlan moves app-only overflow to trailing tray group");

const fiveApps = Array.from({ length: 5 }, (_, i) => ({ "name": `app${i}`, "kind": "pinned", "isPinned": true, "windowCount": 0 }));
eq(M.fitMaxVisibleItems(186, fiveApps, L), 5, "fitMaxVisibleItems all fit");
eq(M.fitMaxVisibleItems(150, fiveApps, L), 4, "fitMaxVisibleItems reserves overflow slot");
eq(M.fitMaxVisibleItems(148, fiveApps, L), 4, "fitMaxVisibleItems trailing overflow fits exactly");
eq(M.fitMaxVisibleItems(147, fiveApps, L), 3, "fitMaxVisibleItems drops below overflow strip width");
eq(M.fitMaxVisibleItems(42, fiveApps, L), 1, "fitMaxVisibleItems one overflow slot");
eq(M.fitMaxVisibleItems(41, fiveApps, L), 0, "fitMaxVisibleItems too narrow");
eq(M.fitMaxVisibleItems(0, [], L), 0, "fitMaxVisibleItems empty list");

const appAndTray = [{ "kind": "pinned", "isPinned": true, "windowCount": 0 }, { "kind": "tray", "windowCount": 0 }];
eq(M.fitMaxVisibleItems(76, appAndTray, L), 2, "fitMaxVisibleItems single capsule fits app and tray");
eq(M.fitMaxVisibleItems(75, appAndTray, L), 1, "fitMaxVisibleItems falls to overflow-only strip");
eq(M.fitMaxVisibleItems(112, appAndTray, { ...L, "extraTraySlots": 1 }), 2, "fitMaxVisibleItems includes hidden restore slot");
eq(M.fitMaxVisibleItems(111, appAndTray, { ...L, "extraTraySlots": 1 }), 1, "fitMaxVisibleItems hidden restore forces overflow-only");
eq(M.fitMaxVisibleItems(77, appAndTray, { ...L, "extraTraySlots": 1 }), 0, "fitMaxVisibleItems hidden restore blocks narrow layout");

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
