// 1. Referencias a los elementos de la interfaz (DOM)
const txtEntrada = document.getElementById("txtEntrada");
const txtSalida = document.getElementById("txtSalida");
const selectDestino = document.getElementById("selectDestino");
const wrapperDestino = document.getElementById("wrapperDestino");
const badgeLenguaje = document.getElementById("badgeLenguaje");
const lblEstado = document.getElementById("lblEstado");

const btnLimpiar = document.getElementById("btnLimpiar");
const btnCopiar = document.getElementById("btnCopiar");
const btnTraducir = document.getElementById("btnTraducir");
const spinnerTraducir = document.getElementById("spinnerTraducir");
const textoBtnTraducir = document.getElementById("textoBtnTraducir");
const iconoBtnTraducir = btnTraducir ? btnTraducir.querySelector("i") : null;

// Referencias del Módulo 2 (Lector, Descarga y Explicador)
const tarjetaEntrada = document.getElementById("tarjetaEntrada");
const dropOverlay = document.getElementById("dropOverlay");
const inputArchivo = document.getElementById("inputArchivo");
const btnCargarArchivo = document.getElementById("btnCargarArchivo");
const badgeArchivo = document.getElementById("badgeArchivo");
const nombreArchivoTexto = document.getElementById("nombreArchivoTexto");
const btnDescargar = document.getElementById("btnDescargar");

const btnExplicar = document.getElementById("btnExplicar");
const spinnerExplicar = document.getElementById("spinnerExplicar");
const textoBtnExplicar = document.getElementById("textoBtnExplicar");
const iconoBtnExplicar = btnExplicar ? btnExplicar.querySelector("i") : null;

const panelExplicacion = document.getElementById("panelExplicacion");
const badgeRutaExplicacion = document.getElementById("badgeRutaExplicacion");
const btnCerrarExplicacion = document.getElementById("btnCerrarExplicacion");
const explicacionResumen = document.getElementById("explicacionResumen");
const thOrigen = document.getElementById("thOrigen");
const thDestino = document.getElementById("thDestino");
const tablaEquivalencias = document.getElementById("tablaEquivalencias");
const listaNotasClave = document.getElementById("listaNotasClave");

// Referencias del Módulo 3 (Análisis Léxico y Sintáctico)
const btnAnalizar = document.getElementById("btnAnalizar");
const spinnerAnalizar = document.getElementById("spinnerAnalizar");
const textoBtnAnalizar = document.getElementById("textoBtnAnalizar");
const iconoBtnAnalizar = btnAnalizar ? btnAnalizar.querySelector("i") : null;

const panelAnalisis = document.getElementById("panelAnalisis");
const badgeLenguajeAnalisis = document.getElementById("badgeLenguajeAnalisis");
const badgeEstadoSintaxis = document.getElementById("badgeEstadoSintaxis");
const btnCerrarAnalisis = document.getElementById("btnCerrarAnalisis");
const metodoSintactico = document.getElementById("metodoSintactico");
const alertaSintaxis = document.getElementById("alertaSintaxis");
const resumenSintaxis = document.getElementById("resumenSintaxis");
const listaErroresSintaxis = document.getElementById("listaErroresSintaxis");
const contenedorForzar = document.getElementById("contenedorForzar");
const btnForzarTraduccion = document.getElementById("btnForzarTraduccion");

const statLineas = document.getElementById("statLineas");
const statTotalTokens = document.getElementById("statTotalTokens");
const statReservadas = document.getElementById("statReservadas");
const statIdentificadores = document.getElementById("statIdentificadores");
const statOperadores = document.getElementById("statOperadores");
const statLiterales = document.getElementById("statLiterales");
const statDelimitadores = document.getElementById("statDelimitadores");
const statComentarios = document.getElementById("statComentarios");
const tablaTokens = document.getElementById("tablaTokens");

// Referencias del Módulo 4 (Historial SQLite y Dashboard Chart.js)
const btnHistorial = document.getElementById("btnHistorial");
const panelHistorial = document.getElementById("panelHistorial");
const badgeTotalHistorial = document.getElementById("badgeTotalHistorial");
const btnActualizarHistorial = document.getElementById("btnActualizarHistorial");
const btnCerrarHistorial = document.getElementById("btnCerrarHistorial");

const kpiTraducciones = document.getElementById("kpiTraducciones");
const kpiConfianza = document.getElementById("kpiConfianza");
const kpiBloqueos = document.getElementById("kpiBloqueos");
const kpiErroresSintaxis = document.getElementById("kpiErroresSintaxis");

const canvasLenguajes = document.getElementById("graficaLenguajes");
const canvasEventos = document.getElementById("graficaEventos");
const filtroLenguaje = document.getElementById("filtroLenguaje");
const filtroTipo = document.getElementById("filtroTipo");
const tablaHistorial = document.getElementById("tablaHistorial");

// 2. Estado en memoria de la sesión actual
let lenguajeDetectadoActual = "";
let nombreArchivoActual = "";
let contadorArrastre = 0;
let explicacionesGuardadas = {};
let chartLenguajes = null;
let chartEventos = null;

