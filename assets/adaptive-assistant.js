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

  async function saveAgent(agent, brand) {
    if (!['et', 'toi'].includes(brand)) return { ok: false, status: 400, data: { message: 'Personal news agents are available in Ask ET and Ask TOI.' } };
    const payload = {
      brand,
      name: agent.agentName,
      objective: agent.objective,
      topics: Array.isArray(agent.topics) ? agent.topics : [],
      frequency: agent.frequency === 'Weekly' ? 'Weekly' : 'Daily',
      deliveryTime: String(agent.deliveryTime || '08:00').slice(0, 5),
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Kolkata',
      coverage: agent.coverage || 'India and Global',
      language: String(agent.language || 'English').split(' ')[0],
      depth: agent.depth || 'Important developments + analysis',
      significantUpdateCriteria: agent.significantUpdateCriteria || 'Material developments and verified changes',
    };
    try {
      const response = await fetch('/api/personal-agents', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      let data = {};
      try { data = await response.json(); } catch {}
      return { ok: response.ok, status: response.status, data };
    } catch (error) {
      return { ok: false, status: 0, data: { message: 'The agent service could not be reached. Please try again.' } };
    }
  }

  function detectContext() {
    const path = (typeof location !== 'undefined' ? location.pathname : '').toLowerCase();
    if (path.includes('et-telecalling')) {
      return {
        domain: 'all',
        mode: 'agent',
        strictDomain: false,
        title: 'AI TeleSuite Copilot',
        badge: 'TS',
        subtitle: 'Chat · Voice · Call Copilot',
        placeholder: 'Ask about ET Prime, TOI+, Health+, or objection handling...',
        chips: [
          'Compare ET Prime and TOI+ plans',
          'Customer says ET Prime is too expensive',
          'Check complimentary bundles for 1-yr ET Prime',
        ],
        allowedUrl: () => true,
      };
    }
    if (path.includes('toi-life')) {
      return {
        domain: 'toi',
        mode: 'customer',
        strictDomain: true,
        title: 'Ask TOI',
        badge: 'TOI',
        subtitle: 'Chat · Voice · Call Assistant',
        placeholder: 'Ask about India news, cities, Health+, Marathon, or plans...',
        chips: [
          'What is happening today in India?',
          'Which Times Health+ or Marathon plan suits a beginner?',
          'Create a daily news intelligence agent',
        ],
        allowedUrl: (url) => {
          try {
            const u = new URL(url);
            return u.protocol === 'https:' && !u.username && !u.password && !u.port &&
              (u.hostname === 'timesofindia.indiatimes.com' || (u.hostname === 'buy.indiatimes.com' && /^\/TOI(?:\/|$)/i.test(u.pathname)));
          } catch {
            return false;
          }
        },
      };
    }
    if (path.includes('et-life')) {
      return {
        domain: 'et',
        mode: 'customer',
        strictDomain: true,
        title: 'Ask ET',
        badge: 'ET',
        subtitle: 'Chat · Voice · Call Assistant',
        placeholder: 'Ask about markets, business, companies, or ET Prime plans...',
        chips: [
          'Compare ET Prime 6+6M vs 1+1Y plans',
          'Why did Indian markets move today?',
          'Create a daily AI & markets intelligence agent',
        ],
        allowedUrl: (url) => {
          try {
            const u = new URL(url);
            return u.protocol === 'https:' && !u.username && !u.password && !u.port &&
              (u.hostname === 'economictimes.indiatimes.com' || u.hostname === 'm.economictimes.com' ||
               (u.hostname === 'buy.indiatimes.com' && /^\/ET(?:\/|$)/i.test(u.pathname)));
          } catch {
            return false;
          }
        },
      };
    }
    return {
      domain: 'all',
      mode: 'customer',
      strictDomain: false,
      title: 'Times AI Assistant',
      badge: 'AI',
      subtitle: 'Chat · Voice · Call',
      placeholder: 'Ask anything across ET, TOI, Health+, or Marathon...',
      chips: [
        'Compare ET Prime and TOI+ plans',
        'What is happening today in India?',
        'Create a daily intelligence agent',
      ],
      allowedUrl: () => true,
    };
  }

  function injectStyles() {
    if (typeof document === 'undefined' || document.getElementById('ta-assistant-styles')) return;
    const style = document.createElement('style');
    style.id = 'ta-assistant-styles';
    style.textContent = `
      .ta-fab {
        position: fixed;
        right: 22px;
        bottom: 22px;
        z-index: 9998;
        display: flex;
        align-items: center;
        gap: 8px;
        width: min(372px, calc(100vw - 28px));
        border: 1px solid rgba(255, 190, 73, .45);
        border-radius: 18px;
        background: linear-gradient(135deg, rgba(17, 12, 8, .96), rgba(56, 24, 7, .94));
        color: #fff7e8;
        padding: 9px 10px;
        box-shadow: 0 18px 54px rgba(0, 0, 0, .48), 0 0 36px rgba(255, 120, 24, .24);
        font-family: system-ui, -apple-system, sans-serif;
        transition: transform .25s cubic-bezier(.16,1,.3,1), opacity .2s ease;
      }
      .ta-fab.hidden {
        opacity: 0;
        pointer-events: none;
        transform: translateY(14px) scale(.96);
      }
      .ta-fab-main {
        flex: 1;
        min-width: 0;
        display: flex;
        align-items: center;
        gap: 10px;
        text-align: left;
        background: transparent;
        border: 0;
        color: inherit;
        padding: 4px 6px;
        min-height: 40px;
        cursor: pointer;
      }
      .ta-orb {
        width: 34px;
        height: 34px;
        border-radius: 50%;
        flex: 0 0 34px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        font-weight: 800;
        font-size: 11px;
        letter-spacing: .04em;
        color: #fff;
        background: linear-gradient(135deg, #FF4D1F, #FF8A3D);
        box-shadow: 0 4px 16px rgba(255, 77, 31, .42);
      }
      .ta-fab-copy { min-width: 0; display: grid; gap: 2px; }
      .ta-fab-title { font-weight: 800; font-size: 14px; line-height: 1.2; color: #fff7e8; }
      .ta-fab-sub { color: rgba(255, 247, 232, .68); font-size: 11px; line-height: 1.2; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
      .ta-fab-icon {
        width: 38px;
        height: 38px;
        min-height: 38px;
        flex: 0 0 38px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        border-radius: 12px;
        background: rgba(255, 255, 255, .09);
        border: 1px solid rgba(255, 255, 255, .14);
        color: #fff7e8;
        padding: 0;
        cursor: pointer;
        transition: border-color .2s, background .2s, color .2s;
      }
      .ta-fab-icon:hover { border-color: rgba(255, 190, 73, .6); color: #FFB736; background: rgba(255, 120, 24, .18); }
      .ta-fab-icon.active-call { background: rgba(37, 211, 102, .22); border-color: rgba(37, 211, 102, .6); color: #4ade80; }

      .ta-panel {
        position: fixed;
        right: 22px;
        bottom: 22px;
        z-index: 10000;
        width: min(460px, calc(100vw - 24px));
        height: min(680px, calc(100vh - 72px));
        max-height: calc(100vh - 44px);
        display: none;
        flex-direction: column;
        border-radius: 20px;
        background: linear-gradient(165deg, rgba(16, 13, 10, .97), rgba(26, 20, 15, .96));
        backdrop-filter: blur(22px);
        -webkit-backdrop-filter: blur(22px);
        border: 1px solid rgba(255, 190, 73, .42);
        box-shadow: 0 24px 64px rgba(0, 0, 0, .62), 0 0 36px rgba(255, 105, 64, .18);
        color: #fbf5ec;
        font-family: system-ui, -apple-system, sans-serif;
        overflow: hidden;
      }
      .ta-panel.open { display: flex; animation: taSlideUp .28s cubic-bezier(.16,1,.3,1); }
      @keyframes taSlideUp { from { opacity: 0; transform: translateY(16px) scale(.98); } to { opacity: 1; transform: none; } }

      @media (max-width: 640px) {
        .ta-panel {
          right: 8px;
          left: 8px;
          bottom: 8px;
          width: auto;
          height: calc(100vh - 28px);
          max-height: calc(100vh - 20px);
          border-radius: 18px;
        }
      }

      .ta-head {
        display: flex;
        align-items: center;
        gap: 11px;
        padding: 14px 16px 12px;
        border-bottom: 1px solid rgba(255, 255, 255, .09);
        background: radial-gradient(80% 120% at 15% 0%, rgba(255, 77, 31, .16), transparent 70%);
      }
      .ta-head-info { flex: 1; min-width: 0; }
      .ta-head-title { font-weight: 700; font-size: 15px; color: #fbf5ec; }
      .ta-head-sub {
        display: flex;
        align-items: center;
        gap: 6px;
        font-size: 11px;
        letter-spacing: .04em;
        text-transform: uppercase;
        color: #c9a96e;
        margin-top: 2px;
      }
      .ta-head-sub::before {
        content: '';
        width: 6px;
        height: 6px;
        border-radius: 50%;
        background: #22c55e;
        box-shadow: 0 0 8px rgba(34, 197, 94, .7);
      }
      .ta-min-btn {
        width: 32px;
        height: 32px;
        min-height: 32px;
        border-radius: 50%;
        border: 1px solid rgba(255, 255, 255, .16);
        background: rgba(255, 255, 255, .06);
        color: #d6cfc6;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        padding: 0;
        cursor: pointer;
      }
      .ta-min-btn:hover { border-color: #FF6940; color: #fff; }

      .ta-modes {
        display: flex;
        gap: 6px;
        padding: 10px 14px 6px;
      }
      .ta-mode-btn {
        flex: 1;
        min-height: 36px;
        padding: 6px 8px;
        border-radius: 10px;
        border: 1px solid rgba(255, 255, 255, .12);
        background: rgba(255, 255, 255, .04);
        color: #b7afa6;
        font-size: 11px;
        font-weight: 700;
        letter-spacing: .05em;
        text-transform: uppercase;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
        cursor: pointer;
        transition: all .18s ease;
      }
      .ta-mode-btn:hover { color: #fff; border-color: rgba(255, 255, 255, .28); }
      .ta-mode-btn.active {
        background: rgba(255, 105, 64, .18);
        border-color: rgba(255, 105, 64, .55);
        color: #ff8c69;
      }

      .ta-voice-stage {
        display: none;
        padding: 14px 16px;
        margin: 6px 14px 4px;
        border-radius: 14px;
        background: rgba(255, 255, 255, .04);
        border: 1px solid rgba(255, 190, 73, .24);
        text-align: center;
      }
      .ta-voice-stage.active { display: block; }
      .ta-voice-btn {
        position: relative;
        width: 58px;
        height: 58px;
        min-height: 58px;
        border-radius: 50%;
        border: 0;
        background: linear-gradient(135deg, #FF4D1F, #FF8A3D);
        color: #fff;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        box-shadow: 0 8px 24px rgba(255, 77, 31, .38);
      }
      .ta-voice-btn.listening::before,
      .ta-voice-btn.listening::after {
        content: '';
        position: absolute;
        inset: 0;
        border-radius: 50%;
        border: 2px solid rgba(255, 105, 64, .65);
        animation: taPulse 1.5s ease-out infinite;
      }
      .ta-voice-btn.listening::after { animation-delay: .65s; }
      @keyframes taPulse { 0% { transform: scale(1); opacity: .8; } 100% { transform: scale(1.9); opacity: 0; } }
      .ta-voice-status { font-size: 12px; color: #e2dad0; margin-top: 8px; }
      .ta-voice-controls { display: flex; justify-content: center; gap: 8px; margin-top: 8px; }
      .ta-voice-ctl {
        min-height: 30px;
        padding: 4px 11px;
        border-radius: 99px;
        border: 1px solid rgba(255, 255, 255, .18);
        background: rgba(255, 255, 255, .07);
        color: #fbf5ec;
        font-size: 11px;
        font-weight: 600;
        cursor: pointer;
      }
      .ta-voice-ctl.danger { border-color: rgba(239, 68, 68, .55); color: #fca5a5; }

      .ta-thread {
        flex: 1 1 auto;
        min-height: 0;
        overflow-y: auto;
        padding: 12px 14px;
        display: flex;
        flex-direction: column;
        gap: 12px;
      }
      .ta-msg { display: flex; flex-direction: column; gap: 4px; max-width: 100%; }
      .ta-msg.user { align-items: flex-end; }
      .ta-msg.user .ta-bubble {
        background: linear-gradient(135deg, #FF4D1F, #FF6940);
        color: #fff;
        padding: 10px 14px;
        border-radius: 14px 14px 4px 14px;
        font-size: 13.5px;
        max-width: 85%;
      }
      .ta-msg.bot .ta-bubble {
        background: rgba(255, 255, 255, .06);
        border: 1px solid rgba(255, 255, 255, .1);
        color: #fbf5ec;
        padding: 12px 14px;
        border-radius: 14px 14px 14px 4px;
        font-size: 13.5px;
        max-width: 96%;
      }
      .ta-panel .ta-bubble a { color: #ffb736; }
      .ta-panel .ta-bubble small { color: #b9b0a6 !important; }
      .ta-panel .ta-card { background: rgba(20, 17, 14, .95) !important; border-color: rgba(255, 255, 255, .14) !important; color: #fbf5ec !important; }
      .ta-panel .ta-card th, .ta-panel .ta-card td { border-color: rgba(255, 255, 255, .1) !important; color: #eee7dd !important; }

      .ta-chips {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        padding: 6px 14px 4px;
      }
      .ta-chip {
        min-height: 30px;
        padding: 5px 10px;
        border-radius: 99px;
        border: 1px solid rgba(255, 190, 73, .28);
        background: rgba(255, 255, 255, .05);
        color: #efe7dc;
        font-size: 11.5px;
        font-weight: 500;
        cursor: pointer;
      }
      .ta-chip:hover { border-color: #FF6940; color: #fff; background: rgba(255, 105, 64, .16); }

      .ta-input-row {
        display: flex;
        align-items: center;
        gap: 8px;
        margin: 8px 14px 12px;
        padding: 6px 8px 6px 12px;
        border-radius: 14px;
        background: rgba(255, 255, 255, .06);
        border: 1px solid rgba(255, 255, 255, .14);
      }
      .ta-input-row:focus-within { border-color: rgba(255, 105, 64, .65); }
      .ta-input-row input {
        flex: 1;
        min-width: 0;
        background: transparent;
        border: 0;
        outline: none;
        color: #fff;
        font-size: 13.5px;
        min-height: 34px;
      }
      .ta-input-row input::placeholder { color: #9c938a; }
      .ta-send-btn {
        width: 36px;
        height: 36px;
        min-height: 36px;
        border-radius: 50%;
        border: 0;
        background: linear-gradient(135deg, #FF4D1F, #FF6940);
        color: #fff;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        padding: 0;
        cursor: pointer;
        flex-shrink: 0;
      }
      .ta-inline-shell {
        border: 1px solid rgba(255, 190, 73, .34);
        border-radius: 16px;
        background: linear-gradient(160deg, #17130f, #221811);
        color: #fbf5ec;
        padding: 16px;
        margin: 14px 0;
        box-shadow: 0 14px 36px rgba(0, 0, 0, .18);
      }
      .ta-inline-shell .ta-modes { padding: 8px 0 6px; }
      .ta-inline-shell .ta-chips { padding: 6px 0 4px; }
      .ta-inline-shell [data-editorial-result] {
        margin-top: 10px;
        color: #f5efe6;
      }
      .ta-inline-shell [data-editorial-result] small { color: #bfb6ac !important; }
      .ta-inline-shell [data-editorial-result] a { color: #ffb736; }
    `;
    document.head.appendChild(style);
  }

  function speakText(text, btn, onDone) {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      if (btn) btn.textContent = 'Voice unavailable';
      if (onDone) onDone();
      return;
    }
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(String(text || ''));
    utter.lang = 'en-IN';
    utter.rate = 1.0;
    utter.onend = () => {
      if (btn) btn.textContent = 'Listen to brief';
      if (onDone) onDone();
    };
    utter.onerror = () => {
      if (btn) btn.textContent = 'Listen to brief';
      if (onDone) onDone();
    };
    if (btn) btn.textContent = 'Stop listening';
    window.speechSynthesis.speak(utter);
  }

  function renderVisualComponent(comp) {
    if (!comp || typeof comp !== 'object') return '';
    if (comp.type === 'comparison_table' && Array.isArray(comp.rows) && comp.rows.length) {
      const cols = Array.isArray(comp.columns) ? comp.columns : [];
      return (
        '<div class="ta-card" style="margin:12px 0;padding:12px;border:1px solid #ddd;border-radius:8px;background:#fff;color:#1b1715;overflow-x:auto">' +
          '<div style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.05em;color:#8d2025;margin-bottom:8px">' + esc(comp.title || 'Comparison') + '</div>' +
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
            '<article style="padding:10px 12px;border:1px solid #e2ddd7;border-radius:8px;background:#faf8f5;color:#1b1715">' +
              '<div style="font-size:10px;font-weight:700;color:#8d2025;text-transform:uppercase">' + esc(c.domain) + (c.publishedAt ? ' · ' + esc(c.publishedAt) : '') + '</div>' +
              '<div style="font-weight:700;font-size:14px;margin:3px 0">' + esc(c.title) + '</div>' +
              '<p style="font-size:12px;color:#444;margin:4px 0">' + esc(c.summary) + '</p>' +
              (c.url ? '<a href="' + esc(c.url) + '" target="_blank" rel="noopener noreferrer" style="font-size:12px;font-weight:650;color:#9e2425">Open source</a>' : '') +
            '</article>'
          ).join('') +
        '</div>'
      );
    }

    if (comp.type === 'checklist' && Array.isArray(comp.items) && comp.items.length) {
      return (
        '<div data-ta-checklist="1" style="margin:12px 0;padding:12px;border:1px solid #d9e4dc;border-radius:8px;background:#f7fbf8;color:#1b1715">' +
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
        '<form data-ta-agent-form="1" style="margin:12px 0;padding:14px;border:1px solid #d5c7be;border-left:4px solid #a3262b;border-radius:8px;background:#fffaf6;color:#1b1715">' +
          '<div style="font-size:10px;font-weight:800;letter-spacing:.07em;text-transform:uppercase;color:#a3262b">Personal Intelligence Agent Proposal</div>' +
          '<label style="display:block;font-size:12px;font-weight:650;margin-top:8px">Agent name<input name="agentName" type="text" value="' + esc(a.agentName) + '" required style="width:100%;padding:8px;border:1px solid #ccc;border-radius:6px;margin-top:3px;color:#111;background:#fff"></label>' +
          '<label style="display:block;font-size:12px;font-weight:650;margin-top:8px">Topics<input name="topics" type="text" value="' + esc((a.topics || []).join(', ')) + '" required style="width:100%;padding:8px;border:1px solid #ccc;border-radius:6px;margin-top:3px;color:#111;background:#fff"></label>' +
          '<label style="display:block;font-size:12px;font-weight:650;margin-top:8px">What should this agent help you understand?<textarea name="objective" required style="width:100%;min-height:58px;padding:8px;border:1px solid #ccc;border-radius:6px;margin-top:3px;color:#111;background:#fff">' + esc(a.objective || '') + '</textarea></label>' +
          '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px">' +
            '<label style="font-size:12px;font-weight:650">Frequency<select name="frequency" style="width:100%;padding:8px;border:1px solid #ccc;border-radius:6px;margin-top:3px;color:#111;background:#fff"><option ' + (a.frequency === 'Daily' ? 'selected' : '') + '>Daily</option><option ' + (a.frequency === 'Weekly' ? 'selected' : '') + '>Weekly</option></select></label>' +
            '<label style="font-size:12px;font-weight:650">Delivery time<input name="deliveryTime" type="time" value="' + esc(String(a.deliveryTime || '08:00').slice(0,5)) + '" style="width:100%;padding:8px;border:1px solid #ccc;border-radius:6px;margin-top:3px;color:#111;background:#fff"></label>' +
          '</div>' +
          '<p style="font-size:12px;color:#555;margin:8px 0">Coverage: ' + esc(a.coverage) + ' · Language: ' + esc(a.language) + '</p>' +
          '<div style="font-size:11px;color:#555;margin-bottom:8px">Briefing includes a summary, new developments, context, important changes and what to watch next.</div>' +
          '<button type="submit" style="min-height:40px;padding:8px 14px;border-radius:6px;background:#a3262b;color:#fff;border:0;font-weight:700;cursor:pointer">Confirm &amp; save personal agent</button>' +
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
      meta.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:8px 0;font-size:11px;';
      const badge = document.createElement('span');
      badge.style.cssText = 'background:rgba(255,190,73,.16);color:#ffb736;border:1px solid rgba(255,190,73,.35);padding:3px 9px;border-radius:99px;font-weight:700;';
      badge.textContent = env.answerType + ' · ' + env.freshnessStatus;
      meta.append(badge);

      if (typeof options.onFollowUp === 'function') {
        ['quick', 'standard', 'detailed', 'deep'].forEach((d) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.textContent = d.charAt(0).toUpperCase() + d.slice(1);
          btn.style.cssText = 'min-height:28px;padding:3px 9px;font-size:11px;border-radius:99px;border:1px solid rgba(255,255,255,.22);background:' + (env.depth === d ? '#FF4D1F;color:#fff;border-color:#FF4D1F' : 'rgba(255,255,255,.08);color:#eee') + ';cursor:pointer;';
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

    if (env && Array.isArray(env.keyFacts) && env.keyFacts.length) {
      const keyTitle = document.createElement('div');
      keyTitle.style.cssText = 'font-size:11px;font-weight:750;text-transform:uppercase;letter-spacing:.06em;color:#ffd27d;margin:10px 0 5px;';
      keyTitle.textContent = 'Key details';
      const keyList = document.createElement('ul');
      keyList.style.cssText = 'margin:0 0 10px 18px;padding:0;line-height:1.5;';
      env.keyFacts.slice(0, 5).forEach((fact) => {
        const item = document.createElement('li');
        item.textContent = String(fact);
        keyList.append(item);
      });
      container.append(keyTitle, keyList);
    }
    if (env && env.detailedExplanation && env.detailedExplanation !== env.directAnswer) {
      const details = document.createElement('details');
      details.style.cssText = 'margin:10px 0;padding:10px;border:1px solid rgba(255,255,255,.16);border-radius:9px;';
      const summary = document.createElement('summary');
      summary.textContent = 'More detail';
      summary.style.cursor = 'pointer';
      const body = document.createElement('p');
      body.textContent = String(env.detailedExplanation);
      body.style.cssText = 'white-space:pre-wrap;line-height:1.5;margin:8px 0 0;';
      details.append(summary, body);
      container.append(details);
    }
    if (env && env.background) {
      const background = document.createElement('p');
      background.textContent = 'Background: ' + String(env.background);
      background.style.cssText = 'font-size:13px;line-height:1.5;margin:8px 0;';
      container.append(background);
    }

    if (env && env.spokenAnswer) {
      const actionRow = document.createElement('div');
      actionRow.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px;margin:8px 0;';
      const listenBtn = document.createElement('button');
      listenBtn.type = 'button';
      listenBtn.textContent = 'Listen to brief';
      listenBtn.style.cssText = 'min-height:34px;padding:6px 12px;font-size:12px;border-radius:99px;border:1px solid rgba(255,190,73,.4);background:rgba(255,190,73,.14);color:#ffd27d;cursor:pointer;font-weight:650;';
      listenBtn.addEventListener('click', () => {
        if (window.speechSynthesis && window.speechSynthesis.speaking) {
          window.speechSynthesis.cancel();
          listenBtn.textContent = 'Listen to brief';
          return;
        }
        speakText(env.spokenAnswer, listenBtn);
      });
      actionRow.append(listenBtn);

      if (typeof options.onFollowUp === 'function' && env.intent !== 'agent_creation' && ['et', 'toi'].includes(options.domain)) {
        const trackBtn = document.createElement('button');
        trackBtn.type = 'button';
        trackBtn.textContent = 'Create personal agent';
        trackBtn.style.cssText = 'min-height:34px;padding:6px 12px;font-size:12px;border-radius:99px;border:1px solid rgba(255,105,64,.45);background:rgba(255,105,64,.14);color:#ff9b7d;cursor:pointer;font-weight:650;';
        trackBtn.addEventListener('click', () => options.onFollowUp('Create a daily intelligence agent for: ' + (options.lastQuery || 'this topic')));
        actionRow.append(trackBtn);
      }
      if (['et', 'toi'].includes(options.domain)) {
        const agentsBtn = document.createElement('button');
        agentsBtn.type = 'button';
        agentsBtn.textContent = 'My saved agents';
        agentsBtn.style.cssText = 'min-height:34px;padding:6px 12px;font-size:12px;border-radius:99px;border:1px solid rgba(255,255,255,.28);background:rgba(255,255,255,.08);color:inherit;cursor:pointer;font-weight:650;';
        agentsBtn.addEventListener('click', async () => {
          agentsBtn.disabled = true;
          const old = container.querySelector('[data-ta-saved-agents]');
          if (old) old.remove();
          const panel = document.createElement('div');
          panel.dataset.taSavedAgents = '1';
          panel.style.cssText = 'margin:10px 0;padding:12px;border:1px solid rgba(255,255,255,.2);border-radius:10px;';
          panel.textContent = 'Loading your agents…';
          container.append(panel);
          try {
            const response = await fetch('/api/personal-agents?brand=' + encodeURIComponent(options.domain), { credentials: 'same-origin' });
            const data = await response.json();
            panel.replaceChildren();
            const heading = document.createElement('strong');
            heading.textContent = 'My News Agents';
            panel.append(heading);
            if (!response.ok || !Array.isArray(data.agents) || !data.agents.length) {
              const empty = document.createElement('p');
              empty.textContent = response.ok ? 'No saved agents yet. Ask me to create one for a topic you follow.' : (data.message || 'Agents are temporarily unavailable.');
              panel.append(empty);
            } else {
              data.agents.forEach((agent) => {
                const card = document.createElement('div');
                card.style.cssText = 'padding:10px 0;border-top:1px solid rgba(255,255,255,.16);';
                const name = document.createElement('strong'); name.textContent = agent.name || 'Personal agent'; card.append(name);
                const meta = document.createElement('p'); meta.textContent = (agent.status === 'active' ? 'Active' : 'Paused') + ' · ' + agent.frequency + ' · ' + (agent.topics || []).join(', '); card.append(meta);
                if (agent.latestBriefing && agent.latestBriefing.content) {
                  const summary = document.createElement('p'); summary.textContent = agent.latestBriefing.content.summary || ''; card.append(summary);
                }
                const action = document.createElement('button'); action.type = 'button'; action.textContent = agent.status === 'active' ? 'Pause' : 'Resume';
                action.addEventListener('click', async () => {
                  action.disabled = true;
                  await fetch('/api/personal-agents/' + encodeURIComponent(agent.id), { method: 'PATCH', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status: agent.status === 'active' ? 'paused' : 'active' }) });
                  agentsBtn.disabled = false; agentsBtn.click();
                });
                const remove = document.createElement('button'); remove.type = 'button'; remove.textContent = 'Delete'; remove.style.marginLeft = '6px';
                remove.addEventListener('click', async () => {
                  if (!window.confirm('Delete this agent and its briefing history?')) return;
                  remove.disabled = true;
                  await fetch('/api/personal-agents/' + encodeURIComponent(agent.id), { method: 'DELETE', credentials: 'same-origin' });
                  agentsBtn.disabled = false; agentsBtn.click();
                });
                card.append(action, remove); panel.append(card);
              });
            }
            if (data.notice) { const note = document.createElement('small'); note.textContent = data.notice; panel.append(note); }
          } catch {
            panel.textContent = 'Your saved agents could not be loaded. Please try again.';
          } finally { agentsBtn.disabled = false; }
        });
        actionRow.append(agentsBtn);
      }
      container.append(actionRow);
    }

    const allowedVisuals = env && Array.isArray(env.visualComponents)
      ? env.visualComponents.filter((comp) => comp.type !== 'agent_card' || ['et', 'toi'].includes(options.domain))
      : [];
    if (env && env.personalAgentProposal && ['et', 'toi'].includes(options.domain) && !allowedVisuals.some((comp) => comp.type === 'agent_card')) {
      allowedVisuals.push({ type: 'agent_card', title: 'Proposed Personal Intelligence Agent', data: env.personalAgentProposal });
    }
    if (allowedVisuals.length) {
      const visWrap = document.createElement('div');
      visWrap.innerHTML = allowedVisuals.map(renderVisualComponent).join('');
      visWrap.querySelectorAll('[data-ta-checklist] input[type="checkbox"]').forEach((cb) => {
        cb.addEventListener('change', () => {
          const box = cb.closest('[data-ta-checklist]');
          const total = box.querySelectorAll('input[type="checkbox"]').length;
          const done = box.querySelectorAll('input[type="checkbox"]:checked').length;
          box.querySelector('[data-ta-check-count]').textContent = done + '/' + total;
        });
      });
      visWrap.querySelectorAll('[data-ta-agent-form]').forEach((form) => {
        form.addEventListener('submit', async (e) => {
          e.preventDefault();
          const fd = new FormData(form);
          const status = form.querySelector('[data-ta-agent-status]');
          const submit = form.querySelector('button[type="submit"]');
          submit.disabled = true;
          submit.textContent = 'Saving…';
          const res = await saveAgent({
            agentName: String(fd.get('agentName') || 'My Intelligence Agent'),
            objective: String(fd.get('objective') || ''),
            topics: String(fd.get('topics') || '').split(',').map((x) => x.trim()).filter(Boolean),
            frequency: String(fd.get('frequency') || 'Daily'),
            deliveryTime: String(fd.get('deliveryTime') || '08:00'),
            coverage: String((env && env.personalAgentProposal && env.personalAgentProposal.coverage) || 'India and Global'),
            language: String((env && env.personalAgentProposal && env.personalAgentProposal.language) || 'English'),
            depth: String((env && env.personalAgentProposal && env.personalAgentProposal.depth) || 'Important developments + analysis'),
          }, options.domain);
          submit.disabled = false;
          submit.textContent = 'Confirm & save personal agent';
          status.textContent = res.ok
            ? 'Saved to your personal agent inbox. The next briefing is scheduled for ' + new Date(res.data.agent.nextRunAt).toLocaleString() + '.'
            : (res.data && res.data.message) || 'The agent could not be saved. Please try again.';
          if (!res.ok && res.data && res.data.upgradeUrl) { const link = document.createElement('a'); link.href = res.data.upgradeUrl; link.target = '_blank'; link.rel = 'noopener noreferrer'; link.textContent = options.domain === 'et' ? 'Explore ET Prime' : 'Explore TOI+'; link.style.marginLeft = '6px'; status.append(link); }
        });
      });
      container.append(visWrap);
    } else if (citations.length) {
      const fallbackCards = {
        type: 'briefing_cards',
        title: 'Related sources & context',
        cards: citations.slice(0, 4).map((c) => ({
          title: c.title || c.url,
          domain: String(c.domain || 'TIMES').toUpperCase(),
          sourceType: c.sourceType || 'platform-db',
          publishedAt: c.publishedAt || '',
          summary: String(c.snippet || '').slice(0, 170),
          url: c.url,
        })),
      };
      const visWrap = document.createElement('div');
      visWrap.innerHTML = renderVisualComponent(fallbackCards);
      container.append(visWrap);
    }

    const followUps = (env && Array.isArray(env.followUpSuggestions) && env.followUpSuggestions.length)
      ? env.followUpSuggestions
      : ['Explain why this matters', 'Compare available options', 'Create a daily intelligence agent for this topic'];
    if (followUps.length && typeof options.onFollowUp === 'function') {
      const followTitle = document.createElement('div');
      followTitle.style.cssText = 'font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.06em;color:#ffd27d;margin:10px 0 4px;';
      followTitle.textContent = 'Continue exploring';
      const followWrap = document.createElement('div');
      followWrap.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;margin:0 0 8px;';
      followUps.forEach((q) => {
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.textContent = q;
        chip.style.cssText = 'min-height:32px;padding:5px 11px;font-size:11.5px;border-radius:99px;border:1px solid rgba(255,190,73,.34);background:rgba(255,255,255,.07);color:#efe7dc;cursor:pointer;text-align:left;';
        chip.addEventListener('click', () => options.onFollowUp(q));
        followWrap.append(chip);
      });
      container.append(followTitle, followWrap);
    }

    const status = document.createElement('small');
    status.style.display = 'block';
    status.style.color = '#888';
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

  function mountFloatingWidget() {
    if (typeof document === 'undefined' || !document.body || document.getElementById('taFloatingFab')) return;
    injectStyles();
    const ctx = detectContext();
    const history = [];
    let currentMode = 'chat';
    let callActive = false;
    let recognition = null;
    let listening = false;
    let lastQuery = '';

    const fab = document.createElement('div');
    fab.id = 'taFloatingFab';
    fab.className = 'ta-fab';
    fab.innerHTML =
      '<button type="button" class="ta-fab-main" data-ta-open="chat">' +
        '<span class="ta-orb">' + esc(ctx.badge) + '</span>' +
        '<span class="ta-fab-copy">' +
          '<span class="ta-fab-title">' + esc(ctx.title) + '</span>' +
          '<span class="ta-fab-sub">' + esc(ctx.subtitle) + '</span>' +
        '</span>' +
      '</button>' +
      '<button type="button" class="ta-fab-icon" data-ta-open="voice" title="Voice Agent" aria-label="Open Voice Agent">' +
        '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/></svg>' +
      '</button>' +
      '<button type="button" class="ta-fab-icon" data-ta-open="call" title="Call Agent" aria-label="Start Call Agent">' +
        '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>' +
      '</button>';

    const panel = document.createElement('aside');
    panel.id = 'taFloatingPanel';
    panel.className = 'ta-panel';
    panel.setAttribute('aria-label', ctx.title + ' floating assistant');
    panel.innerHTML =
      '<div class="ta-head">' +
        '<span class="ta-orb">' + esc(ctx.badge) + '</span>' +
        '<div class="ta-head-info">' +
          '<div class="ta-head-title">' + esc(ctx.title) + '</div>' +
          '<div class="ta-head-sub" data-ta-head-sub="1">Ready · Chat · Voice · Call</div>' +
        '</div>' +
        '<button type="button" class="ta-min-btn" data-ta-minimize="1" aria-label="Minimize assistant">−</button>' +
      '</div>' +
      '<div class="ta-modes">' +
        '<button type="button" class="ta-mode-btn active" data-ta-mode="chat">Chat Agent</button>' +
        '<button type="button" class="ta-mode-btn" data-ta-mode="voice">Voice Agent</button>' +
        '<button type="button" class="ta-mode-btn" data-ta-mode="call">Call Agent</button>' +
      '</div>' +
      '<div class="ta-voice-stage" data-ta-voice-stage="1">' +
        '<button type="button" class="ta-voice-btn" data-ta-mic-btn="1" aria-label="Tap to speak">' +
          '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/></svg>' +
        '</button>' +
        '<div class="ta-voice-status" data-ta-voice-status="1">Tap the mic and speak naturally.</div>' +
        '<div class="ta-voice-controls">' +
          '<button type="button" class="ta-voice-ctl" data-ta-stop-tts="1">Stop voice</button>' +
          '<button type="button" class="ta-voice-ctl danger" data-ta-end-call="1" style="display:none">End call</button>' +
        '</div>' +
      '</div>' +
      '<div class="ta-thread" data-ta-thread="1">' +
        '<div class="ta-msg bot"><div class="ta-bubble">Ask anything, tap Voice to speak, or switch to Call for a continuous hands-free conversation.</div></div>' +
      '</div>' +
      '<div class="ta-chips">' +
        ctx.chips.map((c) => '<button type="button" class="ta-chip" data-ta-chip="' + esc(c) + '">' + esc(c) + '</button>').join('') +
      '</div>' +
      '<form class="ta-input-row" data-ta-form="1">' +
        '<input type="text" name="q" placeholder="' + esc(ctx.placeholder) + '" maxlength="400" autocomplete="off">' +
        '<button type="button" class="ta-fab-icon" data-ta-inline-mic="1" title="Speak" aria-label="Speak question">' +
          '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/></svg>' +
        '</button>' +
        '<button type="submit" class="ta-send-btn" aria-label="Send">' +
          '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>' +
        '</button>' +
      '</form>';

    document.body.append(fab, panel);

    const thread = panel.querySelector('[data-ta-thread]');
    const voiceStage = panel.querySelector('[data-ta-voice-stage]');
    const voiceStatus = panel.querySelector('[data-ta-voice-status]');
    const micBtn = panel.querySelector('[data-ta-mic-btn]');
    const endCallBtn = panel.querySelector('[data-ta-end-call]');
    const headSub = panel.querySelector('[data-ta-head-sub]');

    function stopListening() {
      listening = false;
      micBtn.classList.remove('listening');
      if (recognition) {
        try { recognition.stop(); } catch {}
      }
    }

    function startListening() {
      const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SR) {
        voiceStatus.textContent = 'Browser speech recognition is unavailable here. Type your question below.';
        return;
      }
      if (listening) {
        stopListening();
        return;
      }
      if (window.speechSynthesis) window.speechSynthesis.cancel();
      recognition = new SR();
      recognition.lang = 'en-IN';
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;
      listening = true;
      micBtn.classList.add('listening');
      voiceStatus.textContent = callActive ? 'Call active · Listening...' : 'Listening... speak now.';

      let finalTranscript = '';
      recognition.onresult = (ev) => {
        let interim = '';
        for (let i = ev.resultIndex; i < ev.results.length; i += 1) {
          const res = ev.results[i];
          if (res.isFinal) finalTranscript += res[0].transcript + ' ';
          else interim += res[0].transcript;
        }
        voiceStatus.textContent = (finalTranscript + interim).trim() || 'Listening...';
      };
      recognition.onerror = () => {
        listening = false;
        micBtn.classList.remove('listening');
        voiceStatus.textContent = callActive ? 'Tap mic to resume call.' : 'Could not capture audio. Tap mic to retry.';
      };
      recognition.onend = () => {
        listening = false;
        micBtn.classList.remove('listening');
        const spoken = finalTranscript.trim();
        if (spoken) {
          askQuestion(spoken);
        } else if (callActive) {
          voiceStatus.textContent = 'Call paused · tap mic to speak.';
        }
      };
      try { recognition.start(); } catch {}
    }

    function setMode(mode) {
      currentMode = mode;
      panel.querySelectorAll('[data-ta-mode]').forEach((b) => {
        b.classList.toggle('active', b.getAttribute('data-ta-mode') === mode);
      });
      callActive = mode === 'call';
      voiceStage.classList.toggle('active', mode === 'voice' || mode === 'call');
      endCallBtn.style.display = callActive ? 'inline-flex' : 'none';
      fab.querySelector('[data-ta-open="call"]').classList.toggle('active-call', callActive);
      headSub.textContent = callActive ? 'Live Call · Two-way voice' : mode === 'voice' ? 'Voice Agent · Tap mic' : 'Chat · Voice · Call';
      if (mode === 'voice' || mode === 'call') {
        startListening();
      } else {
        stopListening();
      }
    }

    function openPanel(mode) {
      fab.classList.add('hidden');
      panel.classList.add('open');
      setMode(mode || currentMode || 'chat');
    }

    function closePanel() {
      callActive = false;
      stopListening();
      if (window.speechSynthesis) window.speechSynthesis.cancel();
      panel.classList.remove('open');
      fab.classList.remove('hidden');
    }

    async function askQuestion(query, depthOverride) {
      const q = String(query || '').trim();
      if (!q) return;
      lastQuery = q;

      const userRow = document.createElement('div');
      userRow.className = 'ta-msg user';
      const userBubble = document.createElement('div');
      userBubble.className = 'ta-bubble';
      userBubble.textContent = q;
      userRow.append(userBubble);
      thread.append(userRow);

      const botRow = document.createElement('div');
      botRow.className = 'ta-msg bot';
      const botBubble = document.createElement('div');
      botBubble.className = 'ta-bubble';
      botBubble.textContent = 'Retrieving grounded answer...';
      botRow.append(botBubble);
      thread.append(botRow);
      thread.scrollTop = thread.scrollHeight;

      if (currentMode === 'voice' || callActive) {
        voiceStatus.textContent = 'Thinking...';
      }

      try {
        const resp = await fetch('/api/et-rag', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            query: q,
            domain: ctx.domain,
            mode: ctx.mode,
            topK: 5,
            live: true,
            freeOnly: true,
            strictDomain: ctx.strictDomain,
            depth: depthOverride || undefined,
            history: history.slice(-4),
          }),
          signal: AbortSignal.timeout(30000),
        });
        if (!resp.ok) throw new Error('Unavailable');
        const data = await resp.json();
        history.push({ role: 'user', content: q }, { role: 'assistant', content: String(data.answer || '') });
        renderResponse(botBubble, data, {
          requireCitations: ctx.strictDomain,
          allowedUrl: ctx.allowedUrl,
          domain: ctx.domain,
          lastQuery: q,
          onFollowUp: (nextQ, nextDepth) => askQuestion(nextQ || q, nextDepth),
        });
        thread.scrollTop = Math.max(0, botRow.offsetTop - thread.offsetTop - 8);

        const spoken = (data.envelope && data.envelope.spokenAnswer) || data.answer || '';
        if ((currentMode === 'voice' || callActive) && spoken) {
          voiceStatus.textContent = 'Speaking reply...';
          speakText(spoken, null, () => {
            if (callActive) {
              startListening();
            } else if (currentMode === 'voice') {
              voiceStatus.textContent = 'Tap mic to ask a follow-up.';
            }
          });
        }
      } catch {
        botBubble.textContent = 'Assistant service is temporarily unavailable.';
      }
    }

    fab.querySelectorAll('[data-ta-open]').forEach((btn) => {
      btn.addEventListener('click', () => openPanel(btn.getAttribute('data-ta-open')));
    });
    panel.querySelector('[data-ta-minimize]').addEventListener('click', closePanel);
    panel.querySelectorAll('[data-ta-mode]').forEach((btn) => {
      btn.addEventListener('click', () => setMode(btn.getAttribute('data-ta-mode')));
    });
    micBtn.addEventListener('click', startListening);
    panel.querySelector('[data-ta-inline-mic]').addEventListener('click', () => openPanel('voice'));
    panel.querySelector('[data-ta-stop-tts]').addEventListener('click', () => {
      if (window.speechSynthesis) window.speechSynthesis.cancel();
      voiceStatus.textContent = 'Voice stopped.';
    });
    endCallBtn.addEventListener('click', () => setMode('chat'));
    panel.querySelectorAll('[data-ta-chip]').forEach((chip) => {
      chip.addEventListener('click', () => askQuestion(chip.getAttribute('data-ta-chip')));
    });
    panel.querySelector('[data-ta-form]').addEventListener('submit', (e) => {
      e.preventDefault();
      const inp = panel.querySelector('[name="q"]');
      const q = inp.value.trim();
      if (!q) return;
      inp.value = '';
      askQuestion(q);
    });

    window.TimesAdaptiveAssistant.openFloating = openPanel;
  }

  function enhanceInlineWidgets() {
    if (typeof document === 'undefined') return;
    injectStyles();
    document.querySelectorAll('form[data-editorial-ask]').forEach((form) => {
      if (form.dataset.taEnhanced === '1') return;
      form.dataset.taEnhanced = '1';
      const section = form.closest('section');
      if (section) section.classList.add('ta-inline-shell');

      const bar = document.createElement('div');
      bar.className = 'ta-modes';
      bar.innerHTML =
        '<button type="button" class="ta-mode-btn active" data-inline-mode="chat">Chat Agent</button>' +
        '<button type="button" class="ta-mode-btn" data-inline-mode="voice">Voice Agent</button>' +
        '<button type="button" class="ta-mode-btn" data-inline-mode="call">Call Agent</button>';
      form.parentElement.insertBefore(bar, form);

      bar.querySelectorAll('[data-inline-mode]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const mode = btn.getAttribute('data-inline-mode');
          if (mode === 'chat') {
            bar.querySelectorAll('[data-inline-mode]').forEach((b) => b.classList.toggle('active', b === btn));
            const inp = form.querySelector('[name="question"]');
            if (inp) inp.focus();
            return;
          }
          if (window.TimesAdaptiveAssistant && typeof window.TimesAdaptiveAssistant.openFloating === 'function') {
            window.TimesAdaptiveAssistant.openFloating(mode);
          }
        });
      });
    });
  }

  window.TimesAdaptiveAssistant = {
    renderResponse,
    loadAgents,
  };

  if (typeof document !== 'undefined') {
    const boot = () => {
      mountFloatingWidget();
      enhanceInlineWidgets();
      const obs = new MutationObserver(() => enhanceInlineWidgets());
      obs.observe(document.body, { childList: true, subtree: true });
    };
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', boot);
    } else {
      boot();
    }
  }
})();
