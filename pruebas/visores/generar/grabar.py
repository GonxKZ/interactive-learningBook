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

- La pila de cada hilo va de la función más antigua (main) a la que se está ejecutando, y todo lo que hay en
  ella se cuenta desde el byte que sigue al marco más antiguo: los desplazamientos son negativos.
- Una variable está «sin-inicializar» mientras el programa no ha pasado de la línea que la declara. Después,
  y en un bloque de malloc, lo está cada dato en el que nadie ha escrito: al nacer se rellena con una marca
  (0xa5) y sigue sin valor mientras la conserve.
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
# Lo que registro.so escribe en la memoria que da malloc, y este guion en las variables al nacer.
MARCA = 0xA5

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
        self.tipo_real = desnudo
        self.direccion = int(valor.address) if valor.address is not None else None
        self.bytes = desnudo.sizeof
        self.desplazamiento = (self.direccion - base) if self.direccion is not None else 0
        self.estado = estado
        self.partes = []
        self.apunta = None
        self.apuntado = None
        self.funcion = None
        self.valor = ""
        self.representacion = None
        if desnudo.code in (gdb.TYPE_CODE_STRUCT, gdb.TYPE_CODE_UNION):
            for campo in desnudo.fields():
                if campo.name is None or campo.artificial:
                    continue
                self.partes.append(Pieza(f"{ident}.{campo.name}", campo.name, valor[campo], base, estado))
            self.heredar_estado()
            return
        if desnudo.code == gdb.TYPE_CODE_ARRAY and not es_texto(desnudo):
            inferior, superior = desnudo.range()
            for indice in range(inferior, min(superior, inferior + ELEMENTOS_COMO_MUCHO - 1) + 1):
                self.partes.append(Pieza(f"{ident}[{indice}]", f"[{indice}]", valor[indice], base, estado))
            self.heredar_estado()
            return
        contenido = self.leer()
        if estado == "sin-inicializar" or (contenido is not None and contenido == bytes([MARCA]) * self.bytes):
            self.estado = "sin-inicializar"
            return
        if desnudo.code == gdb.TYPE_CODE_PTR:
            self.apunta = int(valor)
            self.apuntado = desnudo.target()
            destino = self.apuntado.strip_typedefs()
            if self.apunta != 0 and destino.code == gdb.TYPE_CODE_FUNC:
                simbolo = gdb.block_for_pc(self.apunta)
                self.funcion = simbolo.function.name if simbolo is not None and simbolo.function is not None else None
            return
        self.representacion = contenido.hex() if contenido is not None else None
        if es_texto(desnudo) and contenido is not None:
            # Los bytes en los que no ha escrito nadie se guardan como «__».
            self.representacion = "".join("__" if uno == MARCA else f"{uno:02x}" for uno in contenido)
            texto = contenido.split(b"\0")[0].split(bytes([MARCA]))[0]
            self.valor = json.dumps(texto.decode("utf-8", errors="replace"), ensure_ascii=False)
        else:
            self.valor = str(valor)

    def leer(self):
        if self.direccion is None or self.bytes == 0:
            return None
        try:
            return bytes(gdb.selected_inferior().read_memory(self.direccion, self.bytes))
        except gdb.MemoryError:
            return None

    def heredar_estado(self):
        """Un compuesto está sin valor mientras lo estén todas sus partes."""
        if self.partes and all(parte.estado == "sin-inicializar" for parte in self.partes):
            self.estado = "sin-inicializar"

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


MARCADAS = set()


def marcar_nuevas(marco, vistos):
    """Escribe la marca en cada variable recién nacida: lo que hubiera ahí es basura que cambia cada vez."""
    for ident, (simbolo, estado) in vistos:
        if estado != "sin-inicializar":
            MARCADAS.discard(ident)
        elif ident not in MARCADAS:
            MARCADAS.add(ident)
            valor = simbolo.value(marco)
            if valor.address is not None:
                gdb.selected_inferior().write_memory(int(valor.address), bytes([MARCA]) * valor.type.sizeof)


