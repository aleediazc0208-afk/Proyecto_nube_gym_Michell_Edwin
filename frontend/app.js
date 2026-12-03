// 1. API PROPIA (Render + MongoDB)
// Local: http://127.0.0.1:8000/membresias
const API = "https://ironfitness-michell-edwin-p0xm.onrender.com/membresias";

// 2. API ALIADA: Restaurante "Sabor Criollo" (G4) - solo lectura
const API_ALIADO_URL = "https://proyecto-fullstack-sara-tatiana-4.onrender.com/Menu_completo";
const MAX_ALIADOS = 4; // máximo de tarjetas aliadas a mostrar

const contenedor = document.getElementById("contenedor");
const contador = document.getElementById("contador");
const tituloVista = document.getElementById("tituloVista");
const buscador = document.getElementById("buscador");
const modal = document.getElementById("seccion-formulario");
const camposForm = document.getElementById("camposForm");
const formSocio = document.getElementById("formSocio");
const inputImg = document.getElementById("imagen-url");
const inputValor = document.getElementById("valor");
const preview = document.getElementById("preview");
const menu = document.getElementById("menu");

let socios = [];
let filtro = "todos";
let busqueda = "";

const titulos = {
  todos: "Todos los socios",
  activas: "Membresías activas",
  vencidas: "Membresías vencidas",
};

const SIN_IMAGEN =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="300" height="180"><rect width="100%" height="100%" fill="#2a2a33"/><text x="50%" y="50%" fill="#aaa" font-family="Arial" font-size="18" text-anchor="middle" dominant-baseline="middle">Sin Imagen</text></svg>'
  );

const moneda = (n) => "$" + Number(n).toLocaleString("es-CO");

const escapar = (t) =>
  String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

/* ---------- Campo de precio: solo dígitos, con separador de miles ---------- */
// "80000" se muestra como "80.000". Se ignoran puntos, comas, letras y espacios.
const soloDigitos = (t) => String(t).replace(/\D/g, "");

inputValor.addEventListener("input", () => {
  const digitos = soloDigitos(inputValor.value).replace(/^0+/, "");
  inputValor.value = digitos ? Number(digitos).toLocaleString("es-CO") : "";
});

/* ---------- Cargar datos propios ---------- */
async function cargar() {
  try {
    const res = await fetch(API);
    if (!res.ok) throw new Error("Error " + res.status);
    socios = await res.json();
    render();
  } catch (e) {
    console.error(e);
    contenedor.innerHTML = `<div class="vacio"><i class="fa-solid fa-triangle-exclamation"></i>
      <p>No se pudo conectar con la API. Espera un momento y recarga la página.</p></div>`;
  }
}

function actualizarStats() {
  const activas = socios.filter((s) => s.activa);
  const ingresos = activas.reduce((t, s) => t + Number(s.valor_mensual), 0);
  contador.textContent = `${socios.length} socios`;
  document.getElementById("statTotal").textContent = socios.length;
  document.getElementById("statActivas").textContent = activas.length;
  document.getElementById("statVencidas").textContent = socios.length - activas.length;
  document.getElementById("statIngresos").textContent = moneda(ingresos);
}

/* ---------- Render + filtros ---------- */
function render() {
  actualizarStats();
  tituloVista.textContent = titulos[filtro];

  let lista = socios;
  if (filtro === "activas") lista = lista.filter((s) => s.activa);
  if (filtro === "vencidas") lista = lista.filter((s) => !s.activa);
  if (busqueda) lista = lista.filter((s) => s.cliente.toLowerCase().includes(busqueda));

  if (lista.length === 0) {
    contenedor.innerHTML = `<div class="vacio"><i class="fa-solid fa-dumbbell"></i>
      <p>No hay socios para mostrar. Usa "Afiliar socio" para registrar el primero.</p></div>`;
    return;
  }

  contenedor.innerHTML = lista
    .map((s) => {
      const claseEstado = s.activa ? "activa" : "vencida";
      const clasePlan = s.plan.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
      return `
      <article class="card">
        <img class="card-img" src="${escapar(s.imagen_url)}" alt="${escapar(s.cliente)}"
             onerror="this.onerror=null;this.src=SIN_IMAGEN">
        <div class="card-top">
          <div class="avatar">${escapar(s.cliente.charAt(0).toUpperCase())}</div>
          <div>
            <h3>${escapar(s.cliente)}</h3>
            <small>Socio de Iron Fitness</small>
          </div>
        </div>
        <div class="card-body">
          <div class="fila">
            <span class="plan ${escapar(clasePlan)}">Plan ${escapar(s.plan)}</span>
            <span class="etiqueta ${claseEstado}">${s.activa ? "Activa" : "Vencida"}</span>
          </div>
          <div class="precio">${moneda(s.valor_mensual)} <small>/ mes</small></div>
        </div>
        <div class="acciones">
          <button class="btn ${s.activa ? "naranja" : "verde"}" onclick="cambiarEstado('${s._id}', ${!s.activa})">
            <i class="fa-solid fa-rotate"></i> ${s.activa ? "Vencer" : "Activar"}
          </button>
          <button class="btn rojo" onclick="eliminar('${s._id}')">
            <i class="fa-solid fa-trash"></i> Eliminar
          </button>
        </div>
      </article>`;
    })
    .join("");
}

