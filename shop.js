'use strict';
(async () => {
  const { CARS, CATS, $, el, fa, money, norm, latin, intl, clean, picture, toast } = NY;
  let data;
  try {
    const r = await fetch('data.json', { cache: 'no-cache' });
    if (!r.ok) throw new Error();
    data = clean(await r.json());
  } catch (e) {
    $('#result').textContent = 'محصولات بارگذاری نشد؛ صفحه را دوباره باز کنید.';
    return;
  }
  const { store, products } = data;
  const state = { car: '', cat: '' };

  let cart = {};
  try { cart = JSON.parse(localStorage.getItem('ny2-cart')) || {}; } catch (e) {}
  const qty = (p) => (p.stock ? Math.max(0, Math.min(99, Math.floor(Number(cart[p.id]) || 0))) : 0);
  const items = () => products.filter((p) => qty(p));
  const total = () => items().reduce((s, p) => s + p.price * qty(p), 0);

  function change(p, d) {
    cart[p.id] = Math.max(0, Math.min(99, qty(p) + d));
    try { localStorage.setItem('ny2-cart', JSON.stringify(cart)); } catch (e) {}
    drawCart();
  }

  function chip(label, pressed, onClick) {
    const b = el('button', 'chip', label);
    b.type = 'button'; b.setAttribute('aria-pressed', pressed); b.onclick = onClick;
    return b;
  }
  function pick(key, value) {
    state[key] = state[key] === value ? '' : value;
    render();
  }

  function render() {
    $('#cars').replaceChildren(...Object.entries(CARS).map(([maker, models]) => {
      const row = el('div', 'maker');
      const chips = el('div', 'chips');
      chips.append(...models.map((m) => chip(m, state.car === m, () => { pick('car', m); if (state.car) $('#shop').scrollIntoView(); })));
      row.append(el('h3', '', maker), chips);
      return row;
    }));
    $('#cats').replaceChildren(
      chip('همه', !state.cat, () => { state.cat = ''; render(); }),
      ...Object.entries(CATS).map(([k, v]) => chip(v, state.cat === k, () => pick('cat', k))),
    );
    const q = norm($('#q').value);
    const list = products.filter((p) => (!state.car || p.car === state.car) && (!state.cat || p.cat === state.cat) && (!q || norm(p.name + ' ' + p.code + ' ' + p.car).includes(q)));
    $('#title').textContent = state.car ? 'قطعه‌های ' + state.car : 'همه قطعه‌ها';
    $('#result').textContent = fa(list.length) + ' قطعه';
    $('#empty').hidden = list.length > 0;
    $('#products').replaceChildren(...list.map((p) => {
      const card = el('article', 'product');
      const img = el('img'); img.src = picture(p); img.alt = p.name; img.loading = 'lazy'; img.width = img.height = 240;
      img.onerror = () => { img.onerror = null; img.src = 'art-' + p.cat + '.svg'; };
      const btn = el('button', 'btn', p.stock ? 'افزودن به سبد' : 'ناموجود');
      btn.type = 'button'; btn.disabled = !p.stock;
      btn.onclick = () => { change(p, 1); toast('«' + p.name + '» به سبد اضافه شد.'); };
      card.append(img, el('h3', '', p.name), el('p', 'meta', p.car + (p.code ? ' · کد ' + p.code : '')), el('p', 'price', money(p.price)), btn);
      if (p.demo) card.append(el('span', 'badge', 'نمونه'));
      return card;
    }));
  }

  function drawCart() {
    const list = items();
    $('#count').textContent = fa(list.reduce((s, p) => s + qty(p), 0));
    $('#total').textContent = money(total());
    $('#order').hidden = !list.length;
    $('#rows').replaceChildren(...(list.length ? list.map((p) => {
      const row = el('div', 'row');
      const plus = el('button', '', '+'); plus.type = 'button'; plus.setAttribute('aria-label', 'بیشتر'); plus.onclick = () => change(p, 1);
      const minus = el('button', '', '−'); minus.type = 'button'; minus.setAttribute('aria-label', 'کمتر'); minus.onclick = () => change(p, -1);
      row.append(el('b', '', p.name + ' - ' + p.car), plus, el('span', '', fa(qty(p))), minus);
      return row;
    }) : [el('p', '', 'سبد خرید خالی است.')]));
  }

  const waLink = (text) => {
    const n = intl(store.whatsapp);
    return n ? 'https://wa.me/' + n + '?text=' + encodeURIComponent(text) : '';
  };
  function ask() {
    const url = waLink('سلام، دنبال یک قطعه هستم.\nمدل و سال خودرو: \nنام قطعه: ');
    if (url) window.open(url, '_blank', 'noopener');
    else toast('شماره واتساپ فروشگاه ثبت نشده است.');
  }

  function finish(testPaid) {
    const lines = items().map((p) => '• ' + p.name + ' (' + p.car + ')' + (p.code ? ' کد ' + p.code : '') + ' × ' + fa(qty(p)));
    const url = waLink('سلام، سفارش دارم:\n' + lines.join('\n') + '\nجمع: ' + money(total())
      + '\nنام: ' + $('#o-name').value.trim() + '\nموبایل: ' + latin($('#o-phone').value) + '\nنشانی: ' + $('#o-address').value.trim()
      + (testPaid ? '\n⚠️ پرداخت آزمایشی بوده و هیچ وجهی دریافت نشده است.' : ''));
    if (!url) { toast('شماره واتساپ فروشگاه ثبت نشده است.'); return; }
    $('#done-link').href = url;
    $('#done-text').textContent = 'برای ثبت نهایی، دکمه زیر را بزنید و پیام را در واتساپ ارسال کنید.';
    $('#cart').close(); $('#done').showModal();
  }

  $('#order').onsubmit = (e) => {
    e.preventDefault();
    if (e.submitter && e.submitter.dataset.way === 'test' && store.testPay) {
      $('#gate-amount').textContent = money(total());
      $('#gate').showModal();
    } else finish(false);
  };
  $('#pay-ok').onclick = () => { $('#gate').close(); finish(true); };
  $('#pay-no').onclick = () => { $('#gate').close(); $('#cart').close(); toast('پرداخت آزمایشی ناموفق بود. سبد شما حفظ شد.'); };
  document.querySelectorAll('[data-close]').forEach((b) => { b.onclick = () => b.closest('dialog').close(); });
  $('#cart-btn').onclick = () => $('#cart').showModal();
  $('#ask').onclick = ask;
  $('#ask2').onclick = ask;
  $('#q').oninput = render;
  $('#q').onkeydown = (e) => { if (e.key === 'Enter') { e.target.blur(); $('#shop').scrollIntoView(); } };

  // پیوند طراح: شماره هم کپی می‌شود تا اگر ایتا مستقیم باز نشد، قابل جستجو باشد.
  $('#designer').onclick = () => {
    if (navigator.clipboard) navigator.clipboard.writeText('09924523979').then(() => toast('شماره طراح (۰۹۹۲۴۵۲۳۹۷۹) کپی شد.'), () => {});
  };

  $('#delivery').textContent = store.delivery;
  $('#test-btn').hidden = !store.testPay;
  if (intl(store.phone)) {
    const a = $('#top-phone');
    a.textContent = 'تماس: ' + store.phone.replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[d]);
    a.href = 'tel:+' + intl(store.phone); a.hidden = false;
  }
  [['تلفن: ', store.phone], ['نشانی: ', store.address], ['ساعت کاری: ', store.hours]].forEach(([l, v]) => {
    if (v) $('#info').append(el('li', '', l + v));
  });
  render();
  drawCart();
})();
