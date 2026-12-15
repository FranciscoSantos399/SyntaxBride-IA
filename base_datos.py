import os
import sqlite3
from datetime import datetime

# Ruta del archivo SQLite dentro de backend_ia/
RUTA_BD = os.path.join(os.path.dirname(__file__), "historial_syntaxbridge.db")

# Los 4 lenguajes oficiales de SyntaxBridge AI (para mantener orden fijo en gráficas)
LENGUAJES_SOPORTADOS = ["Java", "Python", "PHP", "JavaScript"]


def obtener_conexion(ruta_bd=RUTA_BD):
    """Abre una conexión SQLite con timeout para soportar varios usuarios a la vez."""
    conexion = sqlite3.connect(ruta_bd, timeout=10)
    conexion.row_factory = sqlite3.Row
    return conexion


def inicializar_bd(ruta_bd=RUTA_BD):
    """Crea la tabla principal si no existe y activa modo WAL para concurrencia segura."""
    with obtener_conexion(ruta_bd) as conn:
        conn.execute("PRAGMA journal_mode=WAL;")
        conn.execute("""
            CREATE TABLE IF NOT EXISTS historial (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                fecha TEXT NOT NULL,
                tipo_evento TEXT NOT NULL,
                archivo TEXT DEFAULT '',
                lenguaje_origen TEXT NOT NULL,
                lenguaje_destino TEXT DEFAULT '',
                confianza REAL DEFAULT 0.0,
                total_tokens INTEGER DEFAULT 0,
                sintaxis_valida INTEGER DEFAULT 1,
                codigo_origen TEXT NOT NULL,
                codigo_traducido TEXT DEFAULT ''
            )
        """)
        conn.commit()


