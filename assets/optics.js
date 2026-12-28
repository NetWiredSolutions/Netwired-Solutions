(() => {
  'use strict';

  const hero = document.querySelector('.hero');
  const get = selector => hero.querySelector(selector);
  const panel = get('#inspector');
  const wiring = get('.wiring');
  const aim = get('#aim');
  const modes = get('.modes');
  const pins = Array.from(hero.querySelectorAll('[data-device]'));
  const fields = Array.from(document.querySelectorAll('#quote [name="service"]'));
  const services = {
    camera: {
      title: 'Security cameras',
      copy: 'Move the slider to aim the camera. On site, we check entrances and blind spots with you, then test the recorded footage.'
    },
    wifi: {
      title: 'Business Wi-Fi',
      label: 'Example access point position',
      choices: ['Workstations', 'Meeting room'],
      copy: 'Move the access point to compare coverage. These rings are illustrative. We test the actual signal through your walls and doors.'
    },
    network: {
      title: 'Switching & cabling',
      label: 'Show cable routes to',
      choices: ['All', 'Desks', 'Camera', 'Wi-Fi'],
      copy: 'Trace a cable back to the switch. We label each run and configure the ports so cameras, computers, and Wi-Fi stay connected.'
    },
    support: {
      title: 'IT support',
      label: 'Support location',
      choices: ['On site', 'Remote'],
      copy: 'We come to your office to troubleshoot computers and printers, replace hardware, or get workstations ready for a move.',
      remote: 'We can help with sign-ins, software, and network access remotely. For off-site teams, we also configure secure VPN connections.'
    }
  };
  const selected = {network: 0, wifi: 0, support: 0};
  let current = '';
  let showAll = false;

  // Trace the cable runs as the office leaves the viewport. A deliberate
  // device or wiring choice takes precedence for the rest of the visit.
  const preview = get('.scroll-lines');
  // Keep the preview paths normalized and the animated packet spacing in SVG units.
  for (const name of ['camera', 'wifi', 'desk']) {
    const path = get('#line-' + name).cloneNode(false);
    path.removeAttribute('id');
    path.setAttribute('pathLength', '1');
    preview.append(path);
  }
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let pending = false;
  function traceOnScroll() {
    if (pending || motion.matches) return;
    pending = true;
    requestAnimationFrame(() => {
      const office = get('.office').getBoundingClientRect();
      const start = Math.min(office.height * .25, innerHeight * .16);
      const room = Math.max(0, office.top + scrollY - start);
      const travel = Math.max(100, Math.min(office.height * .36, room));
      const progress = Math.min(1, Math.max(0, (scrollY - Math.max(0, room - travel)) / travel));
      const offset = String(1 - progress);
      if (preview.style.strokeDashoffset !== offset) preview.style.strokeDashoffset = offset;
      pending = false;
    });
  }
  function stopPreview() {
    preview.style.display = 'none';
    removeEventListener('scroll', traceOnScroll);
    removeEventListener('resize', traceOnScroll);
  }
  addEventListener('scroll', traceOnScroll, {passive: true});
  addEventListener('resize', traceOnScroll);
  traceOnScroll();

  function syncQuote() {
    const total = fields.filter(field => field.checked).length;
    const added = fields.some(field => field.value === current && field.checked);
    get('.add').setAttribute('aria-pressed', String(added));
    get('.add span').textContent = added ? 'Added' : 'Add to quote';
    get('.add use').setAttribute('href', added ? '#i-check' : '#i-plus');
    hero.querySelectorAll('.quote-label').forEach(label => {
      label.textContent = total ? 'View quote (' + total + ')' : 'Get a quote';
    });
    // Without a saved selection, the device's quote link requests just that service.
    get('.review').dataset.service = total ? '' : current;
  }
  get('.add').addEventListener('click', () => {
    const field = fields.find(item => item.value === current);
    field.checked = !field.checked;
    field.dispatchEvent(new Event('input', {bubbles: true}));
  });
  fields.forEach(field => field.addEventListener('input', syncQuote));
  addEventListener('pageshow', syncQuote);

  // A simple footprint on the floor of the example, with the camera fixed at the lens.
  function directCamera() {
    const degrees = Number(aim.value);
    const direction = degrees ? Math.abs(degrees) + '° ' + (degrees < 0 ? 'left' : 'right') : 'Center';
    get('.angle output').textContent = direction;
    aim.setAttribute('aria-valuetext', direction);
    const target = (offset, distance) => {
      const a = (degrees + 35 + offset) * Math.PI / 180;
      return [82 + Math.sin(a) * distance, 435 + Math.cos(a) * distance * .72].join(' ');
    };
    const tip = 'M82 355 L';
    get('#cone').setAttribute('d', tip + target(-22, 216) + ' Q' + target(0, 240) + ' ' + target(22, 216) + ' Z');
    get('#axis').setAttribute('d', tip + target(0, 220));
  }
  aim.addEventListener('input', directCamera);
  directCamera();

  function draw() {
    const meeting = current === 'wifi' && selected.wifi === 1;
    const remote = current === 'support' && selected.support === 1;
    hero.classList.toggle('remote', remote);
    get('.es-wifi').style.transform = meeting ? 'translate(346px,324px)' : 'translate(702px,232px)';
    get('#line-wifi').setAttribute('d', meeting ? 'M724 369 L714 365 V237 L477 137 L346 245 V324' : 'M724 369 L714 365 V237 L702 232');
    const focused = current === 'network' ? ['', 'desk', 'camera', 'wifi'][selected.network] : '';
    ['camera', 'wifi', 'desk', 'remote'].forEach(id => {
      const on = id === 'remote' ? remote : (showAll || focused === id || (id === 'desk' && remote));
      get('.line-' + id).classList.toggle('lit', on);
    });
    wiring.setAttribute('aria-checked', String(showAll));
    get('.hint').textContent = current ? 'Select another device' : 'Select a device to explore';
    if (!current) return;
    get('.inspector p').textContent = remote ? services.support.remote : services[current].copy;
    Array.from(modes.children).forEach((button, index) => {
      button.setAttribute('aria-pressed', String(index === selected[current]));
    });
  }

  function choose(device) {
    stopPreview();
    current = device;
    hero.dataset.current = current;
    get('.overview').hidden = Boolean(current);
    panel.hidden = !current;
    pins.forEach(pin => pin.setAttribute('aria-pressed', String(pin.dataset.device === current)));
    const service = services[current];
    if (service) {
      get('#inspector h2').textContent = service.title;
      get('.angle').hidden = current !== 'camera';
      modes.hidden = !service.choices;
      modes.replaceChildren();
      if (current === 'network') {
        selected.network = 0;
        showAll = true;
      }
      if (service.choices) {
        modes.setAttribute('aria-label', service.label);
        service.choices.forEach((label, index) => {
          const button = document.createElement('button');
          button.type = 'button';
          button.textContent = label;
          button.addEventListener('click', () => {
            selected[device] = index;
            if (device === 'network') showAll = index === 0;
            draw();
          });
          modes.append(button);
        });
      }
    }
    syncQuote();
    draw();
    const stage = get('.stage');
    if (stage.getBoundingClientRect().bottom > 0 && stage.getBoundingClientRect().top < document.querySelector('.mast').offsetHeight - 3) {
      stage.scrollIntoView({block: 'start'});
    }
  }
  pins.forEach(pin => {
    pin.addEventListener('click', event => {
      const device = pin.dataset.device;
      choose(device === current ? '' : device);
      if (!event.detail && current) get('.return').focus({preventScroll: true});
    });
    pin.nextElementSibling.addEventListener('click', () => pin.click());
  });
  function close() {
    const pin = pins.find(item => item.dataset.device === current);
    choose('');
    pin?.focus({preventScroll: true});
  }
  get('.return').addEventListener('click', close);
  document.querySelectorAll('a[href="#top"]').forEach(link => {
    link.addEventListener('click', () => {
      if (!current) return;
      showAll = false;
      choose('');
    });
  });
  hero.addEventListener('keydown', event => {
    if (event.key === 'Escape' && current) close();
  });
  wiring.addEventListener('click', () => {
    stopPreview();
    showAll = !showAll;
    if (current === 'network') selected.network = showAll ? 0 : -1;
    draw();
  });
  syncQuote();
  draw();
  hero.classList.add('ready');
})();
