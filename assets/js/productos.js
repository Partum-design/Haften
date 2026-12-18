/* HAFTEN — fichas de producto: visor de imágenes ampliadas */
(function () {
  'use strict';
  var last = null;
  function close(box) {
    box.classList.remove('open');
    document.removeEventListener('keydown', onKey);
    setTimeout(function () { box.remove(); }, 200);
    if (last) last.focus();
  }
  function onKey(e) { if (e.key === 'Escape') { var b = document.querySelector('.pd-lb'); if (b) close(b); } }
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[data-zoom]');
    if (!a) return;
    e.preventDefault();
    last = a;
    var img = a.querySelector('img');
    var cap = a.parentNode.querySelector('figcaption');
    var box = document.createElement('div');
    box.className = 'pd-lb';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-label', img ? img.alt : 'Imagen');
    box.innerHTML = '<button type="button" aria-label="Cerrar"><i class="fa-solid fa-xmark" aria-hidden="true"></i></button>' +
      '<img alt="">' + (cap ? '<p></p>' : '');
    box.querySelector('img').src = a.getAttribute('href');
    box.querySelector('img').alt = img ? img.alt : '';
    if (cap) box.querySelector('p').textContent = cap.textContent;
    box.addEventListener('click', function (ev) { if (ev.target === box || ev.target.closest('button')) close(box); });
    document.body.appendChild(box);
    document.addEventListener('keydown', onKey);
    requestAnimationFrame(function () { box.classList.add('open'); box.querySelector('button').focus(); });
  });
})();
