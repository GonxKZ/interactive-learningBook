"""
Sigue un programa de Python desde dentro, línea a línea, y anota en cada una qué lleva a qué.

El intérprete lo carga solo, antes que el programa: en el taller se llama «sitecustomize.py», y esa carpeta va la
primera en PYTHONPATH. Lee la configuración que le ha dejado observar_python.py y escribe una línea de JSON por
instante.

No llama a ningún método del programa: ni «__repr__», ni «__eq__», ni propiedades. Lee los diccionarios de los
objetos y usa los métodos de los tipos del propio lenguaje, para que mirar no cambie nada. Tampoco guarda ninguna
referencia, porque alargaría la vida de lo que mira: cuándo muere cada objeto lo dice vidas.so.
"""

import json
import os
import sys


def seguir(configuracion):
    import _collections
    import ast
    import ctypes
    import dis
    import enum
    import functools
    import inspect
    import signal
    import threading
    import types

    carpeta = os.getcwd()
    archivos = {os.path.normpath(os.path.join(carpeta, uno)): uno for uno in configuracion['archivos']}
    funciones = set(configuracion['funciones'])
    lineas = configuracion['lineas']
    apuntes = os.open(configuracion['apuntes'], os.O_WRONLY | os.O_CREAT | os.O_APPEND, 0o600)
    escrito = os.open(configuracion['salida'], os.O_RDONLY)

    vidas = ctypes.PyDLL(configuracion['vidas'])
    vidas.numero_de.argtypes = [ctypes.c_void_p]
    vidas.direccion_de.restype = ctypes.c_void_p
    if vidas.empezar() != 0:
        raise RuntimeError('este Python no deja saber cuándo muere un objeto')

    def apuntar(dato):
        os.write(apuntes, json.dumps(dato, ensure_ascii=False).encode('utf-8', 'surrogatepass') + b'\n')

    def acabar(por_que):
        apuntar(por_que)
        os.kill(os.getpid(), signal.SIGKILL)

    # — De quién es cada cosa ———————————————————————————————————————————————————————————

    suyos = {}

    def archivo_de(codigo):
        """El archivo del ejemplo en el que está una función, o None si es de la biblioteca."""
        nombre = codigo.co_filename
        if nombre not in suyos:
            suyos[nombre] = archivos.get(os.path.normpath(os.path.join(carpeta, nombre)))
        return suyos[nombre]

    modulos_del_ejemplo = {'__main__'} | {
        os.path.splitext(uno)[0].replace('/', '.').removesuffix('.__init__') for uno in archivos.values()
    }

    def es_clase_del_ejemplo(clase):
        return type.__getattribute__(clase, '__module__') in modulos_del_ejemplo

    def nombre_de_clase(clase):
        return type.__dict__['__qualname__'].__get__(clase).rpartition('<locals>.')[2]

    # — Los objetos ————————————————————————————————————————————————————————————————————

    pendientes = []  # los que faltan por describir en este instante

    ESCALARES = (int, float, complex, bool, type(None), str, bytes, type(...), type(NotImplemented), range, slice)
    # Tipos de la biblioteca que no cambian y que se escriben a sí mismos sin llamar al programa.
    CON_TEXTO = {
        'datetime': ('date', 'time', 'datetime', 'timedelta', 'timezone'),
        'decimal': ('Decimal',),
        'fractions': ('Fraction',),
        'pathlib': ('Path', 'PosixPath', 'PurePosixPath'),
        'pathlib._local': ('PosixPath',),
        'uuid': ('UUID',),
    }

    def numero_de(objeto):
        numero = vidas.numero_de(id(objeto))
        if numero == 0:
            acabar({'problema': 'el programa enseña demasiados objetos: mira solo una parte con «funciones» o «region»'})
        return numero

    def texto_de_escalar(objeto):
        try:
            return repr(objeto)
        except ValueError:  # Python no escribe enteros de miles de cifras
            return f'entero de {objeto.bit_length()} bits'

    def valor(tipo, texto, a=None):
        return {'tipo': tipo, 'texto': texto, 'a': a}

    def nombre_de_funcion(funcion):
        return funcion.__qualname__.rpartition('<locals>.')[2]

    def campos_de_funcion(funcion):
        """Lo que una función guarda: los valores por omisión, que se crean una vez, y lo que recuerda de fuera."""
        codigo = funcion.__code__
        parametros = codigo.co_varnames[: codigo.co_argcount]
        omision = funcion.__defaults__ or ()
        campos = list(zip(parametros[len(parametros) - len(omision) :], omision))
        campos += (funcion.__kwdefaults__ or {}).items()
        for nombre, celda in zip(codigo.co_freevars, funcion.__closure__ or ()):
            try:
                campos.append((nombre, celda.cell_contents))
            except ValueError:
                pass  # todavía no tiene valor
        return campos

    def campos_de_clase(clase):
        """Los datos que comparten todos los objetos de una clase. Los métodos y lo que pone Python no cuentan."""
        ajenos = (types.FunctionType, classmethod, staticmethod, property, types.MemberDescriptorType,
                  types.GetSetDescriptorType, types.BuiltinFunctionType)
        return [
            (nombre, dato)
            for nombre, dato in type.__dict__['__dict__'].__get__(clase).items()
            if not (nombre.startswith('__') and nombre.endswith('__')) and not isinstance(dato, ajenos)
            and not nombre.startswith('_abc_')
        ]

    def es_mutable_o_del_ejemplo(dato):
        return type(dato) not in ESCALARES

    def valor_de(objeto):
        """Lo que se lee detrás de un nombre: un valor entero o el número del objeto al que lleva."""
        tipo = type(objeto)
        if tipo in ESCALARES:
            return valor('None' if objeto is None else tipo.__name__, texto_de_escalar(objeto))
        if isinstance(objeto, enum.Enum):
            return valor(nombre_de_clase(tipo), f'{nombre_de_clase(tipo)}.{object.__getattribute__(objeto, "_name_")}')
        if tipo.__name__ in CON_TEXTO.get(tipo.__module__, ()):
            return valor(tipo.__name__, repr(objeto))
        if tipo is types.FunctionType:
            if archivo_de(objeto.__code__) is None:
                return valor('function', nombre_de_funcion(objeto))
            if not any(es_mutable_o_del_ejemplo(dato) for _, dato in campos_de_funcion(objeto)) and not objeto.__closure__:
                return valor('function', nombre_de_funcion(objeto))
        elif tipo is types.MethodType:
            return valor('method', nombre_de_funcion(objeto.__func__))
        elif tipo in (types.BuiltinFunctionType, types.MethodDescriptorType, types.WrapperDescriptorType):
            return valor('function', objeto.__name__)
        elif isinstance(objeto, type):
            if not es_clase_del_ejemplo(objeto) or issubclass(objeto, enum.Enum) or not campos_de_clase(objeto):
                return valor('type', nombre_de_clase(objeto))
        elif tipo in (types.GeneratorType, types.CoroutineType, types.AsyncGeneratorType):
            return valor(tipo.__name__, objeto.__qualname__.rpartition('<locals>.')[2])
        elif tipo is functools._lru_cache_wrapper:
            return valor('function', nombre_de_funcion(objeto.__wrapped__))
        elif tipo is types.ModuleType:
            return valor('module', objeto.__name__)
        numero = numero_de(objeto)
        pendientes.append(objeto)
        return valor(nombre_de_clase(tipo), '', numero)

    def ordenados(conjunto):
        """El orden de un conjunto cambia en cada ejecución: se enseña por valor."""
        elementos = [valor_de(uno) for uno in type(conjunto).__mro__[-2].__iter__(conjunto)]
        return sorted(elementos, key=lambda uno: (uno['a'] or 0, uno['tipo'], len(uno['texto']), uno['texto']))

    def clave_de(clave):
        """Cómo se escribe entre corchetes la clave de un diccionario."""
        if type(clave) is tuple:
            coma = ',' if len(clave) == 1 else ''
            return f'({", ".join(clave_de(una) for una in tuple.__iter__(clave))}{coma})'
        escrita = valor_de(clave)
        return escrita['texto'] or f'{escrita["tipo"]} {escrita["a"]}'

    def ranuras(objeto):
        """Los atributos de una clase con «__slots__», que no están en ningún diccionario, en el orden en que se declaran."""
        for clase in reversed(type(objeto).__mro__):
            suyo = type.__dict__['__dict__'].__get__(clase)
            declaradas = suyo.get('__slots__', ())
            for nombre in (declaradas,) if type(declaradas) is str else tuple(declaradas):
                privada = nombre.startswith('__') and not nombre.endswith('__')
                dato = suyo.get(f'_{clase.__name__.lstrip("_")}{nombre}' if privada else nombre)
                if isinstance(dato, types.MemberDescriptorType):
                    try:
                        yield nombre, dato.__get__(objeto)
                    except AttributeError:
                        pass  # todavía no tiene valor

    def describir(objeto):
        """Lo que hay dentro de un objeto: su texto y sus partes, cada una con su nombre."""
        tipo = type(objeto)
        texto, campos = '', []
        if tipo is types.FunctionType:
            return nombre_de_funcion(objeto), [(nombre, valor_de(dato)) for nombre, dato in campos_de_funcion(objeto)]
        if isinstance(objeto, type):
            return nombre_de_clase(objeto), [(nombre, valor_de(dato)) for nombre, dato in campos_de_clase(objeto)]
        if isinstance(objeto, tuple):
            nombres = [f'[{cual}]' for cual in range(tuple.__len__(objeto))]
            if isinstance(tipo.__dict__.get('_fields'), tuple):
                nombres = tipo.__dict__['_fields']
            campos = [(nombre, valor_de(dato)) for nombre, dato in zip(nombres, tuple.__iter__(objeto))]
        elif isinstance(objeto, list):
            campos = [(f'[{cual}]', valor_de(dato)) for cual, dato in enumerate(list.__iter__(objeto))]
        elif isinstance(objeto, _collections.deque):
            campos = [(f'[{cual}]', valor_de(dato)) for cual, dato in enumerate(_collections.deque.__iter__(objeto))]
        elif isinstance(objeto, dict):
            campos = [(f'[{clave_de(clave)}]', valor_de(dato)) for clave, dato in dict.items(objeto)]
        elif isinstance(objeto, (set, frozenset)):
            campos = [(f'elemento {cual + 1}', dato) for cual, dato in enumerate(ordenados(objeto))]
        elif tipo is bytearray:
            texto = repr(objeto)
        elif isinstance(objeto, BaseException):
            campos = [('args', valor_de(BaseException.args.__get__(objeto)))]
        if es_clase_del_ejemplo(tipo) or tipo is types.SimpleNamespace:
            campos += [(nombre, valor_de(dato)) for nombre, dato in ranuras(objeto)]
            try:
                propios = object.__getattribute__(objeto, '__dict__')
            except AttributeError:
                propios = {}
            if type(propios) is dict:
                campos += [(nombre, valor_de(dato)) for nombre, dato in propios.items() if type(nombre) is str]
        return texto, campos

    # — Las variables ———————————————————————————————————————————————————————————————————

    ANOTACIONES = '__annotate__'  # la función en la que Python guarda las anotaciones de tipo
    DEFINE = (ast.FunctionDef, ast.AsyncFunctionDef, ast.ClassDef)
    leidos = {}

    def principio_de(nodo):
        decoradores = getattr(nodo, 'decorator_list', [])
        return decoradores[0].lineno if decoradores else nodo.lineno

    def leer_archivo(nombre):
        """
        Lo que el código compilado no dice: el nodo de cada función, por su línea y su nombre, y en qué línea empieza
        la sentencia de cada línea. De un «for» o de un «def» solo cuenta la cabecera.
        """
        if nombre not in leidos:
            with open(nombre, encoding='utf-8') as fuente:
                arbol = ast.parse(fuente.read())
            definiciones, sentencias = {}, {}
            for nodo in ast.walk(arbol):  # primero las de fuera: las de dentro las corrigen
                if isinstance(nodo, DEFINE):
                    definiciones[principio_de(nodo), nodo.name] = nodo
                if isinstance(nodo, (ast.stmt, ast.ExceptHandler)):
                    cuerpo = getattr(nodo, 'body', None)
                    final = max(nodo.lineno, principio_de(cuerpo[0]) - 1) if cuerpo else nodo.end_lineno
                    for linea in range(principio_de(nodo), final + 1):
                        sentencias[linea] = principio_de(nodo)
            leidos[nombre] = definiciones, sentencias
        return leidos[nombre]

    def sin_interes(marco):
        """En el cuerpo de una clase solo cuentan los datos: definir un método no lleva a ningún sitio."""
        codigo = marco.f_code
        if codigo.co_name == ANOTACIONES:
            return True
        clase = leer_archivo(codigo.co_filename)[0].get((codigo.co_firstlineno, codigo.co_name))
        if not isinstance(clase, ast.ClassDef):
            return False
        return not any(
            principio_de(uno) == marco.f_lineno
            and not isinstance(uno, (*DEFINE, ast.Pass))
            and not (isinstance(uno, ast.Expr) and isinstance(uno.value, ast.Constant))
            and not (isinstance(uno, ast.AnnAssign) and uno.value is None)
            for uno in clase.body
        )

    declaradas = {}

    def lineas_de_las_variables(codigo):
        """
        La línea y la columna en las que cada variable recibe su primer valor, según el texto y no según por dónde pase
        el programa. Las de una comprensión escrita en un módulo o en una clase van aparte: pueden llamarse como otra.
        """
        if codigo not in declaradas:
            lineas = {}
            enteras = codigo.co_flags & inspect.CO_OPTIMIZED
            funcion = leer_archivo(codigo.co_filename)[0].get((codigo.co_firstlineno, codigo.co_name))
            if funcion is not None and not isinstance(funcion, ast.ClassDef):
                todos = funcion.args
                for uno in [*todos.posonlyargs, *todos.args, *todos.kwonlyargs, todos.vararg, todos.kwarg]:
                    if uno is not None:
                        lineas[uno.arg, False] = (uno.lineno, uno.col_offset)
            for instruccion in dis.get_instructions(codigo):
                guarda = instruccion.opname.startswith('STORE_') and isinstance(instruccion.argval, (str, tuple))
                if not guarda or instruccion.opname == 'STORE_ATTR' or instruccion.positions.lineno is None:
                    continue
                nombres = instruccion.argval if isinstance(instruccion.argval, tuple) else (instruccion.argval,)
                sitio = (instruccion.positions.lineno, instruccion.positions.col_offset or 0)
                de_comprension = not enteras and instruccion.opname.startswith('STORE_FAST')
                for nombre in nombres:
                    lineas[nombre, de_comprension] = min(lineas.get((nombre, de_comprension), sitio), sitio)
            declaradas[codigo] = lineas
        return declaradas[codigo]

    importados = {}

    def solo_se_importa(codigo, nombre):
        """Si a esa variable solo le da valor un «import»."""
        if codigo not in importados:
            suyos, puestos, anterior = set(), set(), ''
            for instruccion in dis.get_instructions(codigo):
                if instruccion.opname.startswith('STORE_') and isinstance(instruccion.argval, str):
                    (suyos if anterior in ('IMPORT_NAME', 'IMPORT_FROM') else puestos).add(instruccion.argval)
                anterior = instruccion.opname
            importados[codigo] = suyos - puestos
        return nombre in importados[codigo]

    def se_ensena(dato, importado):
        """Lo que ha llegado con un «import» no es una variable del programa."""
        if type(dato) is types.ModuleType:
            return False
        if isinstance(dato, type):
            return es_clase_del_ejemplo(dato)
        if type(dato) is types.FunctionType:
            return archivo_de(dato.__code__) is not None
        return type(dato) is not types.BuiltinFunctionType or not importado

    def es_variable(nombre, dato, importado=True):
        return nombre.isidentifier() and not (nombre.startswith('__') and nombre.endswith('__')) and se_ensena(dato, importado)

    def modulos_importados(marco):
        """Los archivos del ejemplo que ya se han importado enteros. El que se ha lanzado está en la pila."""
        en_marcha = {id(suyo.f_globals) for suyo, _ in pila_de(marco) if suyo.f_code.co_name == '<module>'}
        for nombre in sorted(modulos_del_ejemplo - {'__main__'}):
            modulo = sys.modules.get(nombre)
            if type(modulo) is types.ModuleType and id(vars(modulo)) not in en_marcha:
                yield nombre, modulo

    def variables_de(marco):
        codigo = marco.f_code
        lineas_suyas = lineas_de_las_variables(codigo)
        ajenas = set(codigo.co_freevars)  # son de la función de fuera, y se ven en el objeto de esta
        variables = []
        a_la_vista, espacio = marco.f_locals, marco.f_trace.espacio
        # Mientras corre una comprensión escrita en un módulo o en una clase, «f_locals» solo da las variables de ella.
        en_comprension = espacio is not None and type(a_la_vista) is not type(espacio)
        for de_comprension, suyas in ((False, espacio), (True, a_la_vista)) if en_comprension else ((False, a_la_vista),):
            for nombre, dato in suyas.items():
                if nombre not in ajenas and es_variable(nombre, dato, solo_se_importa(codigo, nombre)):
                    donde = lineas_suyas.get((nombre, de_comprension), (codigo.co_firstlineno, 0))
                    variables.append((nombre, donde[0], dato))
        # En una función, Python pone al final las que recuerda una función de dentro.
        if codigo.co_flags & inspect.CO_OPTIMIZED:
            variables.sort(key=lambda una: lineas_suyas.get((una[0], False), (0, 0)))
        return variables

    # — Los instantes ———————————————————————————————————————————————————————————————————

    leido = bytearray()
    devuelto = None
    cuantos = 0
    llamadas = 0
    avisado = False

    class Llamada:
        """Lo que se cuelga de un marco para reconocerlo: dura lo que dura él, aunque un generador lo pare y lo siga."""

        __slots__ = ('numero', 'ultima', 'espacio')

        def __init__(self, numero, espacio):
            self.numero = numero
            self.ultima = None
            # El diccionario en el que un módulo o el cuerpo de una clase guarda sus variables. Las de una función no
            # están en ninguno.
            self.espacio = espacio

        def empieza_sentencia(self, marco):
            """Python avisa de cada línea de una sentencia que ocupa varias, y vuelve a la primera para acabarla."""
            sentencias = leer_archivo(marco.f_code.co_filename)[1]
            linea, anterior = marco.f_lineno, self.ultima
            self.ultima = linea
            if sentencias.get(linea) != linea:
                return False
            return anterior is None or anterior == linea or sentencias.get(anterior) != linea

        def __call__(self, marco, suceso, dato):
            nonlocal devuelto
            if suceso == 'line':
                if self.empieza_sentencia(marco) and not sin_interes(marco):
                    if interesa(marco):
                        anotar(marco, marco.f_lineno)
                    devuelto = None  # solo se cuenta en el instante que sigue a la vuelta
            elif suceso == 'return':
                # Lo que devuelve el cuerpo de una clase es cosa de Python, y no del programa.
                if marco.f_code.co_flags & inspect.CO_OPTIMIZED and marco.f_code.co_name != ANOTACIONES:
                    devuelto = None if dato is None else {'marco': self.numero, 'valor': valor_de(dato)}
                    pendientes.clear()
                if es_el_programa(marco) and not funciones and lineas is None:
                    anotar(marco, None)
            return self

    def es_el_programa(marco):
        """El módulo que se ha lanzado, que es el último en volver."""
        return marco.f_code.co_name == '<module>' and marco.f_globals.get('__name__') == '__main__'

    def interesa(marco):
        codigo = marco.f_code
        if funciones and not ({codigo.co_name, nombre_visible(codigo)} & funciones):
            return False
        if lineas is None:
            return True
        primera, ultima = lineas.get(archivo_de(codigo), (1, 0))
        return primera <= marco.f_lineno <= ultima

    def nombre_visible(codigo):
        return {'<lambda>': 'lambda', '<genexpr>': 'expresión generadora'}.get(
            codigo.co_name, codigo.co_qualname.rpartition('<locals>.')[2]
        )

    def pila_de(marco):
        pila = []
        while marco is not None:
            archivo = archivo_de(marco.f_code)
            if archivo is not None and isinstance(marco.f_trace, Llamada):
                pila.append((marco, archivo))
            marco = marco.f_back
        return pila[::-1]

    def anotar(marco, linea):
        nonlocal cuantos
        if avisado or threading.active_count() > 1:
            acabar({'problema': 'el programa usa varios hilos, y en Python solo se sabe seguir uno'})
        if cuantos == configuracion['instantes']:
            acabar({'fin': 'instantes'})
        cuantos += 1
        for flujo in (sys.stdout, sys.stderr):
            if type(flujo).__module__ == '_io' and not flujo.closed:
                flujo.flush()
        while trozo := os.read(escrito, 1 << 16):
            leido.extend(trozo)
        pila = [
            {
                'numero': suyo.f_trace.numero,
                'funcion': nombre_visible(suyo.f_code),
                'archivo': archivo,
                'linea': suyo.f_lineno,
                'datos': [
                    {'nombre': nombre, 'linea': donde, 'valor': valor_de(dato)}
                    for nombre, donde, dato in variables_de(suyo)
                ],
            }
            for suyo, archivo in pila_de(marco)
        ]
        estaticas = [
            {'de': 'modulo', 'nombre': nombre, 'datos': [
                {'nombre': suyo, 'valor': valor_de(dato)} for suyo, dato in vars(modulo).items() if es_variable(suyo, dato)
            ]}
            for nombre, modulo in modulos_importados(marco)
        ]
        # Lo que no se alcanza desde ninguna variable puede seguir vivo: un ciclo, o algo que guarda la biblioteca.
        for numero in range(1, vidas.cuantos() + 1):
            if not vidas.ha_muerto(numero):
                pendientes.append(ctypes.cast(vidas.direccion_de(numero), ctypes.py_object).value)
        descritos = {}
        while pendientes:
            objeto = pendientes.pop()
            numero = numero_de(objeto)
            if numero not in descritos:
                texto, campos = describir(objeto)
                descritos[numero] = {
                    'tipo': nombre_de_clase(type(objeto)),
                    'texto': texto,
                    'campos': [{'nombre': nombre, 'valor': suyo} for nombre, suyo in campos],
                }
        objeto = None
        muerto = {'tipo': '', 'texto': '', 'campos': []}
        apuntar({
            'archivo': archivo_de(marco.f_code),
            'linea': linea,
            'pila': pila,
            'estaticas': [una for una in estaticas if una['datos']],
            'objetos': [
                {'numero': cual, **descritos.get(cual, muerto), 'vivo': cual in descritos}
                for cual in range(1, vidas.cuantos() + 1)
            ],
            'devuelto': devuelto,
            'salida': leido.decode('utf-8', 'ignore'),
        })

    def al_llamar(marco, suceso, _dato):
        nonlocal llamadas
        if archivo_de(marco.f_code) is None:
            return None
        if isinstance(marco.f_trace, Llamada):
            return marco.f_trace  # un generador que sigue por donde iba
        llamadas += 1
        return Llamada(llamadas, None if marco.f_code.co_flags & inspect.CO_OPTIMIZED else marco.f_locals)

    def en_otro_hilo(marco, _suceso, _dato):
        nonlocal avisado
        avisado = avisado or archivo_de(marco.f_code) is not None

    apuntar({'empieza': True})
    threading.settrace(en_otro_hilo)
    os.register_at_fork(after_in_child=lambda: (sys.settrace(None), threading.settrace(None)))
    sys.settrace(al_llamar)


_ruta = os.environ.pop('ESTRATOS_SEGUIR', None)
if _ruta is not None:
    with open(_ruta, encoding='utf-8') as _archivo:
        seguir(json.load(_archivo))
