const STORAGE_KEY = "itsao_transversalidad_v3";
const APPS_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbxqqX9fHscibVYwOB0uyBEyiG3NwgvwnVhLfdIZUle00JL66Nrwk8nJTxR82iGj68yH/exec";

const state = JSON.parse(localStorage.getItem(STORAGE_KEY)) || {
  docente: { nombre: "", correo: "", carrera: "", otraCarrera: "", asignatura: "" },
  visitedNodes: {},
  nodeNotes: {},
  simSolvedCases: {},
  matrix: {
    comunidad: "",
    actor: "",
    problema: "",
    aliada: "",
    aporteAliada: "",
    titulo: "",
    kpi1: "",
    kpi2: "",
    arraigo: ""
  },
  quizSolved: {},
  quizWrong: {}
};

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  updateGlobalProgress();
}

// Envío compatible con Google Apps Script (sin bloqueo CORS preflight)
async function syncToGoogleSheet(evento = "avance") {
  const statusEl = document.getElementById("sync-status-msg");
  if (!APPS_SCRIPT_URL) return;

  try {
    if (statusEl) statusEl.textContent = "Guardando avance en Google Sheets...";
    const carreraFinal = state.docente.carrera === "Otra"
      ? `Otra: ${state.docente.otraCarrera}`
      : state.docente.carrera;

    const payload = {
      fecha: new Date().toLocaleString("es-MX"),
      evento,
      nombre: state.docente.nombre || "Sin nombre",
      correo: state.docente.correo || "Sin correo",
      carrera: carreraFinal || "Sin carrera",
      asignatura: state.docente.asignatura || "Sin asignatura",
      nodos_3d: JSON.stringify(state.nodeNotes),
      simulador_completados: Object.keys(state.simSolvedCases).length,
      matriz_titulo: state.matrix.titulo,
      matriz_comunidad: state.matrix.comunidad,
      matriz_actor: state.matrix.actor,
      matriz_aliada: state.matrix.aliada,
      matriz_kpi1: state.matrix.kpi1,
      matriz_kpi2: state.matrix.kpi2,
      matriz_arraigo: state.matrix.arraigo,
      auditoria_aciertos: Object.keys(state.quizSolved).length
    };

    await fetch(APPS_SCRIPT_URL, {
      method: "POST",
      mode: "no-cors",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(payload)
    });

    if (statusEl) statusEl.textContent = "✓ Datos enviados y respaldados en Google Sheets.";
  } catch (err) {
    if (statusEl) statusEl.textContent = "✓ Guardado localmente en este navegador.";
  }
}

const NODES_DATA = {
  "node-agro": {
    tag: "Nodo 1 · Agroindustria y Alimentos",
    title: "Procesamiento de Pitaya, Mango y Dulces Típicos",
    desc: "En Acatlán de Osorio y juntas auxiliares como San Bernardo, los productores concentran su cosecha en pocos meses, saturando el mercado local y vendiendo en fresco a precios mínimos.",
    context: "La ausencia de centros de acopio con deshidratado higiénico, empacado al vacío y etiquetado nutrimental obliga a malbaratar la fruta o perderla en campo.",
    metric: "35% a 40% de merma postcosecha en temporada alta.",
    careers: "Ing. en Industrias Alimentarias + Ing. Industrial + Ing. en Gestión Empresarial."
  },
  "node-agua": {
    tag: "Nodo 2 · Infraestructura Hídrica y Civil",
    title: "Captación Pluvial y Redes Comunitarias de Agua",
    desc: "La región de la Mixteca Poblana enfrenta periodos de estiaje prolongados que comprometen tanto el consumo doméstico como el riego de traspatio y pequeñas parcelas.",
    context: "Existen ollas de captación y tanques comunitarios que sufren fugas no detectadas o evaporación excesiva por falta de telemetría sencilla y mantenimiento preventivo.",
    metric: "Más de 5 meses al año con déficit hídrico severo en comunidades rurales.",
    careers: "Ing. Civil + Ing. Electrónica (sensores de nivel y telemetría)."
  },
  "node-artesania": {
    tag: "Nodo 3 · Identidad Cultural y Comercio Local",
    title: "Talleres de Barro Policromado y MiPyMEs",
    desc: "Los talleres artesanales de Acatlán gozan de prestigio internacional por el árbol de la vida y piezas policromadas, pero operan bajo esquemas comerciales vulnerables.",
    context: "Al carecer de catálogos digitales, cálculo formal de costos por hora-hombre y esquemas de facturación, los intermediarios capturan la mayor parte de la utilidad.",
    metric: "Hasta 60% del margen comercial final se queda fuera del taller productor.",
    careers: "Ing. Informática + Contador Público + Ing. en Gestión Empresarial."
  },
  "node-energia": {
    tag: "Nodo 4 · Energía y Automatización Rural",
    title: "Bombeo Agrícola y Procesos Semi-automatizados",
    desc: "El costo de la energía eléctrica y el uso de bombas convencionales ineficientes encarecen la producción agrícola en pequeñas unidades familiares.",
    context: "La transición hacia sistemas fotovoltaicos dimensionados a la medida y tableros de control de bajo costo permitiría ampliar la superficie cultivable sin endeudar al productor.",
    metric: "Incremento superior al 45% en costos operativos por bombeo convencional.",
    careers: "Ing. Electrónica + Ing. Industrial."
  },
  "node-cooperativa": {
    tag: "Nodo 5 · Economía Social y Cadenas de Valor",
    title: "Cooperativas y Trazabilidad Regional",
    desc: "Decenas de micro-productores de mezcal artesanal, panadería tradicional y derivados agrícolas trabajan aislados sin poder acceder a compras consolidadas.",
    context: "La falta de registros administrativos básicos, inventarios digitales y constitución legal impide que accedan a programas estatales o mercados institucionales.",
    metric: "Menos del 15% de las unidades productivas locales llevan contabilidad de costos.",
    careers: "Ing. Industrial + Ing. Informática + Contador Público."
  }
};

const SIM_CASES = {
  pitaya: {
    label: "Escenario 1",
    context: "Situación inicial: Un grupo de estudiantes diseñó un deshidratador solar funcional (78% apropiación local), pero no involucró a ninguna carrera económico-administrativa (25%) ni validó el empaque con la cooperativa de pitaya (30%). Resultado: el prototipo funciona, pero nadie sabe cuánto cuesta producir cada bolsa ni a quién vendérsela.",
    defaults: { trans: 25, tech: 78, actor: 30, kpi: 20 }
  },
  barro: {
    label: "Escenario 2",
    context: "Situación inicial: Se propuso crear una tienda en línea para artesanos de barro policromado usando una plataforma extranjera costosa (15% apropiación local) y sin levantar inventario real con los talleres (25% codiseño). Resultado: los artesanos no pueden pagar la mensualidad ni actualizar el catálogo.",
    defaults: { trans: 55, tech: 15, actor: 25, kpi: 30 }
  },
  agua: {
    label: "Escenario 3",
    context: "Situación inicial: Un comité comunitario de agua necesita monitorear el nivel de una olla pluvial. El proyecto técnico tiene buen diseño (72%), pero carece de métricas de ahorro de agua (15%) y de articulación con gestión comunitaria para financiar refacciones (20%).",
    defaults: { trans: 20, tech: 72, actor: 35, kpi: 15 }
  }
};

