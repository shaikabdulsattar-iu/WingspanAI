// Connects the website to the backend (same server, so no CORS needed).
(() => {
  const tk = () => { try { return localStorage.getItem('wtoken'); } catch (e) { return null; } };
  const api = async (path, method = 'GET', body) => {
    const h = { 'Content-Type': 'application/json' };
    if (tk()) h.Authorization = 'Bearer ' + tk();
    const r = await fetch('/api/' + path, { method, headers: h, body: body ? JSON.stringify(body) : undefined });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d.error || 'Request failed');
    return d;
  };
  const roleLabel = { student: 'Student / Fresher', developer: 'Developer / Job Seeker', company: 'Company', recruiter: 'Recruiter / Employer' };

  V.login = () => `<h2>Create your account</h2><div class="card"><label>Name<input id="n"></label><label>Email<input id="em" type="email"></label><label>Password (8+ characters)<input id="pw" type="password"></label><label>Account type<select id="r">${Object.entries(roleLabel).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select></label><button data-a="reg">Register</button><button class="ghost" data-a="log">Log in</button><p id="fb" class="out mute"></p></div>`;

  const done = (d, name) => {
    try { localStorage.setItem('wtoken', d.token); } catch (e) {}
    S.user = { name, role: roleLabel[d.role] }; save();
    location.hash = /company|recruiter/.test(d.role) ? 'company' : 'dashboard';
  };

  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-a]'); if (!b) return;
    const a = b.dataset.a, fb = document.getElementById('fb');
    try {
      if (a == 'reg' || a == 'log') {
        e.stopImmediatePropagation();
        const em = $('#em').value.trim(), pw = $('#pw').value, n = $('#n').value.trim() || em.split('@')[0];
        const d = await api(a == 'reg' ? 'register' : 'login', 'POST',
          a == 'reg' ? { name: n, email: em, password: pw, role: $('#r').value } : { email: em, password: pw });
        done(d, n);
      }
      if (a == 'post' && tk()) {
        e.stopImmediatePropagation();
        const g = i => $(i).value.trim();
        await api('jobs', 'POST', { title: g('#t'), company: g('#c'), location: g('#l'), skills: g('#s').split(',').map(x => x.trim()).filter(Boolean) });
        fb.textContent = 'Published to the server.';
      }
      if (a == 'sapply') {
        e.stopImmediatePropagation();
        await api('jobs/' + b.dataset.v + '/apply', 'POST');
        b.textContent = 'Applied';
      }
    } catch (err) { (fb || b).textContent = err.message; }
  }, true);

  V.jobs = (o => () => o() + '<h3>Openings from the server</h3><div class="grid" id="srv">Loading…</div>')(V.jobs);
  const load = async () => {
    const el = document.getElementById('srv'); if (!el) return;
    try {
      const js = await api('jobs');
      el.innerHTML = js.map(j => card(esc(j.title), `<p>${esc(j.company)}, ${esc(j.location || '')}</p>${tags(j.skills || [])}<br><button data-a="sapply" data-v="${esc(j._id)}">Apply</button>`)).join('') || '<p class="mute">No openings yet.</p>';
    } catch (e) { el.textContent = 'Server not reachable.'; }
  };
  addEventListener('hashchange', load);
  render(); load();
})();