const LENGUAJES_OFICIALES = ["Java", "Python", "PHP", "JavaScript"];
const EXTENSIONES_PERMITIDAS = [".java", ".py", ".php", ".js", ".txt"];
const EXTENSION_POR_LENGUAJE = {
    Java: ".java",
    Python: ".py",
    PHP: ".php",
    JavaScript: ".js"
};

const CLASE_POR_CATEGORIA_TOKEN = {
    "Palabra reservada": "token-reservada",
    "Identificador": "token-identificador",
    "Operador": "token-operador",
    "Literal": "token-literal",
    "Delimitador": "token-delimitador"
};

const INFO_EVENTO_HISTORIAL = {
    traduccion: { texto: "Traducción", clase: "evento-traduccion" },
    no_codigo: { texto: "No es código", clase: "evento-no-codigo" },
    error_sintaxis: { texto: "Error sintaxis", clase: "evento-error" },
    mismo_lenguaje: { texto: "Mismo lenguaje", clase: "evento-mismo" }
};

// 3. Funciones auxiliares de interfaz
function actualizarBadge(texto, claseEstado) {
    badgeLenguaje.className = `badge ${claseEstado} px-3 py-2 d-inline-flex align-items-center gap-2`;
    badgeLenguaje.innerHTML = "";

    const dot = document.createElement("span");
    dot.className = "status-dot";

    badgeLenguaje.appendChild(dot);
    badgeLenguaje.appendChild(document.createTextNode(texto));

    badgeLenguaje.style.animation = "none";
    void badgeLenguaje.offsetWidth;
    badgeLenguaje.style.animation = "";
}

function actualizarEstado(texto, claseColor, icono = "bi-info-circle") {
    lblEstado.className = `small ${claseColor} d-flex align-items-center gap-2`;
    lblEstado.innerHTML = "";

    const iconEl = document.createElement("i");
    iconEl.className = `bi ${icono}`;

    const spanTexto = document.createElement("span");
    spanTexto.textContent = texto;

    lblEstado.appendChild(iconEl);
    lblEstado.appendChild(spanTexto);
}

function bloquearBotonesIA(activo) {
    btnTraducir.disabled = activo;
    btnExplicar.disabled = activo;
    if (btnAnalizar) btnAnalizar.disabled = activo;
    if (btnForzarTraduccion) btnForzarTraduccion.disabled = activo;
}

function mostrarCargandoTraduccion(activo) {
    bloquearBotonesIA(activo);
    spinnerTraducir.classList.toggle("d-none", !activo);
    if (iconoBtnTraducir) iconoBtnTraducir.classList.toggle("d-none", activo);
    textoBtnTraducir.textContent = activo ? "Traduciendo..." : "Traducir código";
}

function mostrarCargandoExplicacion(activo) {
    bloquearBotonesIA(activo);
    spinnerExplicar.classList.toggle("d-none", !activo);
    if (iconoBtnExplicar) iconoBtnExplicar.classList.toggle("d-none", activo);
    textoBtnExplicar.textContent = activo ? "Explicando..." : "Explicar sintaxis";
}

function mostrarCargandoAnalisis(activo) {
    bloquearBotonesIA(activo);
    if (spinnerAnalizar) spinnerAnalizar.classList.toggle("d-none", !activo);
    if (iconoBtnAnalizar) iconoBtnAnalizar.classList.toggle("d-none", activo);
    if (textoBtnAnalizar) textoBtnAnalizar.textContent = activo ? "Analizando..." : "Analizar código";
}

function mostrarNombreArchivo(nombre) {
    nombreArchivoActual = nombre;
    if (nombre) {
        nombreArchivoTexto.textContent = nombre;
        badgeArchivo.classList.remove("d-none");
    } else {
        nombreArchivoTexto.textContent = "";
        badgeArchivo.classList.add("d-none");
    }
}

function limpiarPanelExplicacion(borrarCache = false) {
    panelExplicacion.classList.add("d-none");
    explicacionResumen.textContent = "";
    tablaEquivalencias.innerHTML = "";
    listaNotasClave.innerHTML = "";
    if (borrarCache) {
        explicacionesGuardadas = {};
    }
}

function limpiarPanelAnalisis() {
    if (!panelAnalisis) return;
    panelAnalisis.classList.add("d-none");
    listaErroresSintaxis.innerHTML = "";
    listaErroresSintaxis.classList.add("d-none");
    contenedorForzar.classList.add("d-none");
    tablaTokens.innerHTML = "";
}

// 4. Lector de archivos (botón y Drag & Drop)
function procesarArchivoCargado(archivo) {
    if (!archivo) return;

    const nombre = archivo.name;
    const extensionValida = EXTENSIONES_PERMITIDAS.some((ext) =>
        nombre.toLowerCase().endsWith(ext)
    );

    if (!extensionValida) {
        actualizarEstado(
            "Formato no soportado. Usa archivos .java, .py, .php, .js o .txt.",
            "text-danger",
            "bi-file-earmark-x-fill"
        );
        return;
    }

    if (archivo.size > 200 * 1024) {
        actualizarEstado(
            "El archivo supera el límite de 200 KB para análisis rápido.",
            "text-warning",
            "bi-exclamation-triangle-fill"
        );
        return;
    }

    const lector = new FileReader();
    lector.onload = (evento) => {
        txtEntrada.value = evento.target.result;
        txtSalida.value = "";
        lenguajeDetectadoActual = "";
        limpiarPanelExplicacion(true);
        limpiarPanelAnalisis();
        mostrarNombreArchivo(nombre);
        actualizarBadge("Archivo listo", "badge-pendiente");
        actualizarEstado(
            `Archivo "${nombre}" cargado. Presiona Analizar, Explicar o Traducir.`,
            "text-primary",
            "bi-file-earmark-check-fill"
        );
    };
    lector.onerror = () => {
        actualizarEstado("No se pudo leer el archivo seleccionado.", "text-danger", "bi-x-circle-fill");
    };
    lector.readAsText(archivo, "UTF-8");
}

