import ast
import re

# Palabras reservadas por lenguaje (Java, python, php, javascript)
PALABRAS_RESERVADAS = {
    "Java": {
        "abstract", "assert", "boolean", "break", "byte", "case", "catch", "char",
        "class", "const", "continue", "default", "do", "double", "else", "enum",
        "extends", "final", "finally", "float", "for", "if", "implements", "import",
        "instanceof", "int", "interface", "long", "native", "new", "package",
        "private", "protected", "public", "return", "short", "static", "strictfp",
        "super", "switch", "synchronized", "this", "throw", "throws", "transient",
        "try", "void", "volatile", "while", "true", "false", "null", "var"
    },
    "Python": {
        "False", "None", "True", "and", "as", "assert", "async", "await", "break",
        "class", "continue", "def", "del", "elif", "else", "except", "finally",
        "for", "from", "global", "if", "import", "in", "is", "lambda", "nonlocal",
        "not", "or", "pass", "raise", "return", "try", "while", "with", "yield",
        "match", "case"
    },
    "PHP": {
        "abstract", "and", "array", "as", "break", "callable", "case", "catch",
        "class", "clone", "const", "continue", "declare", "default", "die", "do",
        "echo", "else", "elseif", "empty", "enddeclare", "endfor", "endforeach",
        "endif", "endswitch", "endwhile", "eval", "exit", "extends", "final",
        "finally", "fn", "for", "foreach", "function", "global", "goto", "if",
        "implements", "include", "include_once", "instanceof", "interface", "isset",
        "list", "match", "namespace", "new", "or", "print", "private", "protected",
        "public", "readonly", "require", "require_once", "return", "static",
        "switch", "throw", "trait", "try", "unset", "use", "var", "while", "xor",
        "yield", "true", "false", "null"
    },
    "JavaScript": {
        "async", "await", "break", "case", "catch", "class", "const", "continue",
        "debugger", "default", "delete", "do", "else", "export", "extends", "false",
        "finally", "for", "function", "if", "import", "in", "instanceof", "let",
        "new", "null", "of", "return", "static", "super", "switch", "this", "throw",
        "true", "try", "typeof", "undefined", "var", "void", "while", "with", "yield"
    }
}

# Expresión regular maestra para extracción de tokens (Analizador Léxico)
PATRON_TOKENS = re.compile(
    r"(?P<COMENTARIO>//[^\n]*|/\*[\s\S]*?\*/|#[^\n]*)"
    r"|(?P<LITERAL>\"(?:\\.|[^\"\\])*\"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`|\b\d+(?:\.\d+)?\b)"
    r"|(?P<VARIABLE_PHP>\$[A-Za-z_]\w*)"
    r"|(?P<PALABRA>\b[A-Za-z_]\w*\b)"
    r"|(?P<OPERADOR>===|!==|=>|->|::|\*\*|==|!=|<=|>=|&&|\|\||\+\+|--|\+=|-=|\*=|/=|[+\-*/%=<>!&|^~?.])"
    r"|(?P<DELIMITADOR>[(){}\[\];,:])"
)