// Opciones equilibradas en longitud y complejidad para evitar respuestas obvias
const QUIZ_CASES = [
  {
    id: "q1",
    title: "Caso 1 · Dependencia tecnológica externa",
    question: "Un equipo propone automatizar el riego de una parcela en Acatlán usando sensores importados y una nube privada con renta mensual en dólares. ¿Qué ajuste garantiza sostenibilidad?",
    options: [
      { text: "Conservar el servidor extranjero y solicitar un subsidio municipal anual para cubrir la licencia de software.", ok: false, fb: "Incorrecto: Depender de subsidios externos para pagar rentas en dólares vuelve inviable el sistema al terminar el periodo." },
      { text: "Rediseñar con hardware abierto de bajo costo, operación offline local y capacitación de mantenimiento al productor.", ok: true, fb: "Correcto: La apropiación tecnológica y el bajo costo operativo aseguran continuidad real en la Mixteca." },
      { text: "Entregar el código fuente documentado en repositorio digital junto con las especificaciones técnicas al comisariado.", ok: false, fb: "Incorrecto: Sin transferencia técnica práctica ni interfaz usable, el código fuente no resuelve la operación cotidiana." }
    ]
  },
  {
    id: "q2",
    title: "Caso 2 · Aislamiento entre carreras",
    question: "Estudiantes de Industrias Alimentarias logran una conserva de mango con 10 meses de vida de anaquel, pero el grupo productor desconoce cómo fijar precios y facturar. ¿Cómo aplicar transversalidad?",
    options: [
      { text: "Cerrar el proyecto integrador en la validación bromatológica y turnar el expediente al área de vinculación externa.", ok: false, fb: "Incorrecto: Turnar un expediente sin modelo económico deja el producto sin viabilidad comercial en la comunidad." },
      { text: "Articular asignaturas de Gestión Empresarial y Contador Público para estructurar costos, marca y régimen fiscal.", ok: true, fb: "Correcto: La sinergia entre carreras transforma un prototipo técnico en una unidad económica viable." },
      { text: "Incorporar un seminario intensivo de legislación tributaria dentro de la misma asignatura de tecnología de alimentos.", ok: false, fb: "Incorrecto: La transversalidad aprovecha las competencias profesionales de otras carreras en lugar de duplicar temarios." }
    ]
  },
  {
    id: "q3",
    title: "Caso 3 · Falta de línea base e indicadores",
    question: "Un proyecto de mejora de procesos concluye entregando un manual impreso a un taller local, sin medir tiempos ni ahorros antes y después. ¿Qué debe exigirse?",
    options: [
      { text: "Una línea base inicial comparada contra indicadores cuantitativos verificados tras 60-90 días de prueba piloto.", ok: true, fb: "Correcto: Lo que no se mide no demuestra justicia social ni fundamenta residencias profesionales." },
      { text: "Un acta de entrega-recepción firmada y sellada por el representante del taller donde conste la recepción del manual.", ok: false, fb: "Incorrecto: Un acta protocolaria acredita la entrega del documento, pero no evidencia impacto productivo medible." },
      { text: "Una exposición oral ante sinodales académicos evaluada mediante rúbrica de expresión y diseño editorial del manual.", ok: false, fb: "Incorrecto: La evaluación formativa debe integrar rigor académico y resultados verificables directamente en campo." }
    ]
  },
  {
    id: "q4",
    title: "Caso 4 · Diseño de escritorio sin codiseño",
    question: "Un grupo diseña una despulpadora eléctrica sin visitar el taller receptor; al llevarla, descubren que la comunidad solo cuenta con corriente monofásica inestable. ¿Qué falló?",
    options: [
      { text: "Faltó diagnóstico situado y validación temprana con el actor receptor desde las primeras semanas del semestre.", ok: true, fb: "Correcto: El codiseño desde la semana 2 evita soluciones técnicamente incompatibles con el entorno." },
      { text: "No se gestionó previamente ante la comisión eléctrica la ampliación a red trifásica antes de iniciar el prototipo.", ok: false, fb: "Incorrecto: La ingeniería situada debe adaptarse a las condiciones reales de infraestructura de la comunidad." },
      { text: "Faltó incorporar un módulo de estabilización industrial de alto voltaje dentro del presupuesto inicial del taller.", ok: false, fb: "Incorrecto: Encarecer el equipo para compensar la falta de diagnóstico en campo compromete su viabilidad." }
    ]
  },
  {
    id: "q5",
    title: "Caso 5 · Asistencialismo vs. autonomía comunitaria",
    question: "Al finalizar el semestre, los estudiantes son los únicos que saben operar el sistema de inventario digital creado para una cooperativa. ¿Cómo evitar que el proyecto muera?",
    options: [
      { text: "Asignar el mantenimiento operativo como práctica obligatoria permanente para las siguientes generaciones del curso.", ok: false, fb: "Incorrecto: Generar dependencia permanente de los alumnos contradice el principio de autonomía comunitaria." },
      { text: "Realizar talleres de transferencia de capacidades y entregar guías visuales paso a paso a los socios.", ok: true, fb: "Correcto: La transferencia de conocimiento empodera al actor local y libera tiempo para escalar el proyecto." },
      { text: "Migrar los registros digitales hacia formatos impresos tradicionales para evitar fallas de captura entre los socios.", ok: false, fb: "Incorrecto: La solución es capacitar y simplificar la interfaz de usuario, no renunciar a la mejora tecnológica." }
    ]
  },
  {
    id: "q6",
    title: "Caso 6 · Vinculación con el arraigo profesional",
    question: "Un proyecto transversal logra reducir 30% los costos de producción de una microempresa en Acatlán. ¿Cuál es el siguiente paso institucional ideal?",
    options: [
      { text: "Resguardar la memoria técnica en el repositorio institucional como caso de éxito para futuras acreditaciones.", ok: false, fb: "Incorrecto: Limitarse al archivo académico desaprovecha oportunidades reales de inserción laboral en la región." },
      { text: "Formalizar residencias profesionales, educación dual o incubación de servicios técnicos locales.", ok: true, fb: "Correcto: Conectar el proyecto de aula con residencias o emprendimiento retiene el talento egresado en la región." },
      { text: "Replicar exactamente el mismo diagnóstico inicial con un nuevo grupo escolar durante el siguiente ciclo semestral.", ok: false, fb: "Incorrecto: Los nuevos equipos deben avanzar hacia fases de escalamiento, no repetir lo ya resuelto." }
    ]
  }
];

