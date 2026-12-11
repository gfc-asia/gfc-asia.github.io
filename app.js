/* GFC Asia — catalog, filters, modals and lead forms (no dependencies) */
(function () {
  'use strict';

  var catalog = window.GFC_CATALOG;
  if (!catalog || !Array.isArray(catalog.products)) {
    return;
  }

  var products = catalog.products.slice();
  var categories = catalog.categories.slice();

  var FORM_ENDPOINT = 'https://formsubmit.co/ajax/74ee5d61b49119c10da369757d23522c';
  var PAGE_SIZE = 16;

  var state = {
    category: 'all',
    query: '',
    sort: 'default',
    visible: PAGE_SIZE
  };

  var els = {
    grid: document.getElementById('productGrid'),
    categoryGrid: document.getElementById('categoryGrid'),
    pills: document.getElementById('categoryPills'),
    search: document.getElementById('catalogSearch'),
    sort: document.getElementById('catalogSort'),
    reset: document.getElementById('resetFilters'),
    count: document.getElementById('catalogCount'),
    loadMore: document.getElementById('loadMore'),
    loadMoreWrap: document.getElementById('loadMoreWrap'),
    loadMoreNote: document.getElementById('loadMoreNote'),
    empty: document.getElementById('emptyState'),
    header: document.getElementById('siteHeader'),
    menuToggle: document.getElementById('menuToggle'),
    nav: document.getElementById('mainNav'),
    leadModal: document.getElementById('leadModal'),
    productModal: document.getElementById('productModal'),
    productNote: document.getElementById('modalProductNote'),
    productName: document.getElementById('modalProductName')
  };

  var priceFormatter = new Intl.NumberFormat('ru-RU');
  var productById = {};
  products.forEach(function (product) {
    productById[String(product.id)] = product;
  });

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatPrice(value) {
    if (value == null || value === '') {
      return 'по запросу';
    }
    return priceFormatter.format(value) + ' \u20BD';
  }

  function plural(count, one, few, many) {
    var mod10 = count % 10;
    var mod100 = count % 100;
    if (mod10 === 1 && mod100 !== 11) {
      return one;
    }
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) {
      return few;
    }
    return many;
  }

  function normalizedText(value) {
    return String(value || '').toLowerCase().replace(/\u0451/g, '\u0435');
  }

  /* ---------- Categories ---------- */

  function firstProductOfCategory(slug) {
    for (var i = 0; i < products.length; i++) {
      if (products[i].categorySlug === slug) {
        return products[i];
      }
    }
    return null;
  }

  function renderCategories() {
    if (!els.categoryGrid) {
      return;
    }

    var html = categories.map(function (category) {
      var sample = firstProductOfCategory(category.slug);
      var image = sample ? sample.image : '';
      var countText = category.count + ' ' + plural(category.count, 'позиция', 'позиции', 'позиций');

      return '' +
        '<button class="category-card" type="button" data-category="' + escapeHtml(category.slug) + '">' +
          '<svg aria-hidden="true"><use href="#i-arrow"/></svg>' +
          (image
            ? '<img class="category-card-img" src="' + escapeHtml(image) + '" alt="" loading="lazy" width="220" height="112">'
            : '') +
          '<span class="category-card-name">' + escapeHtml(category.title) + '</span>' +
          '<span class="category-card-count">' + countText + '</span>' +
        '</button>';
    }).join('');

    els.categoryGrid.innerHTML = html;
  }

  /* ---------- Pills ---------- */

  function renderPills() {
    if (!els.pills) {
      return;
    }

    var all = products.length;
    var html = '<button class="pill is-active" type="button" data-category="all">Все <span>' + all + '</span></button>';

    html += categories.map(function (category) {
      return '<button class="pill" type="button" data-category="' + escapeHtml(category.slug) + '">' +
        escapeHtml(category.title) + ' <span>' + category.count + '</span></button>';
    }).join('');

    els.pills.innerHTML = html;
  }

  /* ---------- Product filtering ---------- */

  function getFiltered() {
    var query = normalizedText(state.query).trim();
    var list = products.filter(function (product) {
      if (state.category !== 'all' && product.categorySlug !== state.category) {
        return false;
      }
      if (!query) {
        return true;
      }
      var haystack = normalizedText(
        product.name + ' ' + product.category + ' ' + (product.slug || '')
      );
      return query.split(/\s+/).every(function (word) {
        return haystack.indexOf(word) !== -1;
      });
    });

    if (state.sort === 'price-asc') {
      list.sort(function (a, b) { return (a.price || 1e12) - (b.price || 1e12); });
    } else if (state.sort === 'price-desc') {
      list.sort(function (a, b) { return (b.price || 0) - (a.price || 0); });
    } else if (state.sort === 'discount') {
      list.sort(function (a, b) { return (b.discount || 0) - (a.discount || 0); });
    } else if (state.sort === 'name') {
      list.sort(function (a, b) { return a.name.localeCompare(b.name, 'ru'); });
    }

    return list;
  }

  function productCard(product) {
    var label = product.label
      ? '<span class="badge">' + escapeHtml(product.label) + '</span>'
      : '';
    var discount = product.discount
      ? '<span class="discount-badge">\u2212' + product.discount + '%</span>'
      : '';
    var oldPrice = product.oldPrice
      ? '<span class="product-old">' + formatPrice(product.oldPrice) + '</span>'
      : '';
    var unit = product.unit ? '<small> / ' + escapeHtml(product.unit) + '</small>' : '';
    var stockIcon = '<svg aria-hidden="true"><use href="#i-box"/></svg>';
    var minText = product.minOrder
      ? '<span>' + stockIcon + 'мин. ' + product.minOrder + ' ' + escapeHtml(product.minUnit || '') + '</span>'
      : '';

    return '' +
      '<article class="product-card">' +
        '<button class="product-media" type="button" data-product="' + escapeHtml(product.id) + '" aria-label="' + escapeHtml(product.name) + ' — подробнее">' +
          label + discount +
          '<img src="' + escapeHtml(product.image) + '" alt="' + escapeHtml(product.name) + '" loading="lazy" width="300" height="300">' +
        '</button>' +
        '<div class="product-body">' +
          '<span class="product-category">' + escapeHtml(product.category) + '</span>' +
          '<h3 class="product-name"><button type="button" data-product="' + escapeHtml(product.id) + '">' + escapeHtml(product.name) + '</button></h3>' +
          '<div class="product-prices">' +
            '<span class="product-price">' + formatPrice(product.price) + unit + '</span>' +
            oldPrice +
          '</div>' +
          '<div class="product-meta">' +
            '<span>' + stockIcon + (product.availability ? 'Поставка ' + escapeHtml(product.availability) : 'Наличие уточняется') + '</span>' +
            minText +
          '</div>' +
          '<div class="product-actions">' +
            '<button class="btn" type="button" data-product="' + escapeHtml(product.id) + '">Подробнее</button>' +
          '</div>' +
        '</div>' +
      '</article>';
  }

  function renderProducts() {
    if (!els.grid) {
      return;
    }

    var list = getFiltered();
    var slice = list.slice(0, state.visible);

    els.grid.innerHTML = slice.map(productCard).join('');
    els.grid.hidden = slice.length === 0;

    if (els.empty) {
      els.empty.hidden = slice.length !== 0;
    }

    if (els.count) {
      if (list.length === 0) {
        els.count.textContent = 'Ничего не найдено';
      } else {
        els.count.innerHTML = 'Показано <strong>' + slice.length + '</strong> из <strong>' + list.length + '</strong> ' +
          plural(list.length, 'позиции', 'позиций', 'позиций');
      }
    }

    if (els.loadMoreWrap) {
      var hasMore = list.length > slice.length;
      els.loadMoreWrap.hidden = !hasMore;
      if (els.loadMore && hasMore) {
        var rest = list.length - slice.length;
        els.loadMore.textContent = 'Показать ещё ' + Math.min(PAGE_SIZE, rest);
        els.loadMoreNote.textContent = 'Осталось ' + rest + ' ' + plural(rest, 'позиция', 'позиции', 'позиций');
      }
    }
  }

  function setCategory(slug, shouldScroll) {
    state.category = slug;
    state.visible = PAGE_SIZE;

    if (els.pills) {
      Array.prototype.forEach.call(els.pills.querySelectorAll('.pill'), function (pill) {
        pill.classList.toggle('is-active', pill.getAttribute('data-category') === slug);
      });
    }

    renderProducts();

    if (shouldScroll) {
      var target = document.getElementById('catalog');
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  }

  /* ---------- Modal helpers ---------- */

  var openModalEl = null;
  var lastFocused = null;

  function openModal(element) {
    if (!element) {
      return;
    }
    lastFocused = document.activeElement;
    openModalEl = element;
    element.classList.add('is-open');
    element.setAttribute('aria-hidden', 'false');
    document.body.classList.add('is-locked');

    var focusTarget = element.querySelector('input:not([type="hidden"]):not([tabindex="-1"]), button');
    if (focusTarget) {
      window.setTimeout(function () { focusTarget.focus(); }, 60);
    }
  }

  function closeModal(element) {
    if (!element) {
      return;
    }
    element.classList.remove('is-open');
    element.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('is-locked');
    if (openModalEl === element) {
      openModalEl = null;
    }
    if (lastFocused && typeof lastFocused.focus === 'function') {
      lastFocused.focus();
    }
  }

  function closeAllModals() {
    closeModal(els.leadModal);
    closeModal(els.productModal);
  }

  function resetLeadForm(form) {
    if (!form) {
      return;
    }
    form.reset();
    form.hidden = false;
    var status = form.querySelector('.form-status');
    if (status) {
      status.className = 'form-status';
      status.textContent = '';
    }
    var success = form.parentNode.querySelector('.form-success');
    if (success) {
      success.classList.remove('is-visible');
    }
    var submit = form.querySelector('button[type="submit"]');
    if (submit) {
      submit.disabled = false;
    }
  }

  function setProductContext(product) {
    var leadForm = els.leadModal ? els.leadModal.querySelector('form[data-lead-form]') : null;
    if (!leadForm) {
      return;
    }
    var title = document.getElementById('leadModalTitle');
    var subtitle = document.getElementById('leadModalSubtitle');
    if (title && subtitle) {
      if (product) {
        title.textContent = 'Запросить цену';
        subtitle.textContent = 'Оставьте телефон — менеджер уточнит цену, наличие и сроки по этому товару.';
      } else {
        title.textContent = 'Получить прайс';
        subtitle.textContent = 'Оставьте телефон — менеджер GFC Asia пришлёт прайс и поможет с подбором.';
      }
    }
    var input = leadForm.querySelector('input[name="product"]');
    if (input) {
      input.value = product
        ? product.name + ' — ' + formatPrice(product.price) + (product.unit ? ' / ' + product.unit : '')
        : '';
    }
    if (els.productNote && els.productName) {
      if (product) {
        els.productName.textContent = product.name;
        els.productNote.classList.add('is-visible');
      } else {
        els.productName.textContent = '';
        els.productNote.classList.remove('is-visible');
      }
    }
  }

  function openLead(product) {
    resetLeadForm(els.leadModal ? els.leadModal.querySelector('form[data-lead-form]') : null);
    setProductContext(product || null);
    openModal(els.leadModal);
  }

  function openProduct(product) {
    if (!product || !els.productModal) {
      return;
    }

    var image = document.getElementById('productModalImage');
    var category = document.getElementById('productModalCategory');
    var title = document.getElementById('productModalTitle');
    var price = document.getElementById('productModalPrice');
    var unit = document.getElementById('productModalUnit');
    var old = document.getElementById('productModalOld');
    var pack = document.getElementById('productModalPack');
    var min = document.getElementById('productModalMin');
    var stock = document.getElementById('productModalStock');
    var request = document.getElementById('productModalRequest');

    if (image) {
      image.src = product.image;
      image.alt = product.name;
    }
    if (category) { category.textContent = product.category; }
    if (title) { title.textContent = product.name; }
    if (price) { price.textContent = formatPrice(product.price); }
    if (unit) { unit.textContent = product.unit ? ' / ' + product.unit : ''; }
    if (old) {
      old.textContent = product.oldPrice ? formatPrice(product.oldPrice) : '';
      old.hidden = !product.oldPrice;
    }
    if (pack) { pack.textContent = product.unit ? 'Цена за ' + product.unit : 'Уточняется'; }
    if (min) {
      min.textContent = product.minOrder
        ? product.minOrder + ' ' + (product.minUnit || '')
        : 'Уточняется';
    }
    if (stock) { stock.textContent = product.availability || 'Уточняется'; }
    if (request) {
      request.setAttribute('data-request-product', String(product.id));
    }

    openModal(els.productModal);
  }

  /* ---------- Phone input ---------- */

  function digitsOf(value) {
    return String(value || '').replace(/\D/g, '');
  }

  function formatPhone(value) {
    var digits = digitsOf(value);

    if (!digits) {
      return '';
    }

    if (digits[0] === '8') {
      digits = '7' + digits.slice(1);
    }
    if (digits[0] !== '7') {
      digits = '7' + digits;
    }
    digits = digits.slice(0, 11);

    var result = '+7';
    if (digits.length > 1) {
      result += ' (' + digits.slice(1, 4);
    }
    if (digits.length >= 4) {
      result += ')';
    }
    if (digits.length > 4) {
      result += ' ' + digits.slice(4, 7);
    }
    if (digits.length > 7) {
      result += '-' + digits.slice(7, 9);
    }
    if (digits.length > 9) {
      result += '-' + digits.slice(9, 11);
    }
    return result;
  }

  function isValidPhone(value) {
    var digits = digitsOf(value);
    if (digits[0] === '8') {
      digits = '7' + digits.slice(1);
    }
    return digits.length === 11 && digits[0] === '7';
  }

  function bindPhoneInputs() {
    var inputs = document.querySelectorAll('input[type="tel"]');
    Array.prototype.forEach.call(inputs, function (input) {
      input.addEventListener('input', function () {
        var formatted = formatPhone(input.value);
        if (formatted !== input.value) {
          input.value = formatted;
        }
        input.classList.remove('is-invalid');
      });

      input.addEventListener('focus', function () {
        if (!input.value) {
          input.value = '+7 (';
        }
      });

      input.addEventListener('blur', function () {
        if (digitsOf(input.value) === '7') {
          input.value = '';
        }
      });
    });
  }

  /* ---------- Form submission ---------- */

  function formStatus(form, message, type) {
    var status = form.querySelector('.form-status');
    if (!status) {
      return;
    }
    status.className = 'form-status' + (type ? ' is-' + type : '');
    status.textContent = message || '';
  }

  function showSuccess(form) {
    var card = form.closest('.form-card') || form.parentNode;
    var success = card ? card.querySelector('.form-success') : null;

    if (success) {
      form.hidden = true;
      success.classList.add('is-visible');
      var dialog = form.closest('.modal-dialog');
      if (dialog) {
        dialog.scrollTop = 0;
      }
    } else {
      formStatus(form, 'Спасибо! Заявка отправлена — менеджер свяжется с вами.', 'success');
    }
  }

  function collectPayload(form) {
    var data = new FormData(form);
    var payload = {
      _subject: 'GFC Asia — заявка с сайта',
      _template: 'table',
      _captcha: 'false',
      Тип: form.getAttribute('data-form-type') || 'site',
      Имя: data.get('name') || 'Не указано',
      Телефон: data.get('phone') || '',
      Компания: data.get('company') || 'Не указано',
      Роль: data.get('role') || 'Не указано',
      Email: data.get('email') || 'Не указано',
      Комментарий: data.get('comment') || '—',
      Товар: data.get('product') || '—',
      Источник: data.get('source') || 'Сайт GFC Asia',
      Страница: window.location.href,
      Дата: new Date().toLocaleString('ru-RU')
    };
    if (data.get('email')) {
      payload._replyto = data.get('email');
    }
    return payload;
  }

  function handleSubmit(event) {
    event.preventDefault();
    var form = event.currentTarget;
    var phoneInput = form.querySelector('input[name="phone"]');
    var consent = form.querySelector('input[name="consent"]');
    var honeypot = form.querySelector('input[name="_honey"]');
    var submit = form.querySelector('button[type="submit"]');

    if (honeypot && honeypot.value) {
      return;
    }

    if (!phoneInput || !isValidPhone(phoneInput.value)) {
      if (phoneInput) {
        phoneInput.classList.add('is-invalid');
        phoneInput.focus();
      }
      formStatus(form, 'Укажите телефон в формате +7 (___) ___-__-__.', 'error');
      return;
    }

    if (consent && !consent.checked) {
      consent.focus();
      formStatus(form, 'Нужно согласие на обработку персональных данных.', 'error');
      return;
    }

    var payload = collectPayload(form);

    if (submit) {
      submit.disabled = true;
      submit.dataset.originalText = submit.innerHTML;
      submit.textContent = 'Отправляем…';
    }
    formStatus(form, '', '');

    var slowTimer = window.setTimeout(function () {
      formStatus(form, 'Отправка занимает дольше обычного. Подождите ещё немного или позвоните нам: +7 (800) 550-41-83.', 'info');
    }, 12000);

    fetch(FORM_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json'
      },
      body: JSON.stringify(payload)
    })
      .then(function (response) {
        if (!response.ok) {
          throw new Error('HTTP ' + response.status);
        }
        return response.json().catch(function () { return {}; });
      })
      .then(function (data) {
        window.clearTimeout(slowTimer);
        if (data && String(data.success).toLowerCase() === 'false') {
          throw new Error(data.message || 'FormSubmit rejected the request');
        }
        showSuccess(form);
      })
      .catch(function () {
        window.clearTimeout(slowTimer);
        formStatus(
          form,
          'Не удалось отправить заявку. Позвоните нам: +7 (800) 550-41-83 или напишите на apstepina@gmail.com.',
          'error'
        );
      })
      .then(function () {
        if (submit) {
          submit.disabled = false;
          if (submit.dataset.originalText) {
            submit.innerHTML = submit.dataset.originalText;
          }
        }
      });
  }

  function bindForms() {
    var forms = document.querySelectorAll('form[data-lead-form]');
    Array.prototype.forEach.call(forms, function (form) {
      form.addEventListener('submit', handleSubmit);
    });
  }

  /* ---------- Events ---------- */

  function bindEvents() {
    document.addEventListener('click', function (event) {
      var categoryTrigger = event.target.closest('[data-category]');
      if (categoryTrigger) {
        setCategory(categoryTrigger.getAttribute('data-category'), true);
        return;
      }

      var productTrigger = event.target.closest('[data-product]');
      if (productTrigger) {
        var id = productTrigger.getAttribute('data-product');
        var product = productById[id];
        if (product) {
          openProduct(product);
        }
        return;
      }

      var leadTrigger = event.target.closest('[data-open-lead]');
      if (leadTrigger) {
        openLead(null);
        return;
      }

      var closeTrigger = event.target.closest('[data-close-modal]');
      if (closeTrigger) {
        closeModal(document.getElementById(closeTrigger.getAttribute('data-close-modal')));
        return;
      }
    });

    var requestButton = document.getElementById('productModalRequest');
    if (requestButton) {
      requestButton.addEventListener('click', function () {
        var product = productById[requestButton.getAttribute('data-request-product')];
        closeModal(els.productModal);
        openLead(product || null);
      });
    }

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && openModalEl) {
        closeModal(openModalEl);
      }
    });

    if (els.search) {
      var timer = null;
      els.search.addEventListener('input', function () {
        window.clearTimeout(timer);
        timer = window.setTimeout(function () {
          state.query = els.search.value;
          state.visible = PAGE_SIZE;
          renderProducts();
        }, 160);
      });
    }

    if (els.sort) {
      els.sort.addEventListener('change', function () {
        state.sort = els.sort.value;
        state.visible = PAGE_SIZE;
        renderProducts();
      });
    }

    if (els.reset) {
      els.reset.addEventListener('click', function () {
        state.query = '';
        state.category = 'all';
        state.sort = 'default';
        state.visible = PAGE_SIZE;
        if (els.search) { els.search.value = ''; }
        if (els.sort) { els.sort.value = 'default'; }
        Array.prototype.forEach.call(els.pills.querySelectorAll('.pill'), function (pill) {
          pill.classList.toggle('is-active', pill.getAttribute('data-category') === 'all');
        });
        renderProducts();
        if (els.search) { els.search.focus(); }
      });
    }

    if (els.loadMore) {
      els.loadMore.addEventListener('click', function () {
        state.visible += PAGE_SIZE;
        renderProducts();
      });
    }

    if (els.menuToggle && els.nav) {
      els.menuToggle.addEventListener('click', function () {
        var isOpen = els.nav.classList.toggle('is-open');
        els.menuToggle.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
        els.menuToggle.setAttribute('aria-label', isOpen ? 'Закрыть меню' : 'Открыть меню');
      });

      Array.prototype.forEach.call(els.nav.querySelectorAll('a'), function (link) {
        link.addEventListener('click', function () {
          els.nav.classList.remove('is-open');
          els.menuToggle.setAttribute('aria-expanded', 'false');
          els.menuToggle.setAttribute('aria-label', 'Открыть меню');
        });
      });
    }

    if (els.header) {
      var onScroll = function () {
        els.header.classList.toggle('is-scrolled', window.scrollY > 8);
      };
      window.addEventListener('scroll', onScroll, { passive: true });
      onScroll();
    }
  }

  function initReveal() {
    var items = document.querySelectorAll('.reveal');
    if (!('IntersectionObserver' in window) || !items.length) {
      Array.prototype.forEach.call(items, function (item) {
        item.classList.add('is-visible');
      });
      return;
    }

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });

    Array.prototype.forEach.call(items, function (item) {
      observer.observe(item);
    });
  }

  function initMobileBar() {
    var bar = document.querySelector('.mobile-cta');
    var formCard = document.querySelector('.form-card');
    if (!bar || !formCard || !('IntersectionObserver' in window)) {
      return;
    }

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        bar.classList.toggle('is-hidden', entry.isIntersecting);
      });
    }, { threshold: 0.22 });

    observer.observe(formCard);
  }

  function init() {
    renderCategories();
    renderPills();
    renderProducts();
    bindPhoneInputs();
    bindForms();
    bindEvents();
    initReveal();
    initMobileBar();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
