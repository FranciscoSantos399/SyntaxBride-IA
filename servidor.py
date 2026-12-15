import os
import re
# libreria json
import json
import textwrap
import joblib
from flask import Flask, request, jsonify, render_template
from google import genai
from dotenv import load_dotenv
from analizador import analizar_codigo
#conectamos la bd dentro del servidor
from base_datos import (
    inicializar_bd,
    registrar_evento,
    obtener_historial,
    obtener_registro_por_id,
    eliminar_registro,
    obtener_metricas
)

# 1. Inicializamos el servidor local con Flask
app = Flask(__name__)

# 2. Cargamos el clasificador entrenado en Google Colab
RUTA_MODELO = os.path.join(os.path.dirname(__file__), "detector_lenguaje.pkl")
modelo_clasificador = joblib.load(RUTA_MODELO)
print("Modelo detector_lenguaje.pkl cargado correctamente.")
inicializar_bd()
print("Base de datos SQLite inicializada correctamente.")

# 3. Preparamos el cliente de la API de Gemini
#    Lee automáticamente la variable de entorno GEMINI_API_KEY
load_dotenv()
API_KEY = os.environ.get("GEMINI_API_KEY")
cliente_gemini = genai.Client(api_key=API_KEY) if API_KEY else None
MODELO_GEMINI = "gemini-3.5-flash-lite"


def limpiar_bloques_markdown(texto):
    """Elimina marcas ```lenguaje y ``` si el modelo las incluye en la respuesta."""
    texto = texto.strip()
    if texto.startswith("```"):
        texto = re.sub(r"^```[a-zA-Z0-9_+-]*\s*", "", texto)
        texto = re.sub(r"\s*```$", "", texto)
    return texto.strip()

INVISIBLES = dict.fromkeys(map(ord, "\ufeff\u200b\u200c\u200d\u2060"), None)
CURVAS = {ord("“"): '"', ord("”"): '"', ord("‘"): "'", ord("’"): "'", ord("\xa0"): " "}


def limpiar_texto(t):
    """Aplica la misma limpieza del entrenamiento sin alterar mayúsculas ni sangría interna."""
    t = str(t).replace("_x000D_", "")
    t = t.translate(INVISIBLES).translate(CURVAS)
    t = t.replace("\r\n", "\n").replace("\r", "\n")
    t = "\n".join(linea.rstrip() for linea in t.split("\n"))
    t = textwrap.dedent(t)
    return t.strip("\n")

@app.route("/", methods=["GET"])
def inicio():
    """Carga la interfaz web principal de SyntaxBridge AI."""
    return render_template("index.html")

@app.route("/salud", methods=["GET"])
def verificar_salud():
    """Ruta rápida para comprobar desde el navegador que el servidor está encendido."""
    return jsonify({
        "estado": "activo",
        "modelo_pkl": "cargado",
        "gemini_configurado": cliente_gemini is not None
    })

@app.route("/analizar", methods=["POST"])
def analizar():
    """Etapa 1 (.pkl) + Etapa 2 (Compiladores): clasifica el lenguaje y ejecuta análisis léxico/sintáctico sin usar Gemini."""
    datos = request.get_json(silent=True) or {}
    codigo = datos.get("codigo", "")

    if not codigo.strip():
        return jsonify({
            "estado": "vacio",
            "origen": "Sin entrada",
            "confianza": 0.0,
            "mensaje": "Ingresa código fuente o carga un archivo para analizar."
        }), 400

    # --- ETAPA 1: Clasificador propio (.pkl) usando el mismo preprocesamiento ---
    codigo_limpio = limpiar_texto(codigo)
    origen = modelo_clasificador.predict([codigo_limpio])[0]
    probabilidades = modelo_clasificador.predict_proba([codigo_limpio])[0]
    confianza = round(float(max(probabilidades)) * 100, 1)

    if origen == "No es código":
        return jsonify({
            "estado": "no_codigo",
            "origen": "No es código",
            "confianza": confianza,
            "mensaje": "Bloqueado por IA local: el texto no parece ser código fuente."
        })

    # --- ETAPA 2: Análisis Léxico y Sintáctico (se pasa el código original para respetar números de línea) ---
    analisis = analizar_codigo(codigo, origen)

    return jsonify({
        "estado": "ok",
        "origen": origen,
        "confianza": confianza,
        "analisis": analisis
    })