def datos_del_marco(marco, vistos, origen):
    return [Pieza(ident, simbolo.name, simbolo.value(marco), origen, estado) for ident, (simbolo, estado) in vistos]


def sitio_del_marco(marco):
    """El CFA del marco y dónde guarda los registros que repone al volver."""
    marco.select()
    texto = gdb.execute("info frame", to_string=True)
    cfa = int(re.search(r"frame at (0x[0-9a-f]+)", texto).group(1), 16)
    return cfa, [(nombre, int(direccion, 16)) for nombre, direccion in re.findall(r"(\w+) at (0x[0-9a-f]+)", texto.split("Saved registers:")[1])]


def tramos_y_guardados(marcos, piezas_por_marco):
    """Lo que ocupa cada marco, desde el CFA del siguiente (o su puntero de pila) hasta el suyo."""
    sitios = [sitio_del_marco(marco) for marco in marcos]
    origen = sitios[0][0]
    resultado = []
    for indice, (cfa, registros) in enumerate(sitios):
        if indice + 1 < len(marcos):
            desde = sitios[indice + 1][0]
        else:
            # Una función hoja puede usar los 128 bytes por debajo de rsp sin moverlo (la zona roja).
            desde = min([int(marcos[indice].read_register("rsp"))] + [p.direccion for p in piezas_por_marco[indice] if p.direccion is not None])
        guardados = [
            {"registro": nombre, "desplazamiento": direccion - origen, "bytes": 8}
            for nombre, direccion in sorted(registros, key=lambda par: par[1])
        ]
        resultado.append(({"desde": desde - origen, "hasta": cfa - origen}, guardados))
    marcos[-1].select()
    return resultado


# — Memoria dinámica ———————————————————————————————————————————————————————————————————————————


class Bloque:
    def __init__(self, numero, direccion, bytes_):
        self.id = f"bloque-{numero}"
        self.direccion = direccion
        self.bytes = bytes_
        self.estado = "reservado"
        self.tipo = None
        self.contenido = []

    def rellenar(self):
        cuantos = self.bytes // self.tipo.sizeof
        if cuantos == 0:
            return
        tipo = self.tipo if cuantos == 1 else self.tipo.array(cuantos - 1)
        valor = gdb.Value(self.direccion).cast(tipo.pointer()).dereference()
        self.contenido = [Pieza(f"{self.id}/0", self.id.replace("-", " "), valor, self.direccion, "vivo")]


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
    """
    El contenido de cada bloque, con el tipo del primer puntero que apuntó a su principio. El tipo se
    recuerda: un bloque al que no apunta nadie sigue guardando lo mismo.
    """
    pendientes = list(piezas)
    for bloque in VIVOS.values():
        if bloque.tipo is not None:
            bloque.rellenar()
            pendientes.extend(bloque.contenido)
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
                bloque.rellenar()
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
    seguidos = [(marco, ident, estados(marco, ident)) for marco, (_, ident) in zip(marcos, actuales)]
    for marco, _, vistos in seguidos:
        marcar_nuevas(marco, vistos)
    return seguidos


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


def texto_de_puntero(pieza):
    if pieza.apunta == 0:
        return "NULL"
    return pieza.funcion if pieza.funcion is not None else letra(pieza.apunta)


def a_json(pieza, destinos):
    valor = texto_de_puntero(pieza) if pieza.apunta is not None else pieza.valor
    return {
        "id": pieza.id,
        "nombre": pieza.nombre,
        "tipo": pieza.tipo,
        "desplazamiento": pieza.desplazamiento,
        "bytes": pieza.bytes,
        "valor": valor,
        "representacion": pieza.representacion,
        "partes": [a_json(parte, destinos) for parte in pieza.partes],
        "apuntaA": destinos(pieza.apunta, pieza.apuntado.sizeof) if pieza.apunta else None,
        "estado": pieza.estado,
    }