// 5. Descargar código traducido con la extensión del lenguaje destino
function descargarSalida() {
    const codigo = txtSalida.value.trim();
    if (!codigo) {
        actualizarEstado("No hay código traducido para descargar.", "text-warning", "bi-exclamation-triangle-fill");
        return;
    }

    const destino = selectDestino.value;
    const extension = EXTENSION_POR_LENGUAJE[destino] || ".txt";
    const nombreBase = nombreArchivoActual
        ? nombreArchivoActual.replace(/\.[^/.]+$/, "")
        : "codigo_traducido";
    const nombreDescarga = `${nombreBase}_traducido${extension}`;

    const blob = new Blob([txtSalida.value], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);

    const enlace = document.createElement("a");
    enlace.href = url;
    enlace.download = nombreDescarga;
    document.body.appendChild(enlace);
    enlace.click();
    document.body.removeChild(enlace);
    URL.revokeObjectURL(url);

    actualizarEstado(`Archivo "${nombreDescarga}" descargado.`, "text-success", "bi-download");
}

// 6. Limpiar todos los paneles y reiniciar estado
function limpiarCampos() {
    txtEntrada.value = "";
    txtSalida.value = "";
    inputArchivo.value = "";
    lenguajeDetectadoActual = "";
    mostrarNombreArchivo("");
    limpiarPanelExplicacion(true);
    limpiarPanelAnalisis();
    actualizarBadge("Pendiente de análisis", "badge-pendiente");
    actualizarEstado(
        "Campos limpiados. Pega tu código fuente o carga un archivo para comenzar.",
        "text-secondary",
        "bi-info-circle text-primary"
    );
}

// 7. Copiar código de salida
async function copiarSalida() {
    const codigo = txtSalida.value.trim();
    if (!codigo) {
        actualizarEstado("No hay código traducido para copiar.", "text-warning", "bi-exclamation-triangle-fill");
        return;
    }

    try {
        await navigator.clipboard.writeText(txtSalida.value);
        actualizarEstado("Código copiado al portapapeles.", "text-success", "bi-check-circle-fill");
    } catch (error) {
        actualizarEstado("No se pudo copiar automáticamente. Cópialo con Ctrl + C.", "text-danger", "bi-x-circle-fill");
    }
}

// 8. Módulo 3: Renderizar y ejecutar Análisis Léxico y Sintáctico (POST /analizar)
function renderizarAnalisis(datos, permitirForzar = false, hacerScroll = true) {
    if (!panelAnalisis || !datos || !datos.analisis) return;

    const { lexico, sintactico } = datos.analisis;
    const conteo = lexico.conteo || {};

    badgeLenguajeAnalisis.textContent = datos.confianza
        ? `${datos.origen} (${datos.confianza}%)`
        : datos.origen;
    badgeLenguajeAnalisis.className = "badge badge-pendiente";

    metodoSintactico.textContent = sintactico.metodo || "";

    listaErroresSintaxis.innerHTML = "";
    if (sintactico.valido) {
        badgeEstadoSintaxis.textContent = "Sintaxis válida";
        badgeEstadoSintaxis.className = "badge badge-exito";
        alertaSintaxis.className = "alerta-sintaxis alerta-sintaxis-ok";
        resumenSintaxis.innerHTML =
            `<i class="bi bi-check-circle-fill me-1"></i>No se detectaron errores de sintaxis en el código ${datos.origen}. Listo para traducir.`;
        listaErroresSintaxis.classList.add("d-none");
        contenedorForzar.classList.add("d-none");
    } else {
        const errores = Array.isArray(sintactico.errores) ? sintactico.errores : [];
        badgeEstadoSintaxis.textContent =
            errores.length === 1 ? "1 error sintáctico" : `${errores.length} errores sintácticos`;
        badgeEstadoSintaxis.className = "badge badge-error";
        alertaSintaxis.className = "alerta-sintaxis alerta-sintaxis-error";
        resumenSintaxis.innerHTML =
            `<i class="bi bi-exclamation-octagon-fill me-1"></i>Se detectaron problemas de sintaxis antes de traducir:`;

        errores.forEach((err) => {
            const li = document.createElement("li");
            const strong = document.createElement("strong");
            strong.textContent = `Línea ${err.linea}: `;
            li.appendChild(strong);
            li.appendChild(document.createTextNode(err.mensaje));
            listaErroresSintaxis.appendChild(li);
        });

        listaErroresSintaxis.classList.remove("d-none");
        contenedorForzar.classList.toggle("d-none", !permitirForzar);
    }

    statLineas.textContent = lexico.total_lineas ?? 0;
    statTotalTokens.textContent = lexico.total_tokens ?? 0;
    statReservadas.textContent = conteo.palabras_reservadas ?? 0;
    statIdentificadores.textContent = conteo.identificadores ?? 0;
    statOperadores.textContent = conteo.operadores ?? 0;
    statLiterales.textContent = conteo.literales ?? 0;
    statDelimitadores.textContent = conteo.delimitadores ?? 0;
    statComentarios.textContent = conteo.comentarios ?? 0;

    tablaTokens.innerHTML = "";
    const muestra = Array.isArray(lexico.muestra_tokens) ? lexico.muestra_tokens : [];

    if (muestra.length === 0) {
        const filaVacia = document.createElement("tr");
        const celda = document.createElement("td");
        celda.colSpan = 3;
        celda.className = "text-center text-muted py-3";
        celda.textContent = "No se extrajeron tokens de este fragmento.";
        filaVacia.appendChild(celda);
        tablaTokens.appendChild(filaVacia);
    } else {
        muestra.forEach((tok) => {
            const fila = document.createElement("tr");

            const tdLinea = document.createElement("td");
            tdLinea.className = "text-muted fw-semibold";
            tdLinea.textContent = tok.linea;

            const tdTipo = document.createElement("td");
            const pill = document.createElement("span");
            const clasePill = CLASE_POR_CATEGORIA_TOKEN[tok.tipo] || "token-delimitador";
            pill.className = `token-pill ${clasePill}`;
            pill.textContent = tok.tipo;
            tdTipo.appendChild(pill);

            const tdValor = document.createElement("td");
            const codeEl = document.createElement("code");
            codeEl.className = "code-chip";
            codeEl.textContent = tok.valor;
            tdValor.appendChild(codeEl);

            fila.append(tdLinea, tdTipo, tdValor);
            tablaTokens.appendChild(fila);
        });
    }

    panelAnalisis.classList.remove("d-none");
    if (hacerScroll) {
        panelAnalisis.scrollIntoView({ behavior: "smooth", block: "start" });
    }
}

