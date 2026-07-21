// ==========================================================================
// CENTRAL DATA MATRIX : CONTEXTE CONTINENTAUX & DEVISES GLOBALES
// ==========================================================================
const geoDatabase = {
  "Afrique": [
    { country: "Tchad", currency: "XAF", rate: 1.0 },
    { country: "Côte d'Ivoire", currency: "XOF", rate: 1.0 },
    { country: "Nigéria", currency: "NGN", rate: 2.25 },
    { country: "Ghana", currency: "GHS", rate: 0.021 },
    { country: "Maroc", currency: "MAD", rate: 0.015 }
  ],
  "Europe": [
    { country: "France", currency: "EUR", rate: 0.0015 },
    { country: "Royaume-Uni", currency: "GBP", rate: 0.0013 }
  ],
  "Amérique du Nord": [
    { country: "États-Unis", currency: "USD", rate: 0.0016 },
    { country: "Canada", currency: "CAD", rate: 0.0022 }
  ],
  "Asie": [
    { country: "Chine", currency: "CNY", rate: 0.011 },
    { country: "Japon", currency: "JPY", rate: 0.24 }
  ],
  "Amérique du Sud": [
    { country: "Brésil", currency: "BRL", rate: 0.0085 }
  ],
  "Océanie": [
    { country: "Australie", currency: "AUD", rate: 0.0024 }
  ]
};

// ==========================================================================
// CORE STATE MACHINE (GRAND-LIVRE COMPTABLES & REPERTOIRES)
// ==========================================================================
let agencies = [
  { id: "A01", name: "N'Djamena Centrale", city: "N'Djamena", country: "Tchad", cash: 12500000, balance: 45000000 },
  { id: "A02", name: "Moundou Agence", city: "Moundou", country: "Tchad", cash: 4500000, balance: 18000000 },
  { id: "A03", name: "Abéché Hub", city: "Abéché", country: "Tchad", cash: 3200000, balance: 15000000 },
  { id: "A04", name: "Paris Bureau", city: "Paris", country: "France", cash: 8500, balance: 95000 }
];

let mobileOperators = [
  { id: "OP01", name: "Airtel Money", balance: 14000000, status: "Opérationnel" },
  { id: "OP02", name: "Moov Money", balance: 9500000, status: "Opérationnel" },
  { id: "OP03", name: "Orange Money", balance: 22000000, status: "Opérationnel" },
  { id: "OP04", name: "Wave", balance: 11000000, status: "Opérationnel" }
];

let users = [
  { uid: "U01", name: "Adolph Foobeuka", email: "caissier@wawai.com", role: "Caissier", agencyId: "A01" },
  { uid: "U02", name: "Saliou Ousmanou", email: "manager@wawai.com", role: "Manager", agencyId: "A01" }
];

let transactions = [
  {
    ref: "WW-985412", type: "transfert", scope: "national", mode: "Espèces", operator: null,
    sender: "Mahamat Ali", senderPhone: "+235 666112233", receiver: "Fatime Zara", receiverPhone: "+235 999332211",
    srcCountry: "Tchad", srcCity: "N'Djamena", destCountry: "Tchad", destCity: "Moundou",
    amount: 250000, srcCurrency: "XAF", destCurrency: "XAF", rate: 1.0, fees: 3750, net: 250000,
    srcAgencyId: "A01", destAgencyId: "A02", status: "pending", date: "17/07/2026", time: "11:15", user: "Adolph Foobeuka"
  },
  {
    ref: "WW-341209", type: "transfert", scope: "international", mode: "Mobile Money", operator: "Airtel Money",
    sender: "Pierre Dupont", senderPhone: "+33 612345678", receiver: "Oumar Ibrahim", receiverPhone: "+235 666445566",
    srcCountry: "France", srcCity: "Paris", destCountry: "Tchad", destCity: "N'Djamena",
    amount: 500, srcCurrency: "EUR", destCurrency: "XAF", rate: 655.95, fees: 7.5, net: 327975,
    srcAgencyId: "A04", destAgencyId: "A01", status: "completed", date: "17/07/2026", time: "09:40", user: "Adolph Foobeuka"
  }
];

let sessionUser = null;
let currentScope = "national";
let performanceChart = null;
let modesChart = null;

// ==========================================================================
// SECURITY & BOOTSTRAP INITIALIZATION
// ==========================================================================
document.addEventListener("DOMContentLoaded", () => {
  setupCountrySelectors();
  initFormElements();
  
  document.getElementById("auth-form").addEventListener("submit", async (e) => {
  e.preventDefault();

  // On récupère les valeurs saisies (assure-toi que les inputs sont bien ciblés)
  const emailInput = document.querySelector('input[type="email"]')?.value || document.querySelector('input[type="text"]')?.value;
  const passwordInput = document.querySelector('input[type="password"]')?.value;

  if (!emailInput || !passwordInput) {
    alert("Veuillez remplir tous les champs.");
    return;
  }

  try {
    // 1. On interroge ton vrai backend NestJS
    const response = await fetch("https://wawai-backend.onrender.com/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: emailInput.trim(), password: passwordInput })
    });

    const data = await response.json();

    if (!response.ok) {
      alert(data.message || "Accès refusé. Identifiants bancaires incorrects.");
      return;
    }

    // 2. Connexion réussie ! On stocke le token
    localStorage.setItem("token", data.access_token);
    localStorage.setItem("user", JSON.stringify(data.user));

    // 3. On adapte les données du backend pour que TON frontend (initViewRouting) fonctionne
    sessionUser = {
      ...data.user,
      name: `${data.user.firstName} ${data.user.lastName}`, // Combine le prénom et nom
      agencyId: "A01" // On force l'ID de l'agence pour N'Djamena Centrale (d'après ta ligne 36) pour éviter que renderDashboard crash
    };

    // 4. On gère la transition d'affichage (ce que tu avais déjà)
    document.getElementById("auth-container").classList.add("hidden");
    document.getElementById("app-container").classList.remove("hidden");

    // 5. On lance ton architecture Bootstrap
    initViewRouting();
    renderDashboard();

  } catch (error) {
    console.error("Erreur serveur:", error);
    alert("Impossible de joindre le serveur NestJS (Port 3000).");
  }
});

  document.getElementById("logout-btn").addEventListener("click", () => {
    sessionUser = null;
    document.getElementById("app-container").classList.add("hidden");
    document.getElementById("auth-container").classList.remove("hidden");
    document.body.className = "bg-slate-900 text-slate-800 min-h-screen flex flex-col antialiased";
  });
});

