const STORAGE_KEY = "itsao_transversalidad_v5";
const APPS_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbxqqX9fHscibVYwOB0uyBEyiG3NwgvwnVhLfdIZUle00JL66Nrwk8nJTxR82iGj68yH/exec";

const DEFAULT_FORUM_POSTS_BY_GROUP = {
  "Grupo 1": [
    {
      id: "seed-g1-1",
      grupo: "Grupo 1",
      autor: "Dr. Carlos Ramírez Mendoza",
      cuerpoAcademico: "CA-ITSAO-02 Sistemas Productivos Sustentables",
      carrera: "Ingeniería Industrial",
      asignatura: "Estudio del Trabajo II",
      aliada: "Ingeniería en Industrias Alimentarias",
      titulo: "Optimización de tiempos y secado higiénico de pitaya en San Bernardo",
      objetivo: "Contacto con el área aliada elegida",
      mensaje: "Buscamos docente del Grupo 1 de Industrias Alimentarias para validar curvas de deshidratación y parámetros de inocuidad. Nosotros aportamos balanceo de líneas y distribución de planta.",
      fecha: "Ejemplo guía · Grupo 1",
      isUser: false,
      comments: [
        { autor: "Mtra. Elena Vázquez (Alimentarias)", texto: "Nos interesa sumar a nuestro grupo de Tecnología de Frutas y Hortalizas en semana 3." }
      ]
    }
  ],
  "Grupo 2": [
    {
      id: "seed-g2-1",
      grupo: "Grupo 2",
      autor: "Mtra. Sofía Herrera Castillo",
      cuerpoAcademico: "CA-ITSAO-04 Gestión e Innovación Empresarial",
      carrera: "Ingeniería en Gestión Empresarial",
      asignatura: "Plan de Negocios",
      aliada: "Ingeniería Informática",
      titulo: "Catálogo digital y costos reales para talleres de barro policromado",
      objetivo: "Explorar alianza con un área diferente",
      mensaje: "Inicialmente pensamos solo en una tienda web, pero estamos abiertos a colaborar con colegas del Grupo 2 de Contador Público o Informática para integrar inventarios y facturación simplificada.",
      fecha: "Ejemplo guía · Grupo 2",
      isUser: false,
      comments: []
    }
  ]
};

const state = JSON.parse(localStorage.getItem(STORAGE_KEY)) || {
  docente: { nombre: "", correo: "", grupo: "", carrera: "", otraCarrera: "", cuerpoAcademico: "", asignatura: "" },
  visitedNodes: {},
  nodeNotes: {},
  simSolvedCases: {},
  matrix: {
    cuerpoAcademico: "",
    comunidad: "",
    actor: "",
    problema: "",
    aliada: "",
    aporteAliada: "",
    titulo: "",
    kpi1: "",
    kpi2: "",
    arraigo: "",
    riesgoDesc: "",
    riesgoNivel: "",
    riesgoMitigacion: ""
  },
  forum: {
    published: false,
    goal: "Contacto con el área aliada elegida",
    pitch: "",
    altArea: "",
    postsByGroup: {
      "Grupo 1": DEFAULT_FORUM_POSTS_BY_GROUP["Grupo 1"],
      "Grupo 2": DEFAULT_FORUM_POSTS_BY_GROUP["Grupo 2"]
    }
  },
  quizSolved: {},
  quizWrong: {}
};

// Migración segura de propiedades
if (!state.docente.grupo) state.docente.grupo = "";
if (!state.docente.cuerpoAcademico) state.docente.cuerpoAcademico = "";
if (!state.matrix.cuerpoAcademico) state.matrix.cuerpoAcademico = "";
if (!state.matrix.riesgoDesc) state.matrix.riesgoDesc = "";
if (!state.matrix.riesgoNivel) state.matrix.riesgoNivel = "";
if (!state.matrix.riesgoMitigacion) state.matrix.riesgoMitigacion = "";
if (!state.forum || !state.forum.postsByGroup) {
  state.forum = {
    published: false,
    goal: "Contacto con el área aliada elegida",
    pitch: "",
    altArea: "",
    postsByGroup: {
      "Grupo 1": DEFAULT_FORUM_POSTS_BY_GROUP["Grupo 1"],
      "Grupo 2": DEFAULT_FORUM_POSTS_BY_GROUP["Grupo 2"]
    }
  };
}

// Detectar si se abrió con ?grupo=1 o ?grupo=2 en la URL
const urlGrupoParam = new URLSearchParams(window.location.search).get("grupo");
let forcedGroupFromUrl = "";
if (urlGrupoParam === "1" || urlGrupoParam === "Grupo 1") {
  forcedGroupFromUrl = "Grupo 1";
  state.docente.grupo = "Grupo 1";
} else if (urlGrupoParam === "2" || urlGrupoParam === "Grupo 2") {
  forcedGroupFromUrl = "Grupo 2";
  state.docente.grupo = "Grupo 2";
}

function getActiveGroup() {
  return state.docente.grupo || forcedGroupFromUrl || "Grupo 1";
}

