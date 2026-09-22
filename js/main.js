// RESTHETIC HOME DECOR — shared behaviour

document.addEventListener('DOMContentLoaded', () => {
  /* Mobile nav toggle */
  const toggle = document.querySelector('.nav-toggle');
  const nav = document.querySelector('.main-nav');
  if (toggle && nav) {
    toggle.addEventListener('click', () => {
      const isOpen = nav.classList.toggle('open');
      toggle.setAttribute('aria-expanded', String(isOpen));
    });
    nav.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        nav.classList.remove('open');
        toggle.setAttribute('aria-expanded', 'false');
      });
    });
  }

  /* Scroll reveal */
  const revealEls = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && revealEls.length) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.15 }
    );
    revealEls.forEach((el) => observer.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('is-visible'));
  }

  /* Contact form — submits to the server, which sends the email via Resend */
  const form = document.querySelector('#contact-form');
  if (form) {
    const submitBtn = form.querySelector('button[type="submit"]');
    const successEl = document.querySelector('.form-success');
    const errorEl = document.querySelector('#contact-error');

    form.addEventListener('submit', async (e) => {
      e.preventDefault();

      if (errorEl) errorEl.style.display = 'none';
      if (successEl) successEl.classList.remove('visible');

      const payload = {
        name: form.querySelector('#name')?.value.trim(),
        email: form.querySelector('#email')?.value.trim(),
        phone: form.querySelector('#phone')?.value.trim(),
        message: form.querySelector('#message')?.value.trim(),
        // Honeypot — real visitors never see or fill this in.
        company: form.querySelector('#company')?.value,
      };

      if (!payload.name || !payload.email || !payload.message) {
        if (errorEl) {
          errorEl.textContent = 'Please fill in your name, email, and message.';
          errorEl.style.display = 'block';
        }
        return;
      }

      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Sending…';
      }

      try {
        const res = await fetch('/api/contact', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });

        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(data.error || 'Could not send your message.');
        }

        if (successEl) {
          successEl.classList.add('visible');
          successEl.setAttribute('role', 'status');
        }
        form.reset();
      } catch (err) {
        console.error(err);
        if (errorEl) {
          errorEl.textContent = err.message || 'Something went wrong sending your message. Please try again, or reach out via WhatsApp instead.';
          errorEl.style.display = 'block';
        }
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = 'Send message';
        }
      }
    });
  }

  /* Product catalog filtering */
  const filterBtns = document.querySelectorAll('.filter-btn');
  const productCards = document.querySelectorAll('.product-card');
  if (filterBtns.length && productCards.length) {
    filterBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        filterBtns.forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        const category = btn.dataset.filter;
        productCards.forEach((card) => {
          const match = category === 'all' || card.dataset.category === category;
          card.style.display = match ? '' : 'none';
        });
      });
    });
  }

  /* Product catalog filtering */
  const filterBtns = document.querySelectorAll('.filter-btn');
  const productCards = document.querySelectorAll('.product-card');
  if (filterBtns.length && productCards.length) {
    filterBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        filterBtns.forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        const category = btn.dataset.filter;
        productCards.forEach((card) => {
          const match = category === 'all' || card.dataset.category === category;
          card.style.display = match ? '' : 'none';
        });
      });
    });
  }

  /* Footer year */
  const yearEl = document.querySelector('#current-year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();
});