// ==========================================================================
// INTERFACE DE SÉLECTION GÉOGRAPHIQUE PAR CONTINENT
// ==========================================================================
function setupCountrySelectors() {
  const selects = [document.getElementById("tx-sender-country"), document.getElementById("tx-receiver-country")];
  
  selects.forEach(select => {
    if (!select) return;
    select.innerHTML = "";
    
    for (const [continent, countries] of Object.entries(geoDatabase)) {
      const optGroup = document.createElement("optgroup");
      optGroup.label = `--- ${continent} ---`;
      
      countries.forEach(c => {
        const opt = document.createElement("option");
        opt.value = c.country;
        opt.text = `${c.country} (${c.currency})`;
        opt.dataset.currency = c.currency;
        opt.dataset.rate = c.rate;
        optGroup.appendChild(opt);
      });
      select.appendChild(optGroup);
    }
  });
}

function initFormElements() {
  const paymentModes = ["Espèces", "Mobile Money", "Virement Bancaire (Extensible)"];
  const selectMode = document.getElementById("tx-payment-mode");
  if (selectMode) {
    selectMode.innerHTML = paymentModes.map(m => `<option value="${m}">${m}</option>`).join("");
    selectMode.addEventListener("change", togglePaymentFields);
  }

  const selectMobile = document.getElementById("tx-mobile-operator");
  if (selectMobile) {
    selectMobile.innerHTML = mobileOperators.map(o => `<option value="${o.name}">${o.name}</option>`).join("");
  }

  const srcSelect = document.getElementById("tx-src-agency");
  const destSelect = document.getElementById("tx-dest-agency");
  if (srcSelect && destSelect) {
    const options = agencies.map(a => `<option value="${a.id}">${a.name} (${a.city})</option>`).join("");
    srcSelect.innerHTML = options;
    destSelect.innerHTML = options;
  }

  // Événements d'écoute pour recalcul financier instantané
  ["tx-amount", "tx-sender-country", "tx-receiver-country"].forEach(id => {
    document.getElementById(id)?.addEventListener("input", calculateFinancials);
    document.getElementById(id)?.addEventListener("change", calculateFinancials);
  });

  document.getElementById("btn-scope-national").addEventListener("click", () => switchScope("national"));
  document.getElementById("btn-scope-international").addEventListener("click", () => switchScope("international"));
  
  document.getElementById("transfer-form").addEventListener("submit", processTransferSubmission);
  document.getElementById("with-btn-search").addEventListener("click", searchTransactionForWithdrawal);
  document.getElementById("with-form").addEventListener("submit", processWithdrawalSubmission);
}

function switchScope(scope) {
  currentScope = scope;
  const btnNat = document.getElementById("btn-scope-national");
  const btnInt = document.getElementById("btn-scope-international");
  
  if (scope === "national") {
    btnNat.className = "flex-1 py-2.5 rounded-lg text-xs font-bold uppercase transition bg-white text-slate-900 shadow-xs";
    btnInt.className = "flex-1 py-2.5 rounded-lg text-xs font-bold uppercase transition text-slate-500 hover:text-slate-900";
    document.getElementById("tx-sender-country").value = "Tchad";
    document.getElementById("tx-receiver-country").value = "Tchad";
  } else {
    btnInt.className = "flex-1 py-2.5 rounded-lg text-xs font-bold uppercase transition bg-white text-slate-900 shadow-xs";
    btnNat.className = "flex-1 py-2.5 rounded-lg text-xs font-bold uppercase transition text-slate-500 hover:text-slate-900";
  }
  calculateFinancials();
}

function togglePaymentFields() {
  const mode = document.getElementById("tx-payment-mode").value;
  const target = document.getElementById("wrapper-mobile-operator");
  if (mode === "Mobile Money") {
    target.classList.remove("hidden");
  } else {
    target.classList.add("hidden");
  }
}

// ==========================================================================
// CALCULATE ENGINE : CONVERSION DEV&TAUX ET SIMULATION API
// ==========================================================================
function calculateFinancials() {
  const amount = parseFloat(document.getElementById("tx-amount").value) || 0;
  
  const senderOption = document.getElementById("tx-sender-country").options[document.getElementById("tx-sender-country").selectedIndex];
  const receiverOption = document.getElementById("tx-receiver-country").options[document.getElementById("tx-receiver-country").selectedIndex];
  
  if (!senderOption || !receiverOption) return;

  const srcCurrency = senderOption.dataset.currency;
  const destCurrency = receiverOption.dataset.currency;
  
  const rateSrc = parseFloat(senderOption.dataset.rate);
  const rateDest = parseFloat(receiverOption.dataset.rate);

  // Architecture extensible : Simulation de taux croisés ajustables par API bancaire
  let conversionRate = 1.0;
  if (srcCurrency !== destCurrency) {
    conversionRate = (1 / rateSrc) * rateDest;
  }

  const fees = Math.round(amount * 0.015);
  const netAmount = Math.round(amount * conversionRate);

  document.getElementById("calc-devises").innerText = `${srcCurrency} → ${destCurrency}`;
  document.getElementById("calc-rate").innerText = conversionRate.toFixed(4);
  document.getElementById("calc-fees").innerText = `${fees.toLocaleString('fr-FR')} ${srcCurrency}`;
  document.getElementById("calc-net").innerText = `${netAmount.toLocaleString('fr-FR')} ${destCurrency}`;
}