def analizar_lexico(codigo, lenguaje, max_muestra=40):
    """Extrae y clasifica los tokens del código fuente en sus categorías léxicas."""
    reservadas = PALABRAS_RESERVADAS.get(lenguaje, set())
    lineas = codigo.splitlines()
    total_lineas = len(lineas)
    lineas_con_codigo = sum(1 for linea in lineas if linea.strip())

    conteo = {
        "palabras_reservadas": 0,
        "identificadores": 0,
        "operadores": 0,
        "literales": 0,
        "delimitadores": 0,
        "comentarios": 0
    }

    muestra_tokens = []
    total_tokens = 0

    for coincidencia in PATRON_TOKENS.finditer(codigo):
        tipo_bruto = coincidencia.lastgroup
        valor = coincidencia.group()
        linea_actual = codigo.count("\n", 0, coincidencia.start()) + 1

        # Ignorar '#' como comentario si es Java o JavaScript (solo Python y PHP lo usan)
        if tipo_bruto == "COMENTARIO" and valor.startswith("#") and lenguaje in ("Java", "JavaScript"):
            continue

        if tipo_bruto == "COMENTARIO":
            conteo["comentarios"] += 1
            continue  # Los comentarios se cuentan aparte y no saturan la tabla de tokens

        if tipo_bruto == "PALABRA":
            if valor in reservadas:
                categoria = "Palabra reservada"
                conteo["palabras_reservadas"] += 1
            else:
                categoria = "Identificador"
                conteo["identificadores"] += 1
        elif tipo_bruto == "VARIABLE_PHP":
            categoria = "Identificador"
            conteo["identificadores"] += 1
        elif tipo_bruto == "LITERAL":
            categoria = "Literal"
            conteo["literales"] += 1
        elif tipo_bruto == "OPERADOR":
            categoria = "Operador"
            conteo["operadores"] += 1
        elif tipo_bruto == "DELIMITADOR":
            categoria = "Delimitador"
            conteo["delimitadores"] += 1
        else:
            continue

        total_tokens += 1
        if len(muestra_tokens) < max_muestra:
            valor_corto = valor if len(valor) <= 32 else valor[:29] + "..."
            muestra_tokens.append({
                "linea": linea_actual,
                "tipo": categoria,
                "valor": valor_corto
            })

    return {
        "total_lineas": total_lineas,
        "lineas_con_codigo": lineas_con_codigo,
        "total_tokens": total_tokens,
        "conteo": conteo,
        "muestra_tokens": muestra_tokens
    }


def _validar_python_ast(codigo):
    """Valida sintaxis real de Python usando el parser AST oficial."""
    try:
        ast.parse(codigo)
        return {"valido": True, "metodo": "AST nativo de Python", "errores": []}
    except (SyntaxError, IndentationError) as err:
        linea = err.lineno or 1
        detalle = err.msg or "Error de sintaxis"
        if isinstance(err, IndentationError):
            mensaje = f"Error de indentación: {detalle}."
        else:
            mensaje = f"Error de sintaxis: {detalle}."
        return {
            "valido": False,
            "metodo": "AST nativo de Python",
            "errores": [{"linea": linea, "mensaje": mensaje}]
        }