@app.route("/traducir", methods=["POST"])
def traducir():
    """Recibe el código desde la web, lo clasifica con el .pkl y lo traduce con Gemini."""
    datos = request.get_json(silent=True) or {}
    codigo_raw = datos.get("codigo", "")
    codigo = codigo_raw.strip()
    destino = datos.get("destino", "Python").strip()
    forzar = bool(datos.get("forzar", False))
    nombre_archivo = datos.get("nombre_archivo", "").strip()

    if not codigo:
        return jsonify({
            "estado": "vacio",
            "origen": "Sin entrada",
            "confianza": 0.0,
            "traduccion": ""
        }), 400

    # --- Clasificador propio (.pkl) ---
    codigo_limpio = limpiar_texto(codigo)
    origen = modelo_clasificador.predict([codigo_limpio])[0]
    probabilidades = modelo_clasificador.predict_proba([codigo_limpio])[0]
    confianza = round(float(max(probabilidades)) * 100, 1)

    # Si el filtro detecta que no es codigo, bloqueamos sin gastar la API de Gemini.
    if origen == "No es código":
        registrar_evento(
            tipo_evento="no_codigo",
            lenguaje_origen="No es código",
            lenguaje_destino=destino,
            confianza=confianza,
            codigo_origen=codigo_raw,
            archivo=nombre_archivo,
            total_tokens=0,
            sintaxis_valida=False
        )
        return jsonify({
            "estado": "no_codigo",
            "origen": "No es código",
            "confianza": confianza,
            "traduccion": ""
        })

    # --- ETAPA 2: Analisis Lexico y Sintactico (Compiladores) ---
    analisis = analizar_codigo(codigo_raw, origen)

    if not analisis["sintactico"]["valido"] and not forzar:
        primer_error = analisis["sintactico"]["errores"][0]
        registrar_evento(
            tipo_evento="error_sintaxis",
            lenguaje_origen=origen,
            lenguaje_destino=destino,
            confianza=confianza,
            codigo_origen=codigo_raw,
            archivo=nombre_archivo,
            total_tokens=analisis["lexico"]["total_tokens"],
            sintaxis_valida=False
        )
        return jsonify({
            "estado": "error_sintaxis",
            "origen": origen,
            "confianza": confianza,
            "analisis": analisis,
            "traduccion": "",
            "mensaje": f"Error de sintaxis detectado en la línea {primer_error['linea']}: {primer_error['mensaje']}"
        })

    # Si el codigo ya esta en el lenguaje destino, lo devolvemos sin llamar a la API.
    if origen == destino:
        registrar_evento(
            tipo_evento="mismo_lenguaje",
            lenguaje_origen=origen,
            lenguaje_destino=destino,
            confianza=confianza,
            codigo_origen=codigo_raw,
            codigo_traducido=codigo,
            archivo=nombre_archivo,
            total_tokens=analisis["lexico"]["total_tokens"],
            sintaxis_valida=analisis["sintactico"]["valido"]
        )
        return jsonify({
            "estado": "mismo_lenguaje",
            "origen": origen,
            "confianza": confianza,
            "traduccion": codigo,
            "analisis": analisis
        })

    # --- Traduccion con API de Gemini (Prompt Engineering automatico) ---
    if cliente_gemini is None:
        return jsonify({
            "estado": "error",
            "origen": origen,
            "confianza": confianza,
            "mensaje": "Falta configurar la variable GEMINI_API_KEY en la terminal."
        }), 500

    prompt = (
        f"Actúa como un ingeniero de software experto.\n"
        f"Traduce el siguiente código fuente de {origen} a {destino}.\n"
        f"Reglas estrictas:\n"
        f"- Devuelve ÚNICAMENTE el código traducido.\n"
        f"- No incluyas explicaciones, saludos ni bloques de markdown (```).\n"
        f"- Conserva la lógica original.\n\n"
        f"Código original ({origen}):\n{codigo}"
    )

    try:
        respuesta = cliente_gemini.models.generate_content(
            model=MODELO_GEMINI,
            contents=prompt
        )
        codigo_traducido = limpiar_bloques_markdown(respuesta.text or "")

        registrar_evento(
            tipo_evento="traduccion",
            lenguaje_origen=origen,
            lenguaje_destino=destino,
            confianza=confianza,
            codigo_origen=codigo_raw,
            codigo_traducido=codigo_traducido,
            archivo=nombre_archivo,
            total_tokens=analisis["lexico"]["total_tokens"],
            sintaxis_valida=analisis["sintactico"]["valido"]
        )

        return jsonify({
            "estado": "ok",
            "origen": origen,
            "confianza": confianza,
            "traduccion": codigo_traducido,
            "analisis": analisis
        })
    except Exception as e:
        return jsonify({
            "estado": "error",
            "origen": origen,
            "confianza": confianza,
            "mensaje": f"Error al conectar con Gemini: {str(e)}"
        }), 500