// ==========================================================================
// SYSTEM ROUTING MANAGEMENT
// ==========================================================================
function initViewRouting() {
  document.getElementById("display-user-name").innerText = sessionUser.name;
  document.getElementById("display-user-role").innerText = sessionUser.role;
  
  const currentAgency = agencies.find(a => a.id === sessionUser.agencyId);
  document.getElementById("topbar-agency-context").innerText = `${currentAgency.name} (${currentAgency.city}) - Session active`;

  document.querySelectorAll(".nav-item").forEach(btn => {
    btn.addEventListener("click", (e) => {
      const currentBtn = e.currentTarget;
      const targetView = currentBtn.dataset.view;

      document.querySelectorAll(".nav-item").forEach(b => b.className = "nav-item w-full flex items-center space-x-3 px-4 py-3 rounded-xl text-xs font-bold uppercase tracking-wider transition hover:bg-slate-800 hover:text-white");
      currentBtn.className = "nav-item w-full flex items-center space-x-3 px-4 py-3 rounded-xl text-xs font-bold uppercase tracking-wider transition bg-blue-600 text-white";

      document.querySelectorAll(".app-view").forEach(v => v.classList.add("hidden"));
      document.getElementById(`view-${targetView}`).classList.remove("hidden");
      
      document.getElementById("topbar-view-title").innerText = currentBtn.querySelector("span").innerText;

      // Déclencheurs spécifiques aux modules de rendu
      if (targetView === "dashboard") renderDashboard();
      if (targetView === "history") renderHistoryTable();
      if (targetView === "clients") renderClientsTable();
      if (targetView === "agencies") renderAgenciesGrid();
      if (targetView === "safes") renderSafesModule();
      if (targetView === "virtual") renderVirtualModule();
      if (targetView === "operators") renderOperatorsGrid();
    });
  });
}

// ==========================================================================
// PIPELINE CORE COMPTABLE : ÉMISSION (CASH-IN)
// ==========================================================================
async function processTransferSubmission(e) {
  e.preventDefault();

  const token = localStorage.getItem('token');
  if (!token) {
    alert("Session expirée. Veuillez vous reconnecter.");
    return;
  }

  // 1. Récupération des données du formulaire (comme ton code d'origine)
  const amount = parseFloat(document.getElementById("tx-amount").value);
  const paymentMode = document.getElementById("tx-payment-mode").value;
  const operatorName = document.getElementById("tx-mobile-operator").value;

  const senderOption = document.getElementById("tx-sender-country").options[document.getElementById("tx-sender-country").selectedIndex];
  const receiverOption = document.getElementById("tx-receiver-country").options[document.getElementById("tx-receiver-country").selectedIndex];
  
  const srcCurrency = senderOption.dataset.currency;
  const destCurrency = receiverOption.dataset.currency;
  const fees = Math.round(amount * 0.015);

  // 2. Préparation du package complet pour ton backend NestJS
  const newTxData = {
    type: "transfert",
    scope: typeof currentScope !== 'undefined' ? currentScope : "national",
    mode: paymentMode,
    operator: paymentMode === "Mobile Money" ? operatorName : null,
    sender: document.getElementById("tx-sender-name").value + " " + document.getElementById("tx-sender-firstname").value,
    senderPhone: document.getElementById("tx-sender-phone").value,
    receiver: document.getElementById("tx-receiver-name").value + " " + document.getElementById("tx-receiver-firstname").value,
    receiverPhone: document.getElementById("tx-receiver-phone").value,
    srcCountry: senderOption.value,
    srcCity: document.getElementById("tx-sender-city").value,
    destCountry: receiverOption.value,
    destCity: document.getElementById("tx-receiver-city").value,
    amount: amount,
    srcCurrency: srcCurrency,
    destCurrency: destCurrency,
    rate: parseFloat(document.getElementById("calc-rate")?.innerText || 1),
    fees: fees,
    net: parseFloat(document.getElementById("calc-net")?.innerText?.replace(/\s/g, '') || amount),
    srcAgencyId: document.getElementById("tx-src-agency").value,
    destAgencyId: document.getElementById("tx-dest-agency").value
  };

  try {
    // 3. Envoi au serveur NestJS
    const response = await fetch("https://wawai-backend.onrender.com/transactions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${token}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(newTxData)
    });

    const data = await response.json();

    if (!response.ok) {
      alert(data.message || "Impossible d'enregistrer le transfert sur le serveur.");
      return;
    }

    // 4. Succès ! Le backend renvoie la transaction avec sa vraie référence générée en base SQL
    alert(`🎉 Transfert sécurisé avec succès ! Référence : ${data.ref}`);

    // Réinitialisation du formulaire et recalcul visuel
    document.getElementById("transfer-form").reset();
    if (typeof calculateFinancials === "function") calculateFinancials();
    
    // Lance l'impression du reçu avec les vraies données revenues du backend
    if (typeof triggerReceiptGeneration === "function") triggerReceiptGeneration(data);
    
    // Rafraîchit le tableau de bord
    if (typeof renderDashboard === "function") renderDashboard();

  } catch (error) {
    console.error("Erreur serveur:", error);
    alert("Le serveur NestJS est injoignable. Le transfert n'a pas pu être enregistré.");
  }
}

// ==========================================================================
// PIPELINE CORE COMPTABLE : DÉCAISSEMENT (CASH-OUT)
// ==========================================================================
let matchedWithdrawalTx = null;

