(() => {
  'use strict';
  const box = document.querySelector('#ticket');
  if (!box || typeof box.showModal !== 'function') return;
  const q = selector => box.querySelector(selector);
  const quote = document.querySelector('#quote');
  const form = q('#ticket-fields');
  const address = document.querySelector('.methods a[href^="mailto:"]').href.slice(7);
  const action = 'https://formsubmit.co/ajax/' + address;
  const send = q('#send-ticket');
  const status = q('.ticket-status');
  const options = q('.topic-options');
  const pages = [q('#topic-step'), form, q('#review-step')];
  const services = {
    network: ['Install cabling or a rack', 'Configure switches or a router', 'Fix a wired connection'],
    wifi: ['Fix slow Wi-Fi or dead zones', 'Get disconnected devices online', 'Install or expand Wi-Fi', 'Set up guest Wi-Fi'],
    camera: ['Install new cameras', 'Fix an offline camera', 'Troubleshoot recording or playback'],
    shield: ['Review network security', 'Configure a firewall or MFA', 'Report suspicious activity'],
    support: ['Fix a computer or app', 'Troubleshoot a printer', 'Set up devices or move an office', 'Get ongoing IT support'],
    accounts: ['Fix email or a shared mailbox', 'Set up or remove a user', 'Resolve a sign-in or access issue'],
    cloud: ['Repair a VPN connection', 'Set up a server or remote access', 'Fix backup or file sharing issues']
  };
  const prompts = {
    network:'How many connections do you need, or which devices are offline?',
    wifi:'Where does the signal drop? How many people are affected?',
    camera:'Which areas need coverage, or which cameras need attention?',
    shield:'Describe your concern without sharing sensitive information.',
    support:'Which device or application needs attention?',
    accounts:'Which app or account feature is affected?',
    cloud:'What are you trying to access, and what happens?',
    guide:'Tell us what you want to do or what stopped working.'
  };
  const guide = [
    ['The internet is slow or down', 'network'],
    ['I need better wireless coverage', 'wifi'],
    ['I want to monitor an area', 'camera'],
    ['My team needs help with devices', 'support'],
    ['I need help planning a project', 'guide']
  ];
  const getCard = key => document.getElementById(key);
  const serviceName = key => key === 'guide' ? 'General consultation' : getCard(key).querySelector('strong').textContent;
  const newID = () => 'NW-' + Array.from(crypto.getRandomValues(new Uint8Array(5)),
    byte => byte.toString(16).padStart(2,'0')).join('').toUpperCase();
  let origin = '', topic = '', kind = '', ticket, source, reference, quoteRef;
  let draftCategory = '';
  let busy = false;
  let sent = false;

  function show(step, title) {
    pages.forEach((page, i) => { page.hidden = i !== step; });
    box.querySelectorAll('.meter i').forEach((bar, i) => bar.classList.toggle('filled', i <= step));
    const isQuote = source === 'quote';
    q('#step-label').textContent = isQuote ? 'Quote request' : 'Step ' + (step + 1) + ' of 3';
    q('#reference').textContent = step === 2 ? ticket.id : '';
    q('#ticket-type').textContent = isQuote ? 'Project quote' :
      (step === 0 && origin === 'guide' ? 'Help me choose' : serviceName(kind));
    q('#ticket-title').textContent = title;
    if (!box.open) box.showModal();
    box.scrollTop = 0;
    q('#ticket-title').focus({preventScroll:true});
  }

  function selectService(key) {
    if (busy) return;
    source = 'survey';
    origin = kind = key;
    q('#topic-summary').textContent = getCard(key).querySelector('.service-copy').textContent;
    options.replaceChildren();
    const choices = key === 'guide' ? guide.slice() : services[key].map(item => [item,key]);
    choices.push(['Something else', key]);
    choices.forEach(([label, category]) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = label;
      btn.append(q('.change-service svg').cloneNode(true));
      btn.lastElementChild.classList.remove('back');
      btn.addEventListener('click', () => {
        if (draftCategory !== category || topic !== label) {
          form.elements.message.value = '';
          reference = newID();
        }
        draftCategory = kind = category;
        topic = label;
        q('.reason span').textContent = topic;
        form.elements.message.placeholder = prompts[kind];
        form.elements.message.required = topic === 'Something else';
        form.elements.message.setCustomValidity('');
        q('#detail-hint').textContent = form.elements.message.required ? 'Required' : 'Optional';
        show(1,'A few details');
      });
      options.append(btn);
    });
    show(0, key === 'guide' ? 'What sounds closest?' : 'What do you need?');
  }

  document.querySelectorAll('.pick-service').forEach(card => {
    card.setAttribute('aria-haspopup','dialog');
    card.setAttribute('aria-controls','ticket');
    card.addEventListener('click', event => {
      event.preventDefault();
      selectService(card.dataset.service);
    });
  });
  q('.change-service').addEventListener('click', () => box.close());
  q('#ticket-fields .step-back').addEventListener('click', () => selectService(origin));
  q('.ticket-close').addEventListener('click', () => box.close());
  box.addEventListener('cancel', event => { if (busy) event.preventDefault(); });
  box.addEventListener('click', event => {
    if (event.target !== box || busy) return;
    const {left,right,top,bottom} = box.getBoundingClientRect();
    if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) box.close();
  });
  box.addEventListener('close', () => {
    if (sent && source === 'survey') {
      form.reset();
      q('.urgency').hidden = true;
      reference = topic = '';
    }
    sent = false;
    ticket = null;
    q('#ticket-backup').value = '';
    q('#email-ticket').removeAttribute('href');
    q('#review-step dl').replaceChildren();
  });
  form.addEventListener('input', () => {
    form.elements.message.setCustomValidity('');
    q('.urgency').hidden = form.elements.timing.value !== 'Urgent';
  });

  function compose(data) {
    const isQuote = source === 'quote';
    const priority = data.timing === 'Urgent' ? 'Urgent' : isQuote ? 'Quote' : 'Standard';
    const id = isQuote ? quoteRef : reference;
    const subject = '[' + id + '] ' + priority + ' · ' + data.service + (isQuote ? '' : ' — ' + data.request);
    const rows = [
      ['Reference', id], ['Service', data.service], ['Request',data.request], ['Timing',data.timing],
      ['Name', data.name], ['Email', data.email], ['Phone', data.phone], ['City',data.city], ['Details',data.details]
    ].filter(([,value]) => value);
    const body = rows.map(([key,value]) => key + ': ' + value).join('\r\n');
    // Only the fixed fields below are sent. Never use visitor text for mail routing.
    const payload = new URLSearchParams({
      _subject: subject, _template:'table', _honey:'', name:data.name, email:data.email,
      Reference:id, Priority:priority, Service:data.service, Request:data.request
    });
    for (const [key,value] of rows) {
      if (['Timing','Phone','City','Details'].includes(key)) payload.append(key,value);
    }
    return {id, subject, body, payload, rows, priority};
  }

  function review(data) {
    ticket = compose(data);
    q('.review-head span').textContent = data.service;
    q('.review-head b').textContent = ticket.priority;
    q('.review-head b').classList.toggle('urgent', ticket.priority === 'Urgent');
    const list = q('#review-step dl');
    list.replaceChildren();
    ticket.rows.slice(2).forEach(([key,value]) => {
      const term = document.createElement('dt');
      const definition = document.createElement('dd');
      term.textContent = key;
      definition.textContent = value;
      list.append(term, definition);
    });
    q('#email-ticket').href = 'mailto:' + address + '?subject=' + encodeURIComponent(ticket.subject) + '&body=' + encodeURIComponent(ticket.body);
    q('#copy-status').textContent = '';
    q('#ticket-backup').hidden = true;
    status.classList.remove('good');
    status.hidden = true;
    q('.delivery').hidden = q('.edit-ticket').hidden = q('#email-ticket').hidden = false;
    q('#send-ticket span').textContent = source === 'quote' ? 'Send request' : 'Send ticket';
    show(2, source === 'quote' ? 'Review your request' : 'Review your ticket');
  }
  form.addEventListener('submit', event => {
    event.preventDefault();
    const fields = form.elements;
    if (busy || fields._honey.value) return;
    if (fields.message.required && !fields.message.value.trim()) {
      fields.message.setCustomValidity('Please add a short description.');
      form.reportValidity();
      return;
    }
    if (!form.reportValidity()) return;
    review({
      service:serviceName(kind), request:topic, timing:fields.timing.value,
      name:fields.name.value.trim(), email:fields.email.value.trim(), phone:fields.phone.value.trim(),
      city:fields.city.value.trim(), details:fields.message.value.trim()
    });
  });
  quote.addEventListener('review-quote', event => {
    if (busy) return;
    source = 'quote';
    quoteRef ||= newID();
    review({...event.detail, request:'Project quote'});
  });
  q('.edit-ticket').addEventListener('click', () => {
    if (source === 'quote') box.close();
    else show(1,'A few details');
  });

  q('#copy-ticket').addEventListener('click', async () => {
    const content = ticket.subject + '\n\n' + ticket.body;
    const backup = q('#ticket-backup');
    const active = ticket;
    try {
      await navigator.clipboard.writeText(content);
      if (active === ticket) q('#copy-status').textContent = 'Copied to clipboard.';
    } catch {
      if (active !== ticket) return;
      backup.value = content;
      backup.hidden = false;
      backup.focus();
      backup.select();
      q('#copy-status').textContent = 'Copy the selected ticket details.';
    }
  });

  function sending(pending) {
    busy = pending;
    box.setAttribute('aria-busy',String(pending));
    send.disabled = q('.edit-ticket').disabled = q('.ticket-close').disabled = pending;
    q('#email-ticket').hidden = pending || sent;
    if (pending) q('#send-ticket span').textContent = 'Sending…';
  }
  send.addEventListener('click', async () => {
    if (sent) { box.close(); return; }
    if (busy || !ticket) return;
    sending(true);
    status.hidden = true;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(),15000);
    let activation = false;
    try {
      const response = await fetch(action, {
        method:'POST', headers:{Accept:'application/json'}, body:ticket.payload,
        signal:controller.signal, credentials:'omit', referrerPolicy:'strict-origin'
      });
      const result = await response.json();
      activation = /activat|confirm (?:the |your )?(?:email|form)/i.test(result?.message || '');
      if (!response.ok || activation || ![true,'true'].includes(result?.success)) throw new Error('Not confirmed');
      sent = true;
      if (source === 'quote') {
        quoteRef = '';
        quote.reset();
        quote.querySelector('[name=service]').dispatchEvent(new Event('input',{bubbles:true}));
      }
      q('#ticket-title').textContent = source === 'quote' ? 'Request submitted' : 'Ticket submitted';
      q('.edit-ticket').hidden = q('.delivery').hidden = true;
      q('#send-ticket span').textContent = 'Done';
      status.classList.add('good');
      status.textContent = 'FormSubmit accepted your request. Keep ' + ticket.id + ' for follow-up.';
    } catch {
      q('#send-ticket span').textContent = 'Try again';
      status.textContent = (activation ? 'FormSubmit reports that inbox activation is pending. ' :
        'We couldn’t confirm submission. ') + 'Use Email instead to send your ticket to ' + address + '.';
    } finally {
      clearTimeout(timeout);
      sending(false);
      status.hidden = false;
      status.scrollIntoView({block:'nearest'});
      if (sent) q('#ticket-title').focus({preventScroll:true});
    }
  });
  document.documentElement.classList.add('ticket-ready');
})();
