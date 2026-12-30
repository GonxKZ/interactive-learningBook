import type { Pieza } from '#dominio/anatomia/anatomia.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import type { Cita } from '#dominio/compartido/identificadores.ts';

const objeto = (lugar: string): Cita => ({ recurso: '09-2026-cpython-include-object', lugar });
const cuentas = (lugar: string): Cita => ({ recurso: '09-2026-cpython-include-refcount', lugar });
const destruye = (lugar: string): Cita => ({ recurso: '09-2026-cpython-objects-object', lugar });
const recolector = (lugar: string): Cita => ({ recurso: '09-2026-cpython-garbage-collector', lugar });
const sitios = (lugar: string): Cita => ({ recurso: 'cpython-2026-object-layout-3-14-4', lugar });
const tipos = (lugar: string): Cita => ({ recurso: 'cpython-2026-typeobject-c-3-14-4', lugar });
const campos = (lugar: string): Cita => ({ recurso: 'cpython-2026-dictobject-c-3-14-4', lugar });
const compila = (lugar: string): Cita => ({ recurso: 'cpython-2026-compile-c-3-14-4', lugar });
const enteros = (lugar: string): Cita => ({ recurso: 'cpython-2026-longintrepr-h-3-14-4', lugar });
const sumas = (lugar: string): Cita => ({ recurso: 'cpython-2026-longobject-c-3-14-4', lugar });

const reserva = 'bytes de la partícula';
const numero = 'bytes del 5';

const laCabecera: readonly Pieza[] = [
  {
    id: 'particula',
    padre: null,
    nombre: 'Una partícula',
    categoria: 'observacion',
    queEs: 'Un objeto con dos campos, `x` a 0.5 y `v` a 3. En CPython 3.14 ocupa 96 bytes.',
    porQue: 'Aquí se ve entero, con los bytes que `id` y `getsizeof` no enseñan.',
    cifras: [
      { nombre: 'Lo que dice `getsizeof`', valor: '48 bytes', categoria: 'observacion' },
      { nombre: 'Lo que ocupa', valor: '96 bytes', categoria: 'observacion', matiz: 'en CPython 3.14.4' },
    ],
  },
  {
    id: 'cabecera',
    padre: 'particula',
    nombre: 'La cabecera',
    ingles: 'PyObject',
    categoria: 'implementacion',
    queEs: 'Los 16 bytes con los que empieza cualquier objeto. `id` da la dirección del primero.',
    porQue: 'Con ellos se puede manejar un objeto sin saber de qué tipo es.',
    sinElla: 'El intérprete tendría que saber al compilar qué hay en cada variable, como un compilador de C.',
    ocupa: { regla: reserva, desde: 32, hasta: 47 },
    cita: objeto('`struct _object`'),
  },
  {
    id: 'contador',
    padre: 'cabecera',
    nombre: 'Contador',
    ingles: 'ob_refcnt',
    categoria: 'implementacion',
    queEs: 'Cuántas referencias hay a este objeto. Aquí, una, la del nombre `p`.',
    porQue: 'Cuando llega a cero, nadie puede volver a usar el objeto y se puede destruir.',
    sinElla: 'Habría que esperar a que un recolector recorriera la memoria para saberlo.',
    ocupa: { regla: reserva, desde: 32, hasta: 35 },
    termino: 'conteo-de-referencias',
    cita: cuentas('`Py_INCREF` y `Py_DECREF`'),
  },
  {
    id: 'desborde',
    padre: 'cabecera',
    nombre: '`ob_overflow`',
    categoria: 'implementacion',
    queEs: 'Dos bytes que en la partícula están a cero.',
    porQue: 'Si alguien suma en el contador más de lo que cabe, lo que sobra cae aquí.',
    ocupa: { regla: reserva, desde: 36, hasta: 37 },
    cita: objeto('`struct _object`'),
  },
  {
    id: 'marcas',
    padre: 'cabecera',
    nombre: 'Marcas',
    ingles: 'ob_flags',
    categoria: 'implementacion',
    queEs: 'Dos bytes para marcas. En la partícula no hay ninguna.',
    porQue: 'El contador solo necesita 32 bits, y quedaba sitio.',
    ocupa: { regla: reserva, desde: 38, hasta: 39 },
    cita: objeto('`struct _object`'),
  },
  {
    id: 'puntero-al-tipo',
    padre: 'cabecera',
    nombre: 'Tipo',
    ingles: 'ob_type',
    categoria: 'implementacion',
    queEs: 'La dirección de la clase, `Particula`.',
    porQue: 'Cada operación empieza aquí, porque la clase es la que sabe sumar, medir o destruir el objeto.',
    sinElla: 'Tener la dirección del objeto no serviría de nada. No se sabría qué son los bytes que siguen.',
    ocupa: { regla: reserva, desde: 40, hasta: 47 },
    cita: objeto('`struct _object`'),
  },
];