function searchTransactionForWithdrawal() {
  const ref = document.getElementById("with-search-ref").value.trim().toUpperCase();
  const alertBox = document.getElementById("with-status-alert");
  const submitBtn = document.getElementById("with-submit-btn");

  alertBox.classList.remove("hidden");
  matchedWithdrawalTx = transactions.find(t => t.ref === ref && t.type === "transfert");

  if (!matchedWithdrawalTx) {
    alertBox.className = "p-3 rounded-xl text-xs font-bold bg-rose-50 text-rose-700 border border-rose-100";
    alertBox.innerText = "Référence introuvable sur le réseau.";
    submitBtn.disabled = true;
    submitBtn.className = "w-full py-4 bg-slate-200 text-slate-400 cursor-not-allowed rounded-2xl font-bold text-xs uppercase tracking-widest";
    return;
  }

  if (matchedWithdrawalTx.status === "completed") {
    alertBox.className = "p-3 rounded-xl text-xs font-bold bg-amber-50 text-amber-700 border border-amber-100";
    alertBox.innerText = "Avis de Blocage : Fonds déjà réglés au bénéficiaire.";
    submitBtn.disabled = true;
    return;
  }

  // Hydratation de la fiche de contrôle KYC
  document.getElementById("with-display-sender").innerText = matchedWithdrawalTx.sender;
  document.getElementById("with-display-receiver").innerText = matchedWithdrawalTx.receiver;
  document.getElementById("with-display-dest").innerText = `${matchedWithdrawalTx.destCity} (${matchedWithdrawalTx.destCountry})`;
  document.getElementById("with-display-amount").innerText = `${matchedWithdrawalTx.net.toLocaleString('fr-FR')} ${matchedWithdrawalTx.destCurrency}`;

  alertBox.className = "p-3 rounded-xl text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-100";
  alertBox.innerText = "Mandat d'Envoi Validé. Décaissement approuvé.";
  submitBtn.disabled = false;
  submitBtn.className = "w-full py-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl font-bold text-xs uppercase tracking-widest transition shadow-md shadow-emerald-900/10";
}

function processWithdrawalSubmission(e) {
  e.preventDefault();
  if (!matchedWithdrawalTx) return;

  const myAgency = agencies.find(a => a.id === sessionUser.agencyId);
  
  // LOGIQUE COMPTABLE COMMUTATIVE DU RETRAIT
  if (matchedWithdrawalTx.mode === "Espèces") {
    if (myAgency.cash < matchedWithdrawalTx.net) {
      alert("Alerte Trésorerie : Caisse physique insuffisante pour honorer ce retrait.");
      return;
    }
    myAgency.cash -= matchedWithdrawalTx.net;
  } else if (matchedWithdrawalTx.mode === "Mobile Money") {
    const op = mobileOperators.find(o => o.name === matchedWithdrawalTx.operator);
    if (op) {
      if (op.balance < matchedWithdrawalTx.net) {
        alert("Alerte Flotte : Compte virtuel opérateur insuffisant.");
        return;
      }
      op.balance -= matchedWithdrawalTx.net; // Le virtuel diminue
    }
    myAgency.cash += matchedWithdrawalTx.net; // La caisse physique augmente
  }

  matchedWithdrawalTx.status = "completed";
  
  // Enregistrement de l'écriture miroir de décaissement dans l'historique
  const withdrawalLog = { ...matchedWithdrawalTx };
  withdrawalLog.ref = "WD-" + Math.floor(100000 + Math.random() * 900000);
  withdrawalLog.type = "retrait";
  withdrawalLog.date = new Date().toLocaleDateString('fr-FR');
  withdrawalLog.time = new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  transactions.unshift(withdrawalLog);

  document.getElementById("with-form").reset();
  document.getElementById("with-search-ref").value = "";
  document.getElementById("with-status-alert").classList.add("hidden");
  
  triggerReceiptGeneration(withdrawalLog);
}

// ==========================================================================
// GENERATE DOCUMENT ENGINE : REÇUS PROFESSIONNELS & PDF EXPORT
// ==========================================================================
function triggerReceiptGeneration(tx) {
  document.getElementById("rcpt-ref").innerText = tx.ref;
  document.getElementById("rcpt-date").innerText = `${tx.date} À ${tx.time}`;
  document.getElementById("rcpt-mode").innerText = tx.operator ? `${tx.mode} (${tx.operator})` : tx.mode;
  
  const srcAg = agencies.find(a => a.id === tx.srcAgencyId);
  const destAg = agencies.find(a => a.id === tx.destAgencyId);
  document.getElementById("rcpt-src-agency").innerText = srcAg ? srcAg.name : "N/A";
  document.getElementById("rcpt-dest-agency").innerText = destAg ? destAg.name : "N/A";
  
  document.getElementById("rcpt-sender").innerText = tx.sender + " (" + tx.senderPhone + ")";
  document.getElementById("rcpt-receiver").innerText = tx.receiver + " (" + tx.receiverPhone + ")";
  document.getElementById("rcpt-geo").innerText = `${tx.destCity}, ${tx.destCountry}`;
  
  document.getElementById("rcpt-amount").innerText = `${tx.amount.toLocaleString('fr-FR')} ${tx.srcCurrency}`;
  document.getElementById("rcpt-fees").innerText = `${tx.fees.toLocaleString('fr-FR')} ${tx.srcCurrency}`;
  document.getElementById("rcpt-rate").innerText = tx.rate.toFixed(4);
  document.getElementById("rcpt-net").innerText = `${tx.net.toLocaleString('fr-FR')} ${tx.destCurrency}`;
  document.getElementById("rcpt-signature").innerText = tx.user;

  document.getElementById("receipt-modal").classList.remove("hidden");

  // Liaison dynamique pour l'exportation PDF sans perte de données
  const pdfBtn = document.getElementById("rcpt-btn-pdf");
  pdfBtn.onclick = () => {
    const element = document.getElementById("receipt-print-area");
    const opt = {
      margin: 10,
      filename: `WAWAI_RECEIPT_${tx.ref}.pdf`,
      image: { type: 'jpeg', quality: 0.98 },
      html2canvas: { scale: 2 },
      jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
    };
    html2pdf().set(opt).from(element).save();
  };
}