def _validar_balanceo_llaves(codigo, lenguaje):
    """
    Valida sintaxis básica para Java, PHP y JavaScript mediante pila (stack):
    - Balanceo de llaves {}, paréntesis () y corchetes []
    - Cadenas de texto sin cerrar
    - Comentarios multilínea /* ... */ sin cerrar
    """
    pares = {"(": ")", "{": "}", "[": "]"}
    cierres_validos = set(pares.values())
    pila = []
    errores = []

    i = 0
    n = len(codigo)
    linea = 1

    en_cadena = None          # Guarda el delimitador activo: ", ' o `
    linea_cadena = 1
    en_comentario_bloque = False
    linea_comentario = 1

    while i < n:
        ch = codigo[i]
        siguiente = codigo[i + 1] if i + 1 < n else ""

        # 1. Dentro de comentario multilínea /* ... */
        if en_comentario_bloque:
            if ch == "*" and siguiente == "/":
                en_comentario_bloque = False
                i += 2
                continue
            if ch == "\n":
                linea += 1
            i += 1
            continue

        # 2. Dentro de una cadena de texto
        if en_cadena is not None:
            if ch == "\\" and i + 1 < n:
                # Carácter escapado (ej. \" o \')
                if siguiente == "\n":
                    linea += 1
                i += 2
                continue
            if ch == en_cadena:
                en_cadena = None
                i += 1
                continue
            if ch == "\n":
                # En Java y JS las comillas simples/dobles no pueden quedar abiertas al saltar de línea
                if lenguaje in ("Java", "JavaScript") and en_cadena in ('"', "'"):
                    errores.append({
                        "linea": linea_cadena,
                        "mensaje": f"Cadena de texto sin cerrar (abierta con {en_cadena})."
                    })
                    en_cadena = None
                linea += 1
                i += 1
                continue
            i += 1
            continue

        # 3. Inicio de comentario de una línea (// o # en PHP)
        if (ch == "/" and siguiente == "/") or (lenguaje == "PHP" and ch == "#"):
            while i < n and codigo[i] != "\n":
                i += 1
            continue

        # 4. Inicio de comentario multilínea /*
        if ch == "/" and siguiente == "*":
            en_comentario_bloque = True
            linea_comentario = linea
            i += 2
            continue

        # 5. Inicio de cadena de texto
        if ch in ('"', "'") or (lenguaje == "JavaScript" and ch == "`"):
            en_cadena = ch
            linea_cadena = linea
            i += 1
            continue

        # 6. Salto de línea
        if ch == "\n":
            linea += 1
            i += 1
            continue

        # 7. Delimitadores de apertura -> push a la pila
        if ch in pares:
            pila.append((ch, linea))
        # 8. Delimitadores de cierre -> pop y verificación
        elif ch in cierres_validos:
            if not pila:
                errores.append({
                    "linea": linea,
                    "mensaje": f"Cierre inesperado '{ch}' sin apertura previa."
                })
            else:
                apertura, linea_apertura = pila[-1]
                esperado = pares[apertura]
                if ch == esperado:
                    pila.pop()
                else:
                    errores.append({
                        "linea": linea,
                        "mensaje": f"Se esperaba '{esperado}' (para cerrar '{apertura}' de la línea {linea_apertura}), pero se encontró '{ch}'."
                    })
                    pila.pop()

        i += 1

    # Revisar estructuras que quedaron abiertas al final del archivo
    if en_comentario_bloque:
        errores.append({
            "linea": linea_comentario,
            "mensaje": "Comentario multilínea '/*' sin cerrar."
        })

    if en_cadena is not None:
        errores.append({
            "linea": linea_cadena,
            "mensaje": f"Cadena de texto sin cerrar (abierta con {en_cadena})."
        })

    for apertura, linea_apertura in reversed(pila):
        errores.append({
            "linea": linea_apertura,
            "mensaje": f"Falta cerrar '{apertura}' abierto en la línea {linea_apertura} (se esperaba '{pares[apertura]}')."
        })

    return {
        "valido": len(errores) == 0,
        "metodo": f"Validador estructural por pila ({lenguaje})",
        "errores": errores
    }


def analizar_sintactico(codigo, lenguaje):
    """Ejecuta el validador sintáctico correspondiente al lenguaje detectado."""
    if lenguaje == "Python":
        return _validar_python_ast(codigo)
    return _validar_balanceo_llaves(codigo, lenguaje)


def analizar_codigo(codigo, lenguaje):
    """Ejecuta el análisis completo (léxico + sintáctico) y devuelve un diccionario listo para JSON."""
    lexico = analizar_lexico(codigo, lenguaje)
    sintactico = analizar_sintactico(codigo, lenguaje)
    return {
        "lenguaje": lenguaje,
        "lexico": lexico,
        "sintactico": sintactico
    }


if __name__ == "__main__":
    # Pruebas rápidas independientes desde terminal
    print("=== PRUEBA 1: Java válido ===")
    res_java = analizar_codigo('public class Demo {\n    int x = 10;\n}', "Java")
    print("Tokens:", res_java["lexico"]["total_tokens"], "| Sintaxis válida:", res_java["sintactico"]["valido"])

    print("\n=== PRUEBA 2: Python con error de sintaxis ===")
    res_py = analizar_codigo('def sumar(a, b)\n    return a + b', "Python")
    print("Sintaxis válida:", res_py["sintactico"]["valido"], "| Errores:", res_py["sintactico"]["errores"])

    print("\n=== PRUEBA 3: JavaScript con llave sin cerrar ===")
    res_js = analizar_codigo('function hola() {\n    console.log("Hola");\n', "JavaScript")
    print("Sintaxis válida:", res_js["sintactico"]["valido"], "| Errores:", res_js["sintactico"]["errores"])