function isModuleUnlocked(modId) {
  if (modId === "welcome" || modId === "mod0") return true;
  const r0 = !!(state.docente.nombre && state.docente.carrera);
  if (modId === "mod1") return r0;
  const r1 = Object.values(state.nodeNotes).filter(t => (t || "").trim().length >= 40).length >= 3;
  if (modId === "mod2") return r0 && r1;
  const r2 = Object.keys(state.simSolvedCases).length >= 3;
  if (modId === "mod3") return r0 && r1 && r2;
  const c1 = state.matrix.comunidad.trim().length >= 3 && state.matrix.actor.trim().length >= 3 && state.matrix.problema.trim().length >= 15;
  const c2 = state.matrix.aliada !== "" && state.matrix.aporteAliada.trim().length >= 8;
  const c3 = /\d/.test(state.matrix.kpi1 || "") && /\d/.test(state.matrix.kpi2 || "");
  const c4 = state.matrix.titulo.trim().length >= 5 && state.matrix.arraigo.trim().length >= 10;
  const r3 = c1 && c2 && c3 && c4;
  if (modId === "mod4") return r0 && r1 && r2 && r3;
  const r4 = Object.keys(state.quizSolved).length >= 5;
  if (modId === "mod5") return r0 && r1 && r2 && r3 && r4;
  return false;
}

let isTransitioning = false;

function switchModule(modId) {
  if (!isModuleUnlocked(modId) || isTransitioning) return;

  const currentMod = document.querySelector(".module.active");
  const targetMod = document.getElementById(modId);
  if (!targetMod || currentMod === targetMod) return;

  isTransitioning = true;

  document.querySelectorAll(".step-btn").forEach(b => b.classList.remove("active"));
  const targetNav = document.getElementById(`nav-${modId}`);
  if (targetNav) targetNav.classList.add("active");

  if (currentMod) {
    currentMod.classList.remove("visible");
    currentMod.classList.add("leaving");

    setTimeout(() => {
      currentMod.classList.remove("active", "leaving");
      targetMod.classList.add("active");
      void targetMod.offsetWidth;
      targetMod.classList.add("visible");
      window.scrollTo({ top: 0, behavior: "smooth" });
      if (modId === "mod3") syncMatrixPreview();
      if (modId === "mod5") checkFinalCertification();
      isTransitioning = false;
    }, 340);
  } else {
    targetMod.classList.add("active");
    void targetMod.offsetWidth;
    targetMod.classList.add("visible");
    isTransitioning = false;
  }
}

document.querySelectorAll(".step-btn, [data-goto]").forEach(btn => {
  btn.addEventListener("click", () => {
    const target = btn.dataset.target || btn.dataset.goto;
    if (target && isModuleUnlocked(target)) switchModule(target);
  });
});

document.getElementById("brand-home").addEventListener("click", () => switchModule("welcome"));
document.getElementById("btn-start-course").addEventListener("click", () => switchModule("mod0"));

// ==================== MÓDULO 0 ====================
const selectCarrera = document.getElementById("doc-carrera");
const wrapOtraCarrera = document.getElementById("wrap-otra-carrera");

selectCarrera.addEventListener("change", () => {
  if (selectCarrera.value === "Otra") {
    wrapOtraCarrera.classList.remove("hidden");
  } else {
    wrapOtraCarrera.classList.add("hidden");
  }
});

function loadDocenteForm() {
  document.getElementById("doc-nombre").value = state.docente.nombre || "";
  document.getElementById("doc-correo").value = state.docente.correo || "";
  document.getElementById("doc-carrera").value = state.docente.carrera || "";
  document.getElementById("doc-otra-carrera").value = state.docente.otraCarrera || "";
  document.getElementById("doc-asignatura").value = state.docente.asignatura || "";
  if (state.docente.carrera === "Otra") {
    wrapOtraCarrera.classList.remove("hidden");
  }
}

document.getElementById("btn-save-profile").addEventListener("click", () => {
  const errEl = document.getElementById("profile-error-msg");
  const nombre = document.getElementById("doc-nombre").value.trim();
  const correo = document.getElementById("doc-correo").value.trim();
  const carrera = document.getElementById("doc-carrera").value;
  const otraCarrera = document.getElementById("doc-otra-carrera").value.trim();
  const asignatura = document.getElementById("doc-asignatura").value.trim();

  if (!nombre || !correo || !carrera || !asignatura) {
    errEl.textContent = "Por favor completa todos los campos obligatorios (*) antes de continuar.";
    return;
  }
  if (carrera === "Otra" && !otraCarrera) {
    errEl.textContent = "Por favor especifica el nombre de tu carrera o departamento.";
    return;
  }

  errEl.textContent = "";
  state.docente = { nombre, correo, carrera, otraCarrera, asignatura };
  saveState();
  syncToGoogleSheet("registro_docente");
  switchModule("mod1");
});

document.getElementById("btn-sync-cloud").addEventListener("click", () => {
  syncToGoogleSheet("sincronizacion_manual");
});

// ==================== MÓDULO 1 (3D INTERACTIVO) ====================
let activeNodeId = null;

function initVRModule() {
  const quickContainer = document.getElementById("vr-quick-buttons");
  Object.keys(NODES_DATA).forEach(nodeId => {
    const data = NODES_DATA[nodeId];
    const btn = document.createElement("button");
    btn.type = "button";
    const isDoc = (state.nodeNotes[nodeId] || "").trim().length >= 40;
    btn.className = "vr-node-pill" + (isDoc ? " visited" : "");
    btn.textContent = data.tag.split("·")[0].trim();
    btn.dataset.node = nodeId;
    btn.addEventListener("click", () => selectVRNode(nodeId));
    quickContainer.appendChild(btn);
  });

  document.querySelectorAll("#mixteca-scene .clickable").forEach(mesh => {
    mesh.addEventListener("click", (evt) => {
      evt.stopPropagation();
      const targetNode = mesh.getAttribute("data-node");
      if (targetNode) selectVRNode(targetNode);
    });
  });

  document.getElementById("btn-reset-cam").addEventListener("click", () => {
    const cam = document.getElementById("main-cam");
    if (cam) {
      cam.setAttribute("position", "0 3.1 3.6");
      cam.setAttribute("rotation", "-10 0 0");
    }
  });

  document.getElementById("btn-to-mod2").addEventListener("click", () => {
    switchModule("mod2");
  });

  updateVRStatus();
}