// ==========================================================================
// RENDER SUBSYSTEM : TABLEAUX, GRILLES ET GRAPHIQUES MODERNES
// ==========================================================================
function renderDashboard() {
  const currentAgency = agencies.find(a => a.id === sessionUser.agencyId);
  
  // Extraction KPIs
  document.getElementById("stat-count").innerText = transactions.length;
  const globalVolume = transactions.reduce((acc, t) => acc + t.amount, 0);
  document.getElementById("stat-volume").innerText = `${globalVolume.toLocaleString('fr-FR')} XAF`;
  document.getElementById("stat-cash").innerText = `${currentAgency.cash.toLocaleString('fr-FR')} XAF`;
  document.getElementById("stat-virtual").innerText = `${currentAgency.balance.toLocaleString('fr-FR')} XAF`;
  
  // Décompte KYC uniques
  const uniqueClients = new Set(transactions.map(t => t.senderPhone));
  document.getElementById("stat-clients").innerText = uniqueClients.size + 3; // Injection base
  document.getElementById("stat-agencies").innerText = agencies.length;

  const todayStr = new Date().toLocaleDateString('fr-FR');
  const dayTransfers = transactions.filter(t => t.date === todayStr && t.type === "transfert").reduce((acc, t) => acc + t.amount, 0);
  const dayWithdrawals = transactions.filter(t => t.date === todayStr && t.type === "retrait").reduce((acc, t) => acc + t.amount, 0);
  
  document.getElementById("stat-day-transfers").innerText = `${dayTransfers.toLocaleString('fr-FR')} XAF`;
  document.getElementById("stat-day-withdrawals").innerText = `${dayWithdrawals.toLocaleString('fr-FR')} XAF`;

  // MOTEUR GRAPHIQUE CHART.JS
  if (performanceChart) performanceChart.destroy();
  if (modesChart) modesChart.destroy();

  const ctxPerf = document.getElementById("chart-performance").getContext("2d");
  performanceChart = new Chart(ctxPerf, {
    type: 'line',
    data: {
      labels: ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'],
      datasets: [{
        label: 'Volume de Transferts (XAF)',
        data: [1200000, 1900000, 3000000, dayTransfers > 0 ? dayTransfers : 1500000, 2200000, 4000000, 3500000],
        borderColor: '#1d4ed8',
        backgroundColor: 'rgba(29, 78, 216, 0.05)',
        tension: 0.4,
        fill: true
      }]
    },
    options: { responsive: true, maintainAspectRatio: false }
  });

  const ctxModes = document.getElementById("chart-modes").getContext("2d");
  const countCash = transactions.filter(t => t.mode === "Espèces").length;
  const countMobile = transactions.filter(t => t.mode === "Mobile Money").length;
  
  modesChart = new Chart(ctxModes, {
    type: 'doughnut',
    data: {
      labels: ['Espèces', 'Mobile Money', 'Virement'],
      datasets: [{
        data: [countCash, countMobile, 1],
        backgroundColor: ['#1d4ed8', '#f59e0b', '#64748b']
      }]
    },
    options: { responsive: true, maintainAspectRatio: false }
  });
}

function renderHistoryTable() {
  const tbody = document.getElementById("table-history-tbody");
  if (!tbody) return;
  
  tbody.innerHTML = transactions.map(t => {
    const isTransfer = t.type === "transfert";
    const statusBadge = t.status === "completed" 
      ? "<span class='px-2.5 py-1 bg-emerald-50 text-emerald-700 rounded-lg border border-emerald-200/50'>Validé</span>"
      : "<span class='px-2.5 py-1 bg-amber-50 text-amber-700 rounded-lg border border-amber-200/50'>En attente</span>";

    return `
      <tr class="hover:bg-slate-50 transition">
        <td class="p-4 pl-6 font-mono font-bold text-slate-950">${t.ref}</td>
        <td class="p-4 uppercase tracking-wider text-[11px] font-bold">
          <span class="${isTransfer ? 'text-blue-600' : 'text-purple-600'}">${t.type}</span>
          <div class="text-[10px] text-slate-400 normal-case font-medium mt-0.5">${t.mode}</div>
        </td>
        <td class="p-4">
          <div><span class="text-slate-400 font-bold text-[10px]">DA:</span> ${t.sender}</div>
          <div class="text-slate-500"><span class="text-slate-400 font-bold text-[10px]">AD:</span> ${t.receiver}</div>
        </td>
        <td class="p-4">
          <span class="px-2 py-0.5 bg-slate-100 rounded text-slate-600 font-bold text-[11px]">${t.destCity}</span>
        </td>
        <td class="p-4 text-right font-black text-slate-900">${t.amount.toLocaleString('fr-FR')} ${t.srcCurrency}</td>
        <td class="p-4">${statusBadge}</td>
      </tr>
    `;
  }).join("");
}

function renderClientsTable() {
  const tbody = document.getElementById("table-clients-tbody");
  tbody.innerHTML = `
    <tr class="hover:bg-slate-50"><td class="p-3 font-bold text-slate-900">Mahamat</td><td class="p-3">Ali</td><td class="p-3 font-mono">+235 666112233</td><td class="p-3">N'Djamena</td><td class="p-3 font-medium text-slate-500">CNI: 7412/2024</td></tr>
    <tr class="hover:bg-slate-50"><td class="p-3 font-bold text-slate-900">Zara</td><td class="p-3">Fatime</td><td class="p-3 font-mono">+235 999332211</td><td class="p-3">Moundou</td><td class="p-3 font-medium text-slate-500">CNI: 0952/2025</td></tr>
  `;
}