const laClase: readonly Pieza[] = [
  {
    id: 'clase',
    padre: null,
    nombre: 'La clase `Particula`',
    ingles: 'PyTypeObject',
    categoria: 'implementacion',
    queEs: 'Otro objeto, con su cabecera y una larga fila de punteros a función.',
    porQue: 'Todas las partículas hacen lo mismo, así que las funciones se guardan una sola vez.',
    sinElla: 'Cada partícula tendría que llevar encima sus funciones.',
    cita: objeto('`PyTypeObject`'),
  },
  {
    id: 'cabecera-de-la-clase',
    padre: 'clase',
    nombre: 'Su cabecera',
    categoria: 'implementacion',
    queEs: 'Un contador y un tipo, como en cualquier objeto. El tipo de una clase es `type`.',
    porQue: 'Una clase se puede ligar a un nombre, pasar a una función y guardar en una lista.',
    sinElla: '`type(Particula)` no tendría dónde mirar.',
  },
  {
    id: 'llamar',
    padre: 'clase',
    nombre: 'Llamar',
    ingles: 'tp_call',
    categoria: 'implementacion',
    queEs: 'La función a la que se va al escribir `p()`. Aquí hay un cero.',
    porQue: 'La clase no define `__call__`, así que no sabe qué hacer con unos paréntesis.',
    sinElla: 'Habría que buscar `__call__` por su nombre cada vez que se llama a algo.',
    cita: tipos('`slot_tp_call`'),
  },
  {
    id: 'destruir',
    padre: 'clase',
    nombre: 'Destruir',
    ingles: 'tp_dealloc',
    categoria: 'implementacion',
    queEs: 'La función que se llama cuando el contador de una partícula llega a cero.',
    porQue: 'Cada tipo guarda referencias en sitios distintos y tiene que soltar las suyas.',
    sinElla: 'La memoria de la partícula no se liberaría nunca.',
    cita: destruye('`_Py_Dealloc`'),
  },
];

const losCampos: readonly Pieza[] = [
  {
    id: 'valores',
    padre: 'particula',
    nombre: 'Los valores de los campos',
    categoria: 'implementacion',
    queEs: 'Un puntero por campo, dentro del propio objeto. `getsizeof` no los cuenta.',
    porQue: 'Los nombres los guarda la clase una sola vez, y a cada partícula le basta con sus valores.',
    sinElla: 'No se sabría cuánto valen `x` y `v`.',
    ocupa: { regla: reserva, desde: 48, hasta: 87 },
    cita: sitios('«Layout of a "normal" Python object»'),
  },
  {
    id: 'valor-x',
    padre: 'valores',
    nombre: '`x`',
    categoria: 'observacion',
    queEs: 'La dirección del 0.5.',
    porQue: 'El número es otro objeto, con su propia cabecera, y en una palabra solo cabe su dirección.',
    ocupa: { regla: reserva, desde: 64, hasta: 71 },
  },
  {
    id: 'valor-v',
    padre: 'valores',
    nombre: '`v`',
    categoria: 'observacion',
    queEs: 'La dirección del 3.',
    porQue: 'Va antes que `x` porque así están los nombres en la clase.',
    ocupa: { regla: reserva, desde: 56, hasta: 63 },
  },
  {
    id: 'nombres',
    padre: 'clase',
    nombre: 'Los nombres de los campos',
    ingles: 'shared keys',
    categoria: 'implementacion',
    queEs: 'Una lista con `v` y `x`, en el mismo orden que los huecos de cada partícula.',
    porQue: 'Son los mismos para todas, y apuntados aquí basta con tenerlos una vez.',
    sinElla: 'Cada partícula tendría que llevar los suyos, además de los valores.',
    cita: { recurso: 'shannon-2012-pep-0412-key-sharing-dictionary', lugar: '«Split-Table dictionaries»' },
  },
  {
    id: 'cuantos',
    padre: 'valores',
    nombre: 'Cuántos hay',
    categoria: 'observacion',
    queEs: 'Un byte dice que caben 3 y otro, que hay 2. Los demás son marcas y relleno.',
    porQue: 'El sitio se aparta al crear el objeto, antes de saber qué campos va a tener.',
    ocupa: { regla: reserva, desde: 48, hasta: 55 },
    cita: campos('`_PyObject_InitInlineValues`'),
  },
  {
    id: 'valor-libre',
    padre: 'valores',
    nombre: 'Un hueco',
    categoria: 'observacion',
    queEs: 'Sitio para un tercer campo, con un cero.',
    porQue: 'Si alguien escribe `p.masa = 1`, la dirección del 1 cabe aquí.',
    ocupa: { regla: reserva, desde: 72, hasta: 79 },
  },
  {
    id: 'orden',
    padre: 'valores',
    nombre: 'El orden',
    categoria: 'observacion',
    queEs: 'Un byte por campo, que dice cuál se puso primero.',
    porQue:
      'Un diccionario de Python conserva el orden en que se añadieron las claves, y `p.__dict__` tiene que enseñar `x` antes que `v`.',
    ocupa: { regla: reserva, desde: 80, hasta: 87 },
  },
  {
    id: 'relleno',
    padre: 'particula',
    nombre: 'Relleno',
    categoria: 'observacion',
    queEs: 'Ocho bytes que no usa nadie.',
    porQue: 'La memoria se reparte en trozos que son múltiplos de 16, y 88 no lo es.',
    ocupa: { regla: reserva, desde: 88, hasta: 95 },
  },
];