function selectVRNode(nodeId) {
  activeNodeId = nodeId;
  const data = NODES_DATA[nodeId];

  document.querySelectorAll("#mixteca-scene a-sphere.clickable").forEach(sp => {
    if (sp.getAttribute("data-node") === nodeId) {
      sp.setAttribute("color", "#10B981");
      sp.setAttribute("scale", "1.3 1.3 1.3");
    } else {
      sp.setAttribute("color", "#F59E0B");
      sp.setAttribute("scale", "1 1 1");
    }
  });

  document.getElementById("vr-empty").classList.add("hidden");
  document.getElementById("vr-detail").classList.remove("hidden");

  document.getElementById("vrd-tag").textContent = data.tag;
  document.getElementById("vrd-title").textContent = data.title;
  document.getElementById("vrd-desc").textContent = data.desc;
  document.getElementById("vrd-context").textContent = data.context;
  document.getElementById("vrd-metric").textContent = data.metric;
  document.getElementById("vrd-careers").textContent = data.careers;
  document.getElementById("vrd-note").value = state.nodeNotes[nodeId] || "";

  state.visitedNodes[nodeId] = true;
  saveState();
}

document.getElementById("btn-save-node").addEventListener("click", () => {
  if (!activeNodeId) return;
  const noteVal = document.getElementById("vrd-note").value.trim();
  if (noteVal.length < 40) {
    alert("Por favor redacta un análisis un poco más detallado (al menos 40 caracteres) sobre cómo intervendría tu asignatura.");
    return;
  }
  state.nodeNotes[activeNodeId] = noteVal;
  document.querySelectorAll(".vr-node-pill").forEach(p => {
    if ((state.nodeNotes[p.dataset.node] || "").trim().length >= 40) {
      p.classList.add("visited");
    }
  });
  saveState();
  syncToGoogleSheet("analisis_nodo_3d");
  updateVRStatus();
  const btn = document.getElementById("btn-save-node");
  btn.textContent = "✓ Análisis guardado en bitácora";
  setTimeout(() => { btn.textContent = "Guardar análisis de este nodo"; }, 1500);
});

function updateVRStatus() {
  const documentedCount = Object.values(state.nodeNotes).filter(txt => (txt || "").trim().length >= 40).length;
  document.getElementById("m1-counter").textContent = `Nodos documentados: ${documentedCount} / 3 requeridos`;
  const nextBtn = document.getElementById("btn-to-mod2");
  if (documentedCount >= 3) {
    nextBtn.disabled = false;
    nextBtn.textContent = "Continuar al Simulador de Equilibrio →";
  } else {
    nextBtn.disabled = true;
    nextBtn.textContent = `Documenta ${3 - documentedCount} nodo(s) más para continuar →`;
  }
}

// ==================== MÓDULO 2 (SIMULADOR DE EQUILIBRIO REALISTA) ====================
let simChart = null;
let currentImpact = 0;
let currentRetention = 0;