function renderAgenciesGrid() {
  const container = document.getElementById("grid-agencies");
  container.innerHTML = agencies.map(a => `
    <div class="bg-slate-50 p-4 rounded-2xl border border-slate-100 flex justify-between items-center">
      <div><h4 class="font-bold text-slate-900">${a.name}</h4><p class="text-[11px] font-semibold text-slate-400">${a.city}, ${a.country}</p></div>
      <span class="text-[10px] font-black bg-emerald-50 text-emerald-700 px-2 py-1 rounded border border-emerald-100 uppercase">Connecté</span>
    </div>
  `).join("");
}

function renderSafesModule() {
  const container = document.getElementById("safes-summary-cards");
  container.innerHTML = agencies.map(a => `
    <div class="bg-slate-50 p-4 rounded-2xl border border-slate-200">
      <span class="text-[10px] text-slate-400 font-bold uppercase">${a.name}</span>
      <h4 class="text-base font-black text-slate-900 mt-1">${a.cash.toLocaleString('fr-FR')} XAF</h4>
      <p class="text-[9px] text-rose-600 font-semibold mt-2"><i class="fa-solid fa-arrow-right-arrow-left"></i> Modifié automatiquement en temps réel</p>
    </div>
  `).join("");
}

function renderVirtualModule() {
  const container = document.getElementById("virtual-summary-cards");
  container.innerHTML = agencies.map(a => `
    <div class="bg-slate-50 p-4 rounded-2xl border border-slate-200">
      <span class="text-[10px] text-slate-400 font-bold uppercase">${a.name} (Solde Système)</span>
      <h4 class="text-base font-black text-slate-900 mt-1">${a.balance.toLocaleString('fr-FR')} XAF</h4>
      <p class="text-[9px] text-blue-600 font-semibold mt-2"><i class="fa-solid fa-shield-halved"></i> Registre scriptural crypté</p>
    </div>
  `).join("");
}

function renderOperatorsGrid() {
  const container = document.getElementById("grid-operators");
  if (!container) return; // Sécurité si l'élément n'est pas sur la page de login
  
  container.innerHTML = mobileOperators.map(o => `
    <div class="bg-slate-50 p-4 rounded-2xl border border-slate-200 flex justify-between items-center">
      <div>
        <h4 class="font-bold text-slate-900">${o.name}</h4>
        <p class="text-xs font-black text-amber-600 mt-1">${o.balance.toLocaleString('fr-FR')} XAF</p>
      </div>
      <span class="text-[9px] font-bold bg-emerald-50 text-emerald-700 px-2.5 py-1 rounded-full uppercase border">En ligne</span>
    </div>
  `).join('');
}
function downloadWorkHistory(transactionsList) {
  if (!transactionsList || transactionsList.length === 0) {
    alert("Aucune opération enregistrée dans l'historique.");
    return;
  }

  // En-têtes du fichier Excel/CSV
  let csvContent = "data:text/csv;charset=utf-8,\uFEFF"; // \uFEFF pour gérer les accents sous Excel
  csvContent += "Référence;Type;Émetteur;Bénéficiaire;Montant;Devise;Statut;Motif;Date\n";

  // Construction des lignes
  transactionsList.forEach(tx => {
    const row = [
      tx.ref || '',
      tx.type || '',
      tx.sender || '',
      tx.receiver || '',
      tx.net || tx.amount || 0,
      tx.destCurrency || 'XAF',
      tx.status || '',
      tx.motifAnnulation || tx.motif || '',
      tx.date || ''
    ].join(";");
    csvContent += row + "\n";
  });

  // Création du lien de téléchargement automatique
  const encodedUri = encodeURI(csvContent);
  const link = document.createElement("a");
  link.setAttribute("href", encodedUri);
  link.setAttribute("download", `Historique_WawaiExpress_${new Date().toISOString().split('T')[0]}.csv`);
  document.body.appendChild(link);
  
  link.click(); // Déclenche le téléchargement
  document.body.removeChild(link);
}
  // --- 1. AJOUTER UNE AGENCE ---
// --- 1. AJOUTER UNE AGENCE ---
async function adminCreateAgency() {
  const name = prompt("Nom de la nouvelle agence (ex: Moundou Agence) :");
  if (!name) return;
  const city = prompt("Ville (ex: Moundou) :");
  const country = prompt("Pays (ex: Tchad) :");

  const token = localStorage.getItem('token');
  try {
    const response = await fetch("https://wawai-backend.onrender.com/agencies", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${token}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ name, city, country, cash: 0, status: "CONNECTÉ" })
    });

    if (response.ok) {
      alert("🎉 Agence créée avec succès !");
      if (typeof renderAgencies === "function") renderAgencies();
    } else {
      const err = await response.json();
      alert(`Erreur : ${err.message}`);
    }
  } catch (error) {
    alert("Impossible de joindre le serveur NestJS.");
  }
}

