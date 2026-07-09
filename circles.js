(() => {
  const stage = document.getElementById('stage');
  const field = document.getElementById('circleField');
  const wash = document.getElementById('zoomWash');
  const content = document.getElementById('zoomContent');
  const zoomTitle = document.getElementById('zoomTitle');
  const zoomEyebrow = document.getElementById('zoomEyebrow');
  const zoomBody = document.getElementById('zoomBody');
  const circles = Array.from(document.querySelectorAll('.aspect-circle'));
  const labels = Array.from(document.querySelectorAll('.aspect-label'));
  const rainbowSections = document.getElementById('rainbowSections');

  // Placeholder copy — swap these in once real content is finalized.
  // Titles match the reference diagram (1. Divine Human Potential ... 7. Source - Resources).
  const COPY = {
    c1: { title: 'Source - Resources',      body: 'Placeholder description for Source - Resources.' },
    c2: { title: 'Divine Human Potential',  body: 'Placeholder description for Divine Human Potential.' },
    c3: { title: 'Dedication - Devotion',   body: 'Placeholder description for Dedication - Devotion.' },
    c4: { title: 'Engagement - Communion',  body: 'Placeholder description for Engagement - Communion.' },
    c5: { title: 'Services - Offerings',    body: 'Placeholder description for Services - Offerings.' },
    c6: { title: 'Community - Inclusion',   body: 'Placeholder description for Community - Inclusion.' },
    c7: { title: 'Nature - Nurture',        body: 'Placeholder description for Nature - Nurture.' },
  };

  // Give every circle its colour as a real CSS custom property (so the
  // full-bleed wash can read the same value when a circle is active).
  circles.forEach(c => {
    c.style.setProperty('--circle-color', c.dataset.color);
  });

  let activeKey = null;
  let isHoverLocked = false;
  let lockTimeout = null;

  function lockHover() {
    isHoverLocked = true;
    if (lockTimeout) clearTimeout(lockTimeout);
    lockTimeout = setTimeout(() => {
      isHoverLocked = false;
    }, 5000);
  }

  function activate(circle) {
    // Don't activate if hover is locked
    if (isHoverLocked) return;

    const key = circle.dataset.key;
    if (activeKey === key) return;
    activeKey = key;

    lockHover();

    const rect = circle.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const viewportCx = window.innerWidth / 2;
    const viewportCy = window.innerHeight / 2;

    // Scale enough that the circle comfortably overshoots the largest
    // screen dimension, so it reads as a full-bleed colour field.
    const targetDiameter = Math.max(window.innerWidth, window.innerHeight) * 1.6;
    const scale = targetDiameter / rect.width;

    circle.style.setProperty('--dx', `${viewportCx - cx}px`);
    circle.style.setProperty('--dy', `${viewportCy - cy}px`);
    circle.style.setProperty('--scale', scale.toFixed(3));

    field.classList.add('has-active');
    circle.classList.add('is-zoomed');
    stage.classList.add('is-active');

    wash.style.setProperty('--circle-color', circle.dataset.color);
    wash.classList.add('is-visible');

    const copy = COPY[key] || { title: circle.getAttribute('aria-label') || 'Aspect', body: '' };
    zoomEyebrow.textContent = 'Aspect';
    zoomTitle.textContent = copy.title;
    zoomBody.textContent = copy.body;
    content.classList.add('is-visible');

    // After animation completes (0.7s for wash + a bit of buffer), scroll to the section
    setTimeout(() => {
      const targetSection = document.querySelector(`.rainbow-section[data-key="${key}"]`);
      if (targetSection) {
        targetSection.scrollIntoView({ behavior: 'smooth' });

        // Update the section content to match what was shown
        const sectionTitle = document.getElementById(`sectionTitle-${key}`);
        const sectionBody = document.getElementById(`sectionBody-${key}`);
        if (sectionTitle) sectionTitle.textContent = copy.title;
        if (sectionBody) sectionBody.textContent = copy.body;
      }
    }, 750);
  }

  function deactivate() {
    activeKey = null;
    field.classList.remove('has-active');
    stage.classList.remove('is-active');
    wash.classList.remove('is-visible');
    content.classList.remove('is-visible');
    circles.forEach(c => c.classList.remove('is-zoomed'));
  }

  // Use mouseenter instead of mouseover to get the circle on first entry
  circles.forEach(circle => {
    // Make hover very sensitive - activate on any entry to the circle
    circle.addEventListener('mouseenter', () => activate(circle));
    circle.addEventListener('focus', () => activate(circle));
  });

  field.addEventListener('mouseleave', deactivate);
  stage.addEventListener('focusout', (e) => {
    if (!stage.contains(e.relatedTarget)) deactivate();
  });

  // Touch support: tap to activate, tap elsewhere to close.
  circles.forEach(circle => {
    circle.addEventListener('click', (e) => {
      if (activeKey === circle.dataset.key) {
        deactivate();
      } else {
        activate(circle);
      }
    });
  });

  // Labels: same activation, just a second entry point that lives outside
  // the logo artwork. Clicking one triggers the exact same zoom + scroll
  // flow as hovering its matching circle.
  labels.forEach(label => {
    label.addEventListener('click', () => {
      const key = label.dataset.key;
      const circle = circles.find(c => c.dataset.key === key);
      if (circle) activate(circle);
    });
  });

  stage.addEventListener('click', (e) => {
    if (e.target === stage || e.target === wash) deactivate();
  });

  // Recompute transform on resize while a circle is active.
  window.addEventListener('resize', () => {
    if (!activeKey) return;
    const circle = circles.find(c => c.dataset.key === activeKey);
    if (circle) {
      activeKey = null; // force recompute
      activate(circle);
    }
  });
})();