@app.route("/explicar", methods=["POST"])
def explicar():
    """Explica el código o clase ingresada y compara su sintaxis entre lenguaje origen y destino."""
    datos = request.get_json(silent=True) or {}
    codigo_origen = datos.get("codigo_origen", "").strip()
    codigo_traducido = datos.get("codigo_traducido", "").strip()
    origen = datos.get("origen", "").strip()
    destino = datos.get("destino", "Python").strip()
    nombre_archivo = datos.get("nombre_archivo", "").strip()

    if not codigo_origen:
        return jsonify({
            "estado": "vacio",
            "mensaje": "Ingresa o carga un archivo de código antes de solicitar la explicación."
        }), 400

    # Si no se envió el lenguaje origen, lo clasificamos con el modelo propio (.pkl)
    if not origen:
        codigo_limpio = limpiar_texto(codigo_origen)
        origen = modelo_clasificador.predict([codigo_limpio])[0]
        if origen == "No es código":
            return jsonify({
                "estado": "no_codigo",
                "mensaje": "El contenido no parece ser código fuente válido para explicar."
            })

    if cliente_gemini is None:
        return jsonify({
            "estado": "error",
            "mensaje": "Falta configurar la variable GEMINI_API_KEY en la terminal."
        }), 500

    contexto_archivo = f"Archivo cargado: {nombre_archivo}\n" if nombre_archivo else ""
    bloque_traducido = (
        f"\nCódigo traducido ({destino}):\n{codigo_traducido}\n"
        if codigo_traducido
        else f"\n(Aún no hay código traducido; explica el código origen y muestra cómo se escribiría su sintaxis equivalente en {destino}.)\n"
    )

    prompt = (
        f"Actúa como un profesor experto en ingeniería de software.\n"
        f"Analiza el siguiente código fuente en {origen} y explica cómo se traslada su sintaxis a {destino}.\n"
        f"{contexto_archivo}"
        f"Reglas estrictas:\n"
        f"- Responde ÚNICAMENTE con un objeto JSON válido, sin bloques markdown ni texto adicional.\n"
        f"- Usa exactamente esta estructura de claves:\n"
        f'{{\n'
        f'  "resumen": "Explicación clara y concisa de qué hace el código o la clase (propósito, estructura y flujo).",\n'
        f'  "equivalencias": [\n'
        f'    {{\n'
        f'      "concepto": "Nombre corto del elemento (ej. Bucle for, Definición de clase, Impresión)",\n'
        f'      "origen_ejemplo": "Fragmento breve en {origen}",\n'
        f'      "destino_ejemplo": "Equivalente breve en {destino}",\n'
        f'      "explicacion": "Diferencia sintáctica clave entre {origen} y {destino}."\n'
        f'    }}\n'
        f'  ],\n'
        f'  "notas_clave": [\n'
        f'    "Consejo práctico o diferencia importante al migrar de {origen} a {destino}."\n'
        f'  ]\n'
        f'}}\n'
        f"- Incluye entre 3 y 6 equivalencias relevantes y entre 2 y 4 notas clave en español.\n\n"
        f"Código original ({origen}):\n{codigo_origen}\n"
        f"{bloque_traducido}"
    )

    try:
        respuesta = cliente_gemini.models.generate_content(
            model=MODELO_GEMINI,
            contents=prompt,
            config={"response_mime_type": "application/json"}
        )
        texto_limpio = limpiar_bloques_markdown(respuesta.text or "")

        # Respaldo: extrae solo el objeto JSON si viniera algún carácter extra
        inicio_json = texto_limpio.find("{")
        fin_json = texto_limpio.rfind("}")
        if inicio_json != -1 and fin_json != -1:
            texto_limpio = texto_limpio[inicio_json:fin_json + 1]

        explicacion_json = json.loads(texto_limpio)

        return jsonify({
            "estado": "ok",
            "origen": origen,
            "destino": destino,
            "resumen": explicacion_json.get("resumen", ""),
            "equivalencias": explicacion_json.get("equivalencias", []),
            "notas_clave": explicacion_json.get("notas_clave", [])
        })
    except json.JSONDecodeError as e:
        print("[ERROR /explicar JSON]:", e)
        return jsonify({
            "estado": "error",
            "mensaje": "La IA devolvió un formato inesperado al generar la explicación. Intenta de nuevo."
        }), 500
    except Exception as e:
        print("[ERROR /explicar API]:", e)
        return jsonify({
            "estado": "error",
            "mensaje": f"Error al generar la explicación con Gemini: {str(e)}"
        }), 500