async function ejecutarAnalisis() {
    const codigoRaw = txtEntrada.value;
    if (!codigoRaw.trim()) {
        actualizarBadge("Sin entrada", "badge-aviso");
        actualizarEstado("Ingresa código fuente o carga un archivo antes de analizar.", "text-warning", "bi-exclamation-triangle-fill");
        return;
    }

    mostrarCargandoAnalisis(true);
    actualizarBadge("Analizando...", "badge-pendiente");
    actualizarEstado("Ejecutando Etapa 1 (.pkl) y Etapa 2 (Léxico/Sintáctico)...", "text-primary", "bi-cpu");

    try {
        const respuesta = await fetch("/analizar", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ codigo: codigoRaw })
        });

        const datos = await respuesta.json();

        if (datos.estado === "no_codigo") {
            lenguajeDetectadoActual = "";
            limpiarPanelAnalisis();
            actualizarBadge(`No es código (${datos.confianza}%)`, "badge-error");
            actualizarEstado(datos.mensaje, "text-danger", "bi-shield-exclamation");
        } else if (datos.estado === "ok") {
            lenguajeDetectadoActual = datos.origen;
            const sintaxisOk = datos.analisis?.sintactico?.valido;
            actualizarBadge(
                `${datos.origen} (${datos.confianza}%)`,
                sintaxisOk ? "badge-exito" : "badge-aviso"
            );
            renderizarAnalisis(datos, !sintaxisOk, true);

            const totalTok = datos.analisis?.lexico?.total_tokens ?? 0;
            if (sintaxisOk) {
                actualizarEstado(
                    `Análisis completado: ${datos.origen} válido (${totalTok} tokens extraídos, sin gastar API).`,
                    "text-success",
                    "bi-check-circle-fill"
                );
            } else {
                actualizarEstado(
                    `Análisis completado: se encontraron errores de sintaxis en ${datos.origen}. Revisa el panel inferior.`,
                    "text-danger",
                    "bi-exclamation-octagon-fill"
                );
            }
        } else {
            actualizarBadge("Error", "badge-error");
            actualizarEstado(datos.mensaje || "No se pudo analizar el código.", "text-danger", "bi-x-circle-fill");
        }
    } catch (error) {
        actualizarBadge("Sin conexión", "badge-error");
        actualizarEstado("No se pudo conectar con servidor.py. Verifica que siga encendido.", "text-danger", "bi-wifi-off");
    } finally {
        mostrarCargandoAnalisis(false);
    }
}

