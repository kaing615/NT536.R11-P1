/** Sơ đồ SVG SIP/RTP — sodium/phosphor, tôn trọng reduced-motion. */

export function mountSipDiagram(svg) {
  if (!svg) return;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  svg.innerHTML = `
    <defs>
      <marker id="arrow" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
        <path d="M0,0 L6,3 L0,6 Z" fill="#e0a010"/>
      </marker>
    </defs>
    <rect x="0" y="0" width="960" height="420" fill="#0c0e12"/>
    <g font-family="Chakra Petch, sans-serif" font-size="15" fill="#d2d7de">
      <rect x="60" y="120" width="200" height="120" fill="#16191f" stroke="#3a404c"/>
      <text x="160" y="172" text-anchor="middle" font-weight="600">Trình duyệt</text>
      <text x="160" y="196" text-anchor="middle" fill="#8b93a1" font-family="IBM Plex Mono, monospace" font-size="12">SIP.js · WebRTC</text>

      <rect x="700" y="120" width="200" height="120" fill="#16191f" stroke="#3a404c"/>
      <text x="800" y="172" text-anchor="middle" font-weight="600">Asterisk</text>
      <text x="800" y="196" text-anchor="middle" fill="#8b93a1" font-family="IBM Plex Mono, monospace" font-size="12">PJSIP WSS :8089</text>

      <text x="480" y="70" text-anchor="middle" fill="#e0a010" font-weight="600">Tín hiệu SIP (WSS)</text>
      <path d="M260 150 H700" fill="none" stroke="#9a6e0c" stroke-width="2" marker-end="url(#arrow)"/>
      <text x="480" y="138" text-anchor="middle" fill="#8b93a1" font-family="IBM Plex Mono, monospace" font-size="12">REGISTER / INVITE / BYE</text>

      <text x="480" y="286" text-anchor="middle" fill="#8fad7a" font-weight="600">RTP + DTMF RFC 4733</text>
      <path d="M260 210 H700" fill="none" stroke="#5c7350" stroke-width="2" stroke-dasharray="6 6" marker-end="url(#arrow)"/>
      <text x="480" y="242" text-anchor="middle" fill="#8b93a1" font-family="IBM Plex Mono, monospace" font-size="12">ulaw/alaw · sendDtmf → Read()</text>

      <circle class="pkt sip" cx="260" cy="150" r="5" fill="#e0a010"/>
      <circle class="pkt rtp" cx="260" cy="210" r="5" fill="#8fad7a"/>
    </g>
  `;

  if (reduced) return;

  const sip = svg.querySelector(".pkt.sip");
  const rtp = svg.querySelector(".pkt.rtp");
  let t0 = performance.now();

  function tick(now) {
    const t = ((now - t0) % 2400) / 2400;
    const x = 260 + t * 440;
    if (sip) {
      sip.setAttribute("cx", String(x));
      sip.setAttribute("opacity", String(0.35 + 0.65 * Math.sin(t * Math.PI)));
    }
    const t2 = ((now - t0 + 900) % 2400) / 2400;
    const x2 = 260 + t2 * 440;
    if (rtp) {
      rtp.setAttribute("cx", String(x2));
      rtp.setAttribute("opacity", String(0.35 + 0.65 * Math.sin(t2 * Math.PI)));
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}