def registrar_evento(
    tipo_evento,
    lenguaje_origen,
    lenguaje_destino="",
    confianza=0.0,
    codigo_origen="",
    codigo_traducido="",
    archivo="",
    total_tokens=0,
    sintaxis_valida=True,
    ruta_bd=RUTA_BD
):
    """Guarda un registro (traducción, bloqueo 'No es código' o error de sintaxis) y devuelve su ID."""
    fecha_actual = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    nombre_archivo = archivo.strip() if archivo else "Entrada manual"

    with obtener_conexion(ruta_bd) as conn:
        cursor = conn.execute("""
            INSERT INTO historial (
                fecha, tipo_evento, archivo, lenguaje_origen, lenguaje_destino,
                confianza, total_tokens, sintaxis_valida, codigo_origen, codigo_traducido
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            fecha_actual,
            tipo_evento,
            nombre_archivo,
            lenguaje_origen,
            lenguaje_destino,
            round(float(confianza), 1),
            int(total_tokens),
            1 if sintaxis_valida else 0,
            codigo_origen,
            codigo_traducido
        ))
        conn.commit()
        return cursor.lastrowid


def obtener_historial(limite=50, filtro_lenguaje=None, filtro_tipo=None, ruta_bd=RUTA_BD):
    """Devuelve los registros más recientes con filtros opcionales por lenguaje o tipo de evento."""
    consulta = "SELECT * FROM historial WHERE 1=1"
    parametros = []

    if filtro_lenguaje and filtro_lenguaje != "Todos":
        consulta += " AND (lenguaje_origen = ? OR lenguaje_destino = ?)"
        parametros.extend([filtro_lenguaje, filtro_lenguaje])

    if filtro_tipo and filtro_tipo != "Todos":
        consulta += " AND tipo_evento = ?"
        parametros.append(filtro_tipo)

    consulta += " ORDER BY id DESC LIMIT ?"
    parametros.append(int(limite))

    with obtener_conexion(ruta_bd) as conn:
        filas = conn.execute(consulta, parametros).fetchall()
        return [dict(fila) for fila in filas]


def obtener_registro_por_id(registro_id, ruta_bd=RUTA_BD):
    """Obtiene un registro puntual por su ID (útil para recargarlo en los editores)."""
    with obtener_conexion(ruta_bd) as conn:
        fila = conn.execute("SELECT * FROM historial WHERE id = ?", (registro_id,)).fetchone()
        return dict(fila) if fila else None


def eliminar_registro(registro_id, ruta_bd=RUTA_BD):
    """Elimina un registro específico del historial. Devuelve True si existía."""
    with obtener_conexion(ruta_bd) as conn:
        cursor = conn.execute("DELETE FROM historial WHERE id = ?", (registro_id,))
        conn.commit()
        return cursor.rowcount > 0


def obtener_metricas(ruta_bd=RUTA_BD):
    """Calcula las métricas agregadas en vivo para el Dashboard (Chart.js)."""
    with obtener_conexion(ruta_bd) as conn:
        resumen = conn.execute("""
            SELECT
                COUNT(*) AS total_registros,
                SUM(CASE WHEN tipo_evento = 'traduccion' THEN 1 ELSE 0 END) AS total_traducciones,
                SUM(CASE WHEN tipo_evento = 'no_codigo' THEN 1 ELSE 0 END) AS total_bloqueos_no_codigo,
                SUM(CASE WHEN tipo_evento = 'error_sintaxis' THEN 1 ELSE 0 END) AS total_errores_sintaxis,
                ROUND(AVG(confianza), 1) AS confianza_promedio
            FROM historial
        """).fetchone()

        # Conteo de lenguajes origen (solo los 4 lenguajes oficiales)
        conteo_origen = {lang: 0 for lang in LENGUAJES_SOPORTADOS}
        filas_origen = conn.execute("""
            SELECT lenguaje_origen, COUNT(*) AS cantidad
            FROM historial
            WHERE lenguaje_origen != 'No es código'
            GROUP BY lenguaje_origen
        """).fetchall()
        for fila in filas_origen:
            if fila["lenguaje_origen"] in conteo_origen:
                conteo_origen[fila["lenguaje_origen"]] = fila["cantidad"]

        # Conteo de lenguajes destino (en traducciones completadas)
        conteo_destino = {lang: 0 for lang in LENGUAJES_SOPORTADOS}
        filas_destino = conn.execute("""
            SELECT lenguaje_destino, COUNT(*) AS cantidad
            FROM historial
            WHERE tipo_evento = 'traduccion'
            GROUP BY lenguaje_destino
        """).fetchall()
        for fila in filas_destino:
            if fila["lenguaje_destino"] in conteo_destino:
                conteo_destino[fila["lenguaje_destino"]] = fila["cantidad"]

        # Confianza promedio del modelo .pkl por lenguaje
        confianza_por_lenguaje = {lang: 0.0 for lang in LENGUAJES_SOPORTADOS}
        filas_conf = conn.execute("""
            SELECT lenguaje_origen, ROUND(AVG(confianza), 1) AS promedio
            FROM historial
            WHERE lenguaje_origen != 'No es código'
            GROUP BY lenguaje_origen
        """).fetchall()
        for fila in filas_conf:
            if fila["lenguaje_origen"] in confianza_por_lenguaje:
                confianza_por_lenguaje[fila["lenguaje_origen"]] = fila["promedio"] or 0.0

    return {
        "total_registros": resumen["total_registros"] or 0,
        "total_traducciones": resumen["total_traducciones"] or 0,
        "total_bloqueos_no_codigo": resumen["total_bloqueos_no_codigo"] or 0,
        "total_errores_sintaxis": resumen["total_errores_sintaxis"] or 0,
        "confianza_promedio": resumen["confianza_promedio"] or 0.0,
        "por_lenguaje_origen": conteo_origen,
        "por_lenguaje_destino": conteo_destino,
        "confianza_por_lenguaje": confianza_por_lenguaje
    }


if __name__ == "__main__":
    # Pruebas independientes (insertan 3 ejemplos y luego los borran para dejar la BD limpia)
    inicializar_bd()
    print(f"Base de datos lista en: {RUTA_BD}")

    id1 = registrar_evento("traduccion", "Java", "Python", 96.4, "int x = 5;", "x = 5", "Demo.java", 5, True)
    id2 = registrar_evento("no_codigo", "No es código", "Python", 91.2, "Hola buenos dias", "", "", 0, False)
    id3 = registrar_evento("error_sintaxis", "Python", "Java", 88.5, "def f()\n pass", "", "", 4, False)

    print("\n=== MÉTRICAS DE PRUEBA ===")
    print(obtener_metricas())

    print("\n=== HISTORIAL DE PRUEBA ===")
    for item in obtener_historial(limite=5):
        print(f"#{item['id']} | {item['tipo_evento']} | {item['lenguaje_origen']} -> {item['lenguaje_destino']} ({item['confianza']}%)")

    # Limpieza de los 3 registros de prueba
    eliminar_registro(id1)
    eliminar_registro(id2)
    eliminar_registro(id3)
    print("\nRegistros de prueba eliminados. Base de datos limpia y lista.")