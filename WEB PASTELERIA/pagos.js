(function () {
  const WHATSAPP_NUMBER = "584246676911"; // ⚠️ CAMBIA POR TU WHATSAPP REAL
  const BACKUP_URL = "https://script.google.com/macros/s/AKfycbzuXBQaHAmYhGe4tYLWMJgoAkq6m9g-iTONzIuhIXC-z5VUU1Hh4wY-Lb_D7YBVfSZB/exec";
  const DEPOSIT_RATE = 0.4;
  const IVA_RATE = 0.16;
  const DEFAULT_BCV = 40.00;

  const BUSINESS_NAME = "PASTELERÍA DON MONCHITO";
  const BUSINESS_RIF = "V-30834795";
  const BUSINESS_PHONE = "0424-6676911";
  const BUSINESS_ADDRESS = "Venezuela · Pedidos por encargo";
  const BUSINESS_EMAIL = "ramonhuiza30834795@gmail.com";

  const $ = id => document.getElementById(id);
  const money = n => "$" + Number(n || 0).toFixed(2);

  let tasaBCV = DEFAULT_BCV;

  function moneyBs(usdAmount) {
    const bs = Number(usdAmount || 0) * tasaBCV;
    return "Bs. " + bs.toLocaleString("es-VE", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
  }

  function showToast(msg) {
    const toast = $("toast");
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add("show");
    setTimeout(() => toast.classList.remove("show"), 3000);
  }

  // --- Cargar carrito y meta ---
  let cart = [];
  let meta = {};
  try {
    cart = JSON.parse(localStorage.getItem("cartData") || "[]");
    meta = JSON.parse(localStorage.getItem("orderMeta") || "{}");
  } catch (e) {
    cart = [];
    meta = {};
  }

  if (!Array.isArray(cart) || cart.length === 0) {
    setTimeout(() => {
      alert("No hay productos en tu pedido. Serás redirigido al catálogo.");
      window.location.href = "catalogo.html";
    }, 200);
  }

  // --- Tasa BCV ---
  async function loadBCVRate() {
    try {
      const res = await fetch("https://ve.dolarapi.com/v1/dolares/oficial");
      const data = await res.json();
      const rate = Number(data.promedio || data.venta || DEFAULT_BCV);
      if (rate > 0) {
        tasaBCV = rate;
        const dateStr = data.fechaActualizacion
          ? new Date(data.fechaActualizacion).toLocaleString("es-VE")
          : new Date().toLocaleString("es-VE");
        if ($("bcvRateDisplay")) {
          $("bcvRateDisplay").textContent = "Bs. " + tasaBCV.toLocaleString("es-VE", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
          });
        }
        if ($("bcvDateDisplay")) $("bcvDateDisplay").textContent = `(${dateStr})`;
      }
    } catch (e) {
      console.warn("Tasa BCV no disponible, usando respaldo:", e);
      if ($("bcvRateDisplay")) $("bcvRateDisplay").textContent = "Bs. " + tasaBCV.toFixed(2);
    } finally {
      renderSummary();
    }
  }

  $("refreshBcvBtn")?.addEventListener("click", loadBCVRate);

  // --- Prellenar datos ---
  if ($("orderDate") && meta.date) $("orderDate").value = meta.date;
  if ($("orderName") && meta.name) $("orderName").value = meta.name;
  if ($("orderPhone") && meta.phone) $("orderPhone").value = meta.phone;
  if ($("orderNotes") && meta.notes) $("orderNotes").value = meta.notes;

  const orderDate = $("orderDate");
  if (orderDate) {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const minDate = tomorrow.toISOString().split("T")[0];
    orderDate.min = minDate;
    if (!orderDate.value) orderDate.value = minDate;
  }

  // --- Totales ---
  function getTotals() {
    const total = cart.reduce(
      (sum, item) => sum + Number(item.price) * Number(item.qty || item.quantity || 1),
      0
    );
    const deposit = total * DEPOSIT_RATE;
    const balance = total - deposit;
    const base = total / (1 + IVA_RATE);
    const iva = total - base;

    return {
      total,
      deposit,
      balance,
      base,
      iva,
      totalBs: total * tasaBCV,
      depositBs: deposit * tasaBCV,
      balanceBs: balance * tasaBCV,
      baseBs: base * tasaBCV,
      ivaBs: iva * tasaBCV
    };
  }

  function renderSummary() {
    const itemsContainer = $("orderSummaryItems");
    if (itemsContainer) {
      itemsContainer.innerHTML = cart.map(item => {
        const qty = Number(item.qty || item.quantity || 1);
        const pres = item.presentation ? ` (${item.presentation})` : "";
        return `
          <div class="checkout-item-row">
            <span>${qty} × ${item.name}${pres}</span>
            <strong>${money(item.price * qty)}</strong>
          </div>
        `;
      }).join("");
    }

    const t = getTotals();
    if ($("orderBaseUSD")) $("orderBaseUSD").textContent = money(t.base);
    if ($("orderIvaUSD")) $("orderIvaUSD").textContent = money(t.iva);
    if ($("orderTotal")) $("orderTotal").textContent = money(t.total);
    if ($("orderBaseBs")) $("orderBaseBs").textContent = moneyBs(t.base);
    if ($("orderIvaBs")) $("orderIvaBs").textContent = moneyBs(t.iva);
    if ($("orderTotalBs")) $("orderTotalBs").textContent = moneyBs(t.total);
    if ($("orderDeposit")) $("orderDeposit").textContent = money(t.deposit);
    if ($("orderDepositBs")) $("orderDepositBs").textContent = moneyBs(t.deposit);
    if ($("orderBalance")) $("orderBalance").textContent = money(t.balance);
    if ($("orderBalanceBs")) $("orderBalanceBs").textContent = moneyBs(t.balance);
    if ($("paymentAmountDisplay")) $("paymentAmountDisplay").textContent = money(t.deposit);
    if ($("paymentAmountBsDisplay")) $("paymentAmountBsDisplay").textContent = moneyBs(t.deposit);
    if ($("pmAmountBs")) $("pmAmountBs").textContent = moneyBs(t.deposit);
  }

  // --- Tabs métodos ---
  const metodoTabs = document.querySelectorAll(".metodos-tabs .tab-btn");
  metodoTabs.forEach(tab => {
    tab.addEventListener("click", () => {
      metodoTabs.forEach(t => t.classList.remove("active"));
      tab.classList.add("active");
      document.querySelectorAll(".metodo-content").forEach(c => c.classList.remove("active"));
      const content = $(tab.dataset.metodo);
      if (content) content.classList.add("active");
    });
  });

  // --- Copiar ---
  document.querySelectorAll(".btn-copy").forEach(btn => {
    btn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(btn.dataset.copy);
        showToast("✅ Copiado al portapapeles");
      } catch {
        showToast("No se pudo copiar");
      }
    });
  });

  // --- Dropzone ---
  const dropzone = $("dropzone");
  const fileInput = $("fileInput");
  const dropzoneContent = $("dropzoneContent");
  const previewContainer = $("previewContainer");
  let uploadedFile = null;

  function handleFile(file) {
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      showToast("⚠️ El archivo es muy grande (máx 5MB)");
      return;
    }
    uploadedFile = file;
    previewContainer.innerHTML = "";
    if (file.type.startsWith("image/")) {
      const reader = new FileReader();
      reader.onload = e => {
        previewContainer.innerHTML = `<img src="${e.target.result}" alt="Comprobante">`;
      };
      reader.readAsDataURL(file);
    } else {
      previewContainer.innerHTML = `<span class="file-name">📄 ${file.name}</span>`;
    }
    dropzoneContent.style.display = "none";
  }

  if (dropzone && fileInput) {
    dropzone.addEventListener("click", () => fileInput.click());
    fileInput.addEventListener("change", e => handleFile(e.target.files[0]));
    dropzone.addEventListener("dragover", e => { e.preventDefault(); dropzone.classList.add("dragover"); });
    dropzone.addEventListener("dragleave", () => dropzone.classList.remove("dragover"));
    dropzone.addEventListener("drop", e => {
      e.preventDefault();
      dropzone.classList.remove("dragover");
      handleFile(e.dataTransfer.files[0]);
    });
  }

  // --- Logo para PDF (CORREGIDO PARA FILE:// Y RESPALDO DM) ---
  function generateFallbackLogoDataURL() {
    const size = 320;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");

    // Fondo crema/blanco
    ctx.fillStyle = "#fbf9f6";
    ctx.fillRect(0, 0, size, size);

    // Batidor azul (izquierda)
    ctx.strokeStyle = "#234386";
    ctx.fillStyle = "#234386";
    ctx.lineWidth = 10;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(110, 165);
    ctx.lineTo(110, 250);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(110, 125, 30, 48, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(110, 77);
    ctx.lineTo(110, 173);
    ctx.stroke();

    // Letras DM negras/índigo
    ctx.fillStyle = "#000000";
    ctx.font = "bold 150px Georgia, serif";
    ctx.fillText("D", 105, 235);
    ctx.fillText("M", 160, 235);

    // Detalle dorado
    ctx.strokeStyle = "#ffc400";
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(175, 160, 95, 0, Math.PI * 2);
    ctx.stroke();

    return { dataURL: canvas.toDataURL("image/png"), format: "PNG" };
  }

  function loadLogoDataURL() {
    return new Promise(resolve => {
      // 1) Si existe logo-base64.js cargado
      if (window.LOGO_BASE64 && window.LOGO_BASE64.startsWith("data:image")) {
        return resolve({
          dataURL: window.LOGO_BASE64,
          format: window.LOGO_BASE64.includes("image/jpeg") ? "JPEG" : "PNG"
        });
      }

      const candidates = [
        "imagenes/logo-completo.png",
        "imagenes/logo.png",
        "imagenes/apple-touch-icon.png",
        "imagenes/android-chrome-192x192.png",
        "imagenes/favicon-32x32.png"
      ];

      let idx = 0;

      function tryNext() {
        if (idx >= candidates.length) {
          // Respaldo garantizado dibujado en canvas
          return resolve(generateFallbackLogoDataURL());
        }

        const img = new Image();
        // No usar crossOrigin en file:// porque bloquea la carga local
        if (window.location.protocol.startsWith("http")) {
          img.crossOrigin = "anonymous";
        }

        img.onload = () => {
          try {
            const size = 320;
            const canvas = document.createElement("canvas");
            canvas.width = size;
            canvas.height = size;
            const ctx = canvas.getContext("2d");

            ctx.fillStyle = "#ffffff";
            ctx.fillRect(0, 0, size, size);

            const ratio = Math.min(size / img.naturalWidth, size / img.naturalHeight);
            const w = img.naturalWidth * ratio;
            const h = img.naturalHeight * ratio;
            const x = (size - w) / 2;
            const y = (size - h) / 2;

            ctx.drawImage(img, x, y, w, h);
            const dataURL = canvas.toDataURL("image/png");
            resolve({ dataURL, format: "PNG" });
          } catch (err) {
            // Si el navegador bloquea toDataURL en file://, usar respaldo vectorial
            resolve(generateFallbackLogoDataURL());
          }
        };

        img.onerror = () => {
          idx++;
          tryNext();
        };

        img.src = candidates[idx];
      }

      tryNext();
    });
  }

  function getNextInvoiceNumbers() {
    let counter = parseInt(localStorage.getItem("dm_invoice_counter") || "0", 10) + 1;
    localStorage.setItem("dm_invoice_counter", String(counter));
    return {
      docNumber: String(counter).padStart(8, "0"),
      controlNumber: "00-" + String(counter).padStart(6, "0")
    };
  }

  // --- Generar PDF Factura ---
  async function generateInvoice(orderData, paymentData) {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ unit: "mm", format: "a4" });

    const { docNumber, controlNumber } = getNextInvoiceNumbers();
    const now = new Date();
    const today = now.toLocaleDateString("es-VE");
    const timeStr = now.toLocaleTimeString("es-VE");

    const indigo = [35, 67, 134];
    const gold = [255, 196, 0];
    const cream = [251, 249, 246];
    const dark = [25, 25, 25];

    // Cabecera
    doc.setFillColor(...indigo);
    doc.rect(0, 0, 210, 34, "F");

    const logo = await loadLogoDataURL();
    if (logo && logo.dataURL) {
      doc.setFillColor(255, 255, 255);
      doc.roundedRect(14, 6, 22, 22, 3, 3, "F");
      doc.addImage(logo.dataURL, logo.format || "PNG", 16, 8, 18, 18);
    }

    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(14);
    doc.text(BUSINESS_NAME, logo ? 40 : 15, 14);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.text(`RIF: ${BUSINESS_RIF}`, logo ? 40 : 15, 20);
    doc.text(`${BUSINESS_ADDRESS} · Tel: ${BUSINESS_PHONE}`, logo ? 40 : 15, 25);
    doc.text(`Correo: ${BUSINESS_EMAIL}`, logo ? 40 : 15, 30);

    doc.setFillColor(...gold);
    doc.roundedRect(145, 6, 52, 22, 3, 3, "F");
    doc.setTextColor(...indigo);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.text("FACTURA / ABONO", 171, 13, { align: "center" });
    doc.setFontSize(8.5);
    doc.text(`N° Doc: ${docNumber}`, 171, 19, { align: "center" });
    doc.text(`Control: ${controlNumber}`, 171, 24.5, { align: "center" });

    doc.setTextColor(...dark);
    doc.setFontSize(8.5);
    doc.setFont("helvetica", "normal");
    doc.text(`Fecha de emisión: ${today}`, 14, 42);
    doc.text(`Hora: ${timeStr}`, 14, 46.5);
    doc.text(`Tasa BCV: Bs. ${tasaBCV.toLocaleString("es-VE", { minimumFractionDigits: 2 })}`, 80, 42);
    doc.text(`Condición: ABONO 40%`, 80, 46.5);

    // Datos del cliente
    let y = 52;
    doc.setFillColor(...cream);
    doc.setDrawColor(...indigo);
    doc.roundedRect(14, y, 182, 32, 2, 2, "FD");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.5);
    doc.setTextColor(...indigo);
    doc.text("DATOS DEL CLIENTE Y ENTREGA", 18, y + 5.5);
    doc.setDrawColor(200, 200, 200);
    doc.line(14, y + 8, 196, y + 8);

    doc.setTextColor(...dark);
    doc.setFont("helvetica", "bold");
    doc.text("Nombre o Razón Social:", 18, y + 14);
    doc.text("RIF / Cédula:", 110, y + 14);
    doc.setFont("helvetica", "normal");
    doc.text(paymentData.name || "—", 58, y + 14);
    doc.text(paymentData.cedula || "—", 140, y + 14);

    doc.setFont("helvetica", "bold");
    doc.text("Teléfono:", 18, y + 20);
    doc.text("Fecha de entrega:", 110, y + 20);
    doc.setFont("helvetica", "normal");
    doc.text(paymentData.phone || "—", 40, y + 20);
    doc.text(`${orderData.date || "—"} ${orderData.time || ""}`, 147, y + 20);

    doc.setFont("helvetica", "bold");
    doc.text("Tipo de entrega:", 18, y + 26);
    doc.text("Referencia Pago:", 110, y + 26);
    doc.setFont("helvetica", "normal");
    doc.text(orderData.type || "—", 48, y + 26);
    doc.text(paymentData.reference || "—", 147, y + 26);

    // Tabla productos
    y += 38;
    doc.setFillColor(...indigo);
    doc.rect(14, y, 182, 8, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.text("CANT.", 17, y + 5.5);
    doc.text("CÓDIGO", 29, y + 5.5);
    doc.text("CONCEPTO / DESCRIPCIÓN", 48, y + 5.5);
    doc.text("UNID.", 122, y + 5.5);
    doc.text("P. UNIT USD", 145, y + 5.5);
    doc.text("TOTAL USD", 166, y + 5.5);
    doc.text("TOTAL Bs.", 190, y + 5.5, { align: "right" });

    y += 8;
    doc.setFont("helvetica", "normal");
    doc.setTextColor(...dark);

    cart.forEach((item, i) => {
      if (y > 245) { doc.addPage(); y = 20; }
      const qty = Number(item.qty || item.quantity || 1);
      const unit = Number(item.price);
      const sub = unit * qty;
      const pres = item.presentation || "Und.";

      if (i % 2 === 1) {
        doc.setFillColor(248, 246, 242);
        doc.rect(14, y, 182, 8, "F");
      }

      doc.setFontSize(8);
      doc.text(String(qty), 18, y + 5.5);
      doc.text(`P-${String(i + 1).padStart(3, "0")}`, 30, y + 5.5);
      doc.text(String(item.name), 48, y + 5.5);
      doc.text(pres, 123, y + 5.5);
      doc.text(money(unit), 162, y + 5.5, { align: "right" });
      doc.text(money(sub), 182, y + 5.5, { align: "right" });
      doc.text(moneyBs(sub), 199, y + 5.5, { align: "right" });
      y += 8;
    });

    doc.setDrawColor(...indigo);
    doc.line(14, y, 196, y);

    // Totales e IVA
    y += 8;
    const t = getTotals();

    doc.setFillColor(...cream);
    doc.roundedRect(14, y, 95, 46, 2, 2, "FD");
    doc.setFont("helvetica", "bold");
    doc.setTextColor(...indigo);
    doc.setFontSize(8.5);
    doc.text("FORMA DE PAGO REPORTADA", 18, y + 6);
    doc.setTextColor(...dark);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.text(`Método: ${paymentData.method || "—"}`, 18, y + 13);
    doc.text(`Referencia: ${paymentData.reference || "—"}`, 18, y + 19);
    doc.text(`Tasa BCV aplicada: Bs. ${tasaBCV.toFixed(2)}`, 18, y + 25);
    doc.text(`Observación: ${orderData.notes || "Sin notas"}`, 18, y + 31, { maxWidth: 86 });

    doc.setFillColor(...cream);
    doc.roundedRect(113, y, 83, 46, 2, 2, "FD");

    const tx = 118, vx = 192;
    let ty = y + 7;
    doc.setFontSize(8);
    doc.setTextColor(...dark);
    doc.text("SubTotal / Base Imponible:", tx, ty);
    doc.text(money(t.base), vx, ty, { align: "right" });
    ty += 6;

    doc.text("IVA (16%):", tx, ty);
    doc.text(money(t.iva), vx, ty, { align: "right" });
    ty += 6;

    doc.setFont("helvetica", "bold");
    doc.text("Total USD:", tx, ty);
    doc.text(money(t.total), vx, ty, { align: "right" });
    ty += 6;

    doc.text("Total Bs.:", tx, ty);
    doc.text(moneyBs(t.total), vx, ty, { align: "right" });
    ty += 7;

    doc.setTextColor(...indigo);
    doc.text("Abono 40% USD / Bs.:", tx, ty);
    doc.text(`${money(t.deposit)} / ${moneyBs(t.deposit)}`, vx, ty, { align: "right" });
    ty += 6;

    doc.setTextColor(...dark);
    doc.setFont("helvetica", "normal");
    doc.text("Saldo 60% USD / Bs.:", tx, ty);
    doc.text(`${money(t.balance)} / ${moneyBs(t.balance)}`, vx, ty, { align: "right" });

    doc.setFontSize(8);
    doc.setTextColor(110, 110, 110);
    doc.text(
      "Los precios incluyen IVA (16%). Conserva este recibo para retirar tu pedido. Saldo 60% al retirar.",
      105, 282, { align: "center", maxWidth: 180 }
    );

    doc.save(`Factura_${docNumber}.pdf`);
    return { docNumber, controlNumber };
  }

  function saveOrderHistory(record) {
    try {
      const history = JSON.parse(localStorage.getItem("ordersHistory") || "[]");
      history.push(record);
      localStorage.setItem("ordersHistory", JSON.stringify(history));
    } catch (e) { console.warn(e); }
  }

  function sendBackupToGoogle(orderRecord) {
    if (!BACKUP_URL || !BACKUP_URL.startsWith("http")) return;
    try {
      const params = new URLSearchParams();
      params.append("payload", JSON.stringify(orderRecord));
      fetch(BACKUP_URL, { method: "POST", mode: "no-cors", body: params })
        .catch(err => console.warn("Respaldo Google falló:", err));
    } catch (err) { console.warn(err); }
  }

  // --- Submit ---
  const formPago = $("formPago");
  if (formPago) {
    formPago.addEventListener("submit", async e => {
      e.preventDefault();

      const name = $("orderName")?.value.trim();
      const cedula = $("orderCedula")?.value.trim();
      const phone = $("orderPhone")?.value.trim();
      const date = $("orderDate")?.value;
      const time = $("orderTime")?.value;
      const type = $("orderType")?.value;
      const notes = $("orderNotes")?.value.trim() || "";
      const metodoUsado = $("metodoUsado")?.value;
      const referencia = $("referencia")?.value.trim();

      if (!name || !cedula || !phone || !date || !metodoUsado || !referencia) {
        showToast("⚠️ Completa todos los campos obligatorios");
        return;
      }
      if (!uploadedFile) {
        showToast("⚠️ Sube la captura o comprobante de pago");
        return;
      }

      const t = getTotals();

      // Respaldo inmediato a Google Sheets
      const backupRecord = {
        docNumber: "PEND-" + Date.now().toString().slice(-6),
        controlNumber: "",
        tasaBCV,
        client: { name, cedula, phone },
        items: cart.map(i => ({
          name: i.name,
          presentation: i.presentation || "Und.",
          qty: Number(i.qty || i.quantity || 1),
          price: Number(i.price)
        })),
        totals: {
          total: t.total,
          deposit: t.deposit,
          balance: t.balance,
          base: t.base,
          iva: t.iva,
          totalBs: t.totalBs,
          depositBs: t.depositBs,
          balanceBs: t.balanceBs
        },
        delivery: { date, time, type, notes },
        payment: { method: metodoUsado, reference: referencia },
        status: "Pendiente por verificar"
      };
      sendBackupToGoogle(backupRecord);

      let docNumber = backupRecord.docNumber;
      try {
        const inv = await generateInvoice(
          { date, time, type, notes },
          { name, cedula, phone, method: metodoUsado, reference: referencia }
        );
        docNumber = inv.docNumber;
      } catch (err) {
        console.warn("Error PDF:", err);
      }

      saveOrderHistory({ ...backupRecord, docNumber });

      const itemsText = cart.map(i => {
        const qty = Number(i.qty || i.quantity || 1);
        const pres = i.presentation ? ` (${i.presentation})` : "";
        return `• ${qty} × ${i.name}${pres} — ${money(i.price * qty)} (${moneyBs(i.price * qty)})`;
      }).join("\n");

      const msg =
        `*Nuevo Pedido — ${BUSINESS_NAME}*\n\n` +
        `*Factura:* ${docNumber}\n` +
        `*Tasa BCV:* Bs. ${tasaBCV.toFixed(2)}\n\n` +
        `*Productos:*\n${itemsText}\n\n` +
        `Base Imponible: ${money(t.base)} (${moneyBs(t.base)})\n` +
        `IVA 16%: ${money(t.iva)} (${moneyBs(t.iva)})\n` +
        `Total: ${money(t.total)} (${moneyBs(t.total)})\n` +
        `Abono 40%: ${money(t.deposit)} (${moneyBs(t.deposit)})\n` +
        `Saldo 60%: ${money(t.balance)} (${moneyBs(t.balance)})\n\n` +
        `*Entrega:*\nFecha: ${date} ${time}\nTipo: ${type}\n` +
        `Cliente: ${name}\nCédula/RIF: ${cedula}\nTeléfono: ${phone}\nNotas: ${notes || "Ninguna"}\n\n` +
        `*Pago:* ${metodoUsado} — Ref: ${referencia}`;

      window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`, "_blank");

      localStorage.removeItem("cartData");
      localStorage.removeItem("orderMeta");
      showToast("✅ Pedido enviado y respaldado.");
    });
  }

  // Iniciar
  loadBCVRate();
})();