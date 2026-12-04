/** Keep labels inside the visible artwork, independently of a hotspot's clip-path or camera scale. */
export function bindHotspotLabels(mount: HTMLElement): () => void {
  const labels = [...mount.querySelectorAll<HTMLElement>(".hotspot-name")];
  if (!labels.length) return () => {};
  const pan = mount.querySelector<HTMLElement>(".page-pan");
  let frame = 0;

  const position = () => {
    frame = 0;
    const viewport = pan?.getBoundingClientRect();
    for (const label of labels) {
      const hotspot = label.previousElementSibling as HTMLElement;
      const panel = label.parentElement!;
      const panelRect = panel.getBoundingClientRect();
      const target = hotspot.getBoundingClientRect();
      const scaleX = panel.offsetWidth ? panelRect.width / panel.offsetWidth : 1;
      const scaleY = panel.offsetHeight ? panelRect.height / panel.offsetHeight : 1;
      const left = Math.max(0, panelRect.left + panel.clientLeft * scaleX, viewport?.left ?? 0);
      const right = Math.min(
        document.documentElement.clientWidth,
        panelRect.right - panel.clientLeft * scaleX,
        viewport?.right ?? Infinity,
      );
      const top = Math.max(0, panelRect.top + panel.clientTop * scaleY, viewport?.top ?? 0);
      const bottom = Math.min(
        window.innerHeight,
        panelRect.bottom - panel.clientTop * scaleY,
        viewport?.bottom ?? Infinity,
      );
      const visible = target.right > left && target.left < right && target.bottom > top && target.top < bottom;
      label.hidden = !visible || right <= left || bottom <= top;
      if (label.hidden) continue;

      label.style.maxWidth = `${Math.max(1, (right - left - 16) / scaleX)}px`;
      const width = label.offsetWidth * scaleX;
      const height = label.offsetHeight * scaleY;
      const x = Math.max(left + 8 + width / 2, Math.min(target.left + target.width / 2, right - 8 - width / 2));
      const y = Math.max(top + 8 + height / 2, Math.min(target.top + target.height / 2, bottom - 8 - height / 2));
      label.style.left = `${(x - panelRect.left - panel.clientLeft * scaleX) / scaleX}px`;
      label.style.top = `${(y - panelRect.top - panel.clientTop * scaleY) / scaleY}px`;
    }
  };
  const schedule = () => {
    if (!frame) frame = requestAnimationFrame(position);
  };
  const observer = new ResizeObserver(schedule);
  observer.observe(mount);
  for (const panel of mount.querySelectorAll(".comic-panel")) observer.observe(panel);
  pan?.addEventListener("scroll", schedule, { passive: true });
  // Hover/focus can happen while fonts load or immediately after keyboard panning or camera zoom.
  mount.addEventListener("pointerover", schedule);
  mount.addEventListener("focusin", schedule);
  mount.addEventListener("animationend", schedule);
  mount.addEventListener("orion:camera-move", schedule);
  window.addEventListener("resize", schedule);
  document.fonts.addEventListener("loadingdone", schedule);
  position();

  return () => {
    cancelAnimationFrame(frame);
    observer.disconnect();
    pan?.removeEventListener("scroll", schedule);
    mount.removeEventListener("pointerover", schedule);
    mount.removeEventListener("focusin", schedule);
    mount.removeEventListener("animationend", schedule);
    mount.removeEventListener("orion:camera-move", schedule);
    window.removeEventListener("resize", schedule);
    document.fonts.removeEventListener("loadingdone", schedule);
  };
}
