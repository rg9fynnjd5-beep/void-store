/* VOID STORE - main.js */

(() => {
  const qs = (sel, root = document) => root.querySelector(sel);
  const qsa = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  function initCursorGlow() {
    const cursor = document.createElement('div');
    cursor.className = 'cursor-glow';
    cursor.setAttribute('aria-hidden', 'true');
    document.body.appendChild(cursor);

    let raf = 0;
    const state = { x: 0, y: 0 };

    function move() {
      raf = 0;
      cursor.style.transform = `translate(${state.x}px, ${state.y}px) translate(-50%, -50%)`;
    }

    window.addEventListener('mousemove', (e) => {
      state.x = e.clientX;
      state.y = e.clientY;
      if (!raf) raf = requestAnimationFrame(move);
      cursor.classList.add('visible');
    }, { passive: true });

    window.addEventListener('mouseleave', () => {
      cursor.classList.remove('visible');
    });
  }

  function initRevealOnScroll() {
    const els = qsa('[data-reveal]');
    if (!('IntersectionObserver' in window)) {
      els.forEach((el) => el.classList.add('is-visible'));
      return;
    }

    const io = new IntersectionObserver((entries) => {
      for (const ent of entries) {
        if (ent.isIntersecting) {
          ent.target.classList.add('is-visible');
          io.unobserve(ent.target);
        }
      }
    }, { threshold: 0.12, rootMargin: '0px 0px -10% 0px' });

    els.forEach((el) => io.observe(el));
  }

  async function loadProductsAndRender() {
    const container = qs('#products-grid');
    if (!container) return;

    const params = new URLSearchParams(window.location.search);
    const pageCategory = params.get('category');

    let products = [];
    try {
      const res = await fetch('./data/products.json', { cache: 'no-store' });
      if (!res.ok) throw new Error(`Failed to load products: ${res.status}`);
      products = await res.json();
    } catch (e) {
      container.innerHTML = `
        <div class="glass glow-border rounded-2xl p-6 text-center">
          <div class="neon-text text-xl font-semibold">Could not load products</div>
          <div class="text-sm text-[var(--text-muted)] mt-2">Check /data/products.json</div>
        </div>`;
      return;
    }

    const searchInput = qs('#search-input');
    const categorySelect = qs('#category-select');

    const categories = Array.from(new Set(products.map(p => p.category))).sort();

    if (categorySelect) {
      // Populate category dropdown if empty
      if (categorySelect.options.length <= 1) {
        for (const c of categories) {
          const opt = document.createElement('option');
          opt.value = c;
          opt.textContent = c;
          categorySelect.appendChild(opt);
        }
      }
      if (pageCategory && categories.includes(pageCategory)) {
        categorySelect.value = pageCategory;
      }
    }

    function formatCard(p) {
      const img = p.image || 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(
        `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="500"><defs><linearGradient id="g" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#A855F7" stop-opacity="0.9"/><stop offset="1" stop-color="#7E22CE" stop-opacity="0.9"/></linearGradient></defs><rect width="800" height="500" fill="#05010A"/><rect x="50" y="70" rx="26" ry="26" width="700" height="360" fill="url(#g)" opacity="0.18"/><text x="400" y="260" fill="#C084FC" font-family="Arial" font-size="34" text-anchor="middle">VOID STORE</text><text x="400" y="315" fill="#A1A1AA" font-family="Arial" font-size="18" text-anchor="middle">${escapeHtml(p.name || 'Product')}</text></svg>`
      );

      const price = typeof p.price === 'number' ? `$${p.price.toFixed(2)}` : (p.price ? `$${p.price}` : '—');

      return `
        <article class="card-hover group glass glow-border rounded-2xl p-5 overflow-hidden reveal" data-reveal>
          <div class="relative">
            <div class="aspect-[16/10] rounded-xl overflow-hidden border border-white/10">
              <img loading="lazy" decoding="async" src="${img}" alt="${escapeAttr(p.name || 'Product')}" class="w-full h-full object-cover transform transition-transform duration-300 group-hover:scale-[1.03]" />
            </div>
            <div class="absolute top-3 left-3">
              <span class="inline-flex items-center rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-[var(--text-muted)] backdrop-blur">${escapeHtml(p.category || '')}</span>
            </div>
          </div>

          <div class="mt-4">
            <h3 class="text-lg font-semibold neon-text">${escapeHtml(p.name || '')}</h3>
            <p class="text-sm text-[var(--text-muted)] mt-2 leading-relaxed">${escapeHtml(p.description || '')}</p>
            <div class="mt-4 flex items-center justify-between">
              <div class="text-xl font-bold">${price}</div>
              <a href="#" class="btn-neon inline-flex items-center justify-center rounded-xl px-4 py-2 text-sm font-semibold transition active:scale-[0.99]" data-buy="${escapeAttr(p.id || p.name || '')}">
                Buy Now
              </a>
            </div>
          </div>
        </article>
      `;
    }

    function escapeHtml(str) {
      return String(str).replace(/[&<>"']/g, (ch) => ({
        '&': '&amp;', '<': '<', '>': '>', '"': '"', "'": '&#39;'
      }[ch]));
    }

    function escapeAttr(str) {
      return escapeHtml(str).replace(/\s+/g, ' ').trim();
    }

    const buyModal = qs('#buy-modal');
    const buyModalTitle = qs('#buy-modal-title');
    const buyModalBody = qs('#buy-modal-body');

    function openBuyModal(product) {
      if (!buyModal) return;
      if (buyModalTitle) buyModalTitle.textContent = product.name || 'Product';
      if (buyModalBody) buyModalBody.innerHTML = `
        <div class="text-[var(--text-muted)] text-sm">Category: <span class="text-white">${escapeHtml(product.category || '')}</span></div>
        <div class="mt-3 text-sm"><span class="text-[var(--text-muted)]">Price:</span> <span class="font-semibold text-white">${escapeHtml(product.priceText || (typeof product.price === 'number' ? `$${product.price.toFixed(2)}` : (product.price ? `$${product.price}` : '—')))}</span></div>
        <div class="mt-4 text-[var(--text-muted)] leading-relaxed">This is a front-end demo. Hook this button to your checkout/DM flow on your real marketplace.</div>
      `;

      const closeBtn = qs('#buy-modal-close');
      if (closeBtn) closeBtn.focus();
      buyModal.classList.remove('hidden');
      buyModal.classList.add('flex');
      document.documentElement.style.overflow = 'hidden';
    }

    function closeBuyModal() {
      if (!buyModal) return;
      buyModal.classList.add('hidden');
      buyModal.classList.remove('flex');
      document.documentElement.style.overflow = '';
    }

    // Attach buy handler
    container.addEventListener('click', (e) => {
      const a = e.target.closest('a[data-buy]');
      if (!a) return;
      e.preventDefault();
      const key = a.getAttribute('data-buy');
      const product = products.find(p => String(p.id || p.name || '') === key);
      if (product) openBuyModal({
        ...product,
        priceText: typeof product.price === 'number' ? `$${product.price.toFixed(2)}` : (product.price ? `$${product.price}` : '—')
      });
    });

    const closeBtn = qs('#buy-modal-close');
    const overlay = qs('#buy-modal-overlay');
    if (closeBtn) closeBtn.addEventListener('click', closeBuyModal);
    if (overlay) overlay.addEventListener('click', closeBuyModal);
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeBuyModal();
    });

    // Ensure categories exist
    let activeCategory = categorySelect?.value || 'All';
    let activeQuery = searchInput?.value || '';

    function applyFiltersAndRender() {
      activeCategory = categorySelect?.value || 'All';
      activeQuery = (searchInput?.value || '').trim().toLowerCase();

      let filtered = products.slice();

      if (activeCategory && activeCategory !== 'All') {
        filtered = filtered.filter(p => p.category === activeCategory);
      }

      if (activeQuery) {
        filtered = filtered.filter(p => {
          const hay = `${p.name || ''} ${p.description || ''} ${p.category || ''}`.toLowerCase();
          return hay.includes(activeQuery);
        });
      }

      if (!filtered.length) {
        container.innerHTML = `
          <div class="glass glow-border rounded-2xl p-6 text-center">
            <div class="neon-text text-xl font-semibold">No matches found</div>
            <div class="text-sm text-[var(--text-muted)] mt-2">Try a different keyword or category.</div>
          </div>`;
        return;
      }

      container.innerHTML = filtered.map(formatCard).join('');

      // Re-run reveal
      initRevealOnScroll();
    }

    if (searchInput) {
      let t = 0;
      searchInput.addEventListener('input', () => {
        clearTimeout(t);
        t = setTimeout(applyFiltersAndRender, 120);
      });
    }

    if (categorySelect) {
      categorySelect.addEventListener('change', applyFiltersAndRender);
    }

    applyFiltersAndRender();
  }

  function initFAQAccordion() {
    const accordions = qsa('[data-accordion]');
    if (!accordions.length) return;

    accordions.forEach((acc) => {
      const items = qsa('[data-accordion-item]', acc);
      items.forEach((item) => {
        const btn = qs('[data-accordion-button]', item);
        const panel = qs('[data-accordion-panel]', item);
        if (!btn || !panel) return;

        btn.setAttribute('aria-expanded', 'false');
        panel.hidden = true;

        btn.addEventListener('click', () => {
          const expanded = btn.getAttribute('aria-expanded') === 'true';

          // Close others
          items.forEach((it) => {
            const b = qs('[data-accordion-button]', it);
            const p = qs('[data-accordion-panel]', it);
            if (!b || !p || b === btn) return;
            b.setAttribute('aria-expanded', 'false');
            p.hidden = true;
            p.style.maxHeight = null;
          });

          btn.setAttribute('aria-expanded', String(!expanded));
          panel.hidden = expanded;

          if (!expanded) {
            panel.hidden = false;
            panel.style.maxHeight = panel.scrollHeight + 'px';
            panel.classList.add('opacity-100');
          } else {
            panel.style.maxHeight = null;
          }
        });
      });
    });
  }

  function initContactForm() {
    const form = qs('#contact-form');
    if (!form) return;

    const status = qs('#contact-form-status');

    form.addEventListener('submit', (e) => {
      e.preventDefault();

      const name = qs('#contact-name', form)?.value?.trim() || '';
      const email = qs('#contact-email', form)?.value?.trim() || '';
      const subject = qs('#contact-subject', form)?.value?.trim() || '';
      const message = qs('#contact-message', form)?.value?.trim() || '';

      // Basic validation
      if (!name || !email || !message) {
        status.innerHTML = `
          <div class="text-red-300 text-sm">Please fill required fields: Name, Email, and Message.</div>
        `;
        return;
      }

      // Front-end only: simulate success and provide copyable payload
      const payload = {
        name,
        email,
        subject,
        message,
        timestamp: new Date().toISOString()
      };

      status.innerHTML = `
        <div class="neon-text text-sm font-semibold">Message queued (demo)</div>
        <div class="text-[var(--text-muted)] text-sm mt-1">Copy the message payload and send it via your preferred channel.</div>
        <textarea class="mt-3 w-full h-32 rounded-xl border border-white/10 bg-white/5 p-3 text-xs text-white" readonly>${escapeHtml(JSON.stringify(payload, null, 2))}</textarea>
        <div class="mt-3 flex flex-wrap gap-2">
          <button type="button" class="btn-neon rounded-xl px-4 py-2 text-xs font-semibold" id="copy-payload">Copy Payload</button>
          <a href="https://discord.gg/PJMxVDtaJY" target="_blank" class="btn-neon rounded-xl px-4 py-2 text-xs font-semibold">Contact via Discord</a>
        </div>
      `;

      const copyBtn = qs('#copy-payload', status);
      if (copyBtn) {
        copyBtn.addEventListener('click', async () => {
          try {
            await navigator.clipboard.writeText(JSON.stringify(payload, null, 2));
            copyBtn.textContent = 'Copied!';
          } catch {
            copyBtn.textContent = 'Copy failed';
          }
        });
      }
    });

    function escapeHtml(str) {
      return String(str).replace(/[&<>"']/g, (ch) => ({
        '&': '&amp;', '<': '<', '>': '>', '"': '"', "'": '&#39;'
      }[ch]));
    }
  }

  function initNavMobileMenu() {
    const menuBtn = qs('#mobile-menu-btn');
    const menu = qs('#mobile-menu');
    if (!menuBtn || !menu) return;

    menuBtn.addEventListener('click', () => {
      const isOpen = menuBtn.getAttribute('aria-expanded') === 'true';
      menuBtn.setAttribute('aria-expanded', String(!isOpen));
      menu.classList.toggle('hidden', isOpen);
    });

    // Close on link click
    qsa('a[href]', menu).forEach((a) => {
      a.addEventListener('click', () => {
        menuBtn.setAttribute('aria-expanded', 'false');
        menu.classList.add('hidden');
      });
    });
  }

  function initDiscordQuickActions() {
    const links = qsa('a[data-discord]');
    links.forEach((a) => {
      a.addEventListener('click', () => {
        a.setAttribute('rel', 'noopener');
      });
    });
  }

  function initLoadingTransition() {
    const loading = qs('#app-loading');
    if (!loading) return;

    window.addEventListener('load', () => {
      loading.classList.add('hidden');
    });
  }

  function initScrollTopButton() {
    const btn = qs('#scroll-top');
    if (!btn) return;

    window.addEventListener('scroll', () => {
      btn.classList.toggle('opacity-100', window.scrollY > 600);
      btn.classList.toggle('pointer-events-none', window.scrollY <= 600);
    }, { passive: true });

    btn.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  // Bootstrap
  document.addEventListener('DOMContentLoaded', () => {
    initLoadingTransition();
    initNavMobileMenu();
    initDiscordQuickActions();
    initRevealOnScroll();
    initCursorGlow();
    initFAQAccordion();
    initContactForm();
    initScrollTopButton();

    loadProductsAndRender();
  });
})();