const loDeDelante: readonly Pieza[] = [
  {
    id: 'delante',
    padre: 'particula',
    nombre: 'Lo de delante',
    categoria: 'implementacion',
    queEs: 'Cuatro punteros que van antes de la dirección que da `id`.',
    porQue: 'Solo los tienen algunos objetos. Puestos delante, la cabecera queda en el mismo sitio en todos.',
    ocupa: { regla: reserva, desde: 0, hasta: 31 },
    cita: sitios('«Pre-header»'),
  },
  {
    id: 'debiles',
    padre: 'delante',
    nombre: 'Referencias débiles',
    categoria: 'implementacion',
    queEs: 'El puntero a la primera referencia débil que alguien haya hecho. Aquí vale cero.',
    porQue: 'Cuando la partícula se destruya habrá que avisarlas, y hay que poder encontrarlas.',
    sinElla: 'Una referencia débil seguiría llevando a una memoria que ya es de otro.',
    ocupa: { regla: reserva, desde: 0, hasta: 7 },
    termino: 'referencia-debil',
    cita: sitios('«3.13»'),
  },
  {
    id: 'diccionario',
    padre: 'delante',
    nombre: 'Diccionario',
    categoria: 'implementacion',
    queEs: 'El puntero al diccionario de campos. Vale cero hasta que alguien escribe `p.__dict__`.',
    porQue: 'Los valores ya están en el objeto. El diccionario solo se hace si se pide.',
    ocupa: { regla: reserva, desde: 8, hasta: 15 },
    cita: sitios('«3.13»'),
  },
  {
    id: 'siguiente',
    padre: 'delante',
    nombre: '`_gc_next`',
    categoria: 'implementacion',
    queEs: 'El puntero al objeto siguiente de los que vigila el recolector.',
    porQue: 'La lista de todos ellos está hecha con los propios objetos, y no hay que apuntarla aparte.',
    sinElla: 'El recolector no podría ir de un objeto al siguiente.',
    ocupa: { regla: reserva, desde: 16, hasta: 23 },
    termino: 'recolector-de-ciclos',
    cita: recolector('«GC for the default build»'),
  },
  {
    id: 'anterior',
    padre: 'delante',
    nombre: '`_gc_prev`',
    categoria: 'implementacion',
    queEs: 'El puntero al objeto anterior de esa lista.',
    porQue: 'Con los dos vecinos a mano, sacar a un objeto de la lista es unirlos entre ellos.',
    sinElla: 'Para sacar a uno habría que recorrer la lista desde el principio.',
    ocupa: { regla: reserva, desde: 24, hasta: 31 },
    cita: recolector('«Optimization: reusing fields to save memory»'),
  },
  {
    id: 'recorrer',
    padre: 'clase',
    nombre: 'Recorrer',
    ingles: 'tp_traverse',
    categoria: 'implementacion',
    queEs: 'La función que enumera a qué objetos se refiere una partícula.',
    porQue: 'El recolector tiene que restar esas referencias, y solo el tipo sabe dónde están.',
    sinElla: 'Un círculo que pasara por una partícula no se encontraría.',
    cita: recolector('«C APIs»'),
  },
];

