'use strict';
(() => {
  const { CARS, CATS, $, el, money, latin, intl, clean, picture, toast } = NY;
  const KEY = 'ny2-admin';
  let auth, data, sha, editing = null, dirty = false;
  const uploads = new Map(); // نام فایل ← محتوای base64

  async function api(path, options = {}) {
    const r = await fetch('https://api.github.com/repos/' + encodeURIComponent(auth.owner) + '/' + encodeURIComponent(auth.repo) + '/contents/' + path, {
      ...options,
      cache: 'no-store',
      headers: { Authorization: 'Bearer ' + auth.token, Accept: 'application/vnd.github+json' },
    });
    if (!r.ok) {
      const messages = { 401: 'کلید دسترسی نادرست یا منقضی است.', 403: 'کلید اجازه نوشتن ندارد یا درخواست‌ها زیاد شده است.', 404: 'مخزن یا فایل پیدا نشد؛ نام‌ها و دسترسی کلید را بررسی کنید.', 409: 'اطلاعات از جای دیگری تغییر کرده؛ صفحه را تازه کنید.' };
      throw new Error(messages[r.status] || 'خطای ارتباط (' + r.status + ')');
    }
    return r.json();
  }
  const toBase64 = (bytes) => {
    let s = '';
    for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    return btoa(s);
  };
  const fromBase64 = (s) => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\s/g, '')), (c) => c.charCodeAt(0)));

  function mark(v) {
    dirty = v;
    $('#dirty').textContent = v ? 'تغییرها هنوز منتشر نشده' : 'همه‌چیز منتشر شده';
  }

  async function login() {
    const file = await api('data.json');
    data = clean(JSON.parse(fromBase64(file.content)));
    sha = file.sha;
    ['whatsapp', 'phone', 'address', 'hours', 'delivery'].forEach((k) => { $('#s-' + k).value = data.store[k]; });
    $('#s-testPay').checked = data.store.testPay;
    $('#login').hidden = true; $('#panel').hidden = false; $('#logout').hidden = false;
    drawList(); mark(false);
  }

  function drawList() {
    $('#list').replaceChildren(...data.products.map((p) => {
      const row = el('div', 'row');
      const img = el('img'); img.alt = '';
      img.src = uploads.has(p.image) ? 'data:image/jpeg;base64,' + uploads.get(p.image) : picture(p);
      const edit = el('button', 'wide', 'ویرایش'); edit.type = 'button'; edit.onclick = () => startEdit(p);
      const del = el('button', 'wide', 'حذف'); del.type = 'button';
      del.onclick = () => {
        if (!confirm('«' + p.name + '» حذف شود؟')) return;
        data.products = data.products.filter((x) => x !== p);
        if (editing === p) resetForm();
        drawList(); mark(true);
      };
      row.append(img, el('b', '', p.name + ' - ' + p.car + ' | ' + money(p.price) + (p.stock ? '' : ' (ناموجود)')), edit, del);
      return row;
    }));
  }

  function startEdit(p) {
    editing = p;
    $('#p-name').value = p.name; $('#p-car').value = p.car; $('#p-cat').value = p.cat;
    $('#p-price').value = p.price; $('#p-code').value = p.code; $('#p-stock').checked = p.stock; $('#p-image').value = '';
    $('#form-title').textContent = 'ویرایش قطعه'; $('#cancel').hidden = false;
    $('#product').scrollIntoView();
  }
  function resetForm() {
    editing = null; $('#product').reset();
    $('#form-title').textContent = 'افزودن قطعه'; $('#cancel').hidden = true;
  }

  // عکس دوباره ساخته می‌شود: حجم کم، بدون اطلاعات مکانی و بدون محتوای پنهان.
  async function prepareImage(file) {
    if (!/^image\/(jpeg|png|webp)$/.test(file.type) || file.size > 15e6) throw new Error('فقط عکس JPG، PNG یا WebP تا ۱۵ مگابایت.');
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, 900 / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas');
    c.width = Math.round(bmp.width * scale); c.height = Math.round(bmp.height * scale);
    const x = c.getContext('2d');
    x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
    x.drawImage(bmp, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.82).split(',')[1];
  }

  $('#product').onsubmit = async (e) => {
    e.preventDefault();
    const price = Number(latin($('#p-price').value).replace(/[,٬\s]/g, ''));
    if (!Number.isInteger(price) || price <= 0) { toast('قیمت را فقط با عدد وارد کنید.'); return; }
    const target = editing;
    let image = target ? target.image : '';
    const file = $('#p-image').files[0];
    if (file) {
      try {
        const content = await prepareImage(file);
        image = 'img-' + Date.now() + '.jpg';
        uploads.set(image, content);
      } catch (err) { toast(err.message || 'عکس خوانده نشد.'); return; }
    }
    const item = {
      id: target ? target.id : 'p' + Date.now(),
      name: $('#p-name').value.trim(), car: $('#p-car').value, cat: $('#p-cat').value,
      price, code: $('#p-code').value.trim(), image, stock: $('#p-stock').checked, demo: false,
    };
    if (target) Object.assign(target, item); else data.products.unshift(item);
    resetForm(); drawList(); mark(true);
    toast('ثبت شد. برای دیده‌شدن در سایت، «انتشار» را بزنید.');
  };

  $('#publish').onclick = async () => {
    if (!intl($('#s-whatsapp').value)) { toast('شماره واتساپ درست نیست.'); return; }
    ['whatsapp', 'phone', 'address', 'hours', 'delivery'].forEach((k) => { data.store[k] = $('#s-' + k).value.trim(); });
    data.store.testPay = $('#s-testPay').checked;
    const btn = $('#publish'); btn.disabled = true; btn.textContent = 'در حال انتشار…';
    try {
      for (const [name, content] of uploads) {
        if (data.products.some((p) => p.image === name)) {
          await api(name, { method: 'PUT', body: JSON.stringify({ message: 'add photo', content }) });
        }
        uploads.delete(name);
      }
      const content = toBase64(new TextEncoder().encode(JSON.stringify(clean(data), null, 1)));
      const res = await api('data.json', { method: 'PUT', body: JSON.stringify({ message: 'update shop', content, sha }) });
      sha = res.content.sha;
      mark(false); toast('منتشر شد. یکی دو دقیقه دیگر در سایت دیده می‌شود.');
    } catch (err) { toast(err.message); }
    btn.disabled = false; btn.textContent = 'انتشار روی سایت';
  };

  $('#login').onsubmit = async (e) => {
    e.preventDefault();
    auth = { token: $('#token').value.trim(), owner: $('#owner').value.trim(), repo: $('#repo').value.trim() };
    try {
      await login();
      const store = $('#remember').checked ? localStorage : sessionStorage;
      store.setItem(KEY, JSON.stringify(auth));
      $('#token').value = '';
    } catch (err) { toast(err.message); }
  };
  $('#logout').onclick = () => { localStorage.removeItem(KEY); sessionStorage.removeItem(KEY); dirty = false; location.reload(); };
  $('#cancel').onclick = resetForm;
  $('#del-demo').onclick = () => {
    if (!confirm('همه محصولات نمونه حذف شوند؟')) return;
    data.products = data.products.filter((p) => !p.demo); resetForm(); drawList(); mark(true);
  };
  $('#settings').onsubmit = (e) => e.preventDefault();
  $('#settings').oninput = () => mark(true);
  window.onbeforeunload = (e) => { if (dirty) e.preventDefault(); };

  Object.entries(CARS).forEach(([maker, models]) => {
    const g = el('optgroup'); g.label = maker;
    models.forEach((m) => g.append(new Option(m, m)));
    $('#p-car').append(g);
  });
  Object.entries(CATS).forEach(([k, v]) => $('#p-cat').append(new Option(v, k)));

  // تشخیص خودکار از آدرس سایت.
  if (location.hostname.endsWith('.github.io')) {
    $('#owner').value = location.hostname.split('.')[0];
    const first = location.pathname.split('/')[1] || '';
    $('#repo').value = first && !first.endsWith('.html') ? first : location.hostname;
  }
  try {
    const saved = JSON.parse(sessionStorage.getItem(KEY) || localStorage.getItem(KEY));
    if (saved) { auth = saved; login().catch((err) => toast(err.message)); }
  } catch (e) {}
})();