function initSimulator() {
  const caseSelect = document.getElementById("sim-case-select");
  const contextEl = document.getElementById("sim-case-context");

  function loadCaseDefaults(caseKey) {
    const c = SIM_CASES[caseKey];
    contextEl.textContent = c.context;
    document.getElementById("sl-trans").value = c.defaults.trans;
    document.getElementById("sl-tech").value = c.defaults.tech;
    document.getElementById("sl-actor").value = c.defaults.actor;
    document.getElementById("sl-kpi").value = c.defaults.kpi;
    recalculateSim();
  }

  caseSelect.addEventListener("change", () => {
    loadCaseDefaults(caseSelect.value);
  });

  const ctx = document.getElementById("simChart").getContext("2d");
  simChart = new Chart(ctx, {
    type: "bar",
    data: {
      labels: ["Impacto Comunitario", "Arraigo / Autoempleo", "Sostenibilidad Técnica", "Viabilidad Operativa"],
      datasets: [{
        label: "Índice Proyectado (%)",
        data: [0, 0, 0, 0],
        backgroundColor: ["#1B396A", "#802434", "#0284C7", "#D97706"],
        borderRadius: 6
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: { y: { min: 0, max: 100 } },
      plugins: { legend: { display: false } }
    }
  });

  ["sl-trans", "sl-tech", "sl-actor", "sl-kpi"].forEach(id => {
    document.getElementById(id).addEventListener("input", recalculateSim);
  });

  document.getElementById("btn-validate-sim-case").addEventListener("click", () => {
    const caseKey = caseSelect.value;
    if (currentImpact >= 80 && currentRetention >= 80) {
      state.simSolvedCases[caseKey] = true;
      saveState();
      syncToGoogleSheet("simulador_escenario");
      updateSimStatus();
      const btn = document.getElementById("btn-validate-sim-case");
      btn.textContent = "✓ Escenario acreditado";
    }
  });

  document.getElementById("btn-to-mod3").addEventListener("click", () => {
    switchModule("mod3");
  });

  loadCaseDefaults(caseSelect.value);
  updateSimStatus();
}

function optimalCurve(val, idealMin, idealMax) {
  if (val < idealMin) {
    return (val / idealMin) * 85;
  }
  if (val <= idealMax) {
    return 95;
  }
  const excess = val - idealMax;
  return Math.max(45, 95 - excess * 3.8);
}

function recalculateSim() {
  const trans = Number(document.getElementById("sl-trans").value);
  const tech = Number(document.getElementById("sl-tech").value);
  const actor = Number(document.getElementById("sl-actor").value);
  const kpi = Number(document.getElementById("sl-kpi").value);

  document.getElementById("val-trans").textContent = `${trans}%`;
  document.getElementById("val-tech").textContent = `${tech}%`;
  document.getElementById("val-actor").textContent = `${actor}%`;
  document.getElementById("val-kpi").textContent = `${kpi}%`;

  const sTrans = optimalCurve(trans, 68, 88);
  const sTech = optimalCurve(tech, 72, 90);
  const sActor = optimalCurve(actor, 72, 90);
  const sKpi = optimalCurve(kpi, 68, 88);

  currentImpact = Math.round(sActor * 0.35 + sTech * 0.30 + sKpi * 0.25 + sTrans * 0.10);
  currentRetention = Math.round(sTrans * 0.40 + sActor * 0.25 + sTech * 0.20 + sKpi * 0.15);
  const techSust = Math.round(sTech * 0.65 + sActor * 0.35);
  const opViab = Math.round(sTrans * 0.50 + sKpi * 0.50);

  document.getElementById("kpi-impact").textContent = `${currentImpact}%`;
  document.getElementById("kpi-retention").textContent = `${currentRetention}%`;

  simChart.data.datasets[0].data = [currentImpact, currentRetention, techSust, opViab];
  simChart.update();

  const fb = document.getElementById("sim-feedback");
  const valBtn = document.getElementById("btn-validate-sim-case");

  if (currentImpact >= 80 && currentRetention >= 80) {
    fb.className = "alert-box success mt-12";
    fb.textContent = "¡Equilibrio óptimo logrado! Evitaste tanto la falta de vinculación como el exceso burocrático. Registra este escenario.";
    valBtn.disabled = false;
    valBtn.textContent = "Validar y registrar este escenario";
  } else {
    fb.className = "alert-box mt-12";
    valBtn.disabled = true;
    valBtn.textContent = "Calibra entre 70% y 90% para lograr ≥ 80% en ambos índices";

    if (trans > 90 || tech > 92 || actor > 92 || kpi > 90) {
      fb.textContent = "Alerta de sobredimensionamiento: Llevar variables al extremo (>90%) genera sobre-ingeniería, exceso de trámites o desgaste del productor. Reduce los valores excesivos.";
    } else if (trans < 68) {
      fb.textContent = "Diagnóstico: Falta articular con Gestión Empresarial o Contaduría para que el proyecto sea económicamente sostenible.";
    } else if (actor < 72) {
      fb.textContent = "Diagnóstico: Participación comunitaria insuficiente; involucra al productor en el codiseño temprano.";
    } else if (tech < 72) {
      fb.textContent = "Diagnóstico: Apropiación tecnológica baja; prioriza soluciones mantenibles en la Mixteca.";
    } else {
      fb.textContent = "Diagnóstico: Ajusta la línea base e indicadores medibles dentro del rango óptimo (70% - 88%).";
    }
  }
}

function updateSimStatus() {
  const badgesWrap = document.getElementById("sim-case-badges");
  badgesWrap.innerHTML = "";
  Object.keys(SIM_CASES).forEach(k => {
    const span = document.createElement("span");
    const ok = !!state.simSolvedCases[k];
    span.className = "case-badge" + (ok ? " solved" : "");
    span.textContent = `${SIM_CASES[k].label}: ${ok ? "✓ Listo" : "Pendiente"}`;
    badgesWrap.appendChild(span);
  });

  const solvedCount = Object.keys(state.simSolvedCases).length;
  document.getElementById("m2-status").textContent = `Retos resueltos: ${solvedCount} / 3 escenarios`;
  const nextBtn = document.getElementById("btn-to-mod3");
  if (solvedCount >= 3) {
    nextBtn.disabled = false;
    nextBtn.textContent = "Continuar a la Matriz de Transversalidad →";
  }
}

// ==================== MÓDULO 3 (MATRIZ) ====================
const matrixFields = ["comunidad", "actor", "problema", "aliada", "aporteAliada", "titulo", "kpi1", "kpi2", "arraigo"];

function initMatrixModule() {
  matrixFields.forEach(key => {
    const el = document.getElementById(`mx-${key === "aporteAliada" ? "aporte-aliada" : key}`);
    if (!el) return;
    el.value = state.matrix[key] || "";
    el.addEventListener("input", () => {
      state.matrix[key] = el.value;
      saveState();
      syncMatrixPreview();
    });
  });

  document.getElementById("btn-download-matrix").addEventListener("click", () => {
    syncToGoogleSheet("descarga_matriz_pdf");
    downloadMatrixPDF();
  });

  document.getElementById("btn-to-mod4").addEventListener("click", () => {
    syncToGoogleSheet("matriz_completada");
    switchModule("mod4");
  });

  syncMatrixPreview();
}

function generateCustomRecommendations() {
  const recs = [];
  const aliada = state.matrix.aliada;
  const problema = (state.matrix.problema || "").toLowerCase();

  if (aliada.includes("Gestión") || aliada.includes("Contador")) {
    recs.push("Organizar una sesión conjunta en semana 5 para construir la estructura de costos unitarios, punto de equilibrio y régimen fiscal simplificado junto con el actor receptor.");
  } else if (aliada.includes("Electrónica") || aliada.includes("Informática")) {
    recs.push("Priorizar componentes disponibles en el mercado regional y diseñar manuales visuales offline para que los usuarios locales operen el sistema sin dependencia externa.");
  } else if (aliada.includes("Alimentarias") || aliada.includes("Industrial")) {
    recs.push("Establecer un protocolo de inocuidad, control de mermas y estandarización de procesos desde la prueba piloto inicial.");
  } else {
    recs.push("Definir desde la semana 2 una rúbrica compartida entre ambos docentes para evaluar tanto el componente técnico como su pertinencia social.");
  }

  if (problema.includes("agua") || problema.includes("riego") || problema.includes("pluvial")) {
    recs.push("Documentar el volumen de agua captada o ahorrada (en litros o m³) durante al menos 4 semanas de estiaje para validar el impacto ambiental.");
  } else {
    recs.push("Aplicar la Ficha de Línea Base en la semana 2 para contrastar los indicadores iniciales frente a los resultados de cierre de semestre.");
  }

  recs.push("Vincular a los estudiantes con mejor desempeño para continuar el proyecto mediante Residencia Profesional o servicio social comunitario en Acatlán de Osorio.");
  return recs;
}

function syncMatrixPreview() {
  const carreraDoc = state.docente.carrera === "Otra"
    ? (state.docente.otraCarrera || "Otra carrera")
    : (state.docente.carrera || "Carrera no definida");
  const liderStr = `${carreraDoc} — ${state.docente.asignatura || "Asignatura no definida"}`;
  document.getElementById("mx-lider").value = liderStr;

  const notesEntries = Object.entries(state.nodeNotes).filter(([, v]) => (v || "").trim().length > 0);
  const banner = document.getElementById("imported-notes-banner");
  if (notesEntries.length > 0) {
    banner.classList.remove("hidden");
    banner.innerHTML = `<strong>Tus análisis previos del Mirador 3D:</strong> ` +
      notesEntries.map(([k, v]) => `${NODES_DATA[k].tag.split("·")[0]}: "${v}"`).join(" | ");
  }

  document.getElementById("prev-docente").textContent = state.docente.nombre || "Docente Participante";
  document.getElementById("prev-lider").textContent = liderStr;
  document.getElementById("prev-aliada").textContent = state.matrix.aliada
    ? `${state.matrix.aliada} (${state.matrix.aporteAliada || "Sin especificar aporte"})` : "—";
  document.getElementById("prev-actor").textContent = state.matrix.comunidad || state.matrix.actor
    ? `${state.matrix.comunidad} · ${state.matrix.actor}` : "—";
  document.getElementById("prev-titulo").textContent = state.matrix.titulo || "—";
  document.getElementById("prev-problema").textContent = state.matrix.problema || "—";
  document.getElementById("prev-kpi1").textContent = state.matrix.kpi1 || "—";
  document.getElementById("prev-kpi2").textContent = state.matrix.kpi2 || "—";
  document.getElementById("prev-arraigo").textContent = state.matrix.arraigo || "—";

  const c1 = state.matrix.comunidad.trim().length >= 3 && state.matrix.actor.trim().length >= 3 && state.matrix.problema.trim().length >= 15;
  const c2 = state.matrix.aliada !== "" && state.matrix.aporteAliada.trim().length >= 8;
  const hasNum = (s) => /\d/.test(s || "");
  const c3 = hasNum(state.matrix.kpi1) && hasNum(state.matrix.kpi2);
  const c4 = state.matrix.titulo.trim().length >= 5 && state.matrix.arraigo.trim().length >= 10;

  toggleCheck("chk-actor", c1);
  toggleCheck("chk-trans", c2);
  toggleCheck("chk-kpi", c3);
  toggleCheck("chk-arraigo", c4);

  const pct = [c1, c2, c3, c4].filter(Boolean).length * 25;
  document.getElementById("m3-validator-chip").textContent = `Completitud de Matriz: ${pct}%`;
  document.getElementById("matrix-pct-label").textContent = `${pct}%`;
  document.getElementById("matrix-progress-bar").style.width = `${pct}%`;

  const hintEl = document.getElementById("matrix-missing-hint");
  if (pct < 100) {
    const pendientes = [];
    if (!c1) pendientes.push("Diagnóstico situado (comunidad, actor y problemática ≥15 caracteres)");
    if (!c2) pendientes.push("Carrera aliada y su aportación");
    if (!c3) pendientes.push("Cifras o porcentajes numéricos en ambos indicadores");
    if (!c4) pendientes.push("Título del proyecto y estrategia de arraigo");
    hintEl.textContent = `Falta completar (${100 - pct}% restante): ${pendientes.join("; ")}.`;
  } else {
    hintEl.textContent = "¡Matriz completa al 100%! Ya puedes descargar tu PDF con guía de aplicación.";
  }

  const recsList = document.getElementById("prev-recommendations");
  if (pct >= 50) {
    recsList.innerHTML = generateCustomRecommendations().map(r => `<li>${r}</li>`).join("");
  }

  const ready = pct === 100;
  document.getElementById("btn-download-matrix").disabled = !ready;
  document.getElementById("btn-to-mod4").disabled = !ready;
  if (ready) {
    document.getElementById("btn-to-mod4").textContent = "Continuar a la Auditoría Formativa →";
  }
}

function toggleCheck(id, ok) {
  const el = document.getElementById(id);
  if (ok) el.classList.add("ok");
  else el.classList.remove("ok");
}

// Helper que renderiza el clon en un contenedor visible en pantalla (detrás de un telón blanco) para evitar PDFs en blanco
function renderElementToPdf(sourceElement, pdfOptions) {
  const overlay = document.createElement("div");
  overlay.style.position = "fixed";
  overlay.style.inset = "0";
  overlay.style.background = "rgba(255, 255, 255, 0.96)";
  overlay.style.zIndex = "99999";
  overlay.style.display = "flex";
  overlay.style.alignItems = "flex-start";
  overlay.style.justifyContent = "center";
  overlay.style.overflow = "auto";
  overlay.style.padding = "20px";

  const clone = sourceElement.cloneNode(true);
  clone.style.display = "block";
  overlay.appendChild(clone);
  document.body.appendChild(overlay);

  return html2pdf()
    .set(pdfOptions)
    .from(clone)
    .save()
    .finally(() => {
      if (document.body.contains(overlay)) {
        document.body.removeChild(overlay);
      }
    });
}

// Generación segura de PDF para Matriz desde cualquier módulo
function downloadMatrixPDF() {
  syncMatrixPreview();
  const source = document.getElementById("pdf-matrix-template");
  const clone = source.cloneNode(true);
  clone.style.width = "720px";
  clone.style.background = "#FFFFFF";
  clone.style.padding = "24px";

  renderElementToPdf(clone, {
    margin: 10,
    filename: "Matriz_Transversalidad_y_Guia.pdf",
    image: { type: "jpeg", quality: 0.98 },
    html2canvas: { scale: 2, useCORS: true, scrollY: 0 },
    jsPDF: { unit: "mm", format: "letter", orientation: "portrait" }
  });
}

// Generación segura de Reconocimiento en formato HORIZONTAL (landscape) sin recorte
function downloadCertificatePDF() {
  checkFinalCertification();
  const source = document.getElementById("pdf-cert-template");

  renderElementToPdf(source, {
    margin: 8,
    filename: "Reconocimiento_Participacion_Docente.pdf",
    image: { type: "jpeg", quality: 0.98 },
    html2canvas: { scale: 2, useCORS: true, scrollY: 0 },
    jsPDF: { unit: "mm", format: "letter", orientation: "landscape" }
  });
}

// ==================== MÓDULO 4 (AUDITORÍA) ====================
function initQuizModule() {
  const container = document.getElementById("quiz-container");
  container.innerHTML = "";
  QUIZ_CASES.forEach((item, idx) => {
    const card = document.createElement("div");
    card.className = "card quiz-card";
    card.innerHTML = `<h4>${item.title}</h4><p class="small-text">${item.question}</p><div class="quiz-options"></div><div class="quiz-fb" id="fb-${item.id}"></div>`;
    const optsWrap = card.querySelector(".quiz-options");

    // Rotación determinística para variar la posición de la opción correcta
    const rotated = item.options.map((o, i) => item.options[(i + idx) % item.options.length]);

    rotated.forEach(opt => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "quiz-opt";
      btn.textContent = opt.text;
      btn.addEventListener("click", () => {
        optsWrap.querySelectorAll(".quiz-opt").forEach(b => b.classList.remove("correct", "wrong"));
        const fbEl = document.getElementById(`fb-${item.id}`);
        if (opt.ok) {
          btn.classList.add("correct");
          fbEl.style.color = "#15803D";
          state.quizSolved[item.id] = true;
          delete state.quizWrong[item.id];
        } else {
          btn.classList.add("wrong");
          fbEl.style.color = "#B91C1C";
          state.quizWrong[item.id] = true;
          delete state.quizSolved[item.id];
        }
        fbEl.textContent = opt.fb;
        saveState();
        updateQuizStatus();
      });
      optsWrap.appendChild(btn);
    });
    container.appendChild(card);
  });

  document.getElementById("btn-to-mod5").addEventListener("click", () => {
    syncToGoogleSheet("auditoria_completada");
    switchModule("mod5");
  });

  document.getElementById("btn-mod4-matrix-pdf").addEventListener("click", () => {
    downloadMatrixPDF();
  });

  updateQuizStatus();
}

function updateQuizStatus() {
  const solved = Object.keys(state.quizSolved).length;
  const total = QUIZ_CASES.length;
  document.getElementById("m4-score").textContent = `Aciertos: ${solved} / ${total} casos`;

  const summaryPanel = document.getElementById("audit-summary-panel");
  const fbText = document.getElementById("audit-feedback-text");

  if (solved >= 5) {
    summaryPanel.classList.remove("hidden");
    fbText.textContent = `Has obtenido ${solved} de ${total} aciertos (${Math.round((solved / total) * 100)}%). Tu criterio socio-tecnológico muestra dominio sólido en apropiación local, transversalidad curricular y medición de impacto. Avanza al cierre para descargar tus plantillas Word y tu reconocimiento.`;
  } else {
    summaryPanel.classList.add("hidden");
  }
}

// ==================== MÓDULO 5 (RECONOCIMIENTO Y PLANTILLAS WORD) ====================
function checkFinalCertification() {
  const r0 = state.docente.nombre.trim().length > 2 && state.docente.carrera !== "";
  const r1 = Object.values(state.nodeNotes).filter(t => (t || "").trim().length >= 40).length >= 3;
  const r2 = Object.keys(state.simSolvedCases).length >= 3;
  const r3 = !document.getElementById("btn-to-mod4").disabled;
  const r4 = Object.keys(state.quizSolved).length >= 5;

  toggleCheck("req-mod0", r0);
  toggleCheck("req-mod1", r1);
  toggleCheck("req-mod2", r2);
  toggleCheck("req-mod3", r3);
  toggleCheck("req-mod4", r4);

  const allOk = r0 && r1 && r2 && r3 && r4;
  const statusChip = document.getElementById("m5-status");
  const unlockedBox = document.getElementById("cert-unlocked-box");

  if (allOk) {
    statusChip.textContent = "Estado: ✓ Acreditado al 100%";
    unlockedBox.classList.remove("hidden");

    const carreraDoc = state.docente.carrera === "Otra"
      ? state.docente.otraCarrera
      : state.docente.carrera;

    document.getElementById("final-doc-name").textContent = state.docente.nombre;
    document.getElementById("cert-nombre").textContent = state.docente.nombre;
    document.getElementById("cert-carrera").textContent = `${carreraDoc} · ${state.docente.asignatura}`;
    document.getElementById("cert-proyecto").textContent = state.matrix.titulo;
    document.getElementById("cert-folio").textContent = `Folio: LAB-2026-${Math.abs(hashCode(state.docente.nombre)).toString().slice(0, 4)}`;
    document.getElementById("cert-fecha").textContent = `Emisión: ${new Date().toLocaleDateString("es-MX")}`;
  } else {
    statusChip.textContent = "Estado: Actividades pendientes";
    unlockedBox.classList.add("hidden");
  }
}

function hashCode(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = ((hash << 5) - hash) + str.charCodeAt(i);
    hash |= 0;
  }
  return hash;
}

