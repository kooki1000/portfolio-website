/* Opens a project's popup over the page. Each has an address, such as /#code-climb, so that it can
   be linked to, and the browser's back button closes it. Without scripts the address alone shows
   it: see ProjectPopup.astro. */
const popups = new Map(
  Array.from(document.querySelectorAll<HTMLDialogElement>('dialog.popup'), (d) => [d.id, d]),
);

/** The popup the page's address names, if it names one. */
const named = () => popups.get(location.hash.slice(1));

/** Opens and closes popups to match the address. */
function sync() {
  const wanted = named();
  for (const popup of popups.values()) if (popup !== wanted && popup.open) popup.close();
  if (wanted && !wanted.open) wanted.showModal();
}

for (const link of document.querySelectorAll<HTMLAnchorElement>('a[data-popup]')) {
  link.addEventListener('click', (event) => {
    // A new tab or window opens at the popup's address, as any link does.
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    history.pushState({ popup: link.dataset.popup }, '', link.hash);
    sync();
  });
}

/** Whether the dimmed page around a popup was pointed at, and not the popup. */
function outside(popup: HTMLDialogElement, event: MouseEvent) {
  const { left, right, top, bottom } = popup.getBoundingClientRect();
  const { target, clientX: x, clientY: y } = event;
  return target === popup && (x < left || x > right || y < top || y > bottom);
}

for (const popup of popups.values()) {
  popup.querySelector('[data-close]')!.addEventListener('click', (event) => {
    event.preventDefault();
    popup.close();
  });

  // A drag that began inside, as when selecting words, does not close it.
  let began = false;
  popup.addEventListener('pointerdown', (event) => (began = outside(popup, event)));
  popup.addEventListener('click', (event) => {
    if (began && outside(popup, event)) popup.close();
  });

  // Closed from the page, so the address has to follow. After the back button it already has.
  popup.addEventListener('close', () => {
    // This is told a moment late, by which time forward may have opened it again.
    if (popup.open || named() !== popup) return;
    if (history.state?.popup === popup.id) history.back();
    else history.replaceState(null, '', location.pathname + location.search);
  });
}

window.addEventListener('popstate', sync);
window.addEventListener('hashchange', sync);

// Opened at a popup's address: the page behind goes to its project, for when it is closed.
const first = named();
if (first) {
  sync();
  void document.fonts.ready.then(() => {
    const link = document.querySelector(`a[data-popup="${first.id}"]`);
    link?.closest('.entry')?.scrollIntoView({ block: 'center', behavior: 'instant' });
  });
}
