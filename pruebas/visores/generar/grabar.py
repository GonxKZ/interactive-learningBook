"""
Graba con GDB la ejecución de un programa en C, línea a línea, en el formato de los instantes de
`src/domain/evidencia/evidencia.ts`.

    GRABAR='{…}' gdb -nx -batch -x grabar.py

La configuración llega en la variable GRABAR, en JSON:

    programa    lo que se ejecuta, como «./lista»
    archivos    los archivos del ejemplo: solo se para en su código
    lineas      por archivo, las líneas en las que se graba; si falta un archivo, todas
    funciones   si no está vacía, solo se graba dentro de estas funciones
    limite      cuántos instantes se guardan como mucho
    comentarios [{en, archivo?, texto}], como en el manifiesto
    biblioteca  ruta de registro.so, que apunta cada malloc y cada free
    registro    archivo en el que registro.so escribe
    salida      archivo al que el programa escribe
    resultado   archivo JSON en el que se deja la grabación

Es una herramienta de prueba de los visores, no la de evidencia: graba programas de verdad para diseñar y
probar el visor con datos reales mientras llega `pnpm ejecuciones`.

Decisiones que se reflejan en los datos:

- La pila de cada hilo va de la función más antigua (main) a la que se está ejecutando.
- Una variable está «sin-inicializar» mientras el programa no ha pasado de la línea que la declara.
- Las direcciones cambian de una ejecución a otra, así que el valor de un puntero se escribe con una letra,
  la misma para la misma dirección en toda la grabación, y lo que contiene un dato con punteros no se
  guarda en hexadecimal (`representacion` es null).
- Un bloque liberado se queda en la lista, sin contenido: su memoria ya no es del programa.
"""

import json
import os
import re

import gdb

CONFIGURACION = json.loads(os.environ["GRABAR"])
ARCHIVOS = set(CONFIGURACION["archivos"])
LINEAS = {archivo: set(lineas) for archivo, lineas in CONFIGURACION.get("lineas", {}).items()}
FUNCIONES = set(CONFIGURACION.get("funciones", []))
LIMITE = CONFIGURACION["limite"]
COMENTARIOS = CONFIGURACION.get("comentarios", [])
ELEMENTOS_COMO_MUCHO = 64

for orden in (
    "set pagination off",
    "set confirm off",
    "set debuginfod enabled off",
    "set disable-randomization on",
    "set print null-stop on",
    "set print elements 64",
    "set print repeats 64",
    "set startup-with-shell on",
):
    gdb.execute(orden)
gdb.execute(f"file {CONFIGURACION['programa']}")
gdb.execute(f"set environment LD_PRELOAD={CONFIGURACION['biblioteca']}")
gdb.execute(f"set environment REGISTRO_DE_MEMORIA={CONFIGURACION['registro']}")

FUENTES = {}
for archivo in ARCHIVOS:
    with open(archivo, encoding="utf-8") as fuente:
        FUENTES[archivo] = fuente.read().split("\n")


def es_nuestro(marco):
    sal = marco.find_sal()
    return sal.symtab is not None and os.path.basename(sal.symtab.filename) in ARCHIVOS


def archivo_de(marco):
    return os.path.basename(marco.find_sal().symtab.filename)


def vivo():
    inferior = gdb.selected_inferior()
    return inferior.pid != 0 and len(inferior.threads()) > 0


# — Letras para las direcciones ———————————————————————————————————————————————————————————————

LETRAS = {}


