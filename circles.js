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
  const linesSvg = document.getElementById('labelLines');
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

  // ---------- Connector lines ----------
  // Finds where a ray from `from` toward `to` crosses the label's rounded
  // pill edge, so the line starts flush against the card instead of at its
  // center (which would run underneath the text/number chip).
  function pillEdgePoint(rect, from, to) {
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    if (dx === 0 && dy === 0) return { x: from.x, y: from.y };
    const halfW = rect.width / 2;
    const halfH = rect.height / 2;
    const scaleX = dx !== 0 ? halfW / Math.abs(dx) : Infinity;
    const scaleY = dy !== 0 ? halfH / Math.abs(dy) : Infinity;
    const scale = Math.min(scaleX, scaleY);
    return { x: from.x + dx * scale, y: from.y + dy * scale };
  }

  function drawLines() {
    if (!linesSvg) return;
    const stageRect = stage.getBoundingClientRect();
    linesSvg.setAttribute('viewBox', `0 0 ${stageRect.width} ${stageRect.height}`);
    linesSvg.innerHTML = '';

    labels.forEach(label => {
      const key = label.dataset.key;
      const circle = circles.find(c => c.dataset.key === key);
      if (!circle) return;

      const labelRect = label.getBoundingClientRect();
      const circleRect = circle.getBoundingClientRect();

      const labelCenter = {
        x: labelRect.left + labelRect.width / 2 - stageRect.left,
        y: labelRect.top + labelRect.height / 2 - stageRect.top,
      };
      const circleCenter = {
        x: circleRect.left + circleRect.width / 2 - stageRect.left,
        y: circleRect.top + circleRect.height / 2 - stageRect.top,
      };

      // Start: flush against the label's pill edge, facing the circle.
      const start = pillEdgePoint(
        { width: labelRect.width, height: labelRect.height },
        labelCenter,
        circleCenter
      );

      // End: just inside the circle's visible ring, facing the label.
      const dx = labelCenter.x - circleCenter.x;
      const dy = labelCenter.y - circleCenter.y;
      const dist = Math.hypot(dx, dy) || 1;
      const radius = (circleRect.width / 2) * 0.9;
      const end = {
        x: circleCenter.x + (dx / dist) * radius,
        y: circleCenter.y + (dy / dist) * radius,
      };

      const color = circle.dataset.color;
      const svgNS = 'http://www.w3.org/2000/svg';

      const line = document.createElementNS(svgNS, 'line');
      line.dataset.key = key;
      line.setAttribute('x1', start.x);
      line.setAttribute('y1', start.y);
      line.setAttribute('x2', end.x);
      line.setAttribute('y2', end.y);
      line.setAttribute('stroke', color);
      line.setAttribute('stroke-width', '1.5');
      line.setAttribute('stroke-opacity', '0.55');
      linesSvg.appendChild(line);

      const dot = document.createElementNS(svgNS, 'circle');
      dot.dataset.key = key;
      dot.setAttribute('cx', end.x);
      dot.setAttribute('cy', end.y);
      dot.setAttribute('r', '3');
      dot.setAttribute('fill', color);
      dot.setAttribute('fill-opacity', '0.85');
      linesSvg.appendChild(dot);
    });
  }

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
  // flow as hovering its matching circle. Hovering a label also nudges its
  // connector line so the pairing reads clearly before anything zooms.
  labels.forEach(label => {
    const key = label.dataset.key;

    label.addEventListener('click', () => {
      const circle = circles.find(c => c.dataset.key === key);
      if (circle) activate(circle);
    });

    label.addEventListener('mouseenter', () => {
      const line = linesSvg && linesSvg.querySelector(`line[data-key="${key}"]`);
      const dot = linesSvg && linesSvg.querySelector(`circle[data-key="${key}"]`);
      if (line) { line.setAttribute('stroke-width', '2.25'); line.setAttribute('stroke-opacity', '0.9'); }
      if (dot) { dot.setAttribute('r', '4.5'); }
    });

    label.addEventListener('mouseleave', () => {
      const line = linesSvg && linesSvg.querySelector(`line[data-key="${key}"]`);
      const dot = linesSvg && linesSvg.querySelector(`circle[data-key="${key}"]`);
      if (line) { line.setAttribute('stroke-width', '1.5'); line.setAttribute('stroke-opacity', '0.55'); }
      if (dot) { dot.setAttribute('r', '3'); }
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

  // Connector lines depend on real layout (fonts, image aspect-ratio, vmin
  // sizing) so redraw once everything has actually settled, then keep them
  // in sync on resize.
  window.addEventListener('resize', drawLines);
  window.addEventListener('load', drawLines);
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(drawLines);
  }
  requestAnimationFrame(drawLines);
})();