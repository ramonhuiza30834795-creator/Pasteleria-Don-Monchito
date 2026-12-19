/* ===================================================
   PASTELERÍA DON MONCHITO - INTERACTIVIDAD HOME PAGE
   =================================================== */

document.addEventListener('DOMContentLoaded', () => {

  // 0. MENÚ MÓVIL
  const navToggle = document.getElementById('navToggle');
  const navLinks = document.getElementById('navLinks');

  if (navToggle && navLinks) {
    navToggle.addEventListener('click', () => {
      const isOpen = navLinks.classList.toggle('open');
      navToggle.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    });
  }

  // 1. DESPLAZAMIENTO SUAVE ENTRE SECCIONES
  const anchorLinks = document.querySelectorAll('a[href^="#"]');

  anchorLinks.forEach(link => {
    link.addEventListener('click', function (e) {
      const targetId = this.getAttribute('href');
      if (!targetId || targetId === '#') return;

      const targetSection = document.querySelector(targetId);
      if (targetSection) {
        e.preventDefault();
        targetSection.scrollIntoView({
          behavior: 'smooth',
          block: 'start'
        });

        if (navLinks && navLinks.classList.contains('open')) {
          navLinks.classList.remove('open');
          if (navToggle) navToggle.setAttribute('aria-expanded', 'false');
        }
      }
    });
  });

  // 2. ANIMACIONES DE APARICIÓN AL BAJAR LA PÁGINA (SCROLL REVEAL)
  const revealElements = document.querySelectorAll('.card, .section-title, .hero h1, .hero p, .badge');

  const revealOnScroll = () => {
    const windowHeight = window.innerHeight;
    const elementVisible = 100;

    revealElements.forEach(element => {
      const elementTop = element.getBoundingClientRect().top;
      if (elementTop < windowHeight - elementVisible) {
        element.classList.add('revealed');
      }
    });
  };

  revealElements.forEach(element => {
    element.style.opacity = '0';
    element.style.transform = 'translateY(30px)';
    element.style.transition = 'opacity 0.8s ease-out, transform 0.8s ease-out';
  });

  const styleSheet = document.createElement('style');
  styleSheet.textContent = `
    .revealed {
      opacity: 1 !important;
      transform: translateY(0) !important;
    }
    .product-card.selected-card {
      border: 2px solid #ffc400 !important;
      box-shadow: 0 12px 30px rgba(35, 67, 134, 0.2) !important;
      transform: translateY(-6px) !important;
    }
  `;
  document.head.appendChild(styleSheet);

  window.addEventListener('scroll', revealOnScroll);
  revealOnScroll();

  // 3. SISTEMA DE NOTIFICACIONES FLOTANTES (TOAST)
  const createToastContainer = () => {
    let toast = document.getElementById('home-toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'home-toast';
      toast.style.cssText = `
        position: fixed;
        bottom: 24px;
        right: 24px;
        background-color: #234386;
        color: #ffffff;
        padding: 16px 24px;
        border-radius: 12px;
        box-shadow: 0 10px 30px rgba(0,0,0,0.2);
        font-family: 'Inter', sans-serif;
        font-size: 14px;
        font-weight: 600;
        z-index: 9999;
        opacity: 0;
        transform: translateY(20px);
        transition: all 0.4s cubic-bezier(0.16, 1, 0.3, 1);
        pointer-events: none;
        border-left: 5px solid #ffc400;
      `;
      document.body.appendChild(toast);
    }
    return toast;
  };

  const showNotification = (message) => {
    const toast = createToastContainer();
    toast.textContent = message;
    toast.style.opacity = '1';
    toast.style.transform = 'translateY(0)';

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(20px)';
    }, 3500);
  };

  // 4. SELECCIÓN DE TORTAS EN LA VISTA PREVIA
  const previewButtons = document.querySelectorAll('.product-card .btn-preview');

  previewButtons.forEach(button => {
    button.addEventListener('click', (e) => {
      e.preventDefault();

      document.querySelectorAll('.product-card').forEach(card => {
        card.classList.remove('selected-card');
      });

      const currentCard = button.closest('.product-card');
      if (currentCard) {
        currentCard.classList.add('selected-card');
        const cakeTitle = currentCard.querySelector('h3')?.textContent || 'Torta';
        const depositAmount = currentCard.querySelector('.deposit-row strong')?.textContent || '';

        showNotification(`🎂 ${cakeTitle} — Abono: ${depositAmount}. Abriendo catálogo...`);

        setTimeout(() => {
          window.location.href = 'catalogo.html';
        }, 1200);
      }
    });
  });

});