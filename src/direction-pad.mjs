// Pointer input for a four-direction pad. Keyboard state is owned by the caller.
export function installDirectionPad(pad, canMove, onPress = () => {}) {
  const held = new Map();
  const clear = () => {
    for (const {button} of held.values()) button.removeAttribute('data-held');
    held.clear();
  };
  const release = ({pointerId}) => {
    const press = held.get(pointerId);
    if (!press) return;
    held.delete(pointerId);
    if (![...held.values()].some(other => other.button === press.button)) {
      press.button.removeAttribute('data-held');
    }
  };
  for (const button of pad.querySelectorAll('button[data-direction]')) {
    button.addEventListener('pointerdown', event => {
      if (event.button !== 0 || !canMove()) return;
      event.preventDefault();
      button.setPointerCapture(event.pointerId);
      held.set(event.pointerId, {button, key: button.dataset.direction});
      button.setAttribute('data-held', '');
      onPress(button.dataset.direction);
    });
    for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      button.addEventListener(name, release);
    }
  }
  pad.ownerDocument.defaultView.addEventListener('blur', clear);
  pad.ownerDocument.addEventListener('visibilitychange', clear);
  return {current: () => [...held.values()].at(-1)?.key, clear};
}
