function el(tag, txt, pai) {
  const e = document.createElement(tag);
  e.textContent = txt;
  pai.append(e);
  return e;
}

function bt(t, fn, pai, off) {
  const e = el("button", t, pai);
  e.onclick = fn;
  e.disabled = !!off;
  return e;
}

export { el, bt };