// 9. Traducir código (POST /traducir — 3 etapas + registro automático en SQLite)
async function ejecutarTraduccion(forzar = false) {
    const codigoRaw = txtEntrada.value;
    const destino = selectDestino.value;

    if (!codigoRaw.trim()) {
        actualizarBadge("Sin entrada", "badge-aviso");
        actualizarEstado("Ingresa un fragmento de código o carga un archivo antes de traducir.", "text-warning", "bi-exclamation-triangle-fill");
        return;
    }

    limpiarPanelExplicacion(false);
    mostrarCargandoTraduccion(true);
    actualizarBadge("Analizando...", "badge-pendiente");
    actualizarEstado(
        forzar
            ? "Traduciendo con Gemini (validación sintáctica omitida por el usuario)..."
            : "Clasificando (.pkl), validando sintaxis y consultando Gemini...",
        "text-primary",
        "bi-hourglass-split"
    );

    try {
        const respuesta = await fetch("/traducir", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                codigo: codigoRaw,
                destino,
                forzar,
                nombre_archivo: nombreArchivoActual
            })
        });

        const datos = await respuesta.json();

        if (datos.estado === "no_codigo") {
            lenguajeDetectadoActual = "";
            limpiarPanelAnalisis();
            actualizarBadge(`No es código (${datos.confianza}%)`, "badge-error");
            txtSalida.value = "";
            actualizarEstado("Bloqueado por IA local: el texto no parece ser código fuente.", "text-danger", "bi-shield-exclamation");
        } else if (datos.estado === "error_sintaxis") {
            lenguajeDetectadoActual = datos.origen;
            actualizarBadge(`${datos.origen} (${datos.confianza}%)`, "badge-aviso");
            txtSalida.value = "";
            renderizarAnalisis(datos, true, true);
            actualizarEstado(datos.mensaje, "text-danger", "bi-exclamation-octagon-fill");
        } else if (datos.estado === "mismo_lenguaje") {
            lenguajeDetectadoActual = datos.origen;
            actualizarBadge(`${datos.origen} (${datos.confianza}%)`, "badge-pendiente");
            txtSalida.value = datos.traduccion;
            if (datos.analisis && !panelAnalisis.classList.contains("d-none")) {
                renderizarAnalisis(datos, false, false);
            }
            actualizarEstado(`El código detectado ya está en ${destino}.`, "text-primary", "bi-info-circle-fill");
        } else if (datos.estado === "ok") {
            lenguajeDetectadoActual = datos.origen;
            actualizarBadge(`${datos.origen} (${datos.confianza}%)`, "badge-exito");
            txtSalida.value = datos.traduccion;
            if (datos.analisis && !panelAnalisis.classList.contains("d-none")) {
                renderizarAnalisis(datos, false, false);
            }
            actualizarEstado(`Traducción completada con Gemini (${datos.origen} → ${destino}).`, "text-success", "bi-check-circle-fill");
        } else {
            actualizarBadge("Error", "badge-error");
            actualizarEstado(datos.mensaje || "Error al procesar la traducción.", "text-danger", "bi-x-circle-fill");
        }

        // Si el Dashboard está abierto, actualiza las gráficas y la tabla en vivo
        if (panelHistorial && !panelHistorial.classList.contains("d-none")) {
            cargarDashboardCompleto();
        }
    } catch (error) {
        actualizarBadge("Sin conexión", "badge-error");
        actualizarEstado("No se pudo conectar con servidor.py. Verifica que siga encendido.", "text-danger", "bi-wifi-off");
    } finally {
        mostrarCargandoTraduccion(false);
    }
}

// 10. Explicar código y comparar sintaxis (POST /explicar)
function renderizarExplicacion(datos) {
    badgeRutaExplicacion.textContent = `${datos.origen} → ${datos.destino}`;
    thOrigen.textContent = datos.origen;
    thDestino.textContent = datos.destino;
    explicacionResumen.textContent = datos.resumen || "Sin resumen disponible.";

    tablaEquivalencias.innerHTML = "";
    const equivalencias = Array.isArray(datos.equivalencias) ? datos.equivalencias : [];

    if (equivalencias.length === 0) {
        const filaVacia = document.createElement("tr");
        const celda = document.createElement("td");
        celda.colSpan = 4;
        celda.className = "text-center text-muted py-3";
        celda.textContent = "No se devolvieron equivalencias para este fragmento.";
        filaVacia.appendChild(celda);
        tablaEquivalencias.appendChild(filaVacia);
    } else {
        equivalencias.forEach((item) => {
            const fila = document.createElement("tr");

            const tdConcepto = document.createElement("td");
            tdConcepto.className = "fw-semibold";
            tdConcepto.textContent = item.concepto || "-";

            const tdOrigen = document.createElement("td");
            const chipOrigen = document.createElement("code");
            chipOrigen.className = "code-chip";
            chipOrigen.textContent = item.origen_ejemplo || "-";
            tdOrigen.appendChild(chipOrigen);

            const tdDestino = document.createElement("td");
            const chipDestino = document.createElement("code");
            chipDestino.className = "code-chip";
            chipDestino.textContent = item.destino_ejemplo || "-";
            tdDestino.appendChild(chipDestino);

            const tdExplicacion = document.createElement("td");
            tdExplicacion.textContent = item.explicacion || "-";

            fila.append(tdConcepto, tdOrigen, tdDestino, tdExplicacion);
            tablaEquivalencias.appendChild(fila);
        });
    }

    listaNotasClave.innerHTML = "";
    const notas = Array.isArray(datos.notas_clave) ? datos.notas_clave : [];
    notas.forEach((nota) => {
        const li = document.createElement("li");
        const icono = document.createElement("i");
        icono.className = "bi bi-check2-circle me-2 text-warning";
        li.appendChild(icono);
        li.appendChild(document.createTextNode(nota));
        listaNotasClave.appendChild(li);
    });

    panelExplicacion.classList.remove("d-none");
    panelExplicacion.scrollIntoView({ behavior: "smooth", block: "start" });
}

