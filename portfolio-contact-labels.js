/* Contact icons (closing block on every page + the Contact page): hovering or focusing an icon
   shows its name in bold, left-aligned, in one fixed spot just below the row of buttons. */
(function () {
  if (!document.getElementById('icon-label-style')) {
    const st = document.createElement('style');
    st.id = 'icon-label-style';
    st.textContent =
      '.icon-label{margin:10px 0 0;min-height:1.4em;font-size:15px;font-weight:700;line-height:1.4;' +
      'text-align:left;color:var(--text);opacity:0;transform:translateY(4px);' +
      'transition:opacity .35s cubic-bezier(0.22,0.61,0.36,1),transform .35s cubic-bezier(0.22,0.61,0.36,1);pointer-events:none}' +
      '.icon-label.show{opacity:1;transform:translateY(0)}';
    document.head.appendChild(st);
  }
  document.querySelectorAll('.closing-links, .contact-links').forEach((row) => {
    if (row.nextElementSibling && row.nextElementSibling.classList.contains('icon-label')) return;
    const label = document.createElement('div');
    label.className = 'icon-label';
    label.setAttribute('aria-hidden', 'true');   // the links already carry aria-labels
    row.insertAdjacentElement('afterend', label);
    let hideTimer;
    const show = (a) => { clearTimeout(hideTimer); label.textContent = a.getAttribute('aria-label'); label.classList.add('show'); };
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