def principio_del_monton():
    with open(f"/proc/{gdb.selected_inferior().pid}/maps", encoding="ascii") as mapas:
        for linea in mapas:
            if linea.rstrip().endswith("[heap]"):
                inicio, fin = linea.split(" ")[0].split("-")
                return int(inicio, 16), int(fin, 16)
    return 0, 0


def grabar_instante(rangos, globales, devuelto):
    leer_registro()
    monton = principio_del_monton()
    hilo = gdb.selected_thread()
    seguidos = seguir_marcos()
    origen = sitio_del_marco(seguidos[0][0])[0]
    por_marco = [datos_del_marco(marco, vistos, origen) for marco, _, vistos in seguidos]
    sitios = tramos_y_guardados([marco for marco, _, _ in seguidos], por_marco)
    pila = [
        (ident, marco.name(), marco.find_sal().line, datos, tramo, guardados)
        for (marco, ident, _), datos, (tramo, guardados) in zip(seguidos, por_marco, sitios)
    ]
    todas = [dato for datos in por_marco for dato in datos]
    por_seccion = regiones(globales, rangos)
    for datos in por_seccion.values():
        todas.extend(datos)
    for bloque in BLOQUES:
        bloque.contenido = []
    dar_tipo(todas)
    constantes = cadenas(todas + [dato for bloque in BLOQUES for dato in bloque.contenido], rangos)
    if constantes:
        por_seccion.setdefault(".rodata", []).extend(constantes)

    # Cada puntero, a la pieza de su tipo que empieza donde apunta (si no la hay, a la más grande) o, si no
    # empieza ninguna, a la más pequeña que lo contiene.
    intervalos = []
    textos = {}
    for dato in todas + constantes:
        for parte, profundidad in dato.todas():
            if parte.direccion is not None:
                intervalos.append((parte.direccion, parte.direccion + parte.bytes, parte.id, profundidad, 1))
                textos.update({parte.id: parte.direccion} if es_texto(parte.tipo_real) else {})
    for bloque in BLOQUES:
        vivo_ = 1 if bloque.estado == "reservado" else 0
        intervalos.append((bloque.direccion, bloque.direccion + bloque.bytes, bloque.id, -1, vivo_))
        for dato in bloque.contenido:
            for parte, profundidad in dato.todas():
                if parte.direccion is not None:
                    intervalos.append((parte.direccion, parte.direccion + parte.bytes, parte.id, profundidad, vivo_))
                    textos.update({parte.id: parte.direccion} if es_texto(parte.tipo_real) else {})

    def destinos(direccion, tamano=None):
        exactos = [i for i in intervalos if i[0] == direccion]
        if exactos:
            de_su_tipo = [i for i in exactos if i[4] == 1 and i[1] - i[0] == tamano and i[3] >= 0]
            if de_su_tipo:
                return min(de_su_tipo, key=lambda i: i[3])[2]
            return max(exactos, key=lambda i: (i[4], i[1] - i[0], -i[3]))[2]
        dentro = [i for i in intervalos if i[0] < direccion < i[1]]
        if dentro:
            ident = min(dentro, key=lambda i: (-i[4], i[1] - i[0]))[2]
            # Un array de char no lleva partes: se dice a qué carácter apunta.
            return f"{ident}[{direccion - textos[ident]}]" if ident in textos else ident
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
                    {
                        "id": ident,
                        "funcion": funcion,
                        "linea": linea,
                        "tramo": tramo,
                        "guardados": guardados,
                        "datos": [a_json(dato, destinos) for dato in datos],
                    }
                    for ident, funcion, linea, datos, tramo, guardados in pila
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
                **({"desplazamiento": bloque.direccion - monton[0]} if monton[0] <= bloque.direccion < monton[1] else {}),
                "bytes": bloque.bytes,
                "estado": bloque.estado,
                "contenido": [a_json(dato, destinos) for dato in bloque.contenido] if bloque.estado == "reservado" else [],
            }
            for bloque in BLOQUES
        ],
        **({"devuelto": {"marco": devuelto.marco, "valor": texto_de_puntero(devuelto) if devuelto.apunta is not None else devuelto.valor, "apuntaA": destinos(devuelto.apunta) if devuelto.apunta else None}} if devuelto is not None else {}),
        "salida": salida(),
        "comentario": comentario_de(archivo, linea_actual),
    }


