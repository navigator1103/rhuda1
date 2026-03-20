// Event Logger - Intercepts pixel events and displays them in a panel
(function() {
  let collapsed = false;
  let events = [];

  function createPanel() {
    const panel = document.createElement('div');
    panel.className = 'event-log';
    panel.id = 'event-log';
    panel.innerHTML = `
      <div class="event-log-header" onclick="toggleEventLog()">
        <span>AIMEE Pixel Events <span id="event-count">(0)</span></span>
        <span id="toggle-icon">▼</span>
      </div>
      <div class="event-log-body" id="event-log-body"></div>
    `;
    document.body.appendChild(panel);
  }

  window.toggleEventLog = function() {
    const panel = document.getElementById('event-log');
    collapsed = !collapsed;
    panel.classList.toggle('collapsed', collapsed);
    document.getElementById('toggle-icon').textContent = collapsed ? '▲' : '▼';
  };

  window.logPixelEvent = function(type, detail) {
    const time = new Date().toLocaleTimeString();
    events.unshift({ type, detail, time });

    const body = document.getElementById('event-log-body');
    if (!body) return;

    const item = document.createElement('div');
    item.className = 'event-item';
    item.innerHTML = `<span class="event-time">${time}</span> <span class="event-type">${type}</span> <span class="event-detail">${detail || ''}</span>`;
    body.insertBefore(item, body.firstChild);

    document.getElementById('event-count').textContent = `(${events.length})`;
  };

  // Intercept fetch to capture pixel events
  const originalFetch = window.fetch;
  window.fetch = function(...args) {
    const url = typeof args[0] === 'string' ? args[0] : args[0]?.url || '';

    if (url.includes('/api/tracking') || url.includes('/api/pixel')) {
      try {
        const body = args[1]?.body;
        if (body) {
          const data = JSON.parse(body);
          logPixelEvent(data.eventType || data.event || 'unknown',
            data.page?.path || data.url || '');
        }
      } catch(e) {}
    }

    return originalFetch.apply(this, args);
  };

  // Intercept XHR too
  const origOpen = XMLHttpRequest.prototype.open;
  const origSend = XMLHttpRequest.prototype.send;

  XMLHttpRequest.prototype.open = function(method, url) {
    this._url = url;
    return origOpen.apply(this, arguments);
  };

  XMLHttpRequest.prototype.send = function(body) {
    if (this._url && (this._url.includes('/api/tracking') || this._url.includes('/api/pixel'))) {
      try {
        const data = JSON.parse(body);
        logPixelEvent(data.eventType || data.event || 'xhr-event',
          data.page?.path || '');
      } catch(e) {}
    }
    return origSend.apply(this, arguments);
  };

  // Log page lifecycle events
  document.addEventListener('DOMContentLoaded', function() {
    createPanel();
    logPixelEvent('page_load', window.location.pathname);

    // Monitor scroll
    let lastScrollLog = 0;
    window.addEventListener('scroll', function() {
      const scrollPct = Math.round((window.scrollY / (document.body.scrollHeight - window.innerHeight)) * 100);
      const milestones = [25, 50, 75, 90, 100];
      for (const m of milestones) {
        if (scrollPct >= m && lastScrollLog < m) {
          logPixelEvent('scroll_depth', m + '%');
          lastScrollLog = m;
        }
      }
    });

    // Monitor visibility
    document.addEventListener('visibilitychange', function() {
      logPixelEvent('visibility', document.visibilityState);
    });
  });
})();
