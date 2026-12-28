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
  const pages = [q('#topic-step'), q('#scope-step'), form, q('#review-step')];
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
    q('#step-label').textContent = isQuote ? 'Quote request' : 'Step ' + (step + 1) + ' of 4';
    q('#reference').textContent = step === 3 ? ticket.id : '';
    q('#ticket-type').textContent = isQuote ? 'Project quote' :
      (step === 0 && origin === 'guide' ? 'Help me choose' : serviceName(kind));
    q('#ticket-title').textContent = title;
    if (!box.open) box.showModal();
    box.scrollTop = 0;
    q('#ticket-title').focus({preventScroll:true});
  }

  // Each route has three optional prompts. The last flag enables multiple selections.
  const place = ['Site','What kind of space is it?','Office|Store|Warehouse|Home|Other'];
  const people = ['Users','How many people are involved?','1|2–5|6–20|21+'];
  const impact = ['Impact','Who’s affected?','One person|A few people|Everyone'];
  const since = ['Started','When did it start?','Today|This week|Longer ago|Always'];
  const frequency = ['Pattern','How often does it happen?','Once|On and off|Constantly'];
  const setup = ['Setup','What do you have now?','Starting fresh|Some gear|Full system'];
  const cameras = ['Cameras','How many cameras?','1|2–4|5–8|9+'];
  const areas = ['Areas','Where do you need coverage?','Entrances|Indoors|Parking|Perimeter',true];
  const wifiArea = ['Coverage','How much space needs Wi-Fi?','One room|One floor|Multiple floors|Several buildings'];
  const devices = ['Devices','Which devices are involved?','Computer|Phone|Printer|Other',true];
  const sites = ['Sites','How many locations?','1|2–3|4+'];
  const job = ['Goal','What’s the main goal?','New setup|Upgrade|Fix an issue|Advice'];
  const common = [job,place,people];
  const paths = {
    network: [
      [place,['Ports','Roughly how many wired connections?','1–4|5–12|13–24|25+'],['Work','What do you need installed?','Cable runs|Wall jacks|Patch panel|Rack',true]],
      [place,['Gear','What needs configuring?','Router|Switch|Both'],setup],
      [impact,['Link','What’s offline?','One port|Several ports|Whole site'],since]
    ],
    wifi: [
      [place,['Signal','Where is the signal weak?','One area|Several areas|Everywhere'],frequency],
      [devices,impact,since], [place,wifiArea,people],
      [place,['Visitors','How many guests at once?','1–10|11–50|51+'],['Access','How should guests connect?','Password|Welcome page|Open access']]
    ],
    camera: [
      [areas,cameras,['Wiring','Is there cable at the camera locations?','No|Some|All locations']],
      [['Offline','How many are offline?','One|Several|All'],['Connection','How are they connected?','Wi-Fi|Wired|Cellular|Mixed'],since],
      [['Issue','What’s going wrong?','Missing clips|Playback error|Poor quality',true],['Storage','Where is footage stored?','Recorder|Cloud|SD card'],since]
    ],
    shield: [
      [sites,people,['Focus','What should we review?','Network|Accounts|Devices|Backups',true]],
      [['Protection','What do you need?','Firewall|Sign-in security|Both'],people,sites],
      [['Activity','What did you notice?','Odd email|Login alert|Pop-up|Locked out',true],impact,since]
    ],
    support: [
      [['System','Which system do you use?','Windows|Mac|Other',true],impact,since],
      [['Problem','What’s happening?','Offline|Print quality|Jam|Can’t scan',true],['Link','How is it connected?','Wi-Fi|Wired|USB'],impact],
      [place,people,devices], [sites,people,['Support','How would you like help?','Remote|On site|Both']]
    ],
    accounts: [
      [['Mailbox','Which mailbox?','Personal|Shared|Both'],['Problem','What’s affected?','Sending|Receiving|Access',true],since],
      [['Action','What needs to change?','Add users|Remove users|Both'],people,['Access','What needs updating?','Mail|Files|Apps',true]],
      [['Problem','Where are you stuck?','Password|Verification|Permissions'],impact,since]
    ],
    cloud: [
      [['Location','Where are you connecting from?','Home|Office|Travel'],impact,since],
      [['Needs','What do you need?','Server|Remote access|Both'],people,sites],
      [['Issue','What needs attention?','Backups|Restore files|File sharing',true],['Storage','Where are the files?','Cloud|Server|Device'],since]
    ],
    guide: [
      [impact,['Link','Which connections are affected?','Wi-Fi|Wired|Both'],since],
      [place,wifiArea,people], [areas,cameras,setup], [devices,impact,since], common
    ]
  };
  const scope = q('#scope-step');
  const answers = new Map();
  function updateScope() {
    const count = answers.size;
    q('#scope-count').textContent = count ? count + ' of 3 answered' : 'All optional';
    q('#scope-next span').textContent = count ? 'Continue' : 'Skip for now';
    q('#scope-summary').textContent = [topic,...answers.values()].join(' · ');
  }
  function buildScope(index) {
    const groups = q('#scope-options');
    groups.replaceChildren();
    q('#scope-art use').setAttribute('href','#art-' + kind);
    q('#scope-topic').textContent = topic;
    const questions = paths[origin][index] || common;
    questions.forEach(([key,prompt,choices,multi],i) => {
      const group = document.createElement('fieldset');
      const legend = document.createElement('legend');
      legend.textContent = prompt;
      if (multi) {
        const hint = document.createElement('small');
        hint.textContent = 'Pick any';
        legend.append(hint);
      }
      const row = document.createElement('div');
      const selected = () => Array.from(row.querySelectorAll('[aria-pressed=true]'), el=>el.textContent);
      for (const value of choices.split('|')) {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = value;
        button.setAttribute('aria-pressed', String((answers.get(key)||'').split(', ').includes(value)));
        button.addEventListener('click', () => {
          const on = button.getAttribute('aria-pressed') === 'true';
          if (!multi) for (const el of row.children) el.setAttribute('aria-pressed','false');
          button.setAttribute('aria-pressed', String(!on));
          const entry = selected().join(', ');
          if (entry) answers.set(key,entry);
          else answers.delete(key);
          updateScope();
        });
        row.append(button);
      }
      group.append(legend,row);
      groups.append(group);
    });
    updateScope();
  }
  q('#scope-back').onclick = () => selectService(origin);
  q('#scope-next').onclick = () => show(2,'How can we reach you?');
  q('#edit-scope').onclick = () => show(1,'A few quick questions');

  function selectService(key) {
    if (busy) return;
    source = 'survey';
    origin = kind = key;
    q('#topic-summary').textContent = getCard(key).querySelector('.service-copy').textContent;
    options.replaceChildren();
    const choices = key === 'guide' ? guide.slice() : services[key].map(item => [item,key]);
    choices.push(['Something else', key]);
    choices.forEach(([label, category], index) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = label;
      btn.append(q('.change-service svg').cloneNode(true));
      btn.lastElementChild.classList.remove('back');
      btn.addEventListener('click', () => {
        if (draftCategory !== category || topic !== label) {
          form.elements.message.value = '';
          answers.clear();
          reference = newID();
        }
        draftCategory = kind = category;
        topic = label;
        buildScope(index);
        form.elements.message.placeholder = prompts[kind];
        form.elements.message.required = topic === 'Something else';
        form.elements.message.setCustomValidity('');
        q('#detail-hint').textContent = form.elements.message.required ? 'Required' : 'Optional';
        show(1,'A few quick questions');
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
      answers.clear();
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
      ['Reference', id], ['Service', data.service], ['Request',data.request], ...(isQuote ? [] : answers), ['Timing',data.timing],
      ['Name', data.name], ['Email', data.email], ['Phone', data.phone], ['City',data.city], ['Details',data.details]
    ].filter(([,value]) => value);
    const body = rows.map(([key,value]) => key + ': ' + value).join('\r\n');
    // Only the fixed fields below are sent. Never use visitor text for mail routing.
    const payload = new URLSearchParams({
      _subject: subject, _template:'table', _honey:'', name:data.name, email:data.email,
      Reference:id, Priority:priority, Service:data.service, Request:data.request
    });
    for (const [key,value] of rows) {
      if (!['Reference','Service','Request','Name','Email'].includes(key)) payload.append(key,value);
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
    show(3, source === 'quote' ? 'Review your request' : 'Review your ticket');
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
    else show(2,'How can we reach you?');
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