async function ejecutarExplicacion() {
    const codigoOrigen = txtEntrada.value.trim();
    const codigoTraducido = txtSalida.value.trim();
    const destino = selectDestino.value;

    if (!codigoOrigen) {
        actualizarEstado("Ingresa código o carga un archivo antes de pedir una explicación.", "text-warning", "bi-exclamation-triangle-fill");
        return;
    }

    if (explicacionesGuardadas[destino]) {
        renderizarExplicacion(explicacionesGuardadas[destino]);
        actualizarEstado(
            `Explicación recuperada de memoria (${explicacionesGuardadas[destino].origen} → ${destino}).`,
            "text-success",
            "bi-bookmark-check-fill"
        );
        return;
    }

    mostrarCargandoExplicacion(true);
    actualizarEstado("Generando explicación didáctica y comparativa de sintaxis...", "text-primary", "bi-book-half");

    try {
        const respuesta = await fetch("/explicar", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                codigo_origen: codigoOrigen,
                codigo_traducido: codigoTraducido,
                origen: lenguajeDetectadoActual,
                destino: destino,
                nombre_archivo: nombreArchivoActual
            })
        });

        const datos = await respuesta.json();

        if (datos.estado === "no_codigo") {
            actualizarBadge("No es código", "badge-error");
            actualizarEstado(datos.mensaje, "text-danger", "bi-shield-exclamation");
        } else if (datos.estado === "ok") {
            if (!lenguajeDetectadoActual && datos.origen) {
                lenguajeDetectadoActual = datos.origen;
                actualizarBadge(datos.origen, "badge-exito");
            }
            explicacionesGuardadas[destino] = datos;
            renderizarExplicacion(datos);
            actualizarEstado(`Explicación generada (${datos.origen} → ${datos.destino}).`, "text-success", "bi-check-circle-fill");
        } else {
            actualizarEstado(datos.mensaje || "No se pudo generar la explicación.", "text-danger", "bi-x-circle-fill");
        }
    } catch (error) {
        actualizarEstado("No se pudo conectar con servidor.py. Verifica que siga encendido.", "text-danger", "bi-wifi-off");
    } finally {
        mostrarCargandoExplicacion(false);
    }
}