function updateGroupBadgesUI() {
  const grp = state.docente.grupo || forcedGroupFromUrl;
  const topBadge = document.getElementById("topbar-group-badge");
  if (topBadge) {
    if (grp) {
      topBadge.textContent = grp;
      topBadge.classList.remove("hidden");
    } else {
      topBadge.classList.add("hidden");
    }
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  updateGroupBadgesUI();
  updateGlobalProgress();
}

// Envío general de progreso a Google Sheets
async function syncToGoogleSheet(evento = "avance") {
  const statusEl = document.getElementById("sync-status-msg");
  if (!APPS_SCRIPT_URL) return;

  try {
    if (statusEl) statusEl.textContent = "Guardando avance en Google Sheets...";
    const carreraFinal = state.docente.carrera === "Otra"
      ? `Otra: ${state.docente.otraCarrera}`
      : state.docente.carrera;

    const payload = {
      tipo: "avance_general",
      fecha: new Date().toLocaleString("es-MX"),
      evento,
      grupo: getActiveGroup(),
      nombre: state.docente.nombre || "Sin nombre",
      correo: state.docente.correo || "Sin correo",
      carrera: carreraFinal || "Sin carrera",
      cuerpo_academico: state.matrix.cuerpoAcademico || state.docente.cuerpoAcademico || "No especificado",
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
      matriz_riesgos: state.matrix.riesgoDesc
        ? `${state.matrix.riesgoDesc} [${state.matrix.riesgoNivel || "N/A"}] -> ${state.matrix.riesgoMitigacion}`
        : "",
      foro_publicado: state.forum.published ? "Sí" : "No",
      foro_objetivo: state.forum.goal || "",
      foro_mensaje: state.forum.pitch || "",
      auditoria_aciertos: Object.keys(state.quizSolved).length
    };

    await fetch(APPS_SCRIPT_URL, {
      method: "POST",
      mode: "no-cors",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(payload)
    });

    if (statusEl) statusEl.textContent = `✓ Datos de ${getActiveGroup()} respaldados en Google Sheets.`;
  } catch (err) {
    if (statusEl) statusEl.textContent = "✓ Guardado localmente en este navegador.";
  }
}

// Envío específico de publicaciones y comentarios del Foro a la hoja "Foro" filtrada por grupo
async function sendForumRecordToCloud(record) {
  if (!APPS_SCRIPT_URL) return;
  try {
    await fetch(APPS_SCRIPT_URL, {
      method: "POST",
      mode: "no-cors",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(record)
    });
  } catch (err) {
    // Respaldo local conservado si no hay conexión
  }
}

// Descarga las publicaciones y comentarios exclusivamente del grupo del docente
let forumRequestPending = false;
async function fetchGroupForumPosts() {
  if (forumRequestPending) return;
  const connection = document.getElementById("forum-connection");
  const grupo = getActiveGroup();
  const groupChip = document.getElementById("m4-group-chip");
  const inlineLabel = document.getElementById("forum-group-inline");
  const boardLabel = document.getElementById("forum-board-group-label");
  if (groupChip) groupChip.textContent = `Espacio exclusivo: ${grupo}`;
  if (inlineLabel) inlineLabel.textContent = grupo;
  if (boardLabel) boardLabel.textContent = grupo;

  if (!APPS_SCRIPT_URL) {
    renderForumPosts();
    return;
  }

  forumRequestPending = true;
  try {
    const res = await fetch(`${APPS_SCRIPT_URL}?grupo=${encodeURIComponent(grupo)}`, {cache:"no-store",signal:AbortSignal.timeout(10000)});
    if (!res.ok) throw new Error("Foro no disponible");
    const json = await res.json();
    if (!Array.isArray(json?.posts)) throw new Error("Respuesta de foro no válida");
    if (getActiveGroup() === grupo) {
      const correoActual = (state.docente.correo || "").trim().toLowerCase();
      const cloudPosts = json.posts
        .filter(p => (p.grupo || "").trim() === grupo)
        .map(p => ({
          ...p,
          isUser: correoActual !== "" && String(p.id || "").toLowerCase().includes(correoActual)
        }));

      const localPosts = state.forum.postsByGroup[grupo] || [];
      const userLocalPost = localPosts.find(p => p.isUser);

      for (const post of cloudPosts) {
        const confirmed = post.comments || [];
        const local = localPosts.find(entry => entry.id === post.id);
        const pending = (local?.comments || []).filter(comment => comment.pending && !confirmed.some(remote =>
          forumAuthor(remote).name === forumAuthor(comment).name && remote.texto === comment.texto));
        post.comments = [...confirmed,...pending];
      }
      const acknowledged = userLocalPost && cloudPosts.some(post => post.id === userLocalPost.id && post.mensaje === userLocalPost.mensaje);
      if (acknowledged) document.getElementById("forum-msg").textContent = "Propuesta confirmada en el tablero compartido.";
      connection.textContent = "Tablero actualizado. Se vuelve a consultar cada 12 segundos mientras está abierto.";
      let merged = cloudPosts;
      if (userLocalPost && !acknowledged) {
        merged = [userLocalPost, ...cloudPosts.filter(post => post.id !== userLocalPost.id)];
      }
      if (merged.length === 0) {
        merged = DEFAULT_FORUM_POSTS_BY_GROUP[grupo] || [];
      }

      if (JSON.stringify(localPosts) !== JSON.stringify(merged)) {
        state.forum.postsByGroup[grupo] = merged;
        saveState();
        if (!document.activeElement?.matches(".forum-reply-input")) renderForumPosts();
      }
    }
  } catch (err) {
    connection.textContent = "El servicio compartido no está disponible. Se muestran los datos guardados en este navegador.";
  } finally {
    forumRequestPending = false;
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

function getMatrixRequirements() {
  const {comunidad, actor, problema, kpi1, kpi2, titulo, arraigo} = state.matrix;
  return {
    actor: comunidad.trim().length >= 3 && actor.trim().length >= 3 && problema.trim().length >= 15,
    kpi: /\d/.test(kpi1 || "") && /\d/.test(kpi2 || ""),
    arraigo: titulo.trim().length >= 5 && arraigo.trim().length >= 10
  };
}

function isMatrixReady() {
  return Object.values(getMatrixRequirements()).every(Boolean);
}

function isModuleUnlocked(modId) {
  if (modId === "welcome" || modId === "mod0") return true;
  const r0 = !!(state.docente.nombre && state.docente.grupo && state.docente.carrera);
  if (modId === "mod1") return r0;
  const r1 = Object.values(state.nodeNotes).filter(t => (t || "").trim().length >= 40).length >= 3;
  if (modId === "mod2") return r0 && r1;
  const r2 = Object.keys(state.simSolvedCases).length >= 3;
  if (modId === "mod3") return r0 && r1 && r2;
  const r3 = isMatrixReady();
  if (modId === "mod4") return r0 && r1 && r2 && r3;
  const r4 = !!state.forum.published;
  if (modId === "mod5") return r0 && r1 && r2 && r3 && r4;
  const r5 = Object.keys(state.quizSolved).length >= 5;
  if (modId === "mod6") return r0 && r1 && r2 && r3 && r4 && r5;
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
      window.scrollTo({ top: 0, behavior: document.documentElement.classList.contains("course-motion") ? "instant" : "smooth" });
      if (modId === "mod3") syncMatrixPreview();
      if (modId === "mod4") syncForumView();
      if (modId === "mod6") checkFinalCertification();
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

  const grupoEl = document.getElementById("doc-grupo");
  grupoEl.value = state.docente.grupo || forcedGroupFromUrl || "";
  if (forcedGroupFromUrl) {
    grupoEl.disabled = true;
    grupoEl.title = `Grupo asignado mediante enlace (${forcedGroupFromUrl})`;
  }

  document.getElementById("doc-carrera").value = state.docente.carrera || "";
  document.getElementById("doc-otra-carrera").value = state.docente.otraCarrera || "";
  document.getElementById("doc-cuerpo-academico").value = state.docente.cuerpoAcademico || "";
  document.getElementById("doc-asignatura").value = state.docente.asignatura || "";
  if (state.docente.carrera === "Otra") {
    wrapOtraCarrera.classList.remove("hidden");
  }
  updateGroupBadgesUI();
}

document.getElementById("btn-save-profile").addEventListener("click", () => {
  const errEl = document.getElementById("profile-error-msg");
  const nombre = document.getElementById("doc-nombre").value.trim();
  const correo = document.getElementById("doc-correo").value.trim();
  const grupo = document.getElementById("doc-grupo").value;
  const carrera = document.getElementById("doc-carrera").value;
  const otraCarrera = document.getElementById("doc-otra-carrera").value.trim();
  const cuerpoAcademico = document.getElementById("doc-cuerpo-academico").value.trim();
  const asignatura = document.getElementById("doc-asignatura").value.trim();

  if (!nombre || !correo || !grupo || !carrera || !asignatura) {
    errEl.textContent = "Por favor completa todos los campos obligatorios (*), incluyendo tu grupo asignado.";
    return;
  }
  if (carrera === "Otra" && !otraCarrera) {
    errEl.textContent = "Por favor especifica el nombre de tu carrera o departamento.";
    return;
  }

  errEl.textContent = "";
  state.docente = { nombre, correo, grupo, carrera, otraCarrera, cuerpoAcademico, asignatura, avatar:selectedAvatar };
  refreshProfile();
  if (!state.matrix.cuerpoAcademico && cuerpoAcademico) {
    state.matrix.cuerpoAcademico = cuerpoAcademico;
  }
  saveState();
  syncToGoogleSheet("registro_docente");
  switchModule("mod1");
});

document.getElementById("btn-sync-cloud").addEventListener("click", () => {
  syncToGoogleSheet("sincronizacion_manual");
});

// ==================== MÓDULO 1 (LA PLAZA) ====================
function initPlazaModule() {
  const frame = document.getElementById("plaza-frame");
  const next = document.getElementById("btn-to-mod2");
  next.addEventListener("click", () => switchModule("mod2"));
  frame.addEventListener("load", () => {
    const origin = location.origin === "null" ? "*" : location.origin;
    frame.contentWindow.postMessage({ event: "curso-solicita-plaza" }, origin);
  });
  window.addEventListener("message", event => {
    if (event.source !== frame.contentWindow || event.origin !== location.origin || !event.data) return;
    const data = event.data;
    if (data.event === "plaza-continuar") {
      if (!next.disabled) switchModule("mod2");
      return;
    }
    const notes = data.event === "plaza-entrega" ? { [data.id]: data.note }
      : data.event === "plaza-lista" ? data.notes : null;
    if (!notes || typeof notes !== "object") return;
    let changed = false;
    for (const id of Object.keys(NODES_DATA)) {
      const note = Object.hasOwn(notes, id) && notes[id];
      if (typeof note !== "string" || note.trim().length < 40 || note.length > 1800) continue;
      if (data.event === "plaza-lista" && state.nodeNotes[id]) continue;
      if (state.nodeNotes[id] === note.trim()) continue;
      changed = true;
      state.nodeNotes[id] = note.trim();
      state.visitedNodes[id] = true;
    }
    if (changed) {
      saveState();
      updatePlazaStatus();
      if (data.event === "plaza-entrega") syncToGoogleSheet("analisis_nodo_3d");
    }
  });
  updatePlazaStatus();
}

function updatePlazaStatus() {
  const count = Object.values(state.nodeNotes).filter(note => (note || "").trim().length >= 40).length;
  const next = document.getElementById("btn-to-mod2");
  document.getElementById("m1-counter").textContent = count + (count === 1 ? " misión documentada" : " misiones documentadas") + " · 3 para avanzar";
  next.disabled = count < 3;
  next.textContent = count >= 3 ? "Continuar al Simulador de Equilibrio →" : "Documenta " + (3 - count) + " más para continuar →";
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
const matrixFieldMap = {
  cuerpoAcademico: "mx-cuerpo-academico",
  comunidad: "mx-comunidad",
  actor: "mx-actor",
  problema: "mx-problema",
  aliada: "mx-aliada",
  aporteAliada: "mx-aporte-aliada",
  titulo: "mx-titulo",
  kpi1: "mx-kpi1",
  kpi2: "mx-kpi2",
  arraigo: "mx-arraigo",
  riesgoDesc: "mx-riesgo-desc",
  riesgoNivel: "mx-riesgo-nivel",
  riesgoMitigacion: "mx-riesgo-mitigacion"
};

function initMatrixModule() {
  Object.entries(matrixFieldMap).forEach(([key, domId]) => {
    const el = document.getElementById(domId);
    if (!el) return;
    if (key === "cuerpoAcademico" && !state.matrix.cuerpoAcademico && state.docente.cuerpoAcademico) {
      state.matrix.cuerpoAcademico = state.docente.cuerpoAcademico;
    }
    el.value = state.matrix[key] || "";
    const evt = el.tagName === "SELECT" ? "change" : "input";
    el.addEventListener(evt, () => {
      state.matrix[key] = el.value;
      if (key === "cuerpoAcademico") {
        state.docente.cuerpoAcademico = el.value;
      }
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
  const aliada = state.matrix.aliada || "";
  const problema = (state.matrix.problema || "").toLowerCase();
  const cuerpo = (state.matrix.cuerpoAcademico || state.docente.cuerpoAcademico || "").trim();

  if (cuerpo && cuerpo.toLowerCase() !== "ninguno") {
    recs.push(`Vincular los entregables de campo con las Líneas de Generación y Aplicación del Conocimiento (LGAC) del Cuerpo Académico "${cuerpo}" para documentar productos de investigación aplicada.`);
  }

  if (aliada.includes("Gestión") || aliada.includes("Contador")) {
    recs.push("Organizar una sesión conjunta en semana 5 para construir la estructura de costos unitarios, punto de equilibrio y régimen fiscal simplificado junto con el actor receptor.");
  } else if (aliada.includes("Electrónica") || aliada.includes("Informática")) {
    recs.push("Priorizar componentes disponibles en el mercado regional y diseñar manuales visuales offline para que los usuarios locales operen el sistema sin dependencia externa.");
  } else if (aliada.includes("Alimentarias") || aliada.includes("Industrial")) {
    recs.push("Establecer un protocolo de inocuidad, control de mermas y estandarización de procesos desde la prueba piloto inicial.");
  } else {
    recs.push(aliada
      ? "Definir desde la semana 2 una rúbrica compartida entre ambos docentes para evaluar tanto el componente técnico como su pertinencia social."
      : "Definir desde la semana 2 una rúbrica para evaluar tanto el componente técnico como su pertinencia social.");
  }

  if (problema.includes("agua") || problema.includes("riego") || problema.includes("pluvial")) {
    recs.push("Documentar el volumen de agua captada o ahorrada (en litros o m³) durante al menos 4 semanas de estiaje para validar el impacto ambiental.");
  } else {
    recs.push("Aplicar la Ficha de Línea Base en la semana 2 para contrastar los indicadores iniciales frente a los resultados de cierre de semestre.");
  }

  if (state.matrix.riesgoDesc && state.matrix.riesgoDesc.trim().length > 0) {
    recs.push(`Dar seguimiento quincenal al riesgo registrado ("${state.matrix.riesgoDesc.trim()}") ejecutando su plan de mitigación desde la etapa diagnóstica.`);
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

  const cuerpoFinal = (state.matrix.cuerpoAcademico || state.docente.cuerpoAcademico || "").trim();
  const cuerpoInput = document.getElementById("mx-cuerpo-academico");
  if (cuerpoInput && !cuerpoInput.value && cuerpoFinal) {
    cuerpoInput.value = cuerpoFinal;
  }

  const notesEntries = Object.entries(state.nodeNotes).filter(([, v]) => (v || "").trim().length > 0);
  const banner = document.getElementById("imported-notes-banner");
  if (notesEntries.length > 0) {
    banner.classList.remove("hidden");
    banner.innerHTML = `<strong>Tus análisis previos del Mirador 3D:</strong> ` +
      notesEntries.map(([k, v]) => `${NODES_DATA[k].tag.split("·")[0]}: "${v}"`).join(" | ");
  }

  document.getElementById("prev-docente").textContent = state.docente.nombre || "Docente Participante";
  document.getElementById("prev-grupo").textContent = getActiveGroup();
  document.getElementById("prev-cuerpo").textContent = cuerpoFinal || "No especificado";
  document.getElementById("prev-lider").textContent = liderStr;
  document.getElementById("prev-aliada").textContent = state.matrix.aliada
    ? [state.matrix.aliada, state.matrix.aporteAliada].filter(Boolean).join(" · ")
    : state.matrix.aporteAliada || "Por definir";
  document.getElementById("prev-actor").textContent = state.matrix.comunidad || state.matrix.actor
    ? `${state.matrix.comunidad} · ${state.matrix.actor}` : "—";
  document.getElementById("prev-titulo").textContent = state.matrix.titulo || "—";
  document.getElementById("prev-problema").textContent = state.matrix.problema || "—";
  document.getElementById("prev-kpi1").textContent = state.matrix.kpi1 || "—";
  document.getElementById("prev-kpi2").textContent = state.matrix.kpi2 || "—";
  document.getElementById("prev-arraigo").textContent = state.matrix.arraigo || "—";

  const riskRow = document.getElementById("prev-risk-row");
  if ((state.matrix.riesgoDesc || "").trim().length > 0) {
    riskRow.classList.remove("hidden");
    const nivelTxt = state.matrix.riesgoNivel ? ` [${state.matrix.riesgoNivel}]` : "";
    const mitTxt = state.matrix.riesgoMitigacion ? ` · Mitigación: ${state.matrix.riesgoMitigacion}` : "";
    document.getElementById("prev-riesgo").textContent = `${state.matrix.riesgoDesc}${nivelTxt}${mitTxt}`;
  } else {
    riskRow.classList.add("hidden");
  }

  const requirements = getMatrixRequirements();
  toggleCheck("chk-actor", requirements.actor);
  toggleCheck("chk-kpi", requirements.kpi);
  toggleCheck("chk-arraigo", requirements.arraigo);

  const checks = Object.values(requirements);
  const pct = Math.round(checks.filter(Boolean).length * 100 / checks.length);
  document.getElementById("m3-validator-chip").textContent = `Completitud de Matriz: ${pct}%`;
  document.getElementById("matrix-pct-label").textContent = `${pct}%`;
  document.getElementById("matrix-progress-bar").style.width = `${pct}%`;

  const hintEl = document.getElementById("matrix-missing-hint");
  if (pct < 100) {
    const pendientes = [];
    if (!requirements.actor) pendientes.push("Diagnóstico situado (comunidad, actor y problemática ≥15 caracteres)");
    if (!requirements.kpi) pendientes.push("Cifras o porcentajes numéricos en ambos indicadores");
    if (!requirements.arraigo) pendientes.push("Título del proyecto y estrategia de arraigo");
    hintEl.textContent = `Falta completar (${100 - pct}% restante): ${pendientes.join("; ")}.`;
  } else {
    hintEl.textContent = "¡Matriz completa al 100%! Ya puedes descargar tu PDF o continuar al Foro.";
  }

  const recsList = document.getElementById("prev-recommendations");
  if (pct >= 50) {
    recsList.innerHTML = generateCustomRecommendations().map(r => `<li>${r}</li>`).join("");
  }

  const ready = pct === 100;
  document.getElementById("btn-download-matrix").disabled = !ready;
  const nextButton = document.getElementById("btn-to-mod4");
  nextButton.disabled = !ready;
  nextButton.textContent = ready
    ? `Continuar al Foro (${getActiveGroup()}) →`
    : "Completa la matriz para continuar al Foro →";
}

function toggleCheck(id, ok) {
  const el = document.getElementById(id);
  if (!el) return;
  if (ok) el.classList.add("ok");
  else el.classList.remove("ok");
}

// ==================== MÓDULO 4 (FORO EXCLUSIVO POR GRUPO) ====================
function initForumModule() {
  const goalEl = document.getElementById("forum-goal");
  const pitchEl = document.getElementById("forum-pitch");
  const altAreaEl = document.getElementById("forum-alt-area");
  const filterEl = document.getElementById("forum-filter-area");

  goalEl.value = state.forum.goal || "Contacto con el área aliada elegida";
  pitchEl.value = state.forum.pitch || "";
  altAreaEl.value = state.forum.altArea || "";

  document.getElementById("btn-publish-forum").addEventListener("click", () => {
    const msgEl = document.getElementById("forum-msg");
    const pitch = pitchEl.value.trim();
    const goal = goalEl.value;
    const altArea = altAreaEl.value;
    const grupo = getActiveGroup();

    if (pitch.length < 15) {
      msgEl.style.color = "#B91C1C";
      msgEl.textContent = "Escribe una breve presentación de tu propuesta (mínimo 15 caracteres) para compartirla con tu grupo.";
      return;
    }

    state.forum.goal = goal;
    state.forum.pitch = pitch;
    state.forum.altArea = altArea;
    state.forum.published = true;

    if (altArea) {
      state.matrix.aliada = altArea.replace("Cambiar / Sumar: ", "");
    }

    const carreraDoc = state.docente.carrera === "Otra"
      ? state.docente.otraCarrera
      : state.docente.carrera;

    const postId = `post-${grupo.replace(/\s+/g, "")}-${(state.docente.correo || state.docente.nombre || Date.now()).trim().toLowerCase()}`;
    const existingList = state.forum.postsByGroup[grupo] || [];
    const prevComments = (existingList.find(p => p.id === postId) || {}).comments || [];

    const myPost = {
      id: postId,
      grupo: grupo,
      autor: state.docente.nombre || "Docente Participante",
      avatar: state.docente.avatar,
      cuerpoAcademico: state.matrix.cuerpoAcademico || state.docente.cuerpoAcademico || "Cuerpo académico no especificado",
      carrera: carreraDoc || "Programa educativo",
      asignatura: state.docente.asignatura || "Asignatura",
      aliada: state.matrix.aliada || "Por definir",
      titulo: state.matrix.titulo || "Proyecto Integrador",
      objetivo: goal,
      mensaje: pitch,
      fecha: `Publicado hoy · ${grupo}`,
      isUser: true,
      comments: prevComments
    };

    const otherPosts = existingList.filter(p => p.id !== postId);
    state.forum.postsByGroup[grupo] = [myPost, ...otherPosts];

    saveState();
    syncToGoogleSheet("foro_propuesta_publicada");
    sendForumRecordToCloud({
      tipo: "foro_post",
      grupo: grupo,
      post_id: postId,
      autor: myPost.autor + (validAvatar(myPost.avatar) ? ` [avatar:${myPost.avatar}]` : ""),
      avatar: myPost.avatar,
      cuerpo_academico: myPost.cuerpoAcademico,
      carrera: myPost.carrera,
      asignatura: myPost.asignatura,
      aliada: myPost.aliada,
      titulo: myPost.titulo,
      objetivo: myPost.objetivo,
      mensaje: myPost.mensaje
    });

    msgEl.style.color = "#15803D";
    msgEl.textContent = "Propuesta guardada en este navegador. Pendiente de confirmación en el foro compartido.";
    syncForumView();
  });

  filterEl.addEventListener("change", renderForumPosts);
  setInterval(() => {
    if (!document.hidden && document.getElementById("mod4").classList.contains("active")
      && !Array.from(document.querySelectorAll(".forum-reply-input")).some(input => input.value)) fetchGroupForumPosts();
  }, 12000);

  const refreshBtn = document.getElementById("btn-refresh-forum");
  if (refreshBtn) {
    refreshBtn.addEventListener("click", () => {
      refreshBtn.textContent = "Cargando...";
      fetchGroupForumPosts().finally(() => {
        refreshBtn.textContent = "Actualizar";
      });
    });
  }

  document.getElementById("btn-to-mod5").addEventListener("click", () => {
    switchModule("mod5");
  });

  syncForumView();
}

function syncForumView() {
  const grupo = getActiveGroup();
  const carreraDoc = state.docente.carrera === "Otra"
    ? state.docente.otraCarrera
    : state.docente.carrera;

  document.getElementById("m4-group-chip").textContent = `Espacio exclusivo: ${grupo}`;
  document.getElementById("forum-group-inline").textContent = grupo;
  document.getElementById("forum-board-group-label").textContent = grupo;
  document.getElementById("forum-prev-grupo").textContent = grupo;
  document.getElementById("forum-prev-titulo").textContent = state.matrix.titulo || "Sin título definido";
  document.getElementById("forum-prev-lider").textContent = `${carreraDoc || "—"} (${state.docente.asignatura || "—"})`;
  document.getElementById("forum-prev-aliada").textContent = state.matrix.aliada || "—";

  const statusChip = document.getElementById("m4-forum-status");
  const nextBtn = document.getElementById("btn-to-mod5");

  if (state.forum.published) {
    statusChip.textContent = `Estado: Propuesta registrada en ${grupo}`;
    nextBtn.disabled = false;
    nextBtn.textContent = "Continuar a la Auditoría Formativa →";
  } else {
    statusChip.textContent = "Estado: Propuesta pendiente de publicar";
    nextBtn.disabled = true;
  }

  renderForumPosts();
  fetchGroupForumPosts();
}

function renderForumPosts() {
  const container = document.getElementById("forum-feed-list");
  if (!container) return;
  const grupo = getActiveGroup();
  const filter = document.getElementById("forum-filter-area").value;
  const groupPosts = (state.forum.postsByGroup[grupo] || []).filter(p => (p.grupo || grupo) === grupo);

  const filtered = groupPosts.filter(p => {
    if (filter === "ALL") return true;
    return (p.carrera || "").includes(filter) || (p.aliada || "").includes(filter);
  });

  if (filtered.length === 0) {
    container.innerHTML = `<p class="small-text muted">No hay propuestas registradas en ${escapeHtml(grupo)} bajo el filtro "${escapeHtml(filter)}". Cambia el filtro o publica la tuya.</p>`;
    return;
  }

  container.innerHTML = "";
  filtered.forEach(post => {
    const div = document.createElement("div");
    div.className = "forum-post" + (post.isUser ? " own-post" : "");

    const author = forumAuthor(post);
    const commentsHtml = (post.comments || []).map(comment => {
      const person = forumAuthor(comment);
      return `<div class="forum-comment-item">${avatarMarkup(person.avatar)}<span><strong>${escapeHtml(person.name)}</strong> ${escapeHtml(comment.texto)}</span></div>`;
    }).join("");

    div.innerHTML = `
      <div class="forum-post-header">
        <div class="forum-post-author">${avatarMarkup(author.avatar)}<div>
          <strong>${escapeHtml(post.titulo)}</strong>
          <div class="small-text muted">${escapeHtml(author.name)} · ${escapeHtml(post.carrera)} (${escapeHtml(post.asignatura)})</div>
          <div class="small-text muted"><em>Cuerpo Académico:</em> ${escapeHtml(post.cuerpoAcademico || "No especificado")}</div>
        </div></div>
        <span class="forum-tag ${post.isUser ? "guinda" : ""}">${escapeHtml(post.objetivo)}</span>
      </div>
      <p class="small-text" style="margin:6px 0;">${escapeHtml(post.mensaje)}</p>
      <div class="small-text" style="color:#1B396A; font-weight:600;">Área con la que busca articularse: ${escapeHtml(post.aliada)}</div>
      <div class="forum-comments">
        ${commentsHtml}
        <div style="display:flex; gap:6px; margin-top:6px;">
          <input type="text" class="forum-reply-input" aria-label="Escribir una sugerencia, un ajuste o un contacto para hacerlo llegar al participante" placeholder="Escribir una sugerencia, un ajuste o un contacto para hacerlo llegar al participante" style="flex:1; padding:6px 8px; font-size:0.84rem;" />
          <button type="button" class="btn-secondary btn-sm forum-reply-btn">Responder</button>
        </div>
      </div>
    `;

    const replyBtn = div.querySelector(".forum-reply-btn");
    const replyInput = div.querySelector(".forum-reply-input");
    replyBtn.addEventListener("click", () => {
      const txt = replyInput.value.trim();
      if (!txt) return;
      const authorName = `${state.docente.nombre || "Docente"} (${state.docente.carrera || "ITSAO"})`;
      post.comments = post.comments || [];
      post.comments.push({ autor: authorName, avatar: state.docente.avatar, texto: txt, pending: true });
      saveState();
      syncToGoogleSheet("foro_comentario");
      sendForumRecordToCloud({
        tipo: "foro_comment",
        grupo: grupo,
        post_id: post.id,
        autor: authorName + (validAvatar(state.docente.avatar) ? ` [avatar:${state.docente.avatar}]` : ""),
        avatar: state.docente.avatar,
        mensaje: txt
      });
      renderForumPosts();
    });

    container.appendChild(div);
  });
}

const avatarNames = [
  "Retrato 1", "Retrato 2", "Retrato 3", "Retrato 4", "Retrato 5",
  "Sombrero de palma", "Jarrito de barro", "Palanqueta", "Jamoncillo", "Quiosco de Acatlán",
  "Docente con lentes morados", "Estudiante con gafas de laboratorio", "Mujer con blusa de girasoles",
  "Hombre de bigote canoso", "Pitaya", "Árbol de la vida de barro", "Comal con tortillas", "Mango",
  "Colibrí", "Maguey", "Atardecer en la Mixteca", "Papel picado"
];
const validAvatar = value => /^(0|[1-9]\d*)$/.test(String(value ?? "")) && Number(value) < avatarNames.length;
let selectedAvatar = "";

function avatarMarkup(value) {
  if (!validAvatar(value)) return '<span class="avatar-art avatar-neutral" aria-hidden="true"></span>';
  const index = Number(value);
  const column = index % 11;
  const row = Math.floor(index / 11);
  return `<span class="avatar-art" style="--avatar-column:${column};--avatar-row:${row}" aria-hidden="true"></span>`;
}
function forumAuthor(record) {
  const raw = String(record.autor || "");
  const marker = raw.match(/ \[avatar:([0-9]+)\]$/);
  if (!marker || !validAvatar(marker[1])) return { name: raw, avatar: record.avatar };
  return { name: raw.slice(0, marker.index), avatar: record.avatar ?? marker[1] };
}
function avatarPicker(container, value, onChange) {
  const options = ["Silueta predeterminada", ...avatarNames].map((name, index) => {
    const id = index === 0 ? "" : String(index - 1);
    const chosen = validAvatar(value) ? String(value) === id : id === "";
    return `<label>
      <input type="radio" name="${container.id}" value="${id}" aria-label="${name}" ${chosen ? "checked" : ""}>
      ${avatarMarkup(id)}
    </label>`;
  }).join("");
  container.innerHTML = `
    <div class="avatar-preview" aria-hidden="true">${avatarMarkup(value)}</div>
    <details class="avatar-options">
      <summary><span class="avatar-options-show">Ver personajes</span><span class="avatar-options-hide">Ocultar personajes</span></summary>
      <div class="avatar-thumbnail-grid">${options}</div>
    </details>`;
  const preview = container.querySelector(".avatar-preview");
  container.onchange = event => {
    const avatar = event.target.value;
    preview.innerHTML = avatarMarkup(avatar);
    onChange(avatar);
  };
}
function refreshProfile() {
  const {nombre, avatar} = state.docente;
  document.getElementById("profile-menu").classList.toggle("hidden", !nombre);
  document.getElementById("profile-avatar").innerHTML = avatarMarkup(avatar);
  document.getElementById("profile-name").textContent = nombre || "";
  document.getElementById("profile-progress").textContent = "Avance del curso · " + document.getElementById("global-progress-text").textContent;
}
function initProfileTools() {
  selectedAvatar = validAvatar(state.docente.avatar) ? String(state.docente.avatar) : "";
  const registration = document.getElementById("registration-avatars");
  const menu = document.getElementById("profile-menu");
  const popover = menu.querySelector(".profile-popover");
  const panel = document.getElementById("profile-dialog");
  const content = document.getElementById("profile-dialog-content");
  const renderRegistration = () => avatarPicker(registration, selectedAvatar, id => { selectedAvatar = id; });
  const openPanel = title => {
    menu.open = false;
    document.getElementById("profile-dialog-title").textContent = title;
    panel.showModal();
  };
  renderRegistration();
  refreshProfile();
  function positionProfilePopover() {
    if (!menu.open) return;
    const gap = 8;
    const anchor = menu.parentElement.getBoundingClientRect();
    const height = popover.offsetHeight;
    const below = anchor.bottom + gap;
    const above = anchor.top - height - gap;
    const lastVisibleTop = document.documentElement.clientHeight - height - gap;
    const top = below > lastVisibleTop && above >= gap
      ? above
      : Math.max(gap, Math.min(below, lastVisibleTop));
    popover.style.top = `${top - anchor.top}px`;
  }
  menu.addEventListener("toggle", () => {
    if (!menu.open) return;
    refreshProfile();
    positionProfilePopover();
  });
  window.addEventListener("resize", positionProfilePopover);
  menu.addEventListener("keydown", event => {
    if (event.key === "Escape" && menu.open) {
      menu.open = false;
      menu.querySelector("summary").focus();
    }
  });
  document.addEventListener("click", event => { if (!menu.contains(event.target)) menu.open = false; });
  document.getElementById("profile-change-avatar").onclick = () => {
    content.innerHTML = '<div id="profile-avatar-options" class="avatar-picker" role="group" aria-label="Fotos de perfil"></div>';
    avatarPicker(content.firstElementChild, state.docente.avatar, id => {
      selectedAvatar = id;
      state.docente.avatar = id;
      saveState();
      renderRegistration();
      refreshProfile();
    });
    openPanel("Cambiar foto de perfil");
  };
  const preferenceKey = STORAGE_KEY + "-accesibilidad";
  const visualPreferences = ["large", "contrast", "spacing", "links", "focus"];
  let prefs = {};
  try { prefs = JSON.parse(localStorage.getItem(preferenceKey)) || {}; } catch {}
  const systemMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const montage = document.getElementById("closing-montage");
  function applyPrefs() {
    const reduceMotion = !!prefs.motion || systemMotion.matches;
    for (const name of visualPreferences) {
      document.documentElement.classList.toggle("course-" + name, prefs[name] === true);
    }
    document.documentElement.classList.toggle("course-motion", reduceMotion);
    const montageSource = reduceMotion ? "acatlan-cierre.webp" : "acatlan-cierre.gif";
    if (montage.getAttribute("src") !== montageSource) montage.src = montageSource;
  }
  systemMotion.addEventListener("change", applyPrefs);
  applyPrefs();
  document.getElementById("profile-photo-credits").onclick = () => {
    content.replaceChildren(document.getElementById("photo-credit-content").content.cloneNode(true));
    openPanel("Créditos de las fotografías");
  };
  document.getElementById("profile-settings").onclick = () => {
    const settings = document.getElementById("profile-accessibility-content");
    content.replaceChildren(settings.content.cloneNode(true));
    const inputs = content.querySelectorAll('input[type="checkbox"]');
    for (const input of inputs) {
      input.checked = prefs[input.name] === true;
      input.onchange = () => {
        prefs[input.name] = input.checked;
        localStorage.setItem(preferenceKey, JSON.stringify(prefs));
        content.querySelector('[role="status"]').textContent = "";
        applyPrefs();
      };
    }
    content.querySelector("[data-reset-accessibility]").onclick = () => {
      prefs = {};
      localStorage.removeItem(preferenceKey);
      for (const input of inputs) input.checked = false;
      applyPrefs();
      content.querySelector('[role="status"]').textContent = "Preferencias restablecidas.";
    };
    openPanel("Configuración de accesibilidad");
  };
}

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// ==================== GENERACIÓN SEGURA DE PDFs ====================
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

function downloadMatrixPDF() {
  syncMatrixPreview();
  const source = document.getElementById("pdf-matrix-template");
  const clone = source.cloneNode(true);
  clone.style.width = "720px";
  clone.style.background = "#FFFFFF";
  clone.style.padding = "24px";

  renderElementToPdf(clone, {
    margin: 10,
    filename: `Matriz_Transversalidad_${getActiveGroup().replace(/\s+/g, "_")}.pdf`,
    image: { type: "jpeg", quality: 0.98 },
    html2canvas: { scale: 2, useCORS: true, scrollY: 0 },
    jsPDF: { unit: "mm", format: "letter", orientation: "portrait" }
  });
}

function downloadCertificatePDF() {
  checkFinalCertification();
  const source = document.getElementById("pdf-cert-template");

  renderElementToPdf(source, {
    margin: 8,
    filename: `Certificado_Participacion_${getActiveGroup().replace(/\s+/g, "_")}.pdf`,
    image: { type: "jpeg", quality: 0.98 },
    html2canvas: { scale: 2, useCORS: true, scrollY: 0 },
    jsPDF: { unit: "mm", format: "letter", orientation: "landscape" }
  });
}

// ==================== MÓDULO 5 (AUDITORÍA) ====================
function initQuizModule() {
  const container = document.getElementById("quiz-container");
  container.innerHTML = "";
  QUIZ_CASES.forEach((item, idx) => {
    const card = document.createElement("div");
    card.className = "card quiz-card";
    card.innerHTML = `<h4>${item.title}</h4><p class="small-text">${item.question}</p><div class="quiz-options"></div><div class="quiz-fb" id="fb-${item.id}"></div>`;
    const optsWrap = card.querySelector(".quiz-options");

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

  document.getElementById("btn-to-mod6").addEventListener("click", () => {
    syncToGoogleSheet("auditoria_completada");
    switchModule("mod6");
  });

  document.getElementById("btn-mod5-matrix-pdf").addEventListener("click", () => {
    downloadMatrixPDF();
  });

  updateQuizStatus();
}

function updateQuizStatus() {
  const solved = Object.keys(state.quizSolved).length;
  const total = QUIZ_CASES.length;
  document.getElementById("m5-score").textContent = `Aciertos: ${solved} / ${total} casos`;

  const summaryPanel = document.getElementById("audit-summary-panel");
  const fbText = document.getElementById("audit-feedback-text");

  if (solved >= 5) {
    summaryPanel.classList.remove("hidden");
    fbText.textContent = `Has obtenido ${solved} de ${total} aciertos (${Math.round((solved / total) * 100)}%). Tu criterio socio-tecnológico muestra dominio sólido en apropiación local, transversalidad curricular y medición de impacto. Avanza al cierre para revisar el puente hacia los estudiantes, tu retroalimentación personalizada y tus descargas.`;
  } else {
    summaryPanel.classList.add("hidden");
  }
}

// ==================== MÓDULO 6 (CIERRE, RETROALIMENTACIÓN PERSONALIZADA, PLANTILLAS Y CERTIFICADO) ====================
function buildPersonalizedFeedback() {
  const box = document.getElementById("personalized-final-feedback");
  if (!box) return;

  const nombre = state.docente.nombre || "Docente Participante";
  const grupo = getActiveGroup();
  const carrera = state.docente.carrera === "Otra" ? state.docente.otraCarrera : state.docente.carrera;
  const cuerpo = (state.matrix.cuerpoAcademico || state.docente.cuerpoAcademico || "").trim();
  const nodosCount = Object.values(state.nodeNotes).filter(t => (t || "").trim().length >= 40).length;
  const quizCount = Object.keys(state.quizSolved).length;
  const hasRisk = (state.matrix.riesgoDesc || "").trim().length > 0;

  box.innerHTML = `
    <p class="small-text" style="margin-bottom:8px;">
      <strong>Estimado/a ${escapeHtml(nombre)}</strong> (${escapeHtml(grupo)} · ${escapeHtml(carrera || "Docente")} · ${escapeHtml(state.docente.asignatura || "Asignatura")}):
    </p>
    <p class="small-text" style="margin-bottom:8px;">
      Durante tu recorrido por el <strong>Laboratorio de Proyectos</strong>, documentaste <strong>${nodosCount} misiones territoriales</strong> en Acatlán de Osorio, calibraste con éxito los <strong>3 escenarios de equilibrio socio-tecnológico</strong> y estructuraste la propuesta <strong>"${escapeHtml(state.matrix.titulo || "Proyecto Integrador")}"</strong> dirigida a <strong>${escapeHtml(state.matrix.actor || "la comunidad")}</strong> en <strong>${escapeHtml(state.matrix.comunidad || "la Mixteca Poblana")}</strong>${state.matrix.aliada ? `, con la colaboración de <strong>${escapeHtml(state.matrix.aliada)}</strong>` : ""}.
    </p>
    <p class="small-text" style="margin-bottom:8px;">
      ${cuerpo ? `• <strong>Articulación con investigación:</strong> Al integrar el Cuerpo Académico <em>${escapeHtml(cuerpo)}</em>${hasRisk ? " y añadir tu matriz preventiva de riesgos" : ""}, tu propuesta cuenta con bases sólidas para trascender el semestre hacia producción académica aplicada.` : `• <strong>Proyección académica:</strong> Te sugerimos presentar esta matriz en tu próxima reunión de Academia para acordar cómo se evaluará el proyecto.`}
    </p>
    <p class="small-text" style="margin-bottom:0;">
      • <strong>Criterio de implementación:</strong> En el Foro del <strong>${escapeHtml(grupo)}</strong> compartiste tu propuesta bajo el enfoque de <em>"${escapeHtml(state.forum.goal)}"</em> y alcanzaste <strong>${quizCount} de 6 aciertos (${Math.round((quizCount / 6) * 100)}%)</strong> en la Auditoría de Viabilidad, demostrando preparación integral para guiar a tus estudiantes desde la línea base inicial hasta el arraigo profesional regional.
    </p>
  `;
}

function checkFinalCertification() {
  const r0 = state.docente.nombre.trim().length > 2 && state.docente.grupo !== "" && state.docente.carrera !== "";
  const r1 = Object.values(state.nodeNotes).filter(t => (t || "").trim().length >= 40).length >= 3;
  const r2 = Object.keys(state.simSolvedCases).length >= 3;
  const r3 = isMatrixReady();
  const r4 = !!state.forum.published;
  const r5 = Object.keys(state.quizSolved).length >= 5;

  toggleCheck("req-mod0", r0);
  toggleCheck("req-mod1", r1);
  toggleCheck("req-mod2", r2);
  toggleCheck("req-mod3", r3);
  toggleCheck("req-mod4", r4);
  toggleCheck("req-mod5", r5);

  buildPersonalizedFeedback();

  const allOk = r0 && r1 && r2 && r3 && r4 && r5;
  const statusChip = document.getElementById("m6-status");
  const unlockedBox = document.getElementById("cert-unlocked-box");

  if (allOk) {
    statusChip.textContent = "Estado: ✓ Acreditado al 100%";
    unlockedBox.classList.remove("hidden");

    const grupoDoc = getActiveGroup();
    const carreraDoc = state.docente.carrera === "Otra"
      ? state.docente.otraCarrera
      : state.docente.carrera;
    const cuerpoDoc = (state.matrix.cuerpoAcademico || state.docente.cuerpoAcademico || "").trim();

    document.getElementById("final-doc-name").textContent = state.docente.nombre;
    document.getElementById("cert-nombre").textContent = state.docente.nombre;
    document.getElementById("cert-carrera").textContent = `${grupoDoc} · ${carreraDoc} · ${state.docente.asignatura}${cuerpoDoc ? ` · ${cuerpoDoc}` : ""}`;
    document.getElementById("cert-proyecto").textContent = state.matrix.titulo;
    document.getElementById("cert-folio").textContent = `Folio: LAB-2026-${grupoDoc.replace(/\s+/g, "")}-${Math.abs(hashCode(state.docente.nombre)).toString().slice(0, 4)}`;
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
  syncToGoogleSheet("descarga_certificado");
  downloadCertificatePDF();
});

document.getElementById("btn-final-matrix-pdf").addEventListener("click", () => {
  downloadMatrixPDF();
});

window.downloadWordTemplate = function(tipo) {
  let filename = "Plantilla_Docente.doc";
  let bodyHtml = "";
  const cuerpoStr = state.matrix.cuerpoAcademico || state.docente.cuerpoAcademico || "No especificado";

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
        <tr><td style="background:#F1F5F9;font-weight:bold;color:#1B396A;">Cuerpo Académico:</td><td>${cuerpoStr}</td></tr>
        <tr><td style="background:#F1F5F9;font-weight:bold;color:#1B396A;">Carreras y Asignaturas Articuladas:</td><td>${[state.docente.carrera, state.matrix.aliada].filter(Boolean).map(escapeHtml).join(" / ")}</td></tr>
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
        Por medio de la presente, el equipo estudiantil de <strong>${escapeHtml(state.docente.carrera || "____________________")}</strong>${state.matrix.aliada ? ` y <strong>${escapeHtml(state.matrix.aliada)}</strong>` : ""} (Cuerpo Académico: <strong>${cuerpoStr}</strong>) formaliza el acuerdo de colaboración con <strong>${state.matrix.actor || "______________________________"}</strong>, ubicado en <strong>${state.matrix.comunidad || "____________________"}</strong>, para el desarrollo del proyecto titulado:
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
  if (state.docente.nombre && state.docente.grupo && state.docente.carrera) {
    pct += 15;
    document.getElementById("nav-mod0").classList.add("done");
  }
  if (Object.values(state.nodeNotes).filter(t => (t || "").trim().length >= 40).length >= 3) {
    pct += 20;
    document.getElementById("nav-mod1").classList.add("done");
  }
  if (Object.keys(state.simSolvedCases).length >= 3) {
    pct += 20;
    document.getElementById("nav-mod2").classList.add("done");
  }
  if (isMatrixReady()) {
    pct += 20;
    document.getElementById("nav-mod3").classList.add("done");
  }
  if (state.forum.published) {
    pct += 10;
    document.getElementById("nav-mod4").classList.add("done");
  }
  if (Object.keys(state.quizSolved).length >= 5) {
    pct += 15;
    document.getElementById("nav-mod5").classList.add("done");
    document.getElementById("nav-mod6").classList.add("done");
  }

  ["welcome", "mod0", "mod1", "mod2", "mod3", "mod4", "mod5", "mod6"].forEach(id => {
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
initProfileTools();
initPlazaModule();
initSimulator();
initMatrixModule();
initForumModule();
initQuizModule();
updateGlobalProgress();