/* ---------- Guardar (POST) ---------- */
formSocio.addEventListener("submit", async (e) => {
  e.preventDefault();

  const valor = Number(soloDigitos(inputValor.value));
  if (!valor || valor <= 0) {
    alert("Ingresa un valor mensual válido (solo números, ej: 80000).");
    inputValor.focus();
    return;
  }

  const nuevo = {
    cliente: document.getElementById("cliente").value.trim(),
    plan: document.getElementById("plan").value,
    valor_mensual: valor,
    activa: document.getElementById("estado").value === "true",
    imagen_url: inputImg.value.trim(),
  };
  try {
    const res = await fetch(API, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(nuevo),
    });
    if (!res.ok) throw new Error("Error " + res.status);
    cerrarModal();
    cargar();
  } catch (err) {
    console.error(err);
    alert("No se pudo guardar el socio. Revisa los datos e intenta de nuevo.");
  }
});

/* ---------- Cambiar estado (PUT) ---------- */
async function cambiarEstado(id, estado) {
  try {
    const res = await fetch(`${API}/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ activa: estado }),
    });
    if (!res.ok) throw new Error("Error " + res.status);
    cargar();
  } catch (err) {
    console.error(err);
    alert("No se pudo cambiar el estado.");
  }
}

/* ---------- Eliminar (DELETE) ---------- */
async function eliminar(id) {
  if (!confirm("¿Eliminar este socio?")) return;
  try {
    const res = await fetch(`${API}/${id}`, { method: "DELETE" });
    if (!res.ok) throw new Error("Error " + res.status);
    cargar();
  } catch (err) {
    console.error(err);
    alert("No se pudo eliminar el socio.");
  }
}

/* =========================================================================
   CONSUMO DE API EXTERNA (INTEROPERABILIDAD ENTRE SERVICIOS)
   Aliado: Restaurante "Sabor Criollo" -> GET /Menu_completo
   Llaves: nombre_plato, categoria (arreglo), precio, disponible_hoy, imagen_url
   ========================================================================= */
async function cargarServiciosAliados() {
  const contenedorAliados = document.getElementById("contenedor-aliados");
  const estadoAliados = document.getElementById("estado-aliados");
  if (!contenedorAliados || !estadoAliados) return;

  estadoAliados.style.display = "block";
  estadoAliados.textContent = "Consultando catálogo en vivo del servidor aliado...";
  contenedorAliados.innerHTML = "";

  try {
    // Petición HTTP GET al servidor externo en Render
    const respuesta = await fetch(API_ALIADO_URL);

    // Validar que el servidor externo responda con código 200 OK
    if (!respuesta.ok) {
      throw new Error(`El servidor aliado respondió con estado HTTP ${respuesta.status}`);
    }

    const datosExternos = await respuesta.json();

    // Validar si el aliado aún no tiene registros cargados
    if (!Array.isArray(datosExternos) || datosExternos.length === 0) {
      estadoAliados.textContent = "El servicio aliado está en línea, pero aún no tiene registros publicados.";
      return;
    }

    // Ocultar mensaje de carga si la respuesta fue exitosa
    estadoAliados.style.display = "none";

    contenedorAliados.innerHTML = datosExternos
      .slice(0, MAX_ALIADOS)
      .map((item) => {
        const titulo = item.nombre_plato || "Plato sin nombre";
        // categoria llega como arreglo: ["Sopas y Sancochos"]
        const categoria = Array.isArray(item.categoria)
          ? item.categoria.join(", ")
          : item.categoria || "Sin categoría";
        const disponible = item.disponible_hoy === true;
        const imagen = item.imagen_url || SIN_IMAGEN;

        return `
        <article class="card tarjeta-aliada">
          <span class="etiqueta-origen">Aliado Externo</span>
          <img class="card-img" src="${escapar(imagen)}" alt="${escapar(titulo)}"
               onerror="this.onerror=null;this.src=SIN_IMAGEN">
          <div class="card-body">
            <h3>${escapar(titulo)}</h3>
            <div class="fila">
              <span class="plan basico">${escapar(categoria)}</span>
              <span class="etiqueta ${disponible ? "activa" : "vencida"}">${disponible ? "Disponible hoy" : "No disponible"}</span>
            </div>
            ${item.precio != null ? `<div class="precio">${moneda(item.precio)}</div>` : ""}
          </div>
        </article>`;
      })
      .join("");
  } catch (error) {
    // Aislamiento de fallos: si el servidor externo falla, la app propia NO se rompe
    console.error("Error de interoperabilidad con API aliada:", error);
    estadoAliados.style.display = "block";
    estadoAliados.innerHTML = `
      No fue posible cargar los servicios aliados en este momento
      (el servidor externo puede estar iniciando).
      <br><small>Detalle técnico: ${escapar(error.message)}</small>`;
  }
}

/* ---------- Filtros del navbar ---------- */
document.querySelectorAll("[data-filtro]").forEach((a) => {
  a.addEventListener("click", (e) => {
    e.preventDefault();
    filtro = a.dataset.filtro;
    document.querySelectorAll(".menu [data-filtro]").forEach((x) => x.classList.remove("activo"));
    document.querySelector(`.menu [data-filtro="${filtro}"]`).classList.add("activo");
    menu.classList.remove("abierto");
    cerrarModal();
    render();
  });
});

// Cerrar el menú móvil al ir a "Servicios Aliados"
document.querySelector('.menu a[href="#seccion-aliados"]').addEventListener("click", () => {
  menu.classList.remove("abierto");
});

buscador.addEventListener("input", () => {
  busqueda = buscador.value.trim().toLowerCase();
  render();
});

/* ---------- Control de vistas del formulario ---------- */
function abrirModal() {
  camposForm.disabled = false;
  modal.classList.add("abierto");
  modal.setAttribute("aria-hidden", "false");
  menu.classList.remove("abierto");
  document.getElementById("cliente").focus();
}

function cerrarModal() {
  formSocio.reset();
  preview.hidden = true;
  preview.removeAttribute("src");
  camposForm.disabled = true;
  modal.classList.remove("abierto");
  modal.setAttribute("aria-hidden", "true");
}

document.getElementById("btnAfiliar").addEventListener("click", (e) => {
  e.preventDefault();
  abrirModal();
});
document.getElementById("cerrarModal").addEventListener("click", cerrarModal);
document.getElementById("btnCancelar").addEventListener("click", cerrarModal);
modal.addEventListener("click", (e) => { if (e.target === modal) cerrarModal(); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape") cerrarModal(); });

/* ---------- Vista previa de imagen ---------- */
inputImg.addEventListener("input", () => {
  const url = inputImg.value.trim();
  if (url) {
    preview.src = url;
    preview.hidden = false;
  } else {
    preview.hidden = true;
  }
});
preview.addEventListener("error", () => { preview.hidden = true; });

/* ---------- Menú móvil ---------- */
document.getElementById("burger").addEventListener("click", () => menu.classList.toggle("abierto"));

/* ---------- Inicio ---------- */
document.addEventListener("DOMContentLoaded", () => {
  cerrarModal();
  cargar();                  // Datos propios (Actividad 8)
  cargarServiciosAliados();  // Datos del aliado (Actividad 9)

  const btnRecargarAliados = document.getElementById("btn-recargar-aliados");
  if (btnRecargarAliados) {
    btnRecargarAliados.addEventListener("click", cargarServiciosAliados);
  }
});