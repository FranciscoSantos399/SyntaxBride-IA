# SyntaxBridge AI

Traductor y analizador inteligente de código fuente basado en una **arquitectura de Inteligencia Artificial Híbrida de tres etapas** entre **Java, Python, PHP y JavaScript**, desarrollado como proyecto final de la asignatura de Inteligencia Artificial en el **Instituto Tecnológico de Chilpancingo (TecNM)**.

### Enlaces del Proyecto
- **Ver página en vivo (Railway):** https://syntaxbride-ia-production.up.railway.app/
- **Repositorio en GitHub:** https://github.com/FranciscoSantos399/SyntaxBride-IA

---

## Arquitectura Híbrida (3 Etapas)

1. **Etapa 1 — Clasificación y Filtro Local (`detector_lenguaje.pkl`):**
   - Modelo supervisado de **Regresión Logística** entrenado con vectorización combinada (`FeatureUnion` de TF-IDF por palabras/símbolos y n-gramas de caracteres).
   - Detecta automáticamente el lenguaje de origen (`Java`, `Python`, `PHP`, `JavaScript`) con su porcentaje de confianza y bloquea entradas clasificadas como `No es código` antes de consumir recursos externos.
   - Exactitud global en pruebas: **96.00%**.

2. **Etapa 2 — Análisis Léxico y Sintáctico (`analizador.py`):**
   - Extrae y contabiliza tokens (palabras reservadas, identificadores, operadores, literales, delimitadores y comentarios).
   - Valida la estructura sintáctica mediante el árbol `ast` en Python y un validador por pila de delimitadores (`{}`, `()`, `[]`) y cadenas para Java, PHP y JavaScript, reportando la línea exacta en caso de error.

3. **Etapa 3 — Traducción y Explicación Generativa (Google Gemini API):**
   - Consume el modelo `gemini-3.5-flash-lite` mediante el SDK `google-genai` con *Prompt Engineering* automático y salida estructurada en JSON para traducir el código y generar comparativas didácticas.

---

## Estructura del Proyecto

```text
SyntaxBride-IA/
├── servidor.py              # Backend principal en Flask y orquestador de etapas
├── analizador.py            # Módulo de análisis léxico y validación sintáctica
├── base_datos.py            # Gestión de persistencia en SQLite (modo WAL)
├── detector_lenguaje.pkl    # Modelo entrenado (TF-IDF + LogisticRegression)
├── templates/               # Vistas HTML de la interfaz web
├── static/                  # Hojas de estilo CSS y scripts JS (Chart.js)
├── Procfile                 # Configuración de arranque con Gunicorn para Railway
├── requirements.txt         # Dependencias del proyecto
├── .env.example             # Plantilla de variables de entorno
└── .gitignore               # Archivos excluidos del repositorio
```

---

## Instalación y Ejecución Local

1. **Clonar el repositorio:**
   ```bash
   git clone [https://github.com/FranciscoSantos399/SyntaxBride-IA.git](https://github.com/FranciscoSantos399/SyntaxBride-IA.git)
   cd SyntaxBride-IA
   ```

2. **Crear y activar un entorno virtual (opcional pero recomendado):**
   ```bash
   python -m venv venv
   # En Windows:
   venv\Scripts\activate
   # En Linux/macOS:
   source venv/bin/activate
   ```

3. **Instalar dependencias:**
   ```bash
   pip install -r requirements.txt
   ```

4. **Configurar variables de entorno:**
   - Crea un archivo `.env` tomando como base `.env.example` y agrega tu clave de la API de Google Gemini:
     ```env
     GEMINI_API_KEY=tu_clave_api_aqui
     ```

5. **Ejecutar el servidor:**
   ```bash
   python servidor.py
   ```
   - Abre tu navegador en `http://127.0.0.1:5000`.

---

## Funcionalidades Principales

- Detección automática del lenguaje de origen y nivel de confianza en tiempo real.
- Filtro preventivo local contra entradas que no corresponden a código fuente.
- Análisis léxico de tokens y validación sintáctica por línea antes de traducir.
- Carga de archivos locales (`.java`, `.py`, `.php`, `.js`, `.txt`) mediante selector y *Drag & Drop*.
- Descarga directa del código traducido.
- Explicador didáctico comparativo con caché en cliente.
- Historial persistente en SQLite y Dashboard de métricas en vivo con **Chart.js**.

---

## Autores

- **Ismael Geovanni Cantia León**
- **Fabian Francisco Ramos Santos**
- **Raphael Guerrero Pintos**

Ingeniería en Sistemas Computacionales — Instituto Tecnológico de Chilpancingo (2026)