def se_graba(marco):
    sal = marco.find_sal()
    archivo = os.path.basename(sal.symtab.filename)
    if FUNCIONES and marco.name() not in FUNCIONES:
        return False
    return archivo not in LINEAS or sal.line in LINEAS[archivo]


DEVOLVIBLES = (gdb.TYPE_CODE_INT, gdb.TYPE_CODE_CHAR, gdb.TYPE_CODE_BOOL, gdb.TYPE_CODE_ENUM, gdb.TYPE_CODE_PTR, gdb.TYPE_CODE_FLT)


class AlVolver(gdb.FinishBreakpoint):
    """
    Para el programa nada más volver una función, a mitad de la línea que la llamó. `step` no lo hace: sigue
    hasta la línea siguiente, y entonces ya no se sabe qué devolvió ni que hubo un momento sin ese marco.
    """

    ultimo = None

    def __init__(self, marco, ident):
        super().__init__(marco, internal=True)
        self.ident = ident

    def stop(self):
        valor = self.return_value
        AlVolver.ultimo = None
        if valor is not None and valor.type.strip_typedefs().code in DEVOLVIBLES:
            AlVolver.ultimo = Pieza("", "", valor, 0, "vivo")
            AlVolver.ultimo.marco = self.ident
        return True

    def out_of_scope(self):
        pass


VIGILADOS = set()


def vigilar_vueltas():
    """Pone la parada de la vuelta a los marcos que acaban de nacer."""
    for marco, (_, ident) in zip(reversed(list(nuestros())), MARCOS_ANTERIORES):
        if ident not in VIGILADOS:
            VIGILADOS.add(ident)
            if marco.older() is not None and es_nuestro(marco.older()):
                AlVolver(marco, ident)


FINAL = {}


def al_salir(suceso):
    FINAL["codigo"] = getattr(suceso, "exit_code", None)


def al_parar(suceso):
    if isinstance(suceso, gdb.SignalEvent) and suceso.stop_signal != "SIGTRAP":
        FINAL["senal"] = suceso.stop_signal


def desenlace():
    if "senal" in FINAL:
        return {"clase": "muere-por", "senal": FINAL["senal"]}
    if FINAL.get("codigo") is not None:
        return {"clase": "termina", "codigo": FINAL["codigo"]}
    return {"clase": "se-corta"}


def grabar():
    gdb.events.exited.connect(al_salir)
    gdb.events.stop.connect(al_parar)
    gdb.execute("break main", to_string=True)
    gdb.execute(f"run > {CONFIGURACION['salida']} 2>&1", to_string=True)
    rangos = secciones()
    globales = simbolos_globales()
    instantes = []
    devuelto = None
    while vivo() and len(instantes) < LIMITE and "senal" not in FINAL:
        marco = gdb.selected_frame()
        if es_nuestro(marco):
            if se_graba(marco):
                instantes.append(grabar_instante(rangos, globales, devuelto))
            else:
                seguir_marcos()
            vigilar_vueltas()
        gdb.newest_frame().select()
        AlVolver.ultimo = None
        try:
            gdb.execute("step", to_string=True)
        except gdb.error:
            break
        while vivo() and not es_nuestro(gdb.selected_frame()) and "senal" not in FINAL:
            try:
                gdb.execute("finish", to_string=True)
            except gdb.error:
                break
        devuelto = AlVolver.ultimo
    if vivo():
        gdb.execute("kill", to_string=True)
    with open(CONFIGURACION["resultado"], "w", encoding="utf-8") as resultado:
        json.dump({"instantes": instantes, "desenlace": desenlace()}, resultado, ensure_ascii=False)


def nuestros():
    marco = gdb.newest_frame()
    while marco is not None:
        if es_nuestro(marco):
            yield marco
        marco = marco.older()


grabar()
