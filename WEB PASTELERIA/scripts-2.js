(function () {
  const DEPOSIT_RATE = 0.4;
  const IVA_RATE = 0.16;
  const DEFAULT_BCV = 40.00;

  let tasaBCV = DEFAULT_BCV;

  const $ = id => document.getElementById(id);

  function formatBs(usd) {
    const bs = Number(usd || 0) * tasaBCV;
    return "Bs. " + bs.toLocaleString("es-VE", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
  }

  function moneyUSD(n) {
    return "$" + Number(n || 0).toFixed(2);
  }

  // --- Tasa BCV automática ---
  async function loadBCVRate() {
    try {
      const cached = JSON.parse(localStorage.getItem("bcv_cache") || "null");
      if (cached && Date.now() - cached.ts < 3600000 && cached.rate) {
        tasaBCV = Number(cached.rate);
        updateBCVUI(cached.date || "");
        updateAllPrices();
        return;
      }

      const res = await fetch("https://ve.dolarapi.com/v1/dolares/oficial");
      const data = await res.json();
      const rate = Number(data.promedio || data.venta || DEFAULT_BCV);

      if (rate > 0) {
        tasaBCV = rate;
        const dateStr = data.fechaActualizacion
          ? new Date(data.fechaActualizacion).toLocaleString("es-VE")
          : new Date().toLocaleString("es-VE");
        localStorage.setItem("bcv_cache", JSON.stringify({ rate, date: dateStr, ts: Date.now() }));
        updateBCVUI(dateStr);
      }
    } catch (e) {
      console.warn("No se pudo obtener tasa BCV, usando respaldo:", e);
      const cached = JSON.parse(localStorage.getItem("bcv_cache") || "null");
      if (cached && cached.rate) tasaBCV = Number(cached.rate);
      updateBCVUI("Tasa local");
    } finally {
      updateAllPrices();
    }
  }

  function updateBCVUI(dateText) {
    const rateEl = $("bcvRateDisplay");
    const dateEl = $("bcvDateDisplay");
    if (rateEl) {
      rateEl.textContent = "Bs. " + tasaBCV.toLocaleString("es-VE", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
      });
    }
    if (dateEl) dateEl.textContent = dateText ? `(${dateText})` : "";
  }

  const refreshBtn = $("refreshBcvBtn");
  if (refreshBtn) {
    refreshBtn.addEventListener("click", () => {
      localStorage.removeItem("bcv_cache");
      loadBCVRate();
    });
  }

  // --- Filtros ---
  const tabs = document.querySelectorAll(".tab-btn");
  const cards = document.querySelectorAll("#catalogGrid .product-card");

  tabs.forEach(tab => {
    tab.addEventListener("click", () => {
      tabs.forEach(t => t.classList.remove("active"));
      tab.classList.add("active");
      const cat = tab.dataset.category;
      cards.forEach(card => {
        card.hidden = cat !== "all" && card.dataset.category !== cat;
      });
    });
  });

  // --- Actualizar precios por tarjeta ---
  function calculateCardPrice(card) {
    const tipo = card.dataset.tipo;
    let priceUSD = 0;

    if (tipo === "peso") {
      const priceKg = parseFloat(card.dataset.priceKg || "0");
      const gramsInput = card.querySelector(".custom-grams");
      const grams = Math.max(50, parseInt(gramsInput?.value || "1000", 10));
      priceUSD = priceKg * (grams / 1000);
    } else {
      priceUSD = parseFloat(card.dataset.price || "0");
    }

    const depositUSD = priceUSD * DEPOSIT_RATE;

    const elUsd = card.querySelector(".price-usd");
    const elBs = card.querySelector(".price-bs");
    const elDepUsd = card.querySelector(".deposit-usd");
    const elDepBs = card.querySelector(".deposit-bs");

    if (elUsd) elUsd.textContent = moneyUSD(priceUSD);
    if (elBs) elBs.textContent = formatBs(priceUSD);
    if (elDepUsd) elDepUsd.textContent = moneyUSD(depositUSD);
    if (elDepBs) elDepBs.textContent = formatBs(depositUSD);

    return { priceUSD, depositUSD };
  }

  function updateAllPrices() {
    cards.forEach(card => calculateCardPrice(card));
  }

  // Eventos en weight-selector de cada tarjeta
  cards.forEach(card => {
    const weightBtns = card.querySelectorAll(".weight-btn");
    const gramsInput = card.querySelector(".custom-grams");

    weightBtns.forEach(btn => {
      btn.addEventListener("click", () => {
        weightBtns.forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        if (gramsInput) {
          gramsInput.value = btn.dataset.grams;
        }
        calculateCardPrice(card);
      });
    });

    if (gramsInput) {
      gramsInput.addEventListener("input", () => {
        const val = parseInt(gramsInput.value || "0", 10);
        weightBtns.forEach(b => {
          b.classList.toggle("active", parseInt(b.dataset.grams, 10) === val);
        });
        calculateCardPrice(card);
      });
    }
  });

  // --- Modal ---
  const modal = $("orderModal");
  const closeBtn = $("modalClose");
  const form = $("orderForm");
  const qtyInput = $("orderQty");
  const dateInput = $("orderDate");
  const modalWeightGroup = $("modalWeightGroup");
  const modalCustomGrams = $("modalCustomGrams");

  let currentProduct = null; // { name, tipo, priceKg, priceUnit, grams }

  function openModal(card) {
    const tipo = card.dataset.tipo;
    const name = card.dataset.name;
    const gramsInput = card.querySelector(".custom-grams");
    const grams = gramsInput ? parseInt(gramsInput.value || "1000", 10) : 1000;

    currentProduct = {
      name,
      tipo,
      priceKg: parseFloat(card.dataset.priceKg || "0"),
      priceUnit: parseFloat(card.dataset.price || "0"),
      grams
    };

    $("modalProductName").textContent = name;
    qtyInput.value = 1;

    if (tipo === "peso") {
      modalWeightGroup.classList.remove("hidden");
      modalCustomGrams.value = grams;
      const modalWeightBtns = modalWeightGroup.querySelectorAll(".weight-btn");
      modalWeightBtns.forEach(b => {
        b.classList.toggle("active", parseInt(b.dataset.grams, 10) === grams);
      });
    } else {
      modalWeightGroup.classList.add("hidden");
    }

    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    dateInput.min = tomorrow.toISOString().split("T")[0];
    if (!dateInput.value) dateInput.value = dateInput.min;

    updateModalSummary();
    modal.classList.add("open");
    modal.setAttribute("aria-hidden", "false");
  }

  function closeModal() {
    modal.classList.remove("open");
    modal.setAttribute("aria-hidden", "true");
    form.reset();
  }

  function getCurrentUnitPriceUSD() {
    if (!currentProduct) return 0;
    if (currentProduct.tipo === "peso") {
      const g = Math.max(50, parseInt(modalCustomGrams?.value || currentProduct.grams || "1000", 10));
      currentProduct.grams = g;
      return currentProduct.priceKg * (g / 1000);
    }
    return currentProduct.priceUnit;
  }

  function updateModalSummary() {
    if (!currentProduct) return;
    const qty = Math.max(1, parseInt(qtyInput.value) || 1);
    const unitUSD = getCurrentUnitPriceUSD();
    const totalUSD = unitUSD * qty;
    const depositUSD = totalUSD * DEPOSIT_RATE;

    const label = currentProduct.tipo === "peso"
      ? `${currentProduct.name} (${currentProduct.grams}g) x ${qty}`
      : `${currentProduct.name} x ${qty}`;

    $("sumProduct").textContent = label;
    $("sumTotal").textContent = moneyUSD(totalUSD);
    $("sumTotalBs").textContent = formatBs(totalUSD);
    $("sumDeposit").textContent = moneyUSD(depositUSD);
    $("sumDepositBs").textContent = formatBs(depositUSD);
  }

  // Eventos weight dentro del modal
  if (modalWeightGroup) {
    const modalWeightBtns = modalWeightGroup.querySelectorAll(".weight-btn");
    modalWeightBtns.forEach(btn => {
      btn.addEventListener("click", () => {
        modalWeightBtns.forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        modalCustomGrams.value = btn.dataset.grams;
        updateModalSummary();
      });
    });

    modalCustomGrams.addEventListener("input", () => {
      const val = parseInt(modalCustomGrams.value || "0", 10);
      modalWeightBtns.forEach(b => {
        b.classList.toggle("active", parseInt(b.dataset.grams, 10) === val);
      });
      updateModalSummary();
    });
  }

  qtyInput?.addEventListener("input", updateModalSummary);

  // Abrir modal al pulsar Seleccionar en tarjeta
  document.querySelectorAll(".btn-select-product").forEach(btn => {
    btn.addEventListener("click", () => {
      const card = btn.closest(".product-card");
      if (card) openModal(card);
    });
  });

  closeBtn?.addEventListener("click", closeModal);
  modal?.addEventListener("click", e => { if (e.target === modal) closeModal(); });
  document.addEventListener("keydown", e => { if (e.key === "Escape") closeModal(); });

  // Enviar a pagos.html
  form?.addEventListener("submit", e => {
    e.preventDefault();

    const name = $("orderName")?.value.trim();
    const phone = $("orderPhone")?.value.trim();
    const date = dateInput?.value;
    const notes = $("orderNotes")?.value.trim() || "";

    if (!date || !name || !phone) {
      alert("Por favor completa fecha, nombre y teléfono.");
      return;
    }

    const qty = Math.max(1, parseInt(qtyInput.value) || 1);
    const unitUSD = getCurrentUnitPriceUSD();
    const totalUSD = unitUSD * qty;

    const presentation = currentProduct.tipo === "peso" ? `${currentProduct.grams}g` : "Und.";

    const cartData = [
      {
        name: currentProduct.name,
        presentation,
        grams: currentProduct.tipo === "peso" ? currentProduct.grams : null,
        price: Number(unitUSD.toFixed(2)),
        qty: qty
      }
    ];

    const orderMeta = {
      date,
      name,
      phone,
      notes,
      tasaBCV
    };

    localStorage.setItem("cartData", JSON.stringify(cartData));
    localStorage.setItem("orderMeta", JSON.stringify(orderMeta));

    closeModal();
    window.location.href = "pagos.html";
  });

  // Inicializar
  loadBCVRate();
})();