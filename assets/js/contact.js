(function () {
  'use strict';
  var form = document.getElementById('cform');
  if (!form) return;
  var note = form.querySelector('[data-formnote]');
  var btn = form.querySelector('button[type="submit"]');
  var sent = document.getElementById('sent');

  function showSent() {
    form.hidden = true;
    sent.hidden = false;
    sent.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
  if (/[?&]sent=1/.test(location.search)) showSent();

  // Until the form has its delivery key, keep it visibly closed so nothing is lost.
  if (!form.dataset.key) {
    form.classList.add('is-closed');
    Array.prototype.forEach.call(form.querySelectorAll('fieldset'), function (fs) { fs.disabled = true; });
    btn.disabled = true;
    btn.textContent = 'Opens shortly';
    note.textContent = 'Enquiries open shortly. Please check back soon.';
    var soon = document.createElement('p');
    soon.className = 'cform-soon mono';
    soon.textContent = 'Enquiries open shortly';
    form.insertBefore(soon, form.firstChild);
    form.addEventListener('submit', function (e) { e.preventDefault(); });
    return;
  }

  function say(msg, bad) {
    note.textContent = msg;
    note.classList.toggle('bad', !!bad);
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    say('');
    var bad = null;
    Array.prototype.forEach.call(form.querySelectorAll('[required]'), function (el) {
      var ok = el.value.trim() !== '' && (el.type !== 'email' || /.+@.+\..+/.test(el.value));
      el.closest('.f').classList.toggle('err', !ok);
      if (!ok && !bad) bad = el;
    });
    if (bad) { bad.focus(); say('Please fill in the marked fields.', true); return; }
    if (form.querySelector('[name="botcheck"]').checked) return;

    var key = form.dataset.key;

    var data = { access_key: key };
    var needs = [];
    new FormData(form).forEach(function (v, k) {
      if (k === 'botcheck') return;
      if (k === 'need') { needs.push(v); return; }
      if (String(v).trim() !== '') data[k] = v;
    });
    if (needs.length) data.need = needs.join(', ');
    data.replyto = data.email;

    btn.disabled = true; btn.classList.add('busy');
    say('Sending…');
    fetch('https://api.web3forms.com/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(data)
    }).then(function (r) { return r.json(); }).then(function (res) {
      if (res && res.success) { form.reset(); showSent(); }
      else throw new Error((res && res.message) || 'failed');
    }).catch(function () {
      say('Something went wrong sending that. Please try again in a moment.', true);
    }).then(function () { btn.disabled = false; btn.classList.remove('busy'); });
  });

  Array.prototype.forEach.call(form.querySelectorAll('input, textarea, select'), function (el) {
    el.addEventListener('input', function () { var f = el.closest('.f'); if (f) f.classList.remove('err'); });
  });
})();
