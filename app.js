(function () {
  const $ = (s) => document.querySelector(s);
  const fa = (n) => Number(n).toLocaleString('fa-IR');
  const money = (n) => fa(n) + ' تومان';
  const catIcons = ['engine', 'brake', 'suspension', 'electric', 'body', 'cooling', 'filter', 'clutch'];
  const el = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  };
  // ارقام فارسی و حروف عربی را یکسان می‌کند تا جستجو درست کار کند.
  const norm = (s) => String(s || '').replace(/[۰-۹]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d))
    .replace(/ي/g, 'ی').replace(/ك/g, 'ک').replace(/‌/g, ' ').toLowerCase().trim();

  document.querySelectorAll('[data-icon]').forEach((e) => { e.innerHTML = ICONS[e.dataset.icon]; });

  function show() { $('#shop').scrollIntoView(); }

  Object.entries(CARS).forEach(([maker, models]) => {
    const group = el('optgroup'); group.label = maker;
    const box = el('div', 'maker'); const chips = el('div', 'quick');
    models.forEach((m) => {
      group.append(new Option(m, m));
      const c = el('button', 'chip', m); c.type = 'button'; c.style.cursor = 'pointer'; c.style.color = 'inherit';
      if (!chips.closest('.maker:nth-child(2)')) c.style.background = 'transparent';
      c.onclick = () => { $('#finder').reset(); $('#f-car').value = m; render(); show(); };
      chips.append(c);
    });
    $('#f-car').append(group);
    box.append(el('h3', '', maker), chips);
    $('#makers').append(box);
  });

  CATS.forEach((name, i) => {
    $('#f-cat').append(new Option(name, name));
    const a = el('button', 'cat'); a.type = 'button'; a.style.cursor = 'pointer'; a.style.textAlign = 'right';
    a.innerHTML = ICONS[catIcons[i] || 'clutch'];
    a.append(el('span', '', name));
    a.onclick = () => { $('#finder').reset(); $('#f-cat').value = name; render(); show(); };
    $('#cats').append(a);
  });

  // سبد خرید
  const key = (p) => [p.name, p.car, p.code].join('|');
  let cart = {};
  try { cart = JSON.parse(localStorage.getItem('ny-cart')) || {}; } catch (e) {}

  function change(p, d) {
    const k = key(p);
    cart[k] = (cart[k] || 0) + d;
    if (cart[k] <= 0) delete cart[k];
    try { localStorage.setItem('ny-cart', JSON.stringify(cart)); } catch (e) {}
    drawCart();
  }
  const items = () => PRODUCTS.filter((p) => cart[key(p)]);

  function drawCart() {
    const list = items();
    const n = list.reduce((s, p) => s + cart[key(p)], 0);
    $('#count').textContent = fa(n); $('#count').hidden = !n;
    $('#total').textContent = money(list.reduce((s, p) => s + p.price * cart[key(p)], 0));
    $('#order').hidden = !n;
    $('#rows').replaceChildren(...(list.length ? list.map((p) => {
      const row = el('div', 'row');
      const plus = el('button', '', '+'); plus.type = 'button'; plus.onclick = () => change(p, 1);
      const minus = el('button', '', '−'); minus.type = 'button'; minus.onclick = () => change(p, -1);
      row.append(el('b', '', p.name + ' - ' + p.car), plus, el('span', '', fa(cart[key(p)])), minus);
      return row;
    }) : [el('p', '', 'سبد خرید خالی است.')]));
  }

  function render() {
    const car = $('#f-car').value, cat = $('#f-cat').value, q = norm($('#f-q').value);
    const list = PRODUCTS.filter((p) => (!car || p.car === car) && (!cat || p.cat === cat) && (!q || norm(p.name + ' ' + p.code).includes(q)));
    $('#empty').hidden = list.length > 0;
    $('#products').replaceChildren(...list.map((p) => {
      const card = el('article', 'product');
      const pic = el('div', 'pic');
      const icon = () => { pic.innerHTML = ICONS[catIcons[CATS.indexOf(p.cat)] || 'clutch']; };
      if (p.image) {
        const img = el('img'); img.src = p.image; img.alt = p.name; img.loading = 'lazy'; img.onerror = icon;
        pic.append(img);
      } else icon();
      const btn = el('button', 'btn', 'افزودن به سبد'); btn.type = 'button';
      btn.onclick = () => { change(p, 1); btn.textContent = 'اضافه شد ✓'; setTimeout(() => { btn.textContent = 'افزودن به سبد'; }, 1200); };
      if (p.demo) card.append(el('span', 'demo-badge', 'محصول نمونه'));
      card.append(pic, el('h3', '', p.name), el('span', 'fits', 'مناسب ' + p.car), el('div', 'price', money(p.price)), btn);
      return card;
    }));
  }

  function whatsapp(text) {
    let n = norm(STORE.whatsapp).replace(/\D/g, '').replace(/^00/, '');
    if (n.startsWith('0')) n = '98' + n.slice(1);
    if (!n) { alert('شماره واتساپ فروشگاه هنوز ثبت نشده است.'); return; }
    location.href = 'https://wa.me/' + n + '?text=' + encodeURIComponent(text);
  }

  $('#finder').onsubmit = (e) => { e.preventDefault(); render(); show(); };
  $('#finder').onchange = render;
  $('#f-q').oninput = render;
  $('#reset').onclick = () => { $('#finder').reset(); render(); };
  $('#cart-btn').onclick = () => $('#cart').showModal();
  $('#close').onclick = () => $('#cart').close();
  $('#ask').onclick = () => whatsapp('سلام، دنبال یک قطعه هستم.\nمدل خودرو: \nنام قطعه: ');
  $('#order').onsubmit = (e) => {
    e.preventDefault();
    const lines = items().map((p) => '• ' + p.name + ' (' + p.car + ')' + (p.code ? ' کد ' + p.code : '') + ' × ' + fa(cart[key(p)]));
    whatsapp('سلام، سفارش دارم:\n' + lines.join('\n') + '\nجمع: ' + $('#total').textContent + '\nنام: ' + $('#o-name').value + '\nآدرس: ' + $('#o-address').value);
  };

  [['تلفن: ', STORE.phone], ['آدرس: ', STORE.address], ['ساعت کاری: ', STORE.hours]].forEach(([l, v]) => {
    if (v) $('#info').append(el('li', '', l + v));
  });
  if (STORE.instagram) {
    const a = el('a', '', 'اینستاگرام'); a.href = STORE.instagram;
    const li = el('li'); li.append(a); $('#info').append(li);
  }
  if (!$('#info').children.length) $('#info').append(el('li', '', 'اطلاعات تماس به‌زودی تکمیل می‌شود.'));

  const burger = $('.burger'), nav = $('#nav');
  burger.onclick = () => burger.setAttribute('aria-expanded', nav.classList.toggle('open'));
  nav.onclick = () => { nav.classList.remove('open'); burger.setAttribute('aria-expanded', false); };

  render();
  drawCart();
})();
