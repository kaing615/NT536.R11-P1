/** Two rain depths outside the glass; artwork masks keep frames and furniture dry. */
export function renderRain(mask: string, panelId: string): HTMLElement {
  const layer = document.createElement("div");
  layer.className = "panel-rain";
  layer.setAttribute("aria-hidden", "true");
  layer.style.maskImage = `url("${mask}")`;
  const id = `rain-${panelId}`;
  layer.innerHTML = `<svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" focusable="false">
    <defs>
      <pattern id="${id}-far" width="173" height="180" patternUnits="userSpaceOnUse">
        <path stroke-width="1.6" d="M12 8v16 M67 74v12 M123 136v19 M155 39v14"/>
      </pattern>
      <pattern id="${id}-near" width="227" height="180" patternUnits="userSpaceOnUse">
        <path stroke-width="2.3" d="M35 32v30 M110 115v23 M195 70v34"/>
      </pattern>
      <pattern id="${id}-glass" width="311" height="257" patternUnits="userSpaceOnUse">
        <path stroke-width="1.5" d="M48 33v12l-2 5v20 M207 164v9l2 6v13 M138 112v7"/>
      </pattern>
    </defs>
    <g transform="skewX(-12)">
      <g class="rain-sheet rain-far"><rect x="-400" y="-360" width="2600" height="1620" fill="url(#${id}-far)"/></g>
      <g class="rain-sheet rain-near"><rect x="-400" y="-360" width="2600" height="1620" fill="url(#${id}-near)"/></g>
    </g>
    <rect class="rain-glass" width="1600" height="900" fill="url(#${id}-glass)"/>
  </svg>`;
  return layer;
}
