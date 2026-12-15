/* Burlington Water Solutions — small, dependency-free site script */
(function () {
  document.documentElement.classList.add('js');
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  // Mobile menu
  var b = $('.menu-btn'), n = $('#nav');
  if (b && n) b.addEventListener('click', function () { var o = n.classList.toggle('open'); b.setAttribute('aria-expanded', o); });

  // Reveal on scroll
  var els = $$('.rv');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }); }, { rootMargin: '0px 0px -40px 0px' });
    els.forEach(function (e) { io.observe(e); });
  } else els.forEach(function (e) { e.classList.add('in'); });

  // Open-now status (business hours, US Eastern time)
  try {
    var parts = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', weekday: 'short', hour: 'numeric', hour12: false }).formatToParts(new Date());
    var wd = '', hr = 0;
    parts.forEach(function (p) { if (p.type === 'weekday') wd = p.value; if (p.type === 'hour') hr = parseInt(p.value, 10) % 24; });
    var open = (['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].indexOf(wd) > -1 && hr >= 7 && hr < 19) || (wd === 'Sat' && hr >= 8 && hr < 16);
    $$('[data-status]').forEach(function (el) {
      el.classList.toggle('open', open);
      el.querySelector('em').textContent = open ? 'Open now, call to reach a local pro' : (wd === 'Sun' ? 'Sunday: emergency calls only' : 'Closed now, call when we open');
    });
  } catch (e) {}

  // Symptom checker
  $$('[data-symptoms]').forEach(function (box) {
    var btns = $$('.sym-btn', box);
    btns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        btns.forEach(function (x) { x.setAttribute('aria-pressed', 'false'); });
        btn.setAttribute('aria-pressed', 'true');
        $$('.sym-out', box).forEach(function (o) { o.classList.remove('show'); });
        var out = document.getElementById(btn.getAttribute('aria-controls'));
        if (out) { out.classList.add('show'); if (window.innerWidth < 800) out.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }
      });
    });
  });

  // Segmented buttons helper
  function seg(group, cb) {
    var bs = $$('button', group);
    bs.forEach(function (x) { x.addEventListener('click', function () { bs.forEach(function (y) { y.setAttribute('aria-pressed', 'false'); }); x.setAttribute('aria-pressed', 'true'); cb(); }); });
  }
  function val(group) { var p = $('button[aria-pressed=true]', group); return p ? p.getAttribute('data-v') : null; }
  var money = function (v) { return '$' + Number(v).toLocaleString('en-US'); };

  // Repair vs replace calculator
  $$('[data-rr]').forEach(function (box) {
    var age = $('[name=age]', box), cost = $('[name=cost]', box), type = $('.seg', box);
    var ageO = $('output[for=age]', box), costO = $('output[for=cost]', box);
    function run() {
      var t = val(type) || 'tank', a = +age.value, c = +cost.value;
      var life = t === 'tankless' ? 18 : 11, newPrice = t === 'tankless' ? 4200 : 2000;
      ageO.textContent = a + (a === 1 ? ' year' : ' years'); costO.textContent = money(c);
      var lifeUsed = Math.min(a / life, 1.2), ratio = c / newPrice;
      var score = Math.min(100, Math.round((lifeUsed * 0.6 + Math.min(ratio * 2, 1) * 0.4) * 100));
      var v, why = [];
      if (score >= 65) { v = 'Replace it'; } else if (score >= 45) { v = 'Borderline: get both quotes'; } else { v = 'Repair it'; }
      why.push('Your unit has used about ' + Math.round(Math.min(lifeUsed, 1) * 100) + '% of a typical ' + life + '-year ' + (t === 'tankless' ? 'tankless' : 'tank') + ' lifespan.');
      why.push('The repair is about ' + Math.round(ratio * 100) + '% of a typical ' + money(newPrice) + ' installed ' + (t === 'tankless' ? 'tankless unit' : 'tank') + '.');
      if (t === 'tank' && a >= 10) why.push('Tanks over 10 years old are at higher risk of leaking from the tank itself.');
      if (ratio > 0.5) why.push('Repair costs over 50% of a new unit usually favor replacement.');
      $('.verdict', box).textContent = v;
      $('.meter i', box).style.width = score + '%';
      $('.why', box).innerHTML = why.map(function (w) { return '<li>' + w + '</li>'; }).join('');
    }
    seg(type, run); age.addEventListener('input', run); cost.addEventListener('input', run); run();
  });

  // Water heater size calculator
  $$('[data-size]').forEach(function (box) {
    var ppl = $('[name=people]', box), pplO = $('output[for=people]', box), baths = $('.seg.baths', box), fuel = $('.seg.fuel', box);
    function run() {
      var p = +ppl.value, bt = +(val(baths) || 2), f = val(fuel) || 'gas';
      pplO.textContent = p + (p === 1 ? ' person' : ' people');
      var gas = p <= 2 ? '30–40' : p <= 4 ? '40–50' : p <= 5 ? '50' : '75';
      var ele = p <= 2 ? '40' : p <= 4 ? '50–65' : p <= 5 ? '65–80' : '80';
      var hp = p <= 2 ? '50' : p <= 4 ? '65' : '80';
      var gpm = Math.min(11, Math.max(5, Math.round((bt * 2.5 + (p > 4 ? 1.5 : 0.5)) * 10) / 10));
      var tank = f === 'gas' ? gas + ' gallon gas tank' : f === 'heatpump' ? hp + ' gallon heat pump tank' : ele + ' gallon electric tank';
      $('.verdict', box).textContent = tank;
      $('.why', box).innerHTML = '<li>Tankless alternative: about <b>' + gpm + ' GPM</b> to run ' + bt + ' shower' + (bt > 1 ? 's' : '') + ' at once.</li>' +
        '<li>' + (f === 'gas' ? 'Gas heats faster, so a smaller tank keeps up with more people.' : f === 'heatpump' ? 'Heat pump tanks recover slower, so they are usually sized one step larger.' : 'Electric tanks recover slower than gas, so they are sized larger.') + '</li>' +
        '<li>Final sizing depends on your fixtures, tubs and space. We confirm it free on site.</li>';
    }
    seg(baths, run); seg(fuel, run); ppl.addEventListener('input', run); run();
  });

  // Emergency checklist
  $$('[data-checklist]').forEach(function (box) {
    var cbs = $$('input[type=checkbox]', box), pr = $('.progress', box);
    function run() {
      var d = cbs.filter(function (c) { c.parentNode.classList.toggle('done', c.checked); return c.checked; }).length;
      pr.textContent = d === cbs.length ? 'All done. Now call us and we will connect you with a local pro.' : d + ' of ' + cbs.length + ' steps done';
    }
    cbs.forEach(function (c) { c.addEventListener('change', run); }); run();
  });
})();
