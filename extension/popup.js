const $ = id => document.getElementById(id);
const DEFAULT = "Galactic Smooth";

for (const [i, [name, data]] of Object.entries(SGA_FONTS).entries()) {
  document.fonts.add(new FontFace(`preview${i}`, Uint8Array.from(atob(data), c => c.charCodeAt(0)).buffer));
  const button = document.createElement("button");
  button.className = "font";
  button.dataset.font = name;
  const sample = document.createElement("b");
  sample.style.fontFamily = `preview${i}`;
  sample.textContent = "galactic";
  const label = document.createElement("small");
  label.textContent = name.replace(" Galactic", "").replace("Galactic ", "");
  button.append(sample, label);
  button.onclick = () => chrome.storage.local.set({ font: name });
  $("fonts").append(button);
}

async function render() {
  const { enabled = true, font } = await chrome.storage.local.get(["enabled", "font"]);
  const chosen = SGA_FONTS[font] ? font : DEFAULT;
  $("enabled").checked = enabled;
  for (const b of $("fonts").children) b.setAttribute("aria-pressed", b.dataset.font === chosen);
}

$("enabled").onchange = e => chrome.storage.local.set({ enabled: e.target.checked });
chrome.storage.onChanged.addListener(render);
render();
