// Widget de Balance para Scriptable. Lee un resumen guardado en este iPhone. No usa internet.
const fm = FileManager.local();
const path = fm.joinPath(fm.documentsDirectory(), "balance-resumen.json");
const valid = (text) => {
  try {
    const data = JSON.parse(text);
    return data && data.v === 1 && typeof data.usedPct === "number" ? data : null;
  } catch {
    return null;
  }
};
const incoming = !config.runsInWidget && (args.queryParameters.resumen || Pasteboard.paste());
const received = incoming ? valid(incoming) : null;
if (received) fm.writeString(path, JSON.stringify(received));
const data = received || (fm.fileExists(path) ? valid(fm.readString(path)) : null);

const GREEN = new Color("#073b2b");
const ACCENT = new Color("#b7e88f");
const SOFT = new Color("#a9c9b4");
const ALERT = new Color("#ffb4a3");
const PACE = { none: "Sin empezar", under: "Por debajo", on: "Al ritmo", over: "Vas rápido", exceeded: "Superado" };
const euros = (cents) => `${Math.round(cents / 100).toLocaleString("es-ES")} €`;
const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
const stale = data && !data.waiting && data.month !== today().slice(0, 7);
const perDay = () => (data.ahead.find((a) => a.date === today()) || { perDay: data.perDay }).perDay;
const stamp = () => `Datos del ${Number(data.at.slice(8, 10))}/${Number(data.at.slice(5, 7))}, ${data.at.slice(11, 16)}`;

function bar(width, height) {
  const draw = new DrawContext();
  draw.size = new Size(width, height);
  draw.opaque = false;
  draw.respectScreenScale = true;
  const fill = (color, w) => {
    const shape = new Path();
    shape.addRoundedRect(new Rect(0, 0, w, height), height / 2, height / 2);
    draw.addPath(shape);
    draw.setFillColor(color);
    draw.fillPath();
  };
  fill(new Color("#ffffff", 0.18), width);
  const used = Math.min(100, Math.max(0, data.usedPct));
  if (used > 0) fill(data.pace === "exceeded" ? ALERT : ACCENT, Math.max(height, (width * used) / 100));
  return draw.getImage();
}

function line(target, text, size, color, bold) {
  const item = target.addText(text);
  item.font = bold ? Font.boldRoundedSystemFont(size) : Font.systemFont(size);
  if (color) item.textColor = color;
  item.lineLimit = 1;
  item.minimumScaleFactor = 0.6;
  return item;
}

const family = config.widgetFamily || "medium";
const lock = family.startsWith("accessory");
const widget = new ListWidget();
if (!lock) widget.backgroundColor = GREEN;
widget.refreshAfterDate = new Date(new Date().setHours(24, 1, 0, 0));

if (!data || stale) {
  line(widget, "Balance", lock ? 13 : 16, lock ? null : Color.white(), true);
  line(widget, data ? "Mes nuevo: envía el resumen" : "Envía el resumen desde Balance", 12, lock ? null : SOFT);
} else {
  const main = data.discreet ? `${data.usedPct} %` : euros(data.left);
  const label = data.discreet ? "gastado" : `queda de ${data.monthName}`;
  if (family === "accessoryInline") {
    line(widget, data.discreet ? `${data.usedPct} % gastado` : `${main} · ${euros(perDay())}/día`, 13);
  } else if (family === "accessoryCircular") {
    widget.addAccessoryWidgetBackground = true;
    line(widget, `${data.usedPct}%`, 17, null, true).centerAlignText();
    line(widget, "gastado", 9).centerAlignText();
  } else if (lock) {
    line(widget, main, 20, null, true);
    line(widget, label, 12);
    line(widget, data.discreet ? PACE[data.pace] : `${euros(perDay())} al día`, 12);
  } else {
    line(widget, label[0].toUpperCase() + label.slice(1), 13, SOFT);
    line(widget, main, 32, Color.white(), true);
    widget.addSpacer(6);
    const wide = family === "small" ? 125 : 290;
    const image = widget.addImage(bar(wide, 8));
    image.imageSize = new Size(wide, 8);
    widget.addSpacer(6);
    line(widget, data.discreet ? PACE[data.pace] : `${euros(perDay())} al día`, 14, Color.white(), true);
    if (family !== "small" && !data.discreet) {
      if (data.next) line(widget, `Próximo pago: ${data.next.name}, ${euros(data.next.cents)}`, 13, SOFT);
      line(widget, `Ahorro previsto al cerrar: ${euros(data.savings)}`, 13, SOFT);
    }
    if (family === "large" && !data.discreet) {
      widget.addSpacer(8);
      for (const c of data.categories) line(widget, `${c.name}: ${c.usedPct} %, quedan ${euros(c.left)}`, 13, Color.white());
    }
    widget.addSpacer();
    line(widget, stamp(), 10, SOFT);
  }
}

if (config.runsInWidget) Script.setWidget(widget);
else await widget.presentMedium();
Script.complete();
