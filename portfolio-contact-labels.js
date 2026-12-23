/* Contact icons (closing block on every page + the Contact page): hovering or focusing an icon
   shows its name in bold, left-aligned, in one fixed spot just below the row of buttons. */
(function () {
  if (!document.getElementById('icon-label-style')) {
    const st = document.createElement('style');
    st.id = 'icon-label-style';
    st.textContent =
      '.icon-label{margin:10px 0 0;min-height:1.4em;font-size:30px;font-weight:700;line-height:1.4;' +
      'text-align:left;color:var(--text);clip-path:inset(0 100% 0 0);' +
      'transition:clip-path .5s cubic-bezier(0.65,0,0.35,1);pointer-events:none}' +   /* symmetric ease: the entrance mirrors the exit */
      '.icon-label.show{clip-path:inset(0 0 0 0)}';   /* wipes in left to right, wipes back out to the left */
    document.head.appendChild(st);
  }
  document.querySelectorAll('.closing-links, .contact-links').forEach((row) => {
    if (row.nextElementSibling && row.nextElementSibling.classList.contains('icon-label')) return;
    const label = document.createElement('div');
    label.className = 'icon-label';
    label.setAttribute('aria-hidden', 'true');   // the links already carry aria-labels
    row.insertAdjacentElement('afterend', label);
    let hideTimer;   // kept for clearTimeout safety
    const show = (a) => {
      clearTimeout(hideTimer);
      label.style.transition = 'none';          // start each name's reveal from the left edge
      label.classList.remove('show');
      label.textContent = a.getAttribute('aria-label');
      void label.offsetWidth;
      label.style.transition = '';
      label.classList.add('show');
    };
    const hide = () => { label.classList.remove('show'); };
    row.querySelectorAll('a').forEach((a) => {
      a.removeAttribute('title');                // no browser tooltip on top of the label
      a.addEventListener('mouseenter', () => show(a));
      a.addEventListener('mouseleave', hide);
      a.addEventListener('focus', () => show(a));
      a.addEventListener('blur', hide);
    });
  });
})();
