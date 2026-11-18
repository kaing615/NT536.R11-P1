/** Keep keyboard navigation inside a visible modal without global listeners. */
export function trapDialogFocus(dialog: HTMLElement): void {
  dialog.tabIndex = -1;
  const focusable = () =>
    [
      ...dialog.querySelectorAll<HTMLElement>(
        'button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex="0"]',
      ),
    ].filter((el) => !el.closest("[hidden]") && el.getClientRects().length > 0);
  dialog.addEventListener("keydown", (event) => {
    if (event.key !== "Tab") return;
    const items = focusable();
    if (!items.length) {
      event.preventDefault();
      dialog.focus();
      return;
    }
    const first = items[0];
    const last = items[items.length - 1];
    if (event.shiftKey && (document.activeElement === first || document.activeElement === dialog)) {
      event.preventDefault();
      last.focus();
    } else if (
      !event.shiftKey &&
      (document.activeElement === last || document.activeElement === dialog)
    ) {
      event.preventDefault();
      first.focus();
    }
  });
  queueMicrotask(() => {
    if (dialog.isConnected && !dialog.hidden)
      (focusable()[0] ?? dialog).focus({ preventScroll: true });
  });
}