const elCinco: readonly Pieza[] = [
  {
    id: 'cinco',
    padre: null,
    nombre: 'El 5',
    categoria: 'observacion',
    queEs: 'Un entero de 28 bytes. Es el mismo objeto para todo el programa.',
    porQue: 'CPython 3.14 hace de antemano los enteros de −5 a 256.',
    termino: 'objeto-inmortal',
  },
  {
    id: 'contador-del-cinco',
    padre: 'cinco',
    nombre: 'Contador',
    ingles: 'ob_refcnt',
    categoria: 'implementacion',
    queEs: 'Vale 3 221 225 472, que son tres veces 2³⁰, y no se mueve.',
    porQue: 'Es tan alto que CPython, al leerlo, sabe que no tiene que tocarlo.',
    sinElla: 'Cada vez que se usara un 5 habría que escribir en su memoria.',
    ocupa: { regla: numero, desde: 0, hasta: 3 },
    termino: 'objeto-inmortal',
    cita: cuentas('`_Py_IMMORTAL_INITIAL_REFCNT`'),
  },
  {
    id: 'desborde-del-cinco',
    padre: 'cinco',
    nombre: '`ob_overflow`',
    categoria: 'implementacion',
    queEs: 'Dos bytes a cero, entre el contador y las marcas.',
    porQue: 'En un 5 es más fácil que el contador se llene, porque ya empieza a tres cuartas partes.',
    ocupa: { regla: numero, desde: 4, hasta: 5 },
    cita: objeto('`struct _object`'),
  },
  {
    id: 'marcas-del-cinco',
    padre: 'cinco',
    nombre: 'Marcas',
    ingles: 'ob_flags',
    categoria: 'implementacion',
    queEs:
      'Vale 5, que son dos marcas, una de inmortal y otra que dice que este objeto no salió del asignador.',
    porQue: 'Un objeto que viene con el propio programa no se puede liberar.',
    ocupa: { regla: numero, desde: 6, hasta: 7 },
    cita: cuentas('`_Py_STATIC_FLAG_BITS`'),
  },
  {
    id: 'tipo-del-cinco',
    padre: 'cinco',
    nombre: 'Tipo',
    ingles: 'ob_type',
    categoria: 'implementacion',
    queEs: 'La dirección de `int`.',
    porQue: 'Sin mirar aquí no se sabría que los doce bytes que siguen son un número.',
    sinElla: 'El intérprete no sabría cómo sumarlo.',
    ocupa: { regla: numero, desde: 8, hasta: 15 },
    cita: objeto('`struct _object`'),
  },
  {
    id: 'etiqueta',
    padre: 'cinco',
    nombre: 'Etiqueta',
    ingles: 'lv_tag',
    categoria: 'implementacion',
    queEs: 'Cuántos dígitos tiene el número y su signo. Aquí vale 12.',
    porQue: 'Los enteros de Python crecen cuanto haga falta, y hay que saber dónde acaba este.',
    sinElla: 'No se sabría cuántos dígitos leer.',
    ocupa: { regla: numero, desde: 16, hasta: 23 },
    cita: enteros('«Long integer representation»'),
  },
  {
    id: 'digito',
    padre: 'cinco',
    nombre: 'Dígito',
    ingles: 'ob_digit',
    categoria: 'implementacion',
    queEs: 'El 5, en cuatro bytes, de los que se usan 30 bits.',
    porQue: 'Con dos bits libres, las cuentas con acarreo caben en un registro.',
    sinElla: 'Quedaría la cabecera de un número, sin el número.',
    ocupa: { regla: numero, desde: 24, hasta: 27 },
    cita: enteros('«Parameters of the integer representation»'),
  },
];