def letra(direccion):
    if direccion not in LETRAS:
        numero = len(LETRAS)
        LETRAS[direccion] = "‹" + chr(ord("A") + numero % 26) + (str(numero // 26) if numero >= 26 else "") + "›"
    return LETRAS[direccion]


# — Secciones del ejecutable ——————————————————————————————————————————————————————————————————

QUE_GUARDA = {
    ".data": "Variables globales y estáticas con valor inicial",
    ".bss": "Variables globales y estáticas que empiezan a cero",
    ".rodata": "Constantes del programa, como los textos entre comillas",
}


def secciones():
    """Inicio y fin de .data, .bss y .rodata del programa, no de las bibliotecas."""
    encontradas = {}
    for linea in gdb.execute("info files", to_string=True).split("\n"):
        partes = re.match(r"\s*(0x[0-9a-f]+) - (0x[0-9a-f]+) is (\.\w+)$", linea)
        if partes is not None and partes.group(3) in QUE_GUARDA and partes.group(3) not in encontradas:
            encontradas[partes.group(3)] = (int(partes.group(1), 16), int(partes.group(2), 16))
    return encontradas


def seccion_de(direccion, rangos):
    for nombre, (inicio, fin) in rangos.items():
        if inicio <= direccion < fin:
            return nombre
    return None


# — Datos ——————————————————————————————————————————————————————————————————————————————————————


def con_punteros(tipo):
    tipo = tipo.strip_typedefs()
    if tipo.code == gdb.TYPE_CODE_PTR:
        return True
    if tipo.code == gdb.TYPE_CODE_ARRAY:
        return con_punteros(tipo.target())
    if tipo.code in (gdb.TYPE_CODE_STRUCT, gdb.TYPE_CODE_UNION):
        return any(con_punteros(campo.type) for campo in tipo.fields() if not campo.artificial)
    return False


def es_texto(tipo):
    tipo = tipo.strip_typedefs()
    return tipo.code == gdb.TYPE_CODE_ARRAY and tipo.target().strip_typedefs().code == gdb.TYPE_CODE_INT and tipo.target().sizeof == 1


class Pieza:
    """Un dato con su dirección, antes de saber a qué pieza apunta cada puntero."""

    def __init__(self, ident, nombre, valor, base, estado):
        tipo = valor.type
        desnudo = tipo.strip_typedefs()
        self.id = ident
        self.nombre = nombre
        self.tipo = str(tipo)
        self.direccion = int(valor.address) if valor.address is not None else None
        self.bytes = desnudo.sizeof
        self.desplazamiento = (self.direccion - base) if self.direccion is not None else 0
        self.estado = estado
        self.partes = []
        self.apunta = None
        self.apuntado = None
        self.funcion = None
        if desnudo.code in (gdb.TYPE_CODE_STRUCT, gdb.TYPE_CODE_UNION):
            self.valor = ""
            for campo in desnudo.fields():
                if campo.name is None or campo.artificial:
                    continue
                self.partes.append(Pieza(f"{ident}.{campo.name}", campo.name, valor[campo], base, estado))
        elif desnudo.code == gdb.TYPE_CODE_ARRAY:
            inferior, superior = desnudo.range()
            self.valor = str(valor) if es_texto(desnudo) else ""
            for indice in range(inferior, min(superior, inferior + ELEMENTOS_COMO_MUCHO - 1) + 1):
                self.partes.append(Pieza(f"{ident}[{indice}]", f"[{indice}]", valor[indice], base, estado))
        elif desnudo.code == gdb.TYPE_CODE_PTR:
            self.apunta = int(valor)
            self.apuntado = desnudo.target()
            destino = self.apuntado.strip_typedefs()
            if self.apunta != 0 and destino.code == gdb.TYPE_CODE_FUNC:
                simbolo = gdb.block_for_pc(self.apunta)
                self.funcion = simbolo.function.name if simbolo is not None and simbolo.function is not None else None
            self.valor = None
        else:
            self.valor = str(valor)
        self.representacion = None
        if self.direccion is not None and not con_punteros(tipo):
            try:
                self.representacion = bytes(gdb.selected_inferior().read_memory(self.direccion, self.bytes)).hex()
            except gdb.MemoryError:
                self.representacion = None

    def todas(self, profundidad=0):
        yield self, profundidad
        for parte in self.partes:
            yield from parte.todas(profundidad + 1)


def simbolos_a_la_vista(marco):
    """Argumentos y variables a la vista desde la línea actual, de los bloques de dentro afuera."""
    simbolos = []
    bloque = marco.block()
    while bloque is not None:
        for simbolo in bloque:
            if (simbolo.is_variable or simbolo.is_argument) and simbolo.addr_class != gdb.SYMBOL_LOC_STATIC:
                simbolos.append(simbolo)
        if bloque.function is not None:
            break
        bloque = bloque.superblock
    # Los argumentos primero; luego, por la línea en que se declaran.
    simbolos.sort(key=lambda simbolo: (not simbolo.is_argument, simbolo.line))
    return simbolos


# Por marco, las variables que estaban a la vista en su parada anterior.
A_LA_VISTA = {}


def estados(marco, ident_marco):
    """
    Cada variable a la vista, con su estado. Está sin inicializar si el programa no ha pasado aún de la
    línea que la declara. En esa misma línea, la primera vez que se ve también; si se vuelve a parar en
    ella sin haber salido de su ámbito, como en un for de una sola línea, la declaración ya se ejecutó.
    """
    linea = marco.find_sal().line
    anteriores = A_LA_VISTA.get(ident_marco, set())
    resultado = []
    for simbolo in simbolos_a_la_vista(marco):
        ident = f"{ident_marco}/{simbolo.name}@{simbolo.line}"
        if any(ident == visto for visto, _ in resultado):
            continue
        if simbolo.is_argument or simbolo.line < linea or (simbolo.line == linea and ident in anteriores):
            estado = "vivo"
        else:
            estado = "sin-inicializar"
        resultado.append((ident, (simbolo, estado)))
    A_LA_VISTA[ident_marco] = {ident for ident, _ in resultado}
    return resultado


def datos_del_marco(marco, ident_marco, vistos):
    base = int(marco.read_register("rbp"))
    return [Pieza(ident, simbolo.name, simbolo.value(marco), base, estado) for ident, (simbolo, estado) in vistos]


# — Memoria dinámica ———————————————————————————————————————————————————————————————————————————


class Bloque:
    def __init__(self, numero, direccion, bytes_):
        self.id = f"bloque-{numero}"
        self.direccion = direccion
        self.bytes = bytes_
        self.estado = "reservado"
        self.tipo = None
        self.cuantos = 0
        self.contenido = []


BLOQUES = []
VIVOS = {}
LEIDO = 0


def nuestro(quien):
    sal = gdb.find_pc_line(quien)
    return sal.symtab is not None and os.path.basename(sal.symtab.filename) in ARCHIVOS


def leer_registro():
    """Añade lo que el programa ha reservado y liberado desde la última vez."""
    global LEIDO
    with open(CONFIGURACION["registro"], encoding="ascii") as registro:
        registro.seek(LEIDO)
        nuevo = registro.read()
    completas = nuevo[: nuevo.rfind("\n") + 1]
    LEIDO += len(completas)
    for linea in completas.split("\n"):
        if linea == "":
            continue
        partes = linea.split(" ")
        clase, direccion, bytes_, quien = partes[0], int(partes[1], 16), int(partes[2]), int(partes[3], 16)
        if clase == "R":
            anterior = int(partes[4], 16)
            if anterior in VIVOS:
                VIVOS.pop(anterior).estado = "liberado"
        if clase in "MR" and direccion != 0 and nuestro(quien):
            bloque = Bloque(len(BLOQUES) + 1, direccion, bytes_)
            BLOQUES.append(bloque)
            VIVOS[direccion] = bloque
        elif clase == "F" and direccion in VIVOS:
            VIVOS.pop(direccion).estado = "liberado"


def dar_tipo(piezas):
    """El contenido de cada bloque, con el tipo del primer puntero que apunta a su principio."""
    pendientes = list(piezas)
    while pendientes:
        nuevas = []
        for pieza in pendientes:
            for parte, _ in pieza.todas():
                if parte.apunta is None or parte.apunta not in VIVOS or parte.apuntado is None:
                    continue
                bloque = VIVOS[parte.apunta]
                destino = parte.apuntado.strip_typedefs()
                if bloque.tipo is not None or destino.code == gdb.TYPE_CODE_VOID or destino.sizeof == 0:
                    continue
                bloque.tipo = parte.apuntado
                bloque.cuantos = max(1, bloque.bytes // destino.sizeof)
                if bloque.cuantos == 1:
                    valor = gdb.Value(bloque.direccion).cast(parte.apuntado.pointer()).dereference()
                else:
                    valor = gdb.Value(bloque.direccion).cast(parte.apuntado.array(bloque.cuantos - 1).pointer()).dereference()
                raiz = Pieza(bloque.id, "", valor, bloque.direccion, "vivo")
                bloque.contenido = raiz.partes if raiz.partes else [raiz]
                if not raiz.partes:
                    raiz.id = f"{bloque.id}[0]"
                    raiz.nombre = "[0]"
                nuevas.extend(bloque.contenido)
        pendientes = nuevas


# — Lo que vive fuera de la pila ———————————————————————————————————————————————————————————————


def simbolos_globales():
    """Variables globales y estáticas de los archivos del ejemplo, también las de dentro de funciones."""
    vistos = {}
    for archivo in sorted(ARCHIVOS):
        lineas = []
        for numero in range(1, len(FUENTES[archivo]) + 1):
            try:
                lineas.extend(gdb.decode_line(f"{archivo}:{numero}")[1] or [])
            except gdb.error:
                continue
        for sal in lineas:
            if sal.symtab is None or os.path.basename(sal.symtab.filename) != archivo:
                continue
            bloque = gdb.block_for_pc(sal.pc)
            while bloque is not None:
                for simbolo in bloque:
                    if simbolo.is_variable and simbolo.addr_class == gdb.SYMBOL_LOC_STATIC:
                        funcion = bloque.function.name if bloque.function is not None else None
                        vistos.setdefault((simbolo.name, simbolo.line, archivo), (simbolo, funcion))
                bloque = bloque.superblock
    return sorted(vistos.values(), key=lambda par: (par[0].line, par[0].name))


def regiones(globales, rangos):
    por_seccion = {}
    for simbolo, funcion in globales:
        valor = simbolo.value()
        seccion = seccion_de(int(valor.address), rangos)
        if seccion is None:
            continue
        inicio = rangos[seccion][0]
        ident = f"global/{funcion}.{simbolo.name}" if funcion else f"global/{simbolo.name}"
        por_seccion.setdefault(seccion, []).append(Pieza(ident, simbolo.name, valor, inicio, "vivo"))
    return por_seccion


def cadenas(piezas, rangos):
    """Los textos constantes a los que apunta algún puntero a char, como piezas de .rodata."""
    if ".rodata" not in rangos:
        return []
    inicio, fin = rangos[".rodata"]
    encontradas = {}
    for pieza in piezas:
        for parte, _ in pieza.todas():
            if parte.apunta is None or not (inicio <= parte.apunta < fin) or parte.apuntado is None:
                continue
            if parte.apuntado.strip_typedefs().sizeof != 1 or parte.apunta in encontradas:
                continue
            texto = gdb.Value(parte.apunta).cast(gdb.lookup_type("char").pointer()).string()
            largo = len(texto.encode("utf-8")) + 1
            valor = gdb.Value(parte.apunta).cast(gdb.lookup_type("char").array(largo - 1).pointer()).dereference()
            encontrada = Pieza(f"constante/{letra(parte.apunta)}", json.dumps(texto, ensure_ascii=False), valor, inicio, "vivo")
            encontradas[parte.apunta] = encontrada
    return list(encontradas.values())


# — Un instante ————————————————————————————————————————————————————————————————————————————————

MARCOS_ANTERIORES = []
NUMERO_DE_MARCO = 0


def seguir_marcos():
    """
    Los marcos de nuestro código, de main a la función en curso, con un identificador que dura lo que
    dura la llamada. Se mira en cada parada, también en las que no se graban: así una función que
    vuelve y se llama otra vez desde el mismo sitio recibe un marco nuevo.
    """
    global MARCOS_ANTERIORES, NUMERO_DE_MARCO
    marcos = []
    marco = gdb.newest_frame()
    while marco is not None:
        if es_nuestro(marco):
            marcos.append(marco)
        marco = marco.older()
    marcos.reverse()
    claves = [(marco.name(), int(marco.read_register("rbp"))) for marco in marcos]
    comun = 0
    while comun < min(len(claves), len(MARCOS_ANTERIORES)) and MARCOS_ANTERIORES[comun][0] == claves[comun]:
        comun += 1
    actuales = MARCOS_ANTERIORES[:comun]
    for clave in claves[comun:]:
        NUMERO_DE_MARCO += 1
        actuales.append((clave, f"marco-{NUMERO_DE_MARCO}"))
    for _, ident in MARCOS_ANTERIORES[comun:]:
        A_LA_VISTA.pop(ident, None)
    MARCOS_ANTERIORES = actuales
    return [(marco, ident, estados(marco, ident)) for marco, (_, ident) in zip(marcos, actuales)]


def comentario_de(archivo, linea):
    texto = FUENTES[archivo][linea - 1] if 0 < linea <= len(FUENTES[archivo]) else ""
    for comentario in COMENTARIOS:
        if comentario.get("archivo", archivo) == archivo and comentario["en"] in texto:
            return comentario["texto"]
    return None


def salida():
    try:
        with open(CONFIGURACION["salida"], encoding="utf-8", errors="replace") as escrito:
            return escrito.read()
    except FileNotFoundError:
        return ""


def a_json(pieza, destinos):
    if pieza.apunta is not None:
        if pieza.apunta == 0:
            valor = "NULL"
        elif pieza.funcion is not None:
            valor = pieza.funcion
        else:
            valor = letra(pieza.apunta)
    else:
        valor = pieza.valor
    return {
        "id": pieza.id,
        "nombre": pieza.nombre,
        "tipo": pieza.tipo,
        "desplazamiento": pieza.desplazamiento,
        "bytes": pieza.bytes,
        "valor": valor,
        "representacion": pieza.representacion,
        "partes": [a_json(parte, destinos) for parte in pieza.partes],
        "apuntaA": destinos(pieza.apunta) if pieza.apunta else None,
        "estado": pieza.estado,
    }


def grabar_instante(rangos, globales):
    leer_registro()
    hilo = gdb.selected_thread()
    pila = []
    todas = []
    for marco, ident, vistos in seguir_marcos():
        datos = datos_del_marco(marco, ident, vistos)
        pila.append((ident, marco.name(), marco.find_sal().line, datos))
        todas.extend(datos)
    por_seccion = regiones(globales, rangos)
    for datos in por_seccion.values():
        todas.extend(datos)
    for bloque in BLOQUES:
        bloque.tipo, bloque.contenido = None, []
    dar_tipo(todas)
    constantes = cadenas(todas + [dato for bloque in BLOQUES for dato in bloque.contenido], rangos)
    if constantes:
        por_seccion.setdefault(".rodata", []).extend(constantes)

    # Cada puntero, a la pieza más grande que empieza donde apunta o, si no, a la más pequeña que lo contiene.
    intervalos = []
    for dato in todas + constantes:
        for parte, profundidad in dato.todas():
            if parte.direccion is not None:
                intervalos.append((parte.direccion, parte.direccion + parte.bytes, parte.id, profundidad, 1))
    for bloque in BLOQUES:
        vivo_ = 1 if bloque.estado == "reservado" else 0
        intervalos.append((bloque.direccion, bloque.direccion + bloque.bytes, bloque.id, -1, vivo_))
        for dato in bloque.contenido:
            for parte, profundidad in dato.todas():
                if parte.direccion is not None:
                    intervalos.append((parte.direccion, parte.direccion + parte.bytes, parte.id, profundidad, vivo_))

    def destinos(direccion):
        exactos = [i for i in intervalos if i[0] == direccion]
        if exactos:
            return max(exactos, key=lambda i: (i[4], i[1] - i[0], -i[3]))[2]
        dentro = [i for i in intervalos if i[0] < direccion < i[1]]
        if dentro:
            return min(dentro, key=lambda i: (-i[4], i[1] - i[0]))[2]
        return None

    marco_actual = gdb.selected_frame()
    archivo = archivo_de(marco_actual)
    linea_actual = marco_actual.find_sal().line
    return {
        "hilos": [
            {
                "id": f"hilo-{hilo.num}",
                "nombre": "principal" if hilo.num == 1 else (hilo.name or f"hilo {hilo.num}"),
                "archivo": archivo,
                "linea": linea_actual,
                "pila": [
                    {"id": ident, "funcion": funcion, "linea": linea, "datos": [a_json(dato, destinos) for dato in datos]}
                    for ident, funcion, linea, datos in pila
                ],
            }
        ],
        "regiones": [
            {
                "id": f"region-{seccion[1:]}",
                "nombre": seccion,
                "queGuarda": QUE_GUARDA[seccion],
                "datos": [a_json(dato, destinos) for dato in datos],
            }
            for seccion, datos in sorted(por_seccion.items(), key=lambda par: list(QUE_GUARDA).index(par[0]))
        ],
        "dinamica": [
            {
                "id": bloque.id,
                "bytes": bloque.bytes,
                "estado": bloque.estado,
                "contenido": [a_json(dato, destinos) for dato in bloque.contenido] if bloque.estado == "reservado" else [],
            }
            for bloque in BLOQUES
        ],
        "salida": salida(),
        "comentario": comentario_de(archivo, linea_actual),
    }


def se_graba(marco):
    sal = marco.find_sal()
    archivo = os.path.basename(sal.symtab.filename)
    if FUNCIONES and marco.name() not in FUNCIONES:
        return False
    return archivo not in LINEAS or sal.line in LINEAS[archivo]


def grabar():
    gdb.execute("break main", to_string=True)
    gdb.execute(f"run > {CONFIGURACION['salida']} 2>&1", to_string=True)
    rangos = secciones()
    globales = simbolos_globales()
    instantes = []
    while vivo() and len(instantes) < LIMITE:
        marco = gdb.selected_frame()
        if es_nuestro(marco):
            if se_graba(marco):
                instantes.append(grabar_instante(rangos, globales))
            else:
                seguir_marcos()
        try:
            gdb.execute("step", to_string=True)
        except gdb.error:
            break
        while vivo() and not es_nuestro(gdb.selected_frame()):
            try:
                gdb.execute("finish", to_string=True)
            except gdb.error:
                break
    if vivo():
        gdb.execute("kill", to_string=True)
    with open(CONFIGURACION["resultado"], "w", encoding="utf-8") as resultado:
        json.dump({"instantes": instantes}, resultado, ensure_ascii=False)


grabar()
