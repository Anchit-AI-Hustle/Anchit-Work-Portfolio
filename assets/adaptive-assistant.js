(() => {
  'use strict';

  const STORAGE_KEY = 'times-personal-agents-v1';

  function esc(s) {
    return String(s || '').replace(/[&<>"']/g, (ch) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    }[ch]));
  }

  function loadAgents() {
    try {
      const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveAgent(agent) {
    const list = loadAgents();
    const next = [agent, ...list.filter((a) => a.agentName !== agent.agentName)].slice(0, 10);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      return { ok: true, count: next.length };
    } catch {
      return { ok: false, count: list.length };
    }
  }

  function speakText(text, btn) {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      if (btn) btn.textContent = 'Voice unavailable';
      return;
    }
    if (window.speechSynthesis.speaking) {
      window.speechSynthesis.cancel();
      if (btn) btn.textContent = 'Listen to brief';
      return;
    }
    const utter = new SpeechSynthesisUtterance(String(text || ''));
    utter.lang = 'en-IN';
    utter.rate = 1.0;
    utter.onend = () => { if (btn) btn.textContent = 'Listen to brief'; };
    utter.onerror = () => { if (btn) btn.textContent = 'Listen to brief'; };
    if (btn) btn.textContent = 'Stop listening';
    window.speechSynthesis.speak(utter);
  }

  function renderVisualComponent(comp) {
    if (!comp || typeof comp !== 'object') return '';
    if (comp.type === 'comparison_table' && Array.isArray(comp.rows) && comp.rows.length) {
      const cols = Array.isArray(comp.columns) ? comp.columns : [];
      return (
        '<div class="ta-card" style="margin:12px 0;padding:12px;border:1px solid #ddd;border-radius:8px;background:#fff;overflow-x:auto">' +
          '<div style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.05em;color:#666;margin-bottom:8px">' + esc(comp.title || 'Comparison') + '</div>' +
          '<table style="width:100%;border-collapse:collapse;font-size:13px">' +
            (cols.length ? '<thead><tr>' + cols.map((c) => '<th style="text-align:left;padding:6px 8px;border-bottom:1px solid #ddd">' + esc(c) + '</th>').join('') + '</tr></thead>' : '') +
            '<tbody>' +
              comp.rows.map((r) => '<tr>' + r.map((cell) => '<td style="padding:6px 8px;border-bottom:1px solid #eee;vertical-align:top">' + esc(cell) + '</td>').join('') + '</tr>').join('') +
            '</tbody>' +
          '</table>' +
        '</div>'
      );
    }

    if (comp.type === 'briefing_cards' && Array.isArray(comp.cards) && comp.cards.length) {
      return (
        '<div style="display:grid;gap:8px;margin:12px 0">' +
          comp.cards.map((c) =>
            '<article style="padding:10px 12px;border:1px solid #e2ddd7;border-radius:8px;background:#faf8f5">' +
              '<div style="font-size:10px;font-weight:700;color:#8d2025;text-transform:uppercase">' + esc(c.domain) + (c.publishedAt ? ' · ' + esc(c.publishedAt) : '') + '</div>' +
              '<div style="font-weight:700;font-size:14px;margin:3px 0">' + esc(c.title) + '</div>' +
              '<p style="font-size:12px;color:#444;margin:4px 0">' + esc(c.summary) + '</p>' +
              (c.url ? '<a href="' + esc(c.url) + '" target="_blank" rel="noopener noreferrer" style="font-size:12px;font-weight:650">Open source</a>' : '') +
            '</article>'
          ).join('') +
        '</div>'
      );
    }

    if (comp.type === 'checklist' && Array.isArray(comp.items) && comp.items.length) {
      return (
        '<div data-ta-checklist="1" style="margin:12px 0;padding:12px;border:1px solid #d9e4dc;border-radius:8px;background:#f7fbf8">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">' +
            '<strong style="font-size:13px">' + esc(comp.title || 'Action checklist') + '</strong>' +
            '<span data-ta-check-count="1" style="font-size:12px;font-weight:700;color:#216647">0/' + comp.items.length + '</span>' +
          '</div>' +
          comp.items.map((item) =>
            '<label style="display:flex;align-items:flex-start;gap:8px;padding:5px 0;font-size:13px;cursor:pointer">' +
              '<input type="checkbox" style="width:18px;height:18px;margin-top:2px">' +
              '<span>' + esc(item) + '</span>' +
            '</label>'
          ).join('') +
        '</div>'
      );
    }

    if (comp.type === 'agent_card' && comp.data) {
      const a = comp.data;
      return (
        '<form data-ta-agent-form="1" style="margin:12px 0;padding:14px;border:1px solid #d5c7be;border-left:4px solid #a3262b;border-radius:8px;background:#fffaf6">' +
          '<div style="font-size:10px;font-weight:800;letter-spacing:.07em;text-transform:uppercase;color:#a3262b">Personal Intelligence Agent Proposal</div>' +
          '<label style="display:block;font-size:12px;font-weight:650;margin-top:8px">Agent name<input name="agentName" type="text" value="' + esc(a.agentName) + '" required style="width:100%;padding:8px;border:1px solid #ccc;border-radius:6px;margin-top:3px"></label>' +
          '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px">' +
            '<label style="font-size:12px;font-weight:650">Frequency<select name="frequency" style="width:100%;padding:8px;border:1px solid #ccc;border-radius:6px;margin-top:3px"><option ' + (a.frequency === 'Daily' ? 'selected' : '') + '>Daily</option><option ' + (a.frequency === 'Weekly' ? 'selected' : '') + '>Weekly</option></select></label>' +
            '<label style="font-size:12px;font-weight:650">Delivery<input name="deliveryTime" type="text" value="' + esc(a.deliveryTime) + '" style="width:100%;padding:8px;border:1px solid #ccc;border-radius:6px;margin-top:3px"></label>' +
          '</div>' +
          '<p style="font-size:12px;color:#555;margin:8px 0">Topics: ' + esc((a.topics || []).join(', ')) + ' · Coverage: ' + esc(a.coverage) + '</p>' +
          '<div style="font-size:11px;color:#555;margin-bottom:8px">7-layer briefing: ' + esc((a.briefingLayers || []).join(' > ')) + '</div>' +
          '<button type="submit" style="min-height:40px;padding:8px 14px;border-radius:6px;background:#a3262b;color:#fff;border:0;font-weight:700;cursor:pointer">Confirm &amp; save agent on this device</button>' +
          '<div data-ta-agent-status="1" style="font-size:12px;margin-top:6px;color:#216647"></div>' +
        '</form>'
      );
    }
    return '';
  }

  function renderResponse(container, data, options = {}) {
    if (!container) return;
    const env = data && data.envelope ? data.envelope : null;
    const rawCitations = Array.isArray(data && data.citations) ? data.citations : [];
    const citations = typeof options.allowedUrl === 'function'
      ? rawCitations.filter((c) => options.allowedUrl(c.url))
      : rawCitations;

    container.replaceChildren();

    if (!citations.length && options.requireCitations) {
      const msg = document.createElement('p');
      msg.textContent = 'No matching source evidence found. Try a more specific question.';
      container.append(msg);
      return;
    }

    if (env) {
      const meta = document.createElement('div');
      meta.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:10px 0 8px;font-size:11px;';
      const badge = document.createElement('span');
      badge.style.cssText = 'background:#f3ece6;color:#4a3933;padding:3px 8px;border-radius:99px;font-weight:700;';
      badge.textContent = env.answerType + ' · ' + env.freshnessStatus;
      meta.append(badge);

      if (typeof options.onFollowUp === 'function') {
        ['quick', 'standard', 'detailed', 'deep'].forEach((d) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.textContent = d.charAt(0).toUpperCase() + d.slice(1);
          btn.style.cssText = 'min-height:28px;padding:3px 9px;font-size:11px;border-radius:99px;border:1px solid #d5cbc4;background:' + (env.depth === d ? '#a3262b;color:#fff;border-color:#a3262b' : '#fff;color:#333') + ';cursor:pointer;';
          btn.addEventListener('click', () => options.onFollowUp(options.lastQuery || '', d));
          meta.append(btn);
        });
      }
      container.append(meta);
    }

    const answerEl = document.createElement('p');
    answerEl.textContent = String((env && env.directAnswer) || (data && data.answer) || '');
    answerEl.style.cssText = 'white-space:pre-wrap;margin:8px 0;line-height:1.55;';
    container.append(answerEl);

    if (env && env.spokenAnswer) {
      const actionRow = document.createElement('div');
      actionRow.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px;margin:8px 0;';
      const listenBtn = document.createElement('button');
      listenBtn.type = 'button';
      listenBtn.textContent = 'Listen to brief';
      listenBtn.style.cssText = 'min-height:36px;padding:6px 12px;font-size:12px;border-radius:6px;border:1px solid #c9bfb8;background:#fff;color:#222;cursor:pointer;font-weight:650;';
      listenBtn.addEventListener('click', () => speakText(env.spokenAnswer, listenBtn));
      actionRow.append(listenBtn);

      if (typeof options.onFollowUp === 'function' && env.intent !== 'agent_creation') {
        const trackBtn = document.createElement('button');
        trackBtn.type = 'button';
        trackBtn.textContent = 'Create personal agent';
        trackBtn.style.cssText = 'min-height:36px;padding:6px 12px;font-size:12px;border-radius:6px;border:1px solid #c9bfb8;background:#fff;color:#8d2025;cursor:pointer;font-weight:650;';
        trackBtn.addEventListener('click', () => options.onFollowUp('Create a daily intelligence agent for: ' + (options.lastQuery || 'this topic')));
        actionRow.append(trackBtn);
      }
      container.append(actionRow);
    }

    if (env && Array.isArray(env.visualComponents) && env.visualComponents.length) {
      const visWrap = document.createElement('div');
      visWrap.innerHTML = env.visualComponents.map(renderVisualComponent).join('');
      visWrap.querySelectorAll('[data-ta-checklist] input[type="checkbox"]').forEach((cb) => {
        cb.addEventListener('change', () => {
          const box = cb.closest('[data-ta-checklist]');
          const total = box.querySelectorAll('input[type="checkbox"]').length;
          const done = box.querySelectorAll('input[type="checkbox"]:checked').length;
          box.querySelector('[data-ta-check-count]').textContent = done + '/' + total;
        });
      });
      visWrap.querySelectorAll('[data-ta-agent-form]').forEach((form) => {
        form.addEventListener('submit', (e) => {
          e.preventDefault();
          const fd = new FormData(form);
          const res = saveAgent({
            agentName: String(fd.get('agentName') || 'My Intelligence Agent'),
            frequency: String(fd.get('frequency') || 'Daily'),
            deliveryTime: String(fd.get('deliveryTime') || '08:00 IST'),
            savedAt: new Date().toISOString(),
          });
          form.querySelector('[data-ta-agent-status]').textContent = res.ok
            ? 'Agent saved locally (' + res.count + ' active on this device).'
            : 'Device storage unavailable.';
        });
      });
      container.append(visWrap);
    }

    if (env && Array.isArray(env.followUpSuggestions) && env.followUpSuggestions.length && typeof options.onFollowUp === 'function') {
      const followWrap = document.createElement('div');
      followWrap.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;margin:10px 0;';
      env.followUpSuggestions.forEach((q) => {
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.textContent = q;
        chip.style.cssText = 'min-height:34px;padding:5px 10px;font-size:12px;border-radius:99px;border:1px solid #d5c7be;background:#faf7f4;color:#2c2421;cursor:pointer;';
        chip.addEventListener('click', () => options.onFollowUp(q));
        followWrap.append(chip);
      });
      container.append(followWrap);
    }

    const status = document.createElement('small');
    status.style.display = 'block';
    status.style.color = '#555';
    status.textContent = (data.engine === 'rag-extractive'
      ? 'Retrieved-source answer (no language model used)'
      : 'Generated answer · verify against the sources') + (env && env.uncertainty ? ' · ' + env.uncertainty : '');
    container.append(status);

    if (citations.length) {
      const list = document.createElement('ol');
      list.style.marginTop = '8px';
      for (const c of citations) {
        const li = document.createElement('li');
        const a = document.createElement('a');
        a.href = c.url;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        a.textContent = c.title || c.url;
        li.append(a);
        const note = document.createElement('small');
        note.textContent = ' · ' + (c.sourceType === 'editorial-snapshot' ? 'Reference summary' : c.sourceType === 'live-article' ? 'RSS reporting' : 'Platform reference') + (c.publishedAt ? ' · ' + c.publishedAt : '');
        li.append(note);
        list.append(li);
      }
      container.append(list);
    }
  }

  window.TimesAdaptiveAssistant = {
    renderResponse,
    loadAgents,
  };
})();