// 11. Módulo 4: Dashboard de Métricas (Chart.js) e Historial (SQLite)
function renderizarGraficas(metricas) {
    if (typeof Chart === "undefined" || !canvasLenguajes || !canvasEventos) return;

    const datosOrigen = LENGUAJES_OFICIALES.map((lang) => metricas.por_lenguaje_origen?.[lang] || 0);
    const datosDestino = LENGUAJES_OFICIALES.map((lang) => metricas.por_lenguaje_destino?.[lang] || 0);

    if (chartLenguajes) {
        chartLenguajes.destroy();
    }

    chartLenguajes = new Chart(canvasLenguajes, {
        type: "bar",
        data: {
            labels: LENGUAJES_OFICIALES,
            datasets: [
                {
                    label: "Detectado (Origen)",
                    data: datosOrigen,
                    backgroundColor: "rgba(37, 99, 235, 0.8)",
                    borderRadius: 6
                },
                {
                    label: "Traducido a (Destino)",
                    data: datosDestino,
                    backgroundColor: "rgba(13, 148, 136, 0.8)",
                    borderRadius: 6
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { position: "bottom" }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: { precision: 0 }
                }
            }
        }
    });

    const totalTrad = metricas.total_traducciones || 0;
    const totalBloq = metricas.total_bloqueos_no_codigo || 0;
    const totalErr = metricas.total_errores_sintaxis || 0;
    const sinDatos = totalTrad + totalBloq + totalErr === 0;

    if (chartEventos) {
        chartEventos.destroy();
    }

    chartEventos = new Chart(canvasEventos, {
        type: "doughnut",
        data: {
            labels: sinDatos
                ? ["Sin registros aún"]
                : ["Traducciones exitosas", "Bloqueos 'No es código'", "Errores de sintaxis"],
            datasets: [
                {
                    data: sinDatos ? [1] : [totalTrad, totalBloq, totalErr],
                    backgroundColor: sinDatos
                        ? ["#e2e8f0"]
                        : ["#16a34a", "#dc2626", "#f59e0b"],
                    borderWidth: 2,
                    borderColor: "#ffffff"
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            cutout: "62%",
            plugins: {
                legend: { position: "bottom" }
            }
        }
    });
}

async function cargarMetricas() {
    try {
        const respuesta = await fetch("/metricas");
        const datos = await respuesta.json();
        if (datos.estado !== "ok" || !datos.metricas) return;

        const m = datos.metricas;
        kpiTraducciones.textContent = m.total_traducciones ?? 0;
        kpiConfianza.textContent = `${m.confianza_promedio ?? 0}%`;
        kpiBloqueos.textContent = m.total_bloqueos_no_codigo ?? 0;
        kpiErroresSintaxis.textContent = m.total_errores_sintaxis ?? 0;

        renderizarGraficas(m);
    } catch (error) {
        actualizarEstado("No se pudieron cargar las métricas del servidor.", "text-danger", "bi-x-circle-fill");
    }
}

async function recargarDesdeHistorial(registroId) {
    try {
        const respuesta = await fetch(`/historial/${registroId}`);
        const datos = await respuesta.json();
        if (datos.estado !== "ok" || !datos.registro) {
            actualizarEstado("No se encontró ese registro en el historial.", "text-warning", "bi-exclamation-triangle-fill");
            return;
        }

        const reg = datos.registro;
        txtEntrada.value = reg.codigo_origen || "";
        txtSalida.value = reg.codigo_traducido || "";

        if (reg.lenguaje_destino && LENGUAJES_OFICIALES.includes(reg.lenguaje_destino)) {
            selectDestino.value = reg.lenguaje_destino;
            if (wrapperDestino) {
                wrapperDestino.setAttribute("data-lang", reg.lenguaje_destino);
            }
        }

        mostrarNombreArchivo(reg.archivo && reg.archivo !== "Entrada manual" ? reg.archivo : "");
        lenguajeDetectadoActual = reg.lenguaje_origen !== "No es código" ? reg.lenguaje_origen : "";
        limpiarPanelExplicacion(true);
        limpiarPanelAnalisis();

        const claseBadge = reg.tipo_evento === "traduccion"
            ? "badge-exito"
            : reg.tipo_evento === "no_codigo"
                ? "badge-error"
                : "badge-aviso";

        actualizarBadge(`${reg.lenguaje_origen} (${reg.confianza}%)`, claseBadge);
        actualizarEstado(
            `Registro #${reg.id} cargado en los editores (${reg.lenguaje_origen} → ${reg.lenguaje_destino || "-"}).`,
            "text-primary",
            "bi-arrow-up-circle-fill"
        );

        window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (error) {
        actualizarEstado("Error al recuperar el registro del historial.", "text-danger", "bi-x-circle-fill");
    }
}

async function eliminarDelHistorial(registroId) {
    const confirmado = window.confirm(`¿Eliminar el registro #${registroId} del historial?`);
    if (!confirmado) return;

    try {
        const respuesta = await fetch(`/historial/${registroId}`, { method: "DELETE" });
        const datos = await respuesta.json();

        if (datos.estado === "ok") {
            actualizarEstado(`Registro #${registroId} eliminado de SQLite.`, "text-success", "bi-trash3-fill");
            await cargarDashboardCompleto();
        } else {
            actualizarEstado(datos.mensaje || "No se pudo eliminar el registro.", "text-danger", "bi-x-circle-fill");
        }
    } catch (error) {
        actualizarEstado("No se pudo conectar con el servidor para eliminar el registro.", "text-danger", "bi-wifi-off");
    }
}

async function cargarHistorial() {
    if (!tablaHistorial) return;

    const lenguaje = filtroLenguaje ? filtroLenguaje.value : "Todos";
    const tipo = filtroTipo ? filtroTipo.value : "Todos";
    const params = new URLSearchParams({ lenguaje, tipo, limite: "50" });

    try {
        const respuesta = await fetch(`/historial?${params.toString()}`);
        const datos = await respuesta.json();
        if (datos.estado !== "ok") return;

        const registros = Array.isArray(datos.registros) ? datos.registros : [];
        if (badgeTotalHistorial) {
            badgeTotalHistorial.textContent =
                registros.length === 1 ? "1 registro" : `${registros.length} registros`;
        }

        tablaHistorial.innerHTML = "";

        if (registros.length === 0) {
            const filaVacia = document.createElement("tr");
            const celda = document.createElement("td");
            celda.colSpan = 6;
            celda.className = "text-center text-muted py-4";
            celda.textContent = "No hay registros que coincidan con los filtros seleccionados.";
            filaVacia.appendChild(celda);
            tablaHistorial.appendChild(filaVacia);
            return;
        }

        registros.forEach((reg) => {
            const fila = document.createElement("tr");

            const tdFecha = document.createElement("td");
            tdFecha.className = "small text-muted text-nowrap";
            tdFecha.textContent = reg.fecha || "-";

            const tdEvento = document.createElement("td");
            const infoEv = INFO_EVENTO_HISTORIAL[reg.tipo_evento] || {
                texto: reg.tipo_evento,
                clase: "evento-mismo"
            };
            const pill = document.createElement("span");
            pill.className = `evento-pill ${infoEv.clase}`;
            pill.textContent = infoEv.texto;
            tdEvento.appendChild(pill);

            const tdArchivo = document.createElement("td");
            tdArchivo.className = "small";
            tdArchivo.textContent = reg.archivo || "Entrada manual";

            const tdRuta = document.createElement("td");
            tdRuta.className = "small fw-semibold";
            tdRuta.textContent = reg.lenguaje_origen === "No es código"
                ? "Bloqueado (No es código)"
                : `${reg.lenguaje_origen} → ${reg.lenguaje_destino || "-"}`;

            const tdConfianza = document.createElement("td");
            tdConfianza.className = "small text-muted";
            tdConfianza.textContent = `${reg.confianza ?? 0}%`;

            const tdAcciones = document.createElement("td");
            tdAcciones.className = "text-end text-nowrap";

            const btnCargar = document.createElement("button");
            btnCargar.type = "button";
            btnCargar.className = "btn btn-sm btn-outline-primary me-1";
            btnCargar.title = "Cargar este código en los editores";
            btnCargar.innerHTML = `<i class="bi bi-arrow-up-right-square"></i>`;
            btnCargar.addEventListener("click", () => recargarDesdeHistorial(reg.id));

            const btnBorrar = document.createElement("button");
            btnBorrar.type = "button";
            btnBorrar.className = "btn btn-sm btn-outline-danger";
            btnBorrar.title = "Eliminar registro";
            btnBorrar.innerHTML = `<i class="bi bi-trash3"></i>`;
            btnBorrar.addEventListener("click", () => eliminarDelHistorial(reg.id));

            tdAcciones.append(btnCargar, btnBorrar);
            fila.append(tdFecha, tdEvento, tdArchivo, tdRuta, tdConfianza, tdAcciones);
            tablaHistorial.appendChild(fila);
        });
    } catch (error) {
        actualizarEstado("No se pudo cargar la tabla de historial.", "text-danger", "bi-x-circle-fill");
    }
}

async function cargarDashboardCompleto() {
    await Promise.all([cargarMetricas(), cargarHistorial()]);
}

// 12. Eventos de botones y Drag & Drop
btnLimpiar.addEventListener("click", limpiarCampos);
btnCopiar.addEventListener("click", copiarSalida);
btnTraducir.addEventListener("click", () => ejecutarTraduccion(false));
btnExplicar.addEventListener("click", ejecutarExplicacion);
btnDescargar.addEventListener("click", descargarSalida);

if (btnAnalizar) {
    btnAnalizar.addEventListener("click", ejecutarAnalisis);
}

if (btnCerrarAnalisis) {
    btnCerrarAnalisis.addEventListener("click", () => {
        panelAnalisis.classList.add("d-none");
    });
}

if (btnForzarTraduccion) {
    btnForzarTraduccion.addEventListener("click", () => ejecutarTraduccion(true));
}

btnCerrarExplicacion.addEventListener("click", () => {
    panelExplicacion.classList.add("d-none");
});

if (btnHistorial && panelHistorial) {
    btnHistorial.addEventListener("click", async () => {
        const estaOculto = panelHistorial.classList.contains("d-none");
        if (estaOculto) {
            panelHistorial.classList.remove("d-none");
            await cargarDashboardCompleto();
            panelHistorial.scrollIntoView({ behavior: "smooth", block: "start" });
        } else {
            panelHistorial.classList.add("d-none");
        }
    });
}

if (btnCerrarHistorial) {
    btnCerrarHistorial.addEventListener("click", () => {
        panelHistorial.classList.add("d-none");
    });
}

if (btnActualizarHistorial) {
    btnActualizarHistorial.addEventListener("click", cargarDashboardCompleto);
}

if (filtroLenguaje) {
    filtroLenguaje.addEventListener("change", cargarHistorial);
}

if (filtroTipo) {
    filtroTipo.addEventListener("change", cargarHistorial);
}

txtEntrada.addEventListener("input", () => {
    lenguajeDetectadoActual = "";
    limpiarPanelExplicacion(true);
    limpiarPanelAnalisis();
});

selectDestino.addEventListener("change", () => {
    const destino = selectDestino.value;
    limpiarPanelExplicacion(false);

    if (explicacionesGuardadas[destino]) {
        actualizarEstado(
            `Destino cambiado a ${destino}. Ya hay una explicación guardada; pulsa "Explicar sintaxis" para verla.`,
            "text-primary",
            "bi-bookmark-check"
        );
    } else {
        actualizarEstado(
            `Destino cambiado a ${destino}. Listo para analizar, traducir o explicar sintaxis.`,
            "text-secondary",
            "bi-info-circle text-primary"
        );
    }
});

btnCargarArchivo.addEventListener("click", () => inputArchivo.click());
inputArchivo.addEventListener("change", (evento) => {
    const archivo = evento.target.files[0];
    procesarArchivoCargado(archivo);
});

["dragenter", "dragover", "dragleave", "drop"].forEach((nombreEvento) => {
    tarjetaEntrada.addEventListener(nombreEvento, (e) => {
        e.preventDefault();
        e.stopPropagation();
    });
});

tarjetaEntrada.addEventListener("dragenter", () => {
    contadorArrastre++;
    tarjetaEntrada.classList.add("drag-over");
    dropOverlay.classList.remove("d-none");
});

tarjetaEntrada.addEventListener("dragleave", () => {
    contadorArrastre--;
    if (contadorArrastre <= 0) {
        contadorArrastre = 0;
        tarjetaEntrada.classList.remove("drag-over");
        dropOverlay.classList.add("d-none");
    }
});

tarjetaEntrada.addEventListener("drop", (e) => {
    contadorArrastre = 0;
    tarjetaEntrada.classList.remove("drag-over");
    dropOverlay.classList.add("d-none");

    const archivo = e.dataTransfer.files[0];
    procesarArchivoCargado(archivo);
});