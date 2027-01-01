/* About + Contact block, then the Archives + Photography previews, for the end of every project page.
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

  /* Archives + Photography previews under Contact on every works page, as on the landing page.
     archives.html shows only the Photography preview and photography.html only the Archives one, so the
     two lead to each other. The landing page has its own copy in index.html (keep the two the same) and is skipped.
     Styles: landing-archives.css, linked in each page's <head>. */
  const collection = document.querySelector('.archives--page');      // archives.html or photography.html
  if (collection || !document.querySelector('.archives')) {
    main.style.paddingBottom = '0';                    // the previews bring their own spacing, as on the landing page
    const previews = document.createElement('template');
    previews.innerHTML = `
    <section class="archives archives--teaser" aria-label="Archives">
        <div class="archives-intro fade-in">
            <h2>Archives</h2>
                <p>Works I love that don't always fit into their own space</p>
        </div>
            <div class="teaser-row fade-in" data-gallery style="--cols: minmax(0, 0.8006fr) minmax(0, 0.6672fr) minmax(0, 0.7500fr); --cols-phone: minmax(0, 0.8006fr) minmax(0, 0.6672fr)">
                <div class="teaser-item"><img src="projects/archive/ux-dark-3.webp" srcset="projects/archive/ux-dark-3-900.webp 900w, projects/archive/ux-dark-3.webp 1441w" sizes="(max-width: 768px) 50vw, 404px" width="1441" height="1800" loading="lazy" decoding="async" alt="Dark Mode poster" /></div>
                <div class="teaser-item"><img src="projects/archive/skypond.webp" srcset="projects/archive/skypond-900.webp 900w, projects/archive/skypond.webp 1201w" sizes="(max-width: 768px) 50vw, 337px" width="1201" height="1800" loading="lazy" decoding="async" alt="Sky Pond poster" /></div>
                <div class="teaser-item"><img src="projects/archive/ink-poster-red.webp" srcset="projects/archive/ink-poster-red-900.webp 900w, projects/archive/ink-poster-red.webp 1350w" sizes="(max-width: 768px) 50vw, 379px" width="1350" height="1800" loading="lazy" decoding="async" alt="Red ink blot poster" /></div>
            </div>
        <div class="teaser-more fade-in">
            <a class="see-more" href="archives.html">See more<span class="visually-hidden"> archives</span><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M5 12h13M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></a>
        </div>
    </section>
    <section class="archives archives--teaser" aria-label="Photography">
        <div class="archives-intro fade-in">
            <h2>Photography</h2>
                <p>Digital and film photography captured through daily life</p>
        </div>
            <div class="teaser-row fade-in" data-gallery style="--cols: minmax(0, 1.5092fr) minmax(0, 1.5075fr) minmax(0, 0.6626fr); --cols-phone: minmax(0, 1.5092fr) minmax(0, 1.5075fr)">
                <div class="teaser-item"><img src="projects/photography/000401720005.webp" srcset="projects/photography/000401720005-900.webp 900w, projects/photography/000401720005.webp 1565w" sizes="(max-width: 768px) 50vw, 459px" width="1565" height="1037" loading="lazy" decoding="async" alt="Film photo: Neyland Stadium at sunset" /></div>
                <div class="teaser-item"><img src="projects/photography/img-5427.webp" srcset="projects/photography/img-5427-900.webp 900w, projects/photography/img-5427.webp 1800w" sizes="(max-width: 768px) 50vw, 459px" width="1800" height="1194" loading="lazy" decoding="async" alt="Graffiti-covered box truck in a parking lot" /></div>
                <div class="teaser-item"><img src="projects/photography/000401720010.webp" srcset="projects/photography/000401720010-900.webp 900w, projects/photography/000401720010.webp 1037w" sizes="(max-width: 768px) 50vw, 202px" width="1037" height="1565" loading="lazy" decoding="async" alt="Film photo: two friends in orange in the stands" /></div>
            </div>
        <div class="teaser-more fade-in">
            <a class="see-more" href="photography.html">See more<span class="visually-hidden"> photography</span><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M5 12h13M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></a>
        </div>
    </section>`;
    if (collection) previews.content.querySelector('.see-more[href="' + collection.id + '.html"]').closest('section').remove();   // not a preview of the page itself
    previews.content.querySelectorAll('section').forEach((el) => { el.style.width = '100%'; });   // these two pages lay out as a flex column, which would shrink it
    main.after(previews.content);
  }

  const labels = document.createElement('script');   // hover names under the contact icons
  labels.src = 'portfolio-contact-labels.js?v=20261222d';
  document.body.appendChild(labels);

  if (!document.querySelector('footer')) {
    const footer = document.createElement('footer');
    footer.className = 'closing-footer';
    footer.textContent = 'sam.brott © All Rights Reserved.';
    const previews = document.querySelectorAll('.archives--teaser');
    (previews[previews.length - 1] || main).insertAdjacentElement('afterend', footer);
  }
})();