document.getElementById("btn-final-cert-pdf").addEventListener("click", () => {
  syncToGoogleSheet("descarga_reconocimiento");
  downloadCertificatePDF();
});

document.getElementById("btn-final-matrix-pdf").addEventListener("click", () => {
  downloadMatrixPDF();
});

// Descarga directa de plantillas diseñadas para Microsoft Word (.doc)
window.downloadWordTemplate = function(tipo) {
  let filename = "Plantilla_Docente.doc";
  let bodyHtml = "";

  if (tipo === "lineabase") {
    filename = "Plantilla_1_Ficha_Linea_Base_Comunitaria.doc";
    bodyHtml = `
      <div style="background:#1B396A;color:#ffffff;padding:16px 20px;border-bottom:4px solid #802434;">
        <h2 style="margin:0;font-size:16pt;">FICHA DE DIAGNÓSTICO Y LÍNEA BASE COMUNITARIA</h2>
        <p style="margin:4px 0 0;font-size:10pt;">Instrumento de trabajo de campo para equipos estudiantiles</p>
      </div>
      <p style="font-size:10.5pt;color:#334155;"><strong>Instrucciones:</strong> Completen esta ficha durante las semanas 1 a 3 en conjunto con el actor social o productivo receptor antes de construir cualquier prototipo.</p>
      <table border="1" cellspacing="0" cellpadding="8" style="width:100%;border-collapse:collapse;font-size:10.5pt;">
        <tr><td style="width:35%;background:#F1F5F9;font-weight:bold;color:#1B396A;">Proyecto Integrador:</td><td>${state.matrix.titulo || ""}</td></tr>
        <tr><td style="background:#F1F5F9;font-weight:bold;color:#1B396A;">Carreras y Asignaturas Articuladas:</td><td>${state.docente.carrera || ""} / ${state.matrix.aliada || ""}</td></tr>
        <tr><td style="background:#F1F5F9;font-weight:bold;color:#1B396A;">Comunidad y Actor Receptor:</td><td>${state.matrix.comunidad || ""} — ${state.matrix.actor || ""}</td></tr>
        <tr><td style="background:#F1F5F9;font-weight:bold;color:#1B396A;">Integrantes del Equipo:</td><td><br/><br/></td></tr>
        <tr><td style="background:#F1F5F9;font-weight:bold;color:#1B396A;">Situación Inicial (Antes de intervenir):</td><td><br/><br/><br/></td></tr>
        <tr><td style="background:#F1F5F9;font-weight:bold;color:#1B396A;">Dato Cuantitativo de Línea Base (Ej. % merma, costo, litros, horas):</td><td><br/><br/></td></tr>
        <tr><td style="background:#F1F5F9;font-weight:bold;color:#1B396A;">Meta Cuantitativa Comprometida al Cierre:</td><td><br/><br/></td></tr>
      </table>
    `;
  } else if (tipo === "carta") {
    filename = "Plantilla_2_Carta_Codiseno_Actor_Local.doc";
    bodyHtml = `
      <div style="background:#802434;color:#ffffff;padding:16px 20px;border-bottom:4px solid #1B396A;">
        <h2 style="margin:0;font-size:16pt;">CARTA DE CODISEÑO Y COLABORACIÓN COMUNITARIA</h2>
        <p style="margin:4px 0 0;font-size:10pt;">Acuerdo de trabajo conjunto entre aula y comunidad</p>
      </div>
      <p style="text-align:right;font-size:10.5pt;">Acatlán de Osorio, Puebla, a ____ de ______________ de 2026.</p>
      <p style="font-size:11pt;line-height:1.6;">
        Por medio de la presente, el equipo estudiantil de las carreras de <strong>${state.docente.carrera || "____________________"}</strong> y <strong>${state.matrix.aliada || "____________________"}</strong> formaliza el acuerdo de colaboración con <strong>${state.matrix.actor || "______________________________"}</strong>, ubicado en <strong>${state.matrix.comunidad || "____________________"}</strong>, para el desarrollo del proyecto titulado:
      </p>
      <div style="background:#EFF6FF;border-left:4px solid #1B396A;padding:10px 14px;font-weight:bold;color:#1B396A;margin:12px 0;">
        "${state.matrix.titulo || "Título del Proyecto Integrador"}"
      </div>
      <table border="1" cellspacing="0" cellpadding="8" style="width:100%;border-collapse:collapse;font-size:10.5pt;">
        <tr style="background:#F1F5F9;color:#1B396A;font-weight:bold;">
          <th style="width:50%;">Compromisos del Equipo Académico</th>
          <th style="width:50%;">Compromisos del Actor Receptor</th>
        </tr>
        <tr>
          <td style="vertical-align:top;">
            • Realizar visitas diagnósticas respetando los tiempos productivos.<br/>
            • Diseñar una solución apropiable y de bajo costo operativo.<br/>
            • Entregar guía ilustrada de uso y mantenimiento al cierre.
          </td>
          <td style="vertical-align:top;">
            • Compartir información real sobre el proceso o necesidad.<br/>
            • Validar el diseño preliminar en la Semana 8.<br/>
            • Participar en la prueba piloto durante la Semana 13.
          </td>
        </tr>
      </table>
      <br/><br/>
      <table style="width:100%;text-align:center;font-size:10.5pt;">
        <tr>
          <td>_______________________________<br/><strong>${state.docente.nombre || "Docente Asesor"}</strong><br/>Docente Responsable</td>
          <td>_______________________________<br/><strong>Representante del Actor Receptor</strong><br/>${state.matrix.actor || "Comunidad / Taller"}</td>
        </tr>
      </table>
    `;
  } else {
    filename = "Plantilla_3_Rubrica_Evaluacion_Transversal.doc";
    bodyHtml = `
      <div style="background:#1B396A;color:#ffffff;padding:16px 20px;border-bottom:4px solid #D97706;">
        <h2 style="margin:0;font-size:16pt;">RÚBRICA DE EVALUACIÓN TRANSVERSAL SITUADA</h2>
        <p style="margin:4px 0 0;font-size:10pt;">Instrumento compartido para docentes de asignaturas articuladas</p>
      </div>
      <p style="font-size:10.5pt;"><strong>Proyecto evaluado:</strong> ${state.matrix.titulo || "______________________________"}</p>
      <table border="1" cellspacing="0" cellpadding="7" style="width:100%;border-collapse:collapse;font-size:9.8pt;">
        <tr style="background:#1B396A;color:#ffffff;">
          <th style="width:22%;">Criterio (Ponderación)</th>
          <th style="width:26%;">Excelente (100 - 90)</th>
          <th style="width:26%;">Suficiente (89 - 70)</th>
          <th style="width:26%;">Insuficiente (&lt; 70)</th>
        </tr>
        <tr>
          <td style="background:#F8FAFC;font-weight:bold;">1. Diagnóstico y Línea Base (25%)</td>
          <td>Presenta datos cuantitativos verificados en campo con el actor local antes de diseñar.</td>
          <td>Describe el problema de forma general pero carece de mediciones iniciales precisas.</td>
          <td>Parte de supuestos teóricos sin haber consultado al actor comunitario.</td>
        </tr>
        <tr>
          <td style="background:#F8FAFC;font-weight:bold;">2. Sinergia Transversal (25%)</td>
          <td>Integra herramientas técnicas de ingeniería y análisis financiero/administrativo de forma coherente.</td>
          <td>Las dos asignaturas aportan entregables pero funcionan por separado sin retroalimentarse.</td>
          <td>El proyecto se aborda desde una sola disciplina de manera aislada.</td>
        </tr>
        <tr>
          <td style="background:#F8FAFC;font-weight:bold;">3. Apropiación Local (25%)</td>
          <td>Solución mantenible con insumos accesibles en la Mixteca y compatible con la infraestructura real.</td>
          <td>Funciona en laboratorio pero requiere ajustes de costo o mantenimiento para operar en campo.</td>
          <td>Depende de licencias o refacciones costosas inviables para el usuario receptor.</td>
        </tr>
        <tr>
          <td style="background:#F8FAFC;font-weight:bold;">4. Impacto y Transferencia (25%)</td>
          <td>Demuestra mejora medible contra la línea base y entrega manual operativo al usuario.</td>
          <td>Presenta prototipo funcional pero sin métricas comparativas ni capacitación al actor.</td>
          <td>Entrega únicamente reporte escrito sin transferencia práctica.</td>
        </tr>
      </table>
    `;
  }

  const fullWordDoc = `
    <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
    <head><meta charset='utf-8'><title>${filename}</title></head>
    <body style="font-family:Calibri, Arial, sans-serif; color:#1E293B;">
      ${bodyHtml}
    </body>
    </html>
  `;

  const blob = new Blob(["\ufeff", fullWordDoc], { type: "application/msword;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
};

function updateGlobalProgress() {
  let pct = 0;
  if (state.docente.nombre && state.docente.carrera) {
    pct += 15;
    document.getElementById("nav-mod0").classList.add("done");
  }
  if (Object.values(state.nodeNotes).filter(t => (t || "").trim().length >= 40).length >= 3) {
    pct += 25;
    document.getElementById("nav-mod1").classList.add("done");
  }
  if (Object.keys(state.simSolvedCases).length >= 3) {
    pct += 20;
    document.getElementById("nav-mod2").classList.add("done");
  }
  if (!document.getElementById("btn-to-mod4").disabled) {
    pct += 25;
    document.getElementById("nav-mod3").classList.add("done");
  }
  if (Object.keys(state.quizSolved).length >= 5) {
    pct += 15;
    document.getElementById("nav-mod4").classList.add("done");
    document.getElementById("nav-mod5").classList.add("done");
  }

  ["welcome", "mod0", "mod1", "mod2", "mod3", "mod4", "mod5"].forEach(id => {
    const navBtn = document.getElementById(`nav-${id}`);
    if (!navBtn) return;
    if (isModuleUnlocked(id)) {
      navBtn.classList.remove("locked");
      navBtn.removeAttribute("title");
    } else {
      navBtn.classList.add("locked");
      navBtn.title = "Completa el módulo anterior para revelar este tema";
    }
  });

  document.getElementById("global-progress-text").textContent = `${pct}%`;
  document.getElementById("global-progress-bar").style.width = `${pct}%`;
}

loadDocenteForm();
initVRModule();
initSimulator();
initMatrixModule();
initQuizModule();
updateGlobalProgress();
