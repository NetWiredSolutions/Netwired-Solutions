(() => {
  'use strict';
  const find = selector => document.querySelector(selector);
  document.documentElement.classList.add('js');
  find('#year').textContent = new Date().getFullYear();

  const menu = find('.menu-button');
  const nav = find('#main-links');
  function setMenu(open) {
    menu.setAttribute('aria-expanded', String(open));
    nav.classList.toggle('open', open);
  }
  menu.addEventListener('click', () => {
    const open = !nav.classList.contains('open');
    setMenu(open);
    if (open) nav.querySelector('a').focus({preventScroll:true});
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && nav.classList.contains('open')) {
      setMenu(false);
      menu.focus();
    }
  });
  document.addEventListener('click', event => {
    if (!menu.contains(event.target) && (!nav.contains(event.target) || event.target.closest('a'))) setMenu(false);
  });
  document.addEventListener('focusin', event => {
    if (!nav.contains(event.target) && !menu.contains(event.target)) setMenu(false);
  });
  matchMedia('(min-width:761px)').addEventListener('change', () => setMenu(false));

  const dialog = find('#photo-viewer');
  document.querySelectorAll('.example').forEach(button => {
    button.addEventListener('click', () => {
      const img = button.querySelector('img');
      const large = dialog.querySelector('img');
      dialog.dataset.service = button.dataset.service;
      const credit = button.closest('article').querySelector('.credit');
      dialog.querySelector('.credit').replaceWith(credit.cloneNode(true));
      large.src = img.src;
      large.alt = img.alt;
      find('#detail-title').textContent = button.querySelector('strong').textContent;
      dialog.querySelector('p').textContent = button.nextElementSibling.textContent;
      dialog.querySelector('.text-link').dataset.service = button.dataset.service;
      dialog.showModal();
    });
  });
  dialog.addEventListener('click', event => {
    if (event.target === dialog || event.target.closest('.text-link,button')) dialog.close();
  });

  const form = find('#quote');
  const status = form.querySelector('[role="status"]');
  const initialNote = status.textContent;
  const draft = find('#draft');
  const {name, email, message} = form.elements;
  const categories = Array.from(form.querySelectorAll('[name="service"]'));
  const address = find('.methods a[href^="mailto:"]').href.slice(7);
  form.hidden = false;
  function clearFeedback() {
    status.textContent = initialNote;
    draft.hidden = true;
    draft.value = '';
    message.setCustomValidity('');
  }
  form.addEventListener('input', clearFeedback);
  document.querySelectorAll('a[href="#contact"]:not(.pick-service)').forEach(link => {
    link.addEventListener('click', () => {
      if (link.dataset.service) {
        const input = categories.find(item => item.value === link.dataset.service);
        if (input) {
          input.checked = true;
          input.dispatchEvent(new Event('input', {bubbles:true}));
        }
      }
    });
  });

  function requestDetails() {
    const topics = categories.filter(item => item.checked).map(item => item.nextElementSibling.textContent);
    return {
      service: topics.join(', ') || 'General inquiry',
      name: name.value.trim(), email: email.value.trim(), details: message.value.trim()
    };
  }
  function validate() {
    message.setCustomValidity(message.value.trim() ? '' : 'Please describe your request.');
    return form.reportValidity();
  }
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (!validate()) return;
    if (form.elements._honey.value) return;
    form.dispatchEvent(new CustomEvent('review-quote', {detail: requestDetails()}));
  });
  find('.copy').addEventListener('click', async () => {
    if (!validate()) return;
    const info = requestDetails();
    const text = ['NetWired quote request', 'Service: ' + info.service, 'Name: ' + info.name,
      'Email: ' + info.email, '', info.details].join('\n');
    try {
      await navigator.clipboard.writeText(text);
      status.textContent = 'Copied. Paste into an email to ' + address + ' and send it when you’re ready.';
    } catch {
      draft.value = text;
      draft.hidden = false;
      draft.focus();
      draft.select();
      status.textContent = 'Copy the selected text and email it to ' + address + '.';
    }
  });
})();
