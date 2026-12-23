/* About + Contact block for the end of every project page.
   Include right after </main> (before the page's own scripts) together with
   portfolio-closing.css. Copy lives here so every page stays identical. */
(function () {
  const main = document.querySelector('main');
  if (!main || document.querySelector('.closing')) return;

  const section = document.createElement('section');
  section.className = 'closing fade-in';
  section.setAttribute('aria-label', 'About and contact');
  section.innerHTML = `
    <div class="closing-about">
      <img class="closing-photo" src="https://res.cloudinary.com/dz9d0grpe/image/upload/v1772918552/green_glasses_tt8fwv.jpg" alt="Sam Brott" loading="lazy" width="662" height="662" srcset="https://res.cloudinary.com/dz9d0grpe/image/upload/f_auto,q_auto:good,c_limit,w_662/v1772918552/green_glasses_tt8fwv.jpg 662w" sizes="(max-width: 768px) 320px, 480px" />
      <div>
        <h2>About</h2>
        <p>Hey, I’m Sam, a designer based in Knoxville, Tennessee. I specialize in branding, vibrant graphics, and learning any new skill I need to get the job done.</p>
        <p>I work in print, digital, and web design. With me, you’ll get a Swiss Army knife who can design it, build it, and make it work.</p>
      </div>
    </div>
    <div class="closing-contact">
      <h2>Contact</h2>
      <p>I'm always open to discuss new projects. Feel free to reach out!</p>
      <div class="closing-links">
        <a href="mailto:sambrott4@gmail.com" aria-label="Email" title="Email"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="3" y="5.5" width="18" height="13" rx="2" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M3.8 7l8.2 6 8.2-6" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg></a>
        <a href="https://www.linkedin.com/in/sam-brott-970828155/" target="_blank" rel="noopener noreferrer" aria-label="LinkedIn" title="LinkedIn"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="currentColor" d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM3 9.75h4V21H3zM9.5 9.75h3.83v1.54h.05c.53-1 1.84-2.06 3.79-2.06 4.05 0 4.8 2.67 4.8 6.13V21h-4v-5.03c0-1.2-.02-2.74-1.67-2.74-1.67 0-1.93 1.3-1.93 2.65V21h-4z"/></svg></a>
        <a href="https://x.com/sam__brott" target="_blank" rel="noopener noreferrer" aria-label="X" title="X"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="currentColor" d="M17.75 3h3.07l-6.7 7.66L22 21h-6.17l-4.83-6.32L5.47 21H2.4l7.17-8.2L2 3h6.33l4.37 5.77zm-1.08 16.18h1.7L7.4 4.73H5.58z"/></svg></a>
        <a href="portfolio site assets/Resume 2026.pdf" target="_blank" rel="noopener noreferrer" aria-label="Resume" title="Resume"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6 2.75h8.25L19 7.5v13.75H6z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M14 2.75V7.75h5M9 12h7M9 15.5h7M9 19h4" fill="none" stroke="currentColor" stroke-width="1.7"/></svg></a>
      </div>
    </div>`;
  main.appendChild(section);

  const labels = document.createElement('script');   // hover names under the contact icons
  labels.src = 'portfolio-contact-labels.js?v=20261222b';
  document.body.appendChild(labels);

  if (!document.querySelector('footer')) {
    const footer = document.createElement('footer');
    footer.className = 'closing-footer';
    footer.textContent = 'sam.brott © All Rights Reserved.';
    main.insertAdjacentElement('afterend', footer);
  }
})();
