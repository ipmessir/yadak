'use strict';
const NY = (() => {
  // جلوگیری از نمایش سایت داخل قاب سایت دیگر.
  if (window.top !== window.self) { document.documentElement.hidden = true; }

  const CARS = {
    'ایران‌خودرو': ['پژو ۲۰۶', 'پژو ۲۰۷', 'پژو ۴۰۵', 'پژو پارس', 'سمند', 'دنا', 'رانا', 'تارا'],
    'سایپا': ['پراید', 'تیبا', 'ساینا', 'کوییک', 'شاهین', 'اطلس'],
  };
  const CATS = { engine: 'موتوری', brake: 'ترمز', suspension: 'جلوبندی و تعلیق', electric: 'برق و الکترونیک', body: 'بدنه و چراغ', cooling: 'خنک‌کاری', filter: 'فیلتر و مصرفی', clutch: 'کلاچ و گیربکس' };

  const $ = (s) => document.querySelector(s);
  const el = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  };
  const fa = (n) => Number(n).toLocaleString('fa-IR');
  const money = (n) => fa(n) + ' تومان';
  const latin = (s) => String(s ?? '').replace(/[۰-۹]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));
  const norm = (s) => latin(s).replace(/ي/g, 'ی').replace(/ك/g, 'ک').replace(/‌/g, ' ').toLowerCase().trim();
  const intl = (s) => {
    let n = latin(s).replace(/\D/g, '').replace(/^00/, '');
    if (n.startsWith('0')) n = '98' + n.slice(1);
    return n.length >= 10 && n.length <= 14 ? n : '';
  };
  const str = (v, max) => String(v ?? '').slice(0, max);
  const safeImage = (v) => (/^[A-Za-z0-9_-]+\.(jpg|jpeg|png|webp)$/.test(v) ? v : '');

  // داده‌ها پیش از استفاده پاک‌سازی می‌شوند.
  function clean(d) {
    const s = (d && d.store) || {};
    return {
      store: { whatsapp: str(s.whatsapp, 20), phone: str(s.phone, 20), address: str(s.address, 200), hours: str(s.hours, 100), delivery: str(s.delivery, 300), testPay: s.testPay === true },
      products: (Array.isArray(d && d.products) ? d.products : []).slice(0, 2000).map((p, i) => ({
        id: str(p.id, 40) || 'p' + i,
        name: str(p.name, 100),
        car: str(p.car, 30),
        cat: Object.prototype.hasOwnProperty.call(CATS, p.cat) ? p.cat : 'engine',
        price: Math.max(0, Math.min(1e11, Math.round(Number(p.price) || 0))),
        code: str(p.code, 40),
        image: safeImage(p.image),
        stock: p.stock !== false,
        demo: p.demo === true,
      })),
    };
  }
  const picture = (p) => p.image || 'art-' + p.cat + '.svg';

  let timer;
  function toast(text) {
    const t = $('#toast');
    t.textContent = text; t.hidden = false;
    clearTimeout(timer); timer = setTimeout(() => { t.hidden = true; }, 4500);
  }
  return { CARS, CATS, $, el, fa, money, latin, norm, intl, clean, picture, safeImage, toast };
})();
