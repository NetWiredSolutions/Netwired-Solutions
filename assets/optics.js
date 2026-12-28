(() => {
  'use strict';
  const get = selector => document.querySelector(selector);
  const journey = get('.journey');
  const hero = get('.hero');
  const visual = get('.visual');
  const [network, camera, systems] = visual.querySelectorAll('img');
  const pitch = get('.pitch');
  const title = pitch.querySelector('h1');
  const summary = get('.lede');
  const startLink = get('#start');
  const guide = get('.figure-link');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const chapters = [
    {
      at: 0, top: 'Networking', bottom: '& IT support.', text: summary.textContent,
      service: 'network'
    },
    {
      at: .315, top: 'Security', bottom: 'cameras.',
      text: 'We plan camera angles, run cable, and set up recording and remote viewing for your property.',
      service: 'camera'
    },
    {
      at: .96, top: 'Managed IT', bottom: 'services.',
      text: 'Get help with servers, Microsoft 365, employee accounts, and everyday issues, on site or remotely.',
      service: 'support'
    }
  ];
  const clamp = t => Math.min(1, Math.max(0, t));
  function ease(a, b, p) {
    const t = clamp((p - a) / (b - a));
    return t*t*(3-2*t);
  }
  let travel, start, lensX, lensY, radius;
  let current = -1;
  let last = -1;
  let scheduled = false;
  let tracking = false;

  function chapter(index) {
    if (current === index) return;
    if (current !== -1 && !reduced.matches) {
      pitch.querySelector('[aria-live]').animate(
        [{ transform: 'translateY(7px)', opacity: .68 }, { transform: 'none', opacity: 1 }],
        { duration: 240, easing: 'ease-out' }
      );
    }
    current = index;
    const item = chapters[index];
    title.firstChild.nodeValue = item.top;
    title.querySelector('span').textContent = item.bottom;
    summary.textContent = item.text;
    startLink.dataset.service = item.service;
    get('.counter span').textContent = '0' + (index + 1);
    get('.progress').style.setProperty('--offset', index * 100 + '%');
    guide.querySelector('span').textContent =
      !tracking || index === 2 ? 'All services' : index === 1 ? 'IT services' : 'Scroll to explore';
  }

  // Move in on the optical center, then open the next photo from the lens.
  // Everything follows the native scroll position, including when moving back.
  function render(p) {
    if (p === last) return;
    last = p;
    chapter(p < .16 ? 0 : p < .64 ? 1 : 2);
    const swap = ease(.06,.26,p);
    const zoom = ease(.37,.77,p);
    const open = ease(.52,.79,p);
    network.style.transform = 'scale('+(1.22+swap*.09)+')';
    network.style.opacity = 1-ease(.12,.26,p);
    camera.style.opacity = swap*(1-ease(.72,.79,p));
    camera.style.transform = 'scale('+(.96+.04*swap+zoom*2.25)+')';
    systems.style.opacity = ease(.505,.575,p);
    systems.style.clipPath = open >= 1 ? 'none' : 'circle(' + (open*radius) + 'px at ' + lensX + 'px ' + lensY + 'px)';
    systems.style.transformOrigin = lensX + 'px ' + lensY + 'px';
    systems.style.transform = 'scale('+(1.13-.13*ease(.54,.98,p))+')';
  }

  function refresh() {
    scheduled = false;
    if (tracking) render(clamp((scrollY-start)/travel));
  }
  function queue() {
    if (scheduled || !tracking) return;
    scheduled = true;
    requestAnimationFrame(refresh);
  }
  function measure() {
    tracking = !reduced.matches && innerHeight>=540;
    journey.classList.toggle('tracking',tracking);
    const mast = get('.mast').offsetHeight;
    const pin = Math.min(mast, innerHeight-hero.offsetHeight);
    journey.style.setProperty('--pin',pin+'px');
    start = journey.getBoundingClientRect().top + scrollY - pin;
    travel = Math.max(1,get('.runway').offsetHeight);
    // The center of the lens in the original 1280 x 720 frame is (509, 379).
    const factor = Math.max(camera.offsetWidth/1280,camera.offsetHeight/720);
    const x = camera.offsetWidth/2 + factor*(509-640);
    const y = camera.offsetHeight/2 + factor*(379-360);
    lensX = camera.offsetLeft+x;
    lensY = camera.offsetTop+y;
    radius = Math.hypot(Math.max(lensX,visual.offsetWidth-lensX),Math.max(lensY,visual.offsetHeight-lensY));
    camera.style.transformOrigin = x+'px '+y+'px';
    const p = tracking ? clamp((scrollY-start)/travel) : chapters[Math.max(current,0)].at;
    current = last = -1;
    render(p);
  }
  function go(index) {
    const target = chapters[(index+chapters.length)%chapters.length].at;
    if (tracking) window.scrollTo({top:start+target*travel,behavior:'smooth'});
    else render(target);
  }
  get('#previous').addEventListener('click', () => go(current-1));
  get('#next').addEventListener('click', () => go(current+1));
  guide.addEventListener('click', event => {
    if (tracking && current<2) {
      event.preventDefault();
      go(current+1);
    }
  });
  let touch;
  hero.addEventListener('touchstart', e => {
    touch = e.touches.length===1 ? e.touches[0] : null;
  },{passive:true});
  hero.addEventListener('touchend', e => {
    if (!touch) return;
    const dx = e.changedTouches[0].clientX - touch.clientX;
    const dy = e.changedTouches[0].clientY - touch.clientY;
    if (Math.abs(dx)>56 && Math.abs(dx)>2*Math.abs(dy)) go(current+(dx<0?1:-1));
    touch = null;
  },{passive:true});
  addEventListener('scroll', queue, {passive:true});
  addEventListener('resize', measure, {passive:true});
  addEventListener('pageshow',measure);
  reduced.addEventListener('change',measure);
  camera.addEventListener('load',measure);
  // Measure again when fonts or device orientation change the text layout.
  if ('ResizeObserver' in window) new ResizeObserver(measure).observe(hero);
  document.fonts.ready.then(measure);
  measure();
})();
