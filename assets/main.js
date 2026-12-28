(() => {
  'use strict';
  const find = selector => document.querySelector(selector);
  document.documentElement.classList.add('js');
  find('#year').textContent = new Date().getFullYear();

  const menu = find('.menu-button');
  const nav = find('#main-links');
  const dropdown = find('.dropdown');
  function setMenu(open) {
    menu.setAttribute('aria-expanded', String(open));
    nav.classList.toggle('open', open);
    if (!open) dropdown.open = false;
  }
  menu.addEventListener('click', () => {
    const open = !nav.classList.contains('open');
    setMenu(open);
    if (open) dropdown.querySelector('summary').focus({preventScroll:true});
  });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    if (dropdown.open) {
      dropdown.open = false;
      dropdown.querySelector('summary').focus();
    } else if (nav.classList.contains('open')) {
      setMenu(false);
      menu.focus();
    }
  });
  document.addEventListener('click', event => {
    if (!menu.contains(event.target) && (!nav.contains(event.target) || event.target.closest('a'))) setMenu(false);
    if (!dropdown.contains(event.target)) dropdown.open = false;
  });
  document.addEventListener('focusin', event => {
    if (!dropdown.contains(event.target)) dropdown.open = false;
    if (!nav.contains(event.target) && !menu.contains(event.target)) setMenu(false);
  });
  matchMedia('(min-width:761px)').addEventListener('change', () => setMenu(false));

  // Open a linked service before the browser measures its anchor destination.
  function revealService(hash) {
    const target = document.getElementById(hash.slice(1));
    if (target?.classList.contains('service')) target.open = true;
  }
  revealService(location.hash);
  addEventListener('hashchange', () => revealService(location.hash));
  document.querySelectorAll('a[href^="#"]').forEach(link => {
    link.addEventListener('click', () => revealService(link.hash));
  });

  const dialog = find('dialog');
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
  document.querySelectorAll('a[href="#contact"]').forEach(link => {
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
    const topic = topics.join(', ') || 'General inquiry';
    const subject = 'NetWired quote request — ' + topic;
    const body = ['Name: ' + name.value.trim(), 'Email: ' + email.value.trim(),
      'Service: ' + topic, '', message.value.trim()].join('\r\n');
    return {subject, body};
  }
  function validate() {
    message.setCustomValidity(message.value.trim() ? '' : 'Please describe your request.');
    return form.reportValidity();
  }
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (!validate()) return;
    const {subject,body} = requestDetails();
    status.textContent = 'Send the draft in your email app. If it didn’t open, copy the details and email ' + address + '.';
    location.href = 'mailto:' + address + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
  });
  find('.copy').addEventListener('click', async () => {
    if (!validate()) return;
    const {subject,body} = requestDetails();
    const text = subject + '\n\n' + body;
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
