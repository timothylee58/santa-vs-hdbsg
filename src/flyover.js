// Only fly across the controls when a player waves to Santa.
export function mountFlyover({ reducedMotion, onFly }) {
  const el = document.getElementById('flyover');
  let flying = false;
  function fly() {
    if (flying || reducedMotion) return;
    flying = true;
    el.style.setProperty('--y0', 18 + Math.random() * 30 + 'vh');
    el.style.setProperty('--y1', 4 + Math.random() * 14 + 'vh');
    el.classList.add('go');
    onFly?.();
  }
  el.addEventListener('animationend', (e) => {
    if (e.target !== el) return;
    el.classList.remove('go');
    flying = false;
  });
  return { fly };
}
