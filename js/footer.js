// Injects the shared site footer into #site-footer on every page.
(function () {
  const target = document.getElementById('site-footer');
  if (!target) return;

  target.innerHTML = `
    <div class="wrap">
      <div class="footer-grid">
        <div>
          <div class="brand-line">
            <img src="images/resthetic-logo.png" alt="Resthetic Home Decor emblem">
            <h4>Resthetic</h4>
          </div>
          <p>Curated home decor for South African homes. Now this is home.</p>
        </div>
        <div class="footer-col">
          <h5>Explore</h5>
          <ul>
            <li><a href="index.html">Home</a></li>
            <li><a href="products.html">Shop</a></li>
            <li><a href="finds.html">Finds</a></li>
            <li><a href="about.html">About</a></li>
            <li><a href="contact.html">Contact</a></li>
          </ul>
        </div>
        <div class="footer-col">
          <h5>Get in touch</h5>
          <ul>
            <li><a href="contact.html">Contact form</a></li>
            <li><a href="mailto:hello@resthetic.co.za">hello@resthetic.co.za</a></li>
            <li><a href="tel:+27833884426">083 388 4426</a></li>
            <li style="opacity:.85;">1787 Mogoai Cres, Munsieville,<br>Krugersdorp, 1775</li>
          </ul>
        </div>
      </div>
      <div class="footer-bottom">
        <span>&copy; <span id="current-year"></span> Resthetic Home Decor. All rights reserved.</span>
        <span><a href="https://wa.me/27672832856" target="_blank" rel="noopener noreferrer" class="credit-link">Powered by Obakeng_Creations</a></span>
      </div>
    </div>
  `;
})();
