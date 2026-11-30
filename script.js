(() => {
  const panels = [...document.querySelectorAll('main section')];
  const menu = document.querySelector('.menu');
  const links = [...menu.querySelectorAll('nav a')];
  const controls = document.querySelector('.chapter-controls');
  const progress = document.querySelector('.progress');
  const indicator = document.querySelector('#chapter-index');
  const previous = document.querySelector('#prev');
  const next = document.querySelector('#next');
  const fullscreen = document.querySelector('#fullscreen');
  const screenStatus = document.querySelector('#screen-status');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const number = value => String(value).padStart(2, '0');
  let active = -1;
  let frame = 0;
  let slideTransition;

  motion.addEventListener('change', () => {
    if (motion.matches) slideTransition?.cancel();
  });

  function updateNavigation() {
    frame = 0;
    const root = document.scrollingElement;
    const maxScroll = root.scrollHeight - root.clientHeight;
    progress.style.transform = 'scaleX(' + (maxScroll ? root.scrollTop / maxScroll : 0) + ')';
    const marker = innerHeight * 0.35;
    const index = Math.max(0, panels.findLastIndex(panel => panel.getBoundingClientRect().top <= marker));
    if (index === active) return;
    if (active >= 0 && !motion.matches && panels[index].animate) {
      slideTransition?.cancel();
      slideTransition = panels[index].animate(
        [{ opacity: 0.76 }, { opacity: 1 }],
        { duration: 360, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
      );
    }
    active = index;
    indicator.textContent = number(active + 1) + ' / ' + number(panels.length);
    previous.disabled = active === 0;
    next.disabled = active === panels.length - 1;
    links.forEach((link, position) => {
      if (position === active) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }

  function queueNavigationUpdate() {
    if (!frame) frame = requestAnimationFrame(updateNavigation);
  }

  function goTo(index) {
    const target = panels[index];
    if (!target) return;
    target.scrollIntoView({ behavior: motion.matches ? 'instant' : 'smooth' });
  }

  controls.hidden = false;
  updateNavigation();
  addEventListener('scroll', queueNavigationUpdate, { passive: true });
  addEventListener('resize', queueNavigationUpdate);
  addEventListener('load', queueNavigationUpdate);
  previous.addEventListener('click', () => goTo(active - 1));
  next.addEventListener('click', () => goTo(active + 1));

  menu.addEventListener('click', event => {
    if (event.target.closest('a')) {
      menu.open = false;
      menu.querySelector('summary').focus({ preventScroll: true });
    }
  });
  document.addEventListener('click', event => {
    if (!menu.contains(event.target)) menu.open = false;
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menu.open) {
      menu.open = false;
      menu.querySelector('summary').focus({ preventScroll: true });
    }
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey ||
        menu.open || event.target.closest('input,textarea,select,[contenteditable]')) return;
    if (['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp'].includes(event.key)) {
      event.preventDefault();
      const forward = event.key === 'ArrowRight' || event.key === 'ArrowDown';
      goTo(active + (forward ? 1 : -1));
    }
  });

  if (document.fullscreenEnabled && document.documentElement.requestFullscreen) {
    fullscreen.hidden = false;
    fullscreen.addEventListener('click', async () => {
      screenStatus.textContent = '';
      try {
        if (document.fullscreenElement) await document.exitFullscreen();
        else await document.documentElement.requestFullscreen();
      } catch {
        screenStatus.textContent = 'Бүтэн дэлгэцийн горимыг идэвхжүүлж чадсангүй.';
      }
    });
    document.addEventListener('fullscreenchange', () => {
      const enabled = Boolean(document.fullscreenElement);
      fullscreen.setAttribute('aria-pressed', String(enabled));
      fullscreen.title = enabled ? 'Бүтэн дэлгэцээс гарах' : 'Бүтэн дэлгэц';
      fullscreen.querySelector('span').textContent = fullscreen.title;
    });
  }

  if (!window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);
  const animations = gsap.matchMedia();

  animations.add('(prefers-reduced-motion: no-preference)', () => {
    gsap.from('.hero-in', { x: -48, opacity: 0, stagger: 0.11, duration: 0.76, ease: 'power3.out', clearProps: 'transform,opacity' });
    gsap.utils.toArray('.reveal, figcaption').forEach((element, index) => {
      const lines = element.matches('div') ? [...element.children] : [element];
      gsap.from(lines, {
        x: element.matches('figcaption, .lesson-list li') ? 24 : -32,
        opacity: 0, duration: 0.65, stagger: 0.08, delay: index % 4 * 0.045,
        ease: 'power3.out', clearProps: 'transform,opacity',
        scrollTrigger: { trigger: element, start: 'top 94%', once: true }
      });
    });
    gsap.utils.toArray('.mask').forEach(element => {
      gsap.from(element, {
        clipPath: 'inset(9% 8% 15% 8% round 18px)', opacity: 0.45, duration: 0.9, ease: 'power3.out',
        scrollTrigger: { trigger: element, start: 'top 94%', once: true }
      });
    });
    gsap.fromTo('.timeline', { '--fill': 0 }, {
      '--fill': 1, duration: 0.95, scrollTrigger: { trigger: '.timeline', start: 'top 90%', once: true }
    });
    gsap.utils.toArray('[data-count]').forEach(element => {
      const counter = { value: 0 };
      gsap.to(counter, {
        value: Number(element.dataset.count), duration: 0.85, ease: 'power1.out',
        onUpdate: () => { element.textContent = number(Math.round(counter.value)); },
        scrollTrigger: { trigger: element, start: 'top 90%', once: true }
      });
    });
    return () => document.querySelectorAll('[data-count]').forEach(element => {
      element.textContent = number(element.dataset.count);
    });
  });

  animations.add('(min-width: 801px) and (prefers-reduced-motion: no-preference)', () => {
    gsap.utils.toArray('.gallery .photo img').forEach(image => {
      gsap.fromTo(image, { scale: 1.1, yPercent: -3 }, {
        yPercent: 3, ease: 'none',
        scrollTrigger: { trigger: image.parentElement, start: 'top bottom', end: 'bottom top', scrub: true }
      });
    });
  });
})();
