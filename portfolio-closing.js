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
      <img class="closing-photo" src="https://res.cloudinary.com/dz9d0grpe/image/upload/v1772918552/green_glasses_tt8fwv.jpg" alt="Sam Brott" loading="lazy" width="662" height="662" srcset="https://res.cloudinary.com/dz9d0grpe/image/upload/f_auto,q_auto:good,c_limit,w_662/v1772918552/green_glasses_tt8fwv.jpg 662w" sizes="(max-width: 768px) 240px, 480px" />
      <div>
        <h2>About</h2>
        <p>Hey, I’m Sam, a designer based in Knoxville, Tennessee. I specialize in branding, vibrant graphics, and learning any new skill I need to get the job done.</p>
        <p>I work in print, digital, and web design.</p>
        <p>With me, you’ll get a Swiss Army knife who can design it, build it, and make it work.</p>
      </div>
    </div>
    <div class="closing-contact">
      <h2>Contact</h2>
      <p>I'm always open to discuss new projects. Feel free to reach out!</p>
      <div class="closing-links">
        <a href="mailto:sambrott4@gmail.com">Email</a>
        <a href="https://www.linkedin.com/in/sam-brott-970828155/" target="_blank" rel="noopener noreferrer">LinkedIn</a>
        <a href="https://x.com/sam__brott" target="_blank" rel="noopener noreferrer">X</a>
        <a href="portfolio site assets/Resume 2026.pdf" target="_blank" rel="noopener noreferrer">Resume</a>
      </div>
    </div>`;
  main.appendChild(section);

  if (!document.querySelector('footer')) {
    const footer = document.createElement('footer');
    footer.className = 'closing-footer';
    footer.textContent = 'sam.brott © All Rights Reserved.';
    main.insertAdjacentElement('afterend', footer);
  }
})();