@app.route("/historial", methods=["GET"])
def listar_historial():
    """Devuelve los registros guardados en SQLite con filtros opcionales."""
    lenguaje = request.args.get("lenguaje", "Todos")
    tipo = request.args.get("tipo", "Todos")
    try:
        limite = int(request.args.get("limite", 50))
    except ValueError:
        limite = 50

    registros = obtener_historial(limite=limite, filtro_lenguaje=lenguaje, filtro_tipo=tipo)
    return jsonify({
        "estado": "ok",
        "total": len(registros),
        "registros": registros
    })

@app.route("/historial/<int:registro_id>", methods=["GET"])
def detalle_historial(registro_id):
    """Devuelve un registro completo por ID para recargarlo en los editores."""
    registro = obtener_registro_por_id(registro_id)
    if not registro:
        return jsonify({"estado": "error", "mensaje": "Registro no encontrado."}), 404
    return jsonify({"estado": "ok", "registro": registro})


@app.route("/historial/<int:registro_id>", methods=["DELETE"])
def borrar_historial(registro_id):
    """Elimina un registro puntual del historial en SQLite."""
    eliminado = eliminar_registro(registro_id)
    if not eliminado:
        return jsonify({"estado": "error", "mensaje": "Registro no encontrado."}), 404
    return jsonify({"estado": "ok", "mensaje": "Registro eliminado correctamente."})


@app.route("/metricas", methods=["GET"])
def consultar_metricas():
    """Devuelve las métricas agregadas en vivo para el Dashboard (Chart.js)."""
    return jsonify({
        "estado": "ok",
        "metricas": obtener_metricas()
    })

if __name__ == "__main__":
    print("Servidor SyntaxBridge AI escuchando en http://127.0.0.1:5000")
    app.run(host="127.0.0.1", port=5000, debug=False)