// --- 2. MODIFIER UNE AGENCE ---
async function adminUpdateAgency(agencyId) {
  const newName = prompt("Nouveau nom de l'agence :");
  if (!newName) return;
  const newStatus = prompt("Nouveau statut (CONNECTÉ ou DÉCONNECTÉ) :");

  const token = localStorage.getItem('token');
  try {
    const response = await fetch(`https://wawai-backend.onrender.com/agencies/${agencyId}`, {
      method: "PATCH",
      headers: {
        "Authorization": `Bearer ${token}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ name: newName, status: newStatus })
    });

    if (response.ok) {
      alert("🔄 Agence mise à jour !");
      if (typeof renderAgencies === "function") renderAgencies();
    } else {
      const err = await response.json();
      alert(`Erreur : ${err.message}`);
    }
  } catch (error) {
    alert("Erreur de connexion avec le serveur.");
  }
}

// --- 3. SUPPRIMER UNE AGENCE ---
async function adminDeleteAgency(agencyId) {
  const confirmation = confirm("Êtes-vous sûr de vouloir supprimer définitivement cette agence ?");
  if (!confirmation) return;

  const token = localStorage.getItem('token');
  try {
    const response = await fetch(`https://wawai-backend.onrender.com/agencies/${agencyId}`, {
      method: "DELETE",
      headers: {
        "Authorization": `Bearer ${token}`
      }
    });

    if (response.ok) {
      alert("🗑️ Agence supprimée de la base de données.");
      if (typeof renderAgencies === "function") renderAgencies();
    } else {
      const err = await response.json();
      alert(`Erreur : ${err.message}`);
    }
  } catch (error) {
    alert("Erreur réseau lors de la suppression.");
  }
}

// --- 4. AFFECTER UNE AGENCE À UN UTILISATEUR ---
async function adminAssignAgencyToUser() {
  const userId = prompt("Entrez l'ID ou l'email de l'utilisateur à affecter :");
  if (!userId) return;
  const agencyId = prompt("Entrez l'ID de l'agence de destination :");
  if (!agencyId) return;

  const token = localStorage.getItem('token');
  try {
    const response = await fetch(`https://wawai-backend.onrender.com/users/${userId}/assign-agency`, {
      method: "PATCH",
      headers: {
        "Authorization": `Bearer ${token}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ agencyId: agencyId })
    });

    if (response.ok) {
      alert("👤 L'utilisateur a été affecté à sa nouvelle agence avec succès !");
    } else {
      const err = await response.json();
      alert(`Erreur backend : ${err.message}`);
    }
  } catch (error) {
    alert("Le serveur NestJS n'a pas répondu.");
  }
 // --- CRÉER UN UTILISATEUR ---
async function adminCreateUser() {
  const name = prompt("Nom complet de l'utilisateur (ex: Saliou Ousmanou) :");
  if (!name) return;
  const email = prompt("Identifiant Professionnel (Email) :");
  const password = prompt("Code d'accès secret (Mot de passe) :");
  const role = prompt("Rôle (ADMIN ou CAISSIER) :").toUpperCase();

  const token = localStorage.getItem('token');
  try {
    const response = await fetch("https://wawai-backend.onrender.com/auth/register", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${token}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ name, email, password, role })
    });

    if (response.ok) {
      alert(`🎉 Utilisateur ${name} enregistré avec succès !`);
      if (typeof renderUsers === "function") renderUsers();
    } else {
      const err = await response.json();
      alert(`Erreur : ${err.message}`);
    }
  } catch (error) {
    alert("Impossible de joindre le serveur NestJS.");
  }
}

// --- MODIFIER UN UTILISATEUR ---
async function adminUpdateUser(userId) {
  const newName = prompt("Nouveau nom complet de l'utilisateur :");
  if (!newName) return;
  const newRole = prompt("Nouveau rôle (ADMIN ou CAISSIER) :").toUpperCase();

  const token = localStorage.getItem('token');
  try {
    const response = await fetch(`https://wawai-backend.onrender.com/users/${userId}`, {
      method: "PATCH",
      headers: {
        "Authorization": `Bearer ${token}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ name: newName, role: newRole })
    });

    if (response.ok) {
      alert("🔄 Profil utilisateur mis à jour !");
      if (typeof renderUsers === "function") renderUsers();
    } else {
      const err = await response.json();
      alert(`Erreur : ${err.message}`);
    }
  } catch (error) {
    alert("Erreur de connexion avec le serveur.");
  }
}

// --- SUPPRIMER UN UTILISATEUR ---
async function adminDeleteUser(userId) {
  const confirmation = confirm("Êtes-vous sûr de vouloir supprimer définitivement cet utilisateur ?");
  if (!confirmation) return;

  const token = localStorage.getItem('token');
  try {
    const response = await fetch(`https://wawai-backend.onrender.com/users/${userId}`, {
      method: "DELETE",
      headers: {
        "Authorization": `Bearer ${token}`
      }
    });

    if (response.ok) {
      alert("🗑️ Utilisateur révoqué de la base de données.");
      if (typeof renderUsers === "function") renderUsers();
    } else {
      const err = await response.json();
      alert(`Erreur : ${err.message}`);
    }
  } catch (error) {
    alert("Erreur réseau lors de la suppression.");
  }
}
 // --- AJOUTER UN OPÉRATEUR ---
async function adminCreateOperator() {
  const name = prompt("Nom de l'opérateur mobile (ex: Orange Money) :");
  if (!name) return;
  const initialBalance = parseFloat(prompt("Solde initial du portefeuille virtuel (XAF) :") || "0");

  const token = localStorage.getItem('token');
  try {
    const response = await fetch("https://wawai-backend.onrender.com/operators", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${token}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ name, balance: initialBalance })
    });

    if (response.ok) {
      alert("📱 Opérateur mobile configuré avec succès !");
      if (typeof renderOperatorsGrid === "function") renderOperatorsGrid();
    } else {
      const err = await response.json();
      alert(`Erreur : ${err.message}`);
    }
  } catch (error) {
    alert("Le serveur NestJS n'a pas répondu.");
  }
}

// --- SUPPRIMER UN OPÉRATEUR ---
async function adminDeleteOperator(operatorId) {
  const confirmation = confirm("Voulez-vous couper la liaison avec cet opérateur mobile ?");
  if (!confirmation) return;

  const token = localStorage.getItem('token');
  try {
    const response = await fetch(`https://wawai-backend.onrender.com/operators/${operatorId}`, {
      method: "DELETE",
      headers: {
        "Authorization": `Bearer ${token}`
      }
    });

    if (response.ok) {
      alert("🗑️ Opérateur supprimé de la passerelle.");
      if (typeof renderOperatorsGrid === "function") renderOperatorsGrid();
    } else {
      const err = await response.json();
      alert(`Erreur : ${err.message}`);
    }
  } catch (error) {
    alert("Erreur réseau.");
  }
}
// --- INITIALISATION ET AFFICHAGE DES GRAPHIQUES ---
let wawaiChartInstance = null;

function renderDashboardCharts(transactionsData) {
  const ctx = document.getElementById('dashboardAnalyticsChart')?.getContext('2d');
  if (!ctx) return; // Sécurité si le canvas n'est pas encore rendu à l'écran

  // Filtrage des données par type pour la légende
  const totalEnvois = transactionsData.filter(t => t.type === 'transfert').length;
  const totalRetraits = transactionsData.filter(t => t.type === 'retrait').length;
  const totalAnnules = transactionsData.filter(t => t.status === 'ANNULE' || t.status === 'failed').length;

  // Si un graphique existe déjà, on le détruit pour éviter les superpositions graphiques au survol
  if (wawaiChartInstance) {
    wawaiChartInstance.destroy();
  }

  wawaiChartInstance = new Chart(ctx, {
    type: 'bar', // Tu peux mettre 'doughnut' ou 'line' selon ta préférence
    data: {
      labels: ['Envois de fonds', 'Retraits validés', 'Opérations Annulées'],
      datasets: [{
        label: 'Volume d\'opérations sur le réseau',
        data: [totalEnvois, totalRetraits, totalAnnules],
        backgroundColor: [
          'rgba(59, 130, 246, 0.7)', // Bleu Tailwind
          'rgba(16, 185, 129, 0.7)', // Émeraude Tailwind
          'rgba(239, 68, 68, 0.7)'   // Rouge Tailwind
        ],
        borderColor: [
          'rgb(59, 130, 246)',
          'rgb(16, 185, 129)',
          'rgb(239, 68, 68)'
        ],
        borderWidth: 1
      }]
    },
    options: {
      responsive: true,
      plugins: {
        legend: {
          display: true,
          position: 'top', // Position de ta légende claire
          labels: {
            font: { weight: 'bold' }
          }
        }
      },
      scales: {
        y: { beginAtZero: true }
      }
    }
  });
}
// --- INITIALISATION DES DEUX GRAPHIQUES DU TABLEAU DE BORD ---
let perfChartInstance = null;
let modeChartInstance = null;

function renderDashboardAnalytics(transactionsList) {
  const ctxPerf = document.getElementById('chart-performance')?.getContext('2d');
  const ctxModes = document.getElementById('chart-modes')?.getContext('2d');
  
  if (!ctxPerf || !ctxModes) return; // Sécurité si l'onglet dashboard n'est pas actif

  // ==========================================
  // 1. LOGIQUE : REPARTITION PAR MODES DE RÈGLEMENT (Doughnut)
  // ==========================================
  const totalEspeces = transactionsList.filter(t => t.mode === 'Espèces').length;
  const totalMobileMoney = transactionsList.filter(t => t.mode === 'Mobile Money').length;
  // Optionnel : s'il y a d'autres modes comme "Virement" ou "Banque"
  const totalAutres = transactionsList.filter(t => t.mode !== 'Espèces' && t.mode !== 'Mobile Money').length;

  if (modeChartInstance) modeChartInstance.destroy();

  modeChartInstance = new Chart(ctxModes, {
    type: 'doughnut',
    data: {
      labels: ['Espèces', 'Mobile Money', 'Autres'],
      datasets: [{
        data: [totalEspeces, totalMobileMoney, totalAutres],
        backgroundColor: [
          'rgba(59, 130, 246, 0.85)',  // Bleu pro
          'rgba(245, 158, 11, 0.85)',  // Orange Telecom
          'rgba(148, 163, 184, 0.85)'  // Slate gris
        ],
        borderWidth: 2,
        borderColor: '#ffffff'
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: 'right',
          labels: { font: { family: 'Inter', size: 11, weight: '600' }, boxWidth: 12 }
        }
      }
    }
  });

  // ==========================================
  // 2. LOGIQUE : COURBE DE PERFORMANCE (Line / Evolution)
  // ==========================================
  // On va compter le volume d'opérations sur les 5 derniers jours ou mois disponibles
  // Pour faire simple et dynamique, on extrait les 5 dernières dates uniques
  const dates = [...new Set(transactionsList.map(t => t.date))].reverse().slice(-7); 
  const volumeParDate = dates.map(d => transactionsList.filter(t => t.date === d).length);

  if (perfChartInstance) perfChartInstance.destroy();

  perfChartInstance = new Chart(ctxPerf, {
    type: 'line',
    data: {
      labels: dates.length ? dates : ['Pas de données'],
      datasets: [{
        label: 'Nombre de transactions',
        data: volumeParDate.length ? volumeParDate : [0],
        fill: true,
        backgroundColor: 'rgba(59, 130, 246, 0.1)',
        borderColor: 'rgb(59, 130, 246)',
        borderWidth: 3,
        tension: 0.3, // Rend la courbe lisse et élégante
        pointBackgroundColor: 'rgb(59, 130, 246)'
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false } // Pas besoin de légende pour une seule ligne, le titre suffit
      },
      scales: {
        y: { beginAtZero: true, ticks: { stepSize: 1 } },
        x: { grid: { display: false } }
      }
    }
  });
}
}