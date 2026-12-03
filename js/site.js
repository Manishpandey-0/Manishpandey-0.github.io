// Small, dependency-free behaviour for the site. Everything here is optional:
// with scripting off every section is visible, the bar shows its final state
// and both query plans are listed one after the other.
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');

  // One reveal: sections rise into place once as they enter the viewport.
  const items = document.querySelectorAll('[data-reveal]');
  if ('IntersectionObserver' in window && !reduce.matches) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px' });
    items.forEach((el) => io.observe(el));
  } else {
    items.forEach((el) => el.classList.add('is-in'));
  }

  // The measure: the "after" bar starts at full length and shrinks to its
  // true share of the axis while the figure counts down from 5.0 to 1.5.
  document.querySelectorAll('[data-measure]').forEach((fig) => {
    const out = fig.querySelector('[data-count]');
    const replay = fig.querySelector('[data-replay]');
    const final = out ? out.textContent : '';
    let raf = 0;
    const count = () => {
      if (!out) return;
      cancelAnimationFrame(raf);
      const t0 = performance.now(), dur = 1400, from = 5, to = 1.5;
      const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
      const tick = (now) => {
        const t = Math.min(1, (now - t0) / dur);
        out.textContent = (from + (to - from) * ease(t)).toFixed(1);
        if (t < 1) raf = requestAnimationFrame(tick); else out.textContent = final;
      };
      raf = requestAnimationFrame(tick);
    };
    const run = () => {
      if (reduce.matches) return;
      fig.classList.remove('is-run');
      fig.classList.add('is-armed');
      void fig.offsetWidth; // commit the armed state before running
      requestAnimationFrame(() => {
        fig.classList.add('is-run');
        setTimeout(count, 0);
      });
    };
    if (replay) replay.addEventListener('click', run);
    if (reduce.matches || !('IntersectionObserver' in window)) return;
    fig.classList.add('is-armed');
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { io.disconnect(); setTimeout(run, 350); }
    }, { threshold: 0.6 });
    io.observe(fig);
  });

  // Switcher: tabs with arrow keys; without script both panels show.
  document.querySelectorAll('[data-switch]').forEach((root) => {
    const tabs = [...root.querySelectorAll('[role="tab"]')];
    const select = (tab, focus) => {
      tabs.forEach((t) => {
        const on = t === tab;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        const panel = document.getElementById(t.getAttribute('aria-controls'));
        if (panel) panel.hidden = !on;
      });
      if (focus) tab.focus();
    };
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => select(t, false));
      t.addEventListener('keydown', (e) => {
        const k = e.key;
        if (k !== 'ArrowRight' && k !== 'ArrowLeft' && k !== 'Home' && k !== 'End') return;
        e.preventDefault();
        const n = tabs.length;
        const next = k === 'Home' ? 0 : k === 'End' ? n - 1 : (i + (k === 'ArrowRight' ? 1 : -1) + n) % n;
        select(tabs[next], true);
      });
    });
    select(tabs.find((t) => t.getAttribute('aria-selected') === 'true') || tabs[0], false);
  });

  // Copy the email address, for visitors without a mail app set up.
  document.querySelectorAll('[data-copy]').forEach((btn) => {
    const status = document.getElementById(btn.getAttribute('aria-describedby'));
    btn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(btn.dataset.copy);
        if (status) status.textContent = 'Address copied.';
      } catch {
        if (status) status.textContent = 'Copying is blocked here. Select the address above instead.';
      }
    });
  });

  // A slow drift on the hero headline as the page scrolls away from it.
  const drift = document.querySelector('[data-drift]');
  if (drift && !reduce.matches) {
    let ticking = false;
    const update = () => {
      ticking = false;
      const y = window.scrollY;
      if (y > window.innerHeight) return;
      drift.style.transform = `translate3d(0, ${(y * -0.08).toFixed(1)}px, 0)`;
    };
    addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
  }
})();
