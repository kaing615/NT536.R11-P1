/** Rain, drifting clouds and glass trails share the mask, never the room's furniture. */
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
      <pattern id="${id}-mid" width="193" height="180" patternUnits="userSpaceOnUse">
        <path stroke-width="1.8" d="M21 104v22 M94 26v18 M169 146v25"/>
      </pattern>
      <pattern id="${id}-glass" width="311" height="257" patternUnits="userSpaceOnUse">
        <path stroke-width="1.5" d="M48 33v12l-2 5v20 M207 164v9l2 6v13 M138 112v7"/>
      </pattern>
    </defs>
    <g class="rain-clouds" fill="#b9cdd0"><ellipse cx="420" cy="160" rx="270" ry="65"/><ellipse cx="760" cy="115" rx="220" ry="90"/></g>
    <rect class="rain-lightning" width="1600" height="900" fill="#dcecef"/>
    <g transform="skewX(-12)">
      <g class="rain-sheet rain-far"><rect x="-400" y="-360" width="2600" height="1620" fill="url(#${id}-far)"/></g>
      <g class="rain-sheet rain-mid"><rect x="-400" y="-360" width="2600" height="1620" fill="url(#${id}-mid)"/></g>
      <g class="rain-sheet rain-near"><rect x="-400" y="-360" width="2600" height="1620" fill="url(#${id}-near)"/></g>
    </g>
    <rect class="rain-glass" width="1600" height="900" fill="url(#${id}-glass)"/>
    <path class="rain-trail" stroke-width="2" d="M395 0v19l-2 8v29 M653 60v24l2 7v17"/>
    <path class="rain-trail rain-trail-late" stroke-width="1.5" d="M480 30v15l2 8v25 M744 85v32l-2 8v14"/>
  </svg>`;
  return layer;
}