const lamina: Lamina = {
  id: 'lam-cabecera-pyobject',
  titulo: 'Una partícula y un 5, byte a byte',
  pregunta: '¿Qué tienen en común dos objetos de Python cualesquiera, y qué hay en los demás bytes?',
  omite: [
    'Es CPython 3.14.4 en x86-64, con GIL. Sin GIL, la cabecera es otra y mide 32 bytes.',
    'La partícula no es de las primeras de su clase, que son bastante mayores.',
    'Los sitios se han comprobado leyendo la memoria con `ctypes`. Otra versión puede cambiarlos, y no forman parte del lenguaje.',
    'De la clase se ven 22 palabras, a una escala menor, y solo tres llevan su nombre. Detrás siguen muchas más.',
    'Los nombres de los campos están en un bloque aparte, y la clase tiene su dirección en el byte 880. Lleva además una tabla para encontrarlos deprisa, que no se dibuja.',
    'El 3 y el 0.5 también son objetos, con su cabecera. De ellos solo se ve cuánto valen.',
  ],
  fuentes: [
    objeto('`struct _object` y `PyTypeObject`'),
    cuentas('`_Py_IMMORTAL_INITIAL_REFCNT`'),
    destruye('`_Py_Dealloc` y `PyCallable_Check`'),
    recolector('«GC for the default build»'),
    sitios('«Pre-header» y «Layout of a "normal" Python object»'),
    tipos('`subtype_dealloc`, `subtype_traverse` y `object_set_class_world_stopped`'),
    campos('`_PyDict_NewKeysForClass`, `_PyObject_InitInlineValues` y `store_instance_attr_lock_held`'),
    compila('`_PyCompile_StaticAttributesAsTuple`'),
    { recurso: 'cpython-2026-bytecodes-c-3-14-4', lugar: '`LOAD_ATTR_INSTANCE_VALUE`' },
    enteros('«Long integer representation»'),
    sumas('`long_add` y `long_dealloc`'),
    { recurso: 'shannon-2012-pep-0412-key-sharing-dictionary', lugar: '«Split-Table dictionaries»' },
    { recurso: '09-2022-pep-0683-immortal-objects', lugar: '«Accidental De-Immortalizing»' },
    { recurso: '09-2013-pep-0442-safe-object-finalization', lugar: '«Predictability»' },
    { recurso: '08-guide-2026-python-datamodel', lugar: '§3.2.7.1 y §3.2.10' },
    { recurso: '09-2026-python-library-weakref', lugar: 'principio y `weakref.ref`' },
  ],
  piezas: [...laCabecera, ...laClase, ...losCampos, ...loDeDelante, ...elCinco],
  relaciones: [
    {
      tipo: 'equivale',
      desde: 'cabecera',
      hacia: 'cabecera-de-la-clase',
      explicacion: 'Son los mismos 16 bytes, porque una clase también es un objeto.',
    },
    {
      tipo: 'equivale',
      desde: 'contador',
      hacia: 'contador-del-cinco',
      explicacion: 'Tienen el mismo sitio y el mismo tamaño. Uno se mueve y el otro no.',
    },
    {
      tipo: 'protege',
      desde: 'desborde',
      hacia: 'marcas',
      explicacion: 'Si el contador da la vuelta, el uno que sobra cae aquí y no en ellas.',
    },
    {
      tipo: 'equivale',
      desde: 'marcas',
      hacia: 'marcas-del-cinco',
      explicacion: 'Están en el mismo sitio en los dos objetos. En la partícula no hay ninguna puesta.',
    },
    {
      tipo: 'apunta',
      desde: 'puntero-al-tipo',
      hacia: 'clase',
      explicacion: 'Es la dirección de la clase. `type(p)` devuelve lo que hay al otro lado.',
    },
    {
      tipo: 'necesita',
      desde: 'llamar',
      hacia: 'puntero-al-tipo',
      explicacion: 'A una función de la clase solo se llega leyendo antes de qué clase es el objeto.',
    },
    {
      tipo: 'necesita',
      desde: 'destruir',
      hacia: 'contador',
      explicacion: 'Se la llama cuando la resta deja el contador a cero.',
    },
    {
      tipo: 'necesita',
      desde: 'destruir',
      hacia: 'debiles',
      explicacion: 'Antes de liberar la partícula hay que vaciar las referencias débiles que llevan a ella.',
    },
    {
      tipo: 'describe',
      desde: 'nombres',
      hacia: 'valores',
      explicacion: 'El primer nombre es el del primer hueco, y el segundo, el del segundo.',
    },
    {
      tipo: 'describe',
      desde: 'cuantos',
      hacia: 'valor-libre',
      explicacion: 'Caben tres y hay dos, así que este hueco está sin usar.',
    },
    {
      tipo: 'describe',
      desde: 'orden',
      hacia: 'valor-x',
      explicacion: 'Dice que `x` se puso primero.',
    },
    {
      tipo: 'describe',
      desde: 'orden',
      hacia: 'valor-v',
      explicacion: 'Dice que `v` se puso después, aunque en la memoria vaya delante.',
    },
    {
      tipo: 'necesita',
      desde: 'relleno',
      hacia: 'valores',
      explicacion: 'Sobran ocho bytes por lo que miden los campos. Con un hueco más no sobraría ninguno.',
    },
    {
      tipo: 'apunta',
      desde: 'diccionario',
      hacia: 'valores',
      explicacion:
        'El diccionario, si se pide, no copia los valores. Usa estos mismos, y cambiar uno cambia el campo.',
    },
    {
      tipo: 'necesita',
      desde: 'siguiente',
      hacia: 'anterior',
      explicacion: 'Son los dos sentidos de la misma lista, y al sacar a un objeto se cambian los dos.',
    },
    {
      tipo: 'necesita',
      desde: 'anterior',
      hacia: 'contador',
      explicacion: 'Durante una recolección guarda una copia del contador.',
    },
    {
      tipo: 'alimenta',
      desde: 'recorrer',
      hacia: 'anterior',
      explicacion: 'Cada referencia que enumera es un uno que se resta en la copia del objeto apuntado.',
    },
    {
      tipo: 'alimenta',
      desde: 'contador-del-cinco',
      hacia: 'desborde-del-cinco',
      explicacion: 'Cuando el contador se llena y alguien suma otro uno, el que ya no cabe pasa aquí.',
    },
    {
      tipo: 'protege',
      desde: 'desborde-del-cinco',
      hacia: 'marcas-del-cinco',
      explicacion: 'Si el contador da la vuelta, el uno que sobra cae aquí y no en ellas.',
    },
    {
      tipo: 'equivale',
      desde: 'tipo-del-cinco',
      hacia: 'puntero-al-tipo',
      explicacion:
        'Están a 8 bytes del comienzo en los dos objetos. Por eso se puede leer sin saber qué es cada uno.',
    },
    {
      tipo: 'describe',
      desde: 'etiqueta',
      hacia: 'digito',
      explicacion: 'Dice que hay un solo dígito.',
    },
  ],
  recorridos: [
    {
      id: 'una-referencia-mas',
      titulo: 'Escribir `q = p`, y después `del q`',
      pasos: [
        { pieza: 'contador', texto: '`p` es la única referencia que hay, y el contador vale 1.' },
        {
          pieza: 'contador',
          texto:
            '`q = p` copia la dirección y suma uno. De los 96 bytes solo se escriben los cuatro del contador.',
        },
        { pieza: 'contador', texto: '`del q` borra el nombre y resta uno.' },
      ],
    },
    {
      id: 'un-proceso-que-lee',
      titulo: 'Un proceso hijo que solo lee',
      pasos: [
        {
          pieza: 'contador',
          texto:
            'Tras un `fork`, el padre y el hijo tienen la misma página de memoria, y en ella está la partícula.',
        },
        {
          pieza: 'contador',
          texto:
            'El hijo la coge en un `for`. Sumar uno es escribir, y antes de dejarle, el sistema copia los 4096 bytes de la página.',
        },
        {
          pieza: 'contador',
          texto:
            'Cuando acaba la vuelta, el contador vuelve a 1. Las dos páginas dicen lo mismo, y ya son dos.',
        },
      ],
    },
    {
      id: 'el-contador-lleno',
      titulo: 'Más referencias de las que caben',
      pasos: [
        {
          pieza: 'contador',
          texto:
            'Una lista, `caja`, tiene la partícula en 2³¹−2 casillas. Con `p` son 2³¹−1, y el contador todavía cuenta bien.',
        },
        {
          pieza: 'contador',
          texto:
            'Una casilla más y llega a 2³¹. Desde ahí, CPython trata a la partícula como inmortal y deja de restarle.',
        },
        { pieza: 'contador', texto: '`caja.clear()` suelta todas las casillas, y el contador no baja.' },
        {
          pieza: 'contador',
          texto:
            '`del p` tampoco lo baja. Ya no la tiene nadie, y como el contador no llega a cero, se queda hasta que acabe el programa.',
        },
      ],
    },
    {
      id: 'una-referencia-debil',
      titulo: 'Una referencia que no cuenta',
      pasos: [
        {
          pieza: 'debiles',
          texto:
            '`w = weakref.ref(p)` hace un objeto que lleva a la partícula, y ella apunta aquí dónde está ese objeto. El contador sigue en 1.',
        },
        {
          pieza: 'debiles',
          texto:
            '`del p` deja el contador a cero. Antes de soltar los campos se vacía la referencia débil, y `w()` da `None`.',
        },
        { pieza: 'debiles', texto: 'La memoria queda libre, y `w` ya no lleva a ella.' },
      ],
    },
    {
      id: 'pedir-el-diccionario',
      titulo: 'Escribir `p.__dict__`',
      pasos: [
        {
          pieza: 'diccionario',
          texto:
            'CPython hace el diccionario y guarda aquí su dirección. No copia los valores, porque usa los de la partícula.',
        },
        {
          pieza: 'valor-x',
          texto: "`p.__dict__['x'] = 7.5` escribe en el hueco de `x`, y ahora `p.x` vale 7.5.",
        },
      ],
    },
    {
      id: 'cambiar-un-campo',
      titulo: 'Escribir `p.x = 1.5`',
      pasos: [
        {
          pieza: 'nombres',
          texto: 'El intérprete busca `x` entre los nombres que guarda la clase, y es el segundo.',
        },
        {
          pieza: 'valor-x',
          texto:
            'En el segundo hueco cambia la dirección del 0.5 por la del 1.5. En la cabecera no se ha escrito nada.',
        },
      ],
    },
    {
      id: 'borrar-un-campo',
      titulo: 'Borrar `x` y volver a ponerlo',
      pasos: [
        {
          pieza: 'valor-x',
          texto:
            "`del p.x` deja un cero en su hueco. Leer `p.x` da `AttributeError: 'Particula' object has no attribute 'x'`.",
        },
        {
          pieza: 'orden',
          texto:
            '`p.x = 2.5` va al mismo hueco, pero ahora `x` es el último que se ha puesto, y en `p.__dict__` sale detrás de `v`.',
        },
      ],
    },
    {
      id: 'un-texto-en-v',
      titulo: 'Guardar un texto donde iba un número',
      pasos: [
        { pieza: 'valor-v', texto: "Se lee un 3 de un archivo, y lo que llega es un texto, `'3'`." },
        {
          pieza: 'valor-v',
          texto:
            "`p.v = '3'` cambia la dirección del número por la del texto. Nadie comprueba qué hay al otro lado.",
        },
      ],
    },
    {
      id: 'un-campo-mas',
      titulo: 'Añadir un campo, `p.masa = 1`',
      pasos: [
        {
          pieza: 'nombres',
          texto:
            '`masa` no está entre los nombres de la clase. Se apunta en el tercer sitio, que estaba libre.',
        },
        { pieza: 'valor-libre', texto: 'El tercer hueco de la partícula lleva ahora al 1. Ya hay 3 de 3.' },
      ],
    },
    {
      id: 'el-cuarto-campo',
      titulo: 'Un campo para el que no hay sitio',
      pasos: [
        { pieza: 'cuantos', texto: 'Con `masa`, los tres huecos están ocupados.' },
        {
          pieza: 'diccionario',
          texto:
            '`p.carga = 2` no cabe. CPython hace un diccionario de 272 bytes, le pasa los cuatro campos y deja los huecos a cero.',
        },
      ],
    },
    {
      id: 'dos-terceros-campos',
      titulo: 'Un hueco vacío que no sirve',
      pasos: [
        {
          pieza: 'nombres',
          texto:
            'Otra partícula de la misma clase ha estrenado un campo, `color`, y la clase le ha dado el tercer sitio.',
        },
        {
          pieza: 'diccionario',
          texto:
            '`p.masa = 1`. El tercer hueco de `p` está vacío, pero es el de `color`. Para `masa` no hay, y los campos se van a un diccionario.',
        },
      ],
    },
    {
      id: 'un-circulo',
      titulo: 'Una partícula que se tiene a sí misma',
      pasos: [
        {
          pieza: 'valor-libre',
          texto:
            '`p.yo = p` guarda en el hueco la dirección de la propia partícula. Con la de `p` son dos referencias.',
        },
        {
          pieza: 'contador',
          texto: '`del p` quita una. Queda la que lleva dentro, y el contador no llega a cero.',
        },
      ],
    },
    {
      id: 'buscar-el-circulo',
      titulo: 'El recolector la encuentra',
      pasos: [
        {
          pieza: 'contador',
          texto:
            'Después de `p.yo = p` y `del p`, la partícula solo se tiene a sí misma, y su contador vale 1.',
        },
        { pieza: 'anterior', texto: 'El recolector copia ese 1 en el sitio de `_gc_prev`.' },
        {
          pieza: 'recorrer',
          texto:
            'Después llama a `tp_traverse`, que dice a quién se refiere la partícula. Son el 3, el 0.5, su clase y ella misma.',
        },
        {
          pieza: 'anterior',
          texto: 'Por la referencia a ella misma se resta uno de la copia, y queda 0.',
        },
        {
          pieza: 'particula',
          texto: 'Nadie la tiene desde fuera. Se destruye, y sus 96 bytes quedan libres.',
        },
      ],
    },
    {
      id: 'salir-de-la-lista',
      titulo: 'Sacarla de la lista del recolector',
      pasos: [
        { pieza: 'siguiente', texto: 'En la lista, la partícula está entre otras dos, `a` y `b`.' },
        {
          pieza: 'siguiente',
          texto:
            'Con `del p` hay que sacarla. `a` y `b` pasan a llevar la una a la otra, y no ha hecho falta buscar en la lista.',
        },
        { pieza: 'siguiente', texto: 'La lista sigue entera, y la memoria de la partícula, libre.' },
      ],
    },
    {
      id: 'hasta-la-funcion',
      titulo: 'Destruir la partícula',
      pasos: [
        { pieza: 'contador', texto: '`del p` quita la última referencia, y la resta deja un cero.' },
        { pieza: 'puntero-al-tipo', texto: 'Ocho bytes más allá está la dirección de la clase.' },
        {
          pieza: 'destruir',
          texto: 'En el byte 48 de la clase está la dirección de la función que destruye partículas.',
        },
        {
          pieza: 'siguiente',
          texto: 'La función saca primero a la partícula de la lista del recolector, y `a` y `b` se unen.',
        },
        { pieza: 'valores', texto: 'Después suelta los campos, el 3 y el 0.5.' },
        { pieza: 'particula', texto: 'Los 96 bytes quedan libres para otro objeto.' },
        {
          pieza: 'cabecera-de-la-clase',
          texto: 'Por último, a la clase se le quita la referencia que tenía la partícula, y baja a 4.',
        },
      ],
    },
    {
      id: 'guardarse-al-morir',
      titulo: 'Una que se guarda al morir',
      pasos: [
        {
          pieza: 'destruir',
          texto:
            'La clase tiene un método `__del__`, y la función que destruye lo llama antes de soltar los campos.',
        },
        {
          pieza: 'contador',
          texto:
            '`__del__` mete la partícula en una lista, `caja`. Vuelve a tener una referencia, y no se destruye.',
        },
        {
          pieza: 'particula',
          texto:
            'Al vaciar la lista el contador llega otra vez a cero. `__del__` no se llama dos veces, y ahora sí se destruye.',
        },
      ],
    },
    {
      id: 'otra-clase',
      titulo: 'Cambiarla de clase',
      pasos: [
        { pieza: 'puntero-al-tipo', texto: '`Otra` es una clase sin partículas. Su contador vale 4.' },
        {
          pieza: 'diccionario',
          texto:
            '`p.__class__ = Otra` empieza por los campos, que pasan a un diccionario porque sus huecos seguían el orden de `Particula`.',
        },
        {
          pieza: 'puntero-al-tipo',
          texto: 'Después cambia esta dirección. `Otra` gana una referencia, y `Particula` la pierde.',
        },
      ],
    },
    {
      id: 'la-clase-sin-nombre',
      titulo: 'Borrar el nombre de la clase',
      pasos: [
        {
          pieza: 'cabecera-de-la-clase',
          texto:
            'El contador de la clase vale 5. Cuatro referencias las tiene desde que se hizo, y la quinta es la de la partícula.',
        },
        {
          pieza: 'cabecera-de-la-clase',
          texto:
            '`del Particula` borra el nombre y deja 4. La partícula sigue siendo de su clase, y `p.x` vale 0.5.',
        },
        {
          pieza: 'cabecera-de-la-clase',
          texto:
            'Cuando se va `p` quedan 3, y las tres salen de la propia clase. Es un círculo, y se lo llevará el recolector.',
        },
      ],
    },
    {
      id: 'llamar-a-la-particula',
      titulo: 'Escribir `p()`',
      pasos: [
        {
          pieza: 'llamar',
          texto:
            "Para `p()`, el intérprete lee `tp_call` en la clase. Hay un cero, y salta `TypeError: 'Particula' object is not callable`.",
        },
        {
          pieza: 'valor-libre',
          texto:
            '`p.__call__ = f` pone un campo en la partícula. El intérprete mira en la clase, donde sigue el cero, y `p()` falla igual.',
        },
        {
          pieza: 'llamar',
          texto:
            '`Particula.__call__ = f` rellena la palabra de la clase. Ahora `p()` funciona, y con cualquier otra partícula también.',
        },
      ],
    },
    {
      id: 'lo-que-mide',
      titulo: 'De dónde salen los 48 bytes',
      pasos: [
        {
          pieza: 'cabecera',
          texto: 'Con los 16 bytes de la cabecera ya hay un objeto. Es lo que ocupa un `object()`.',
        },
        {
          pieza: 'delante',
          texto: 'Una partícula lleva además 32 por delante. Son 48, y ahí se para `getsizeof`.',
        },
        { pieza: 'valores', texto: 'Los campos son otros 40, que nadie cuenta. Ya van 88.' },
        {
          pieza: 'relleno',
          texto: 'La memoria se reparte de 16 en 16 bytes, y aquí sobran ocho. En total, 96.',
        },
      ],
    },
    {
      id: 'con-slots',
      titulo: 'La misma, con `__slots__`',
      pasos: [
        { pieza: 'particula', texto: 'Una partícula corriente ocupa 96 bytes.' },
        {
          pieza: 'particula',
          texto:
            "Con `__slots__ = ('x', 'v')` se queda en 48. Los campos van justo detrás de la cabecera, y delante solo están las dos palabras del recolector.",
        },
        {
          pieza: 'particula',
          texto: '`p.masa = 1` falla. Está el 1, y no hay ningún hueco donde apuntarlo.',
        },
      ],
    },
    {
      id: 'una-referencia-a-un-cinco',
      titulo: 'Escribir `n = 5`',
      pasos: [
        {
          pieza: 'contador-del-cinco',
          texto: '`n` lleva al 5. El contador vale tres veces 2³⁰, y CPython, al leerlo, no escribe nada.',
        },
        {
          pieza: 'contador-del-cinco',
          texto: 'Una lista con un millón de cincos son un millón de referencias, y tampoco lo mueven.',
        },
      ],
    },
    {
      id: 'sumar-sin-mirar',
      titulo: 'Una extensión que no sabe de inmortales',
      pasos: [
        {
          pieza: 'contador-del-cinco',
          texto:
            'Una extensión compilada para la 3.11 suma uno a la palabra de ocho bytes sin mirar cuánto vale. Con 2³⁰−1 sumas, el contador está lleno.',
        },
        {
          pieza: 'desborde-del-cinco',
          texto:
            'Una más y da la vuelta. El uno que sobra cae en `ob_overflow`, y las marcas y el tipo siguen como estaban.',
        },
        {
          pieza: 'marcas-del-cinco',
          texto:
            'Si con el contador a cero alguien intenta destruirlo, `int` ve que es de los que vienen hechos y lo vuelve a marcar como inmortal.',
        },
      ],
    },
    {
      id: 'uno-y-true',
      titulo: 'Un 1 y un `True`',
      pasos: [
        { pieza: 'tipo-del-cinco', texto: 'El 1 es como el 5, con otro dígito. Su tipo es `int`.' },
        {
          pieza: 'tipo-del-cinco',
          texto:
            '`True` tiene el mismo contador, las mismas marcas y el mismo dígito que el 1. Su tipo es `bool`.',
        },
      ],
    },
    {
      id: 'el-signo',
      titulo: 'Un −5 y un 0',
      pasos: [
        {
          pieza: 'etiqueta',
          texto: 'El −5 tiene el mismo dígito que el 5. Cambia el signo, y la etiqueta vale 14.',
        },
        { pieza: 'etiqueta', texto: 'El 0 no tiene ningún dígito, y su etiqueta vale 5.' },
      ],
    },
    {
      id: 'un-257',
      titulo: 'Un entero que no venía hecho',
      pasos: [
        {
          pieza: 'cinco',
          texto: 'El 257 se crea al ejecutar. Su contador empieza en 1, y no lleva marcas.',
        },
        { pieza: 'contador-del-cinco', texto: '`m = n` le suma uno, como a una partícula.' },
      ],
    },
    {
      id: 'dos-elevado-a-treinta',
      titulo: 'Cuando un dígito no basta',
      pasos: [
        { pieza: 'digito', texto: '2³⁰−1 es lo más que cabe en un dígito. El objeto mide 28 bytes.' },
        {
          pieza: 'digito',
          texto: '2³⁰ necesita dos, un 0 y un 1, con el pequeño delante. El objeto mide 32 bytes.',
        },
      ],
    },
  ],
};

export default lamina;
