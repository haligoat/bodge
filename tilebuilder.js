// Tile picker: keyboards and macropads built only from the stocked tiles in tiles.js, so every build can be made.
// /keyboards#<size>: each size is a fixed set of tiles. /macropads#<K-E-A>: 1 to 3 small tiles.
const { T, P, money, tileOf, SHORT, macroParts, comboParts, layoutOf, draw, count, switchPicker, switchWords, keySwitches, keyText, nextKey, hotSwap, hotWords, swColor, shipNote, addBuild } = window.BodgeBoard;
const $ = id => document.getElementById(id), isKeyboard = isKb;   // isKb is set by site.js
const NAMES = { K: "3×3", E: "Knob", A: "Arrows", G: "Numpad", N: "Nav cluster", F: "Function strip" };
const asked = location.hash.slice(1).split("-");
let combo = T.combos.some(c => c.id === asked[0]) ? asked[0] : "60";
let macro = !isKeyboard && asked.length && asked.length <= T.macro.max && asked.every(i => T.macro.tiles.includes(i)) ? asked : ["K"];
let keySw = {}, keyTxt = {}, sel = -1;
const parts = () => (isKeyboard ? comboParts(combo) : macroParts(macro));
const layout = () => layoutOf(parts()).map((k, i) => (k.t !== "k" ? k : { ...k, ...(keySw[i] ? { sw: keySw[i] } : {}), ...(keyTxt[i] != null ? { txt: keyTxt[i] } : {}) }));
const showText = keyText({ get: () => layout()[sel] || null, set: t => { if (t === null) delete keyTxt[sel]; else keyTxt[sel] = t; render(); }, next: () => { sel = nextKey(layout(), sel); render(); } });

const hot = hotSwap(() => render());

function render() {
  const L = layout(), ps = parts(), main = $("sw").value;
  draw($("canvas"), L, { sel, tiles: $("xray").checked ? ps : null, mark: k => k.sw && k.sw !== main && swColor(k.sw), pick: i => { sel = sel === i ? -1 : i; render(); $("canvas").querySelector(`[data-i="${i}"]`).focus({ preventScroll: true }); } });
  $("canvas").classList.toggle("xray", $("xray").checked);
  const pr = window.bodgePrice(L, $("caps").value, main, ps.map(p => p.tile), undefined, undefined, hot.on());
  count($("price"), pr.total);
  $("breakdown").textContent = `${money(pr.boards)} circuit board${ps.length > 1 ? "s" : ""}, ${money(pr.controller)} controller, ${money(pr.switches)} for ${switchWords(pr)}${hotWords(pr)}${pr.e ? `, ${money(pr.knobs)} for the knob${pr.e > 1 ? "s" : ""}` : ""}.`;
  hot.show(pr); shipNote(L); $("match").textContent = "";
  $("tiles").textContent = `${L.length} ${pr.e ? "keys and knobs" : "keys"}, made from ${ps.length} stocked board${ps.length > 1 ? "s" : ""} and a controller.`;
  showText();
  const k = L[sel], can = k && k.t === "k";
  $("keysw").disabled = !can; $("keysw").value = can ? k.sw || "" : "";
  $("oneKeyName").textContent = can ? `Switch for ${k.label}` : k ? "Knobs don’t use a switch" : "Click a key to change just that switch";
  if (isKeyboard) $("sizes").innerHTML = T.combos.map(c => `<button type="button" data-c="${c.id}" aria-pressed="${c.id === combo}">${SHORT[c.id]}<small>${c.keys} keys</small></button>`).join("");
  else $("macro").innerHTML = macro.map((id, i) => `<button type="button" class="chip on" data-rm="${i}" ${macro.length === 1 ? "disabled" : ""} aria-label="Remove ${NAMES[id]}">${NAMES[id]}${macro.length === 1 ? "" : " ×"}</button>`).join("")
    + (macro.length < T.macro.max ? T.macro.tiles.map(id => `<button type="button" class="chip" data-put="${id}">+ ${NAMES[id]}</button>`).join("") : `<span class="note">That’s the most: three blocks.</span>`);
}
const fresh = () => { keySw = {}; keyTxt = {}; sel = -1; history.replaceState(null, "", "#" + (isKeyboard ? combo : macro.join("-"))); render(); };
if (isKeyboard) $("sizes").onclick = e => { const b = e.target.closest("[data-c]"); if (b) { combo = b.dataset.c; fresh(); $("sizes").querySelector(`[data-c="${combo}"]`).focus(); } };
else $("macro").onclick = e => { const b = e.target.closest("button"); if (!b) return; if (b.dataset.put) { macro = [...macro, b.dataset.put]; } else macro = macro.filter((_, i) => i !== +b.dataset.rm); fresh(); };

for (const [k, v] of Object.entries(P.keycapLabels)) $("caps").add(new Option(v[0].toUpperCase() + v.slice(1), k));
$("caps").value = "printed";
switchPicker($("sw"), $("swPick")); keySwitches($("keysw"));
$("keysw").onchange = () => { if (sel < 0) return; if ($("keysw").value) keySw[sel] = $("keysw").value; else delete keySw[sel]; render(); };
$("caps").onchange = $("sw").onchange = render;
$("xray").onchange = () => { $("canvas").classList.add("lift"); render(); setTimeout(() => $("canvas").classList.remove("lift"), 700); };

// Same saved shape as the custom builder, plus the tile list.
$("add").onclick = () => addBuild({
  keycaps: $("caps").value, switch: $("sw").value, ...(hot.on() && layout().some(k => k.t === "k") ? { hot: true } : {}), tiles: parts().map(p => p.tile),
  name: isKeyboard ? T.combos.find(c => c.id === combo).name + " keyboard" : "Macropad",
  layout: layout().map(({ t, x, y, w, h, sw, txt, label }) => ({ t, x, y, w, h, ...(sw ? { sw } : {}), ...(txt != null ? { txt: txt.trim(), was: label } : {}) })),
});
render();
