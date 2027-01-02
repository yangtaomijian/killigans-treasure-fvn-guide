// The standalone readers only need the private form, not the public discussion UI.
window.guideFeedback13 = ({ form, trigger, context, open, busy }) => {
  const en = context.locale === 'en';
  const box = document.createElement('div');
  box.className = 'linkedLocation';
  const label = document.createElement('div');
  const toggle = document.createElement('button');
  toggle.type = 'button';
  box.append(label, toggle);
  form.prepend(box);
  const detached = new Set();
  let current;
  function paint() {
    const linked = !detached.has(current.id);
    label.textContent = linked ? current.label : (en ? 'Page only' : '仅关联页面');
    toggle.textContent = linked ? (en ? 'Remove location' : '移除位置') : (en ? 'Restore location' : '恢复位置');
  }
  toggle.onclick = () => {
    if (busy()) return;
    if (!detached.delete(current.id)) detached.add(current.id);
    paint();
  };
  document.addEventListener('click', event => {
    const button = event.target.closest('.folioFeedback');
    if (button && !busy()) open(window.folioLocation(button));
  });
  document.documentElement.classList.add('hasFeedback');
  return {
    begin(info) { current = info || window.folioLocation(trigger); paint(); },
    hash() { return detached.has(current.id) ? '' : current.id; },
    clear() { detached.delete(current.id); current = null; }
  };
};
