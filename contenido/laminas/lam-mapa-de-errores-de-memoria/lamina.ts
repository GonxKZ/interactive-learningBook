import type { Lamina } from '#dominio/anatomia/lamina.ts';

const C23 = '04-especificacion-2024-wg14-c23-n3220';
const SZEKERES = '04-paper-2013-szekeres-sok-2013';

const lamina: Lamina = {
  id: 'lam-mapa-de-errores-de-memoria',
  titulo: 'Un acceso es un punto en el espacio y en el tiempo',
  pregunta:
    '¿Dónde cae cada error de memoria si se dibuja un objeto por las direcciones que ocupa y el tiempo que dura?',
  omite: [
    'Las direcciones no están a escala de tiempo ni el tiempo a escala de direcciones. Solo importa quién está al lado, antes o después de quién.',
    'Los bloques son los de `malloc(24)` en glibc 2.43. Con otro asignador, entre un objeto y su vecino habría otra cosa, o nada.',
    'No está el puntero nulo, porque no sale de ningún objeto y aquí no tendría sitio.',
    'No está el error de una variable local que se usa después de volver su función. Sería igual que el uso tras liberar, con la pila en lugar del montón.',
  ],
  fuentes: [
    { recurso: SZEKERES, lugar: 'págs. 2 a 4' },
    { recurso: C23, lugar: '§6.2.4, §7.24.3 y §7.26.1' },
  ],
  piezas: [
    {
      id: 'direcciones',
      padre: null,
      nombre: 'Las direcciones, de izquierda a derecha',
      categoria: 'ilustracion',
      queEs: 'El sitio que ocupa cada cosa en la memoria. Cuanto más a la derecha, mayor es la dirección.',
      porQue:
        'Permite ver quién vive al lado de quién, que es lo que decide a quién alcanza un acceso que se sale.',
      sinElla: 'No se podría distinguir un error de sitio de un acceso correcto.',
    },
    {
      id: 'tiempo',
      padre: null,
      nombre: 'El tiempo, de arriba abajo',
      categoria: 'ilustracion',
      queEs: 'Las instrucciones del programa, una detrás de otra. Lo de abajo ocurre después.',
      porQue:
        'Una misma dirección puede ser de varios objetos si no coinciden en el tiempo. Sin este eje parecerían el mismo.',
      sinElla: 'Un puntero colgante y uno bueno serían el mismo punto.',
    },
    {
      id: 'objeto',
      padre: null,
      nombre: 'El objeto',
      categoria: 'norma',
      queEs:
        'Un rectángulo. De ancho, los 24 bytes que se pidieron, y de alto, el tiempo que va del `malloc` al `free`.',
      porQue:
        'Un acceso por su puntero está bien si cae dentro del rectángulo. Salirse por un lado es un error de sitio, y salirse por abajo, uno de tiempo.',
      termino: 'objeto',
      cifras: [
        {
          nombre: 'Ancho',
          valor: '24 bytes',
          categoria: 'ilustracion',
          matiz: 'lo que se pide en los programas del capítulo',
        },
      ],
      cita: { recurso: C23, lugar: '§6.2.4, párr. 2' },
    },
    {
      id: 'nacimiento',
      padre: 'objeto',
      nombre: 'El borde de arriba, `malloc`',
      categoria: 'norma',
      queEs: 'El instante en que el bloque pasa a ser de este objeto.',
      porQue: 'Antes de él, esas direcciones eran de otro o de nadie.',
      sinElla:
        'El puntero no llevaría a ninguna parte. Es el primero de los siete errores de OSTEP, olvidarse de pedir la memoria.',
    },
    {
      id: 'sin-escribir',
      padre: 'objeto',
      nombre: 'La franja en la que aún no hay nada escrito',
      categoria: 'norma',
      queEs:
        'Lo que va del `malloc` a la primera escritura. El sitio es del objeto y su contenido no lo ha puesto nadie de este programa.',
      porQue:
        '`malloc` entrega el bloque como está, para no gastar tiempo en limpiar algo que casi siempre se va a escribir enseguida.',
      detalle: ['Con `calloc` esta franja no existe, porque el bloque llega a cero.'],
      cita: { recurso: C23, lugar: '§7.24.3.6, párr. 2' },
    },
    {
      id: 'final',
      padre: 'objeto',
      nombre: 'El borde de abajo, `free`',
      categoria: 'norma',
      queEs: 'El instante en que el objeto deja de existir. Los bytes siguen en su sitio.',
      porQue: 'Permite que otro use esas direcciones. A los punteros que llevaban aquí nadie los avisa.',
      sinElla: 'El objeto no acabaría nunca, que es lo que le pasa al bloque perdido.',
      cita: { recurso: C23, lugar: '§7.24.3.3, párr. 2' },
    },
    {
      id: 'bueno',
      padre: 'objeto',
      nombre: 'Un acceso correcto',
      categoria: 'norma',
      queEs: 'Cae dentro de los 24 bytes, después de la primera escritura y antes del `free`.',
      porQue: 'Es el punto con el que se comparan todos los demás.',
    },
    {
      id: 'tipo-equivocado',
      padre: 'objeto',
      nombre: 'Un acceso con otro tipo',
      ingles: 'type confusion',
      categoria: 'norma',
      queEs: 'Cae en un sitio y en un momento buenos, y mira los bytes como si fueran otra cosa.',
      porQue:
        'En este plano parece correcto. Para verlo haría falta un tercer eje, el de qué se guardó en cada byte.',
      detalle: ['En el capítulo es el rótulo que se dibuja como si fuera un círculo.'],
      cita: { recurso: SZEKERES, lugar: 'págs. 1 y 7' },
    },
    {
      id: 'vecino',
      padre: null,
      nombre: 'El vecino',
      categoria: 'implementacion',
      queEs: 'Otro objeto, vivo a la vez, que empieza unos bytes más a la derecha.',
      porQue:
        'El asignador reparte la memoria sin dejar grandes huecos, así que casi siempre hay alguien al lado.',
    },
    {
      id: 'cabecera',
      padre: 'vecino',
      nombre: 'La cabecera del vecino',
      categoria: 'implementacion',
      queEs: 'Los ocho bytes en los que glibc guarda el tamaño del bloque de al lado.',
      porQue: '`free` solo recibe una dirección, y de aquí saca cuánto mide lo que tiene que liberar.',
      cifras: [{ nombre: 'Bytes', valor: '8', categoria: 'implementacion', matiz: 'en glibc 2.43 y x86-64' }],
      capitulo: 'asignador-por-dentro',
    },
    {
      id: 'escritura-fuera',
      padre: null,
      nombre: 'Escribir de más',
      ingles: 'buffer overflow',
      categoria: 'norma',
      queEs: 'Un acceso que se sale por la derecha y estropea lo que haya allí.',
      porQue:
        'Lo primero que encuentra es la cabecera del vecino, y por eso el error se nota al liberar y no al escribir.',
      termino: 'desbordamiento-de-bufer',
      cita: { recurso: C23, lugar: '§7.26.1, párr. 1' },
    },
    {
      id: 'lectura-fuera',
      padre: null,
      nombre: 'Leer de más',
      ingles: 'buffer over-read',
      categoria: 'norma',
      queEs: 'Se sale por la derecha igual que el anterior, y en vez de estropear, enseña.',
      porQue:
        'No deja ninguna huella en la memoria, así que el asignador no tiene nada que encontrar estropeado.',
      termino: 'error-espacial',
    },
    {
      id: 'libre',
      padre: null,
      nombre: 'El hueco libre',
      categoria: 'implementacion',
      queEs: 'Las mismas direcciones después del `free` y antes de que nadie las vuelva a pedir.',
      porQue:
        'Aquí guarda glibc el enlace con el bloque libre siguiente y su marca contra las dobles liberaciones.',
      cifras: [
        {
          nombre: 'Bytes que usa glibc',
          valor: 'los 16 primeros',
          categoria: 'implementacion',
          matiz: 'en los bloques pequeños de glibc 2.43',
        },
      ],
    },
    {
      id: 'uso-pronto',
      padre: null,
      nombre: 'Usarlo recién liberado',
      ingles: 'use after free',
      categoria: 'norma',
      queEs: 'Un acceso que se sale por abajo y cae en el hueco libre.',
      porQue:
        'Muchas veces todavía encuentra los datos de antes, o casi todos, y el programa parece correcto.',
      termino: 'uso-tras-liberar',
    },
    {
      id: 'segundo-final',
      padre: null,
      nombre: 'Un segundo `free`',
      ingles: 'double free',
      categoria: 'norma',
      queEs: 'Otro borde de abajo para un objeto que ya tenía uno.',
      porQue:
        'Si el bloque sigue libre, glibc suele detectarlo. Si ya es de otro, le corta la vida a ese otro.',
      termino: 'doble-liberacion',
      cita: { recurso: SZEKERES, lugar: 'pág. 4' },
    },
    {
      id: 'otro-dueno',
      padre: null,
      nombre: 'El dueño siguiente',
      categoria: 'implementacion',
      queEs: 'Otro objeto en las mismas direcciones, más abajo.',
      porQue:
        'glibc entrega primero el bloque que se liberó el último, si es del mismo tamaño. Reutilizar lo recién usado ahorra memoria y viajes a la caché.',
    },
    {
      id: 'uso-tarde',
      padre: null,
      nombre: 'Usarlo cuando ya es de otro',
      ingles: 'use after free',
      categoria: 'norma',
      queEs: 'Se sale por abajo hasta caer en el objeto siguiente. Lee sus datos, o se los cambia.',
      porQue: 'La dirección guardada es la misma y ningún byte dice que haya cambiado de dueño.',
      termino: 'uso-tras-liberar',
    },
    {
      id: 'misma-direccion',
      padre: null,
      nombre: 'Tomar a uno por el otro',
      ingles: 'ABA problem',
      categoria: 'observacion',
      queEs: 'Comparar dos direcciones iguales y concluir que son el mismo objeto.',
      porQue:
        'Los dos rectángulos están en la misma columna. Quien solo mira la dirección ve la columna y no ve la altura.',
      termino: 'problema-aba',
      cita: { recurso: 'drepper-2007-memory', lugar: 'pág. 90' },
    },
    {
      id: 'perdido',
      padre: null,
      nombre: 'El objeto perdido',
      ingles: 'memory leak',
      categoria: 'norma',
      queEs:
        'Un rectángulo sin borde de abajo. Ya no queda ningún puntero que lleve a él y nadie lo va a cerrar.',
      porQue:
        'No hay ningún acceso malo. Lo que falta es un `free`, y para llamarlo haría falta la dirección que se ha perdido.',
      termino: 'fuga-de-memoria',
    },
  ],
  relaciones: [
    {
      tipo: 'describe',
      desde: 'direcciones',
      hacia: 'objeto',
      explicacion: 'Dice de qué byte a qué byte llega.',
    },
    {
      tipo: 'describe',
      desde: 'tiempo',
      hacia: 'objeto',
      explicacion: 'Dice entre qué dos instrucciones existe.',
    },
    {
      tipo: 'precede',
      desde: 'nacimiento',
      hacia: 'sin-escribir',
      explicacion: 'El bloque llega con lo que tuviera.',
    },
    {
      tipo: 'precede',
      desde: 'sin-escribir',
      hacia: 'bueno',
      explicacion: 'Hasta que alguien escribe, al leer puede salir cualquier cosa.',
    },
    {
      tipo: 'precede',
      desde: 'bueno',
      hacia: 'final',
      explicacion: 'Todos los usos correctos ocurren antes del `free`.',
    },
    {
      tipo: 'necesita',
      desde: 'final',
      hacia: 'nacimiento',
      explicacion: 'Solo se puede liberar lo que dio `malloc`.',
    },
    {
      tipo: 'equivale',
      desde: 'tipo-equivocado',
      hacia: 'bueno',
      explicacion: 'Por sitio y por momento son iguales. Solo cambia el tipo con el que se mira.',
    },
    {
      tipo: 'invalida',
      desde: 'escritura-fuera',
      hacia: 'cabecera',
      explicacion: 'Cambia el tamaño que `free` leerá más tarde.',
    },
    {
      tipo: 'describe',
      desde: 'cabecera',
      hacia: 'vecino',
      explicacion: 'Dice cuánto mide su bloque y cómo se pidió.',
    },
    {
      tipo: 'copia',
      desde: 'lectura-fuera',
      hacia: 'vecino',
      explicacion: 'Se lleva sus bytes a donde no debían llegar.',
    },
    {
      tipo: 'transforma',
      desde: 'objeto',
      hacia: 'libre',
      explicacion: 'Al liberarlo, las mismas direcciones pasan a ser del asignador.',
    },
    {
      tipo: 'apunta',
      desde: 'uso-pronto',
      hacia: 'libre',
      explicacion: 'El puntero viejo todavía lleva aquí.',
    },
    {
      tipo: 'transforma',
      desde: 'libre',
      hacia: 'otro-dueno',
      explicacion: 'El siguiente `malloc` del mismo tamaño se lleva este hueco.',
    },
    {
      tipo: 'apunta',
      desde: 'uso-tarde',
      hacia: 'otro-dueno',
      explicacion: 'La misma dirección, con otro objeto encima.',
    },
    {
      tipo: 'invalida',
      desde: 'segundo-final',
      hacia: 'otro-dueno',
      explicacion: 'Lo libera sin que su dueño lo sepa, y otro `malloc` se lo puede llevar.',
    },
    {
      tipo: 'equivale',
      desde: 'misma-direccion',
      hacia: 'uso-tarde',
      explicacion:
        'Las dos parten de una dirección guardada de más. Aquí solo se compara y no se llega a tocar la memoria.',
    },
    {
      tipo: 'compite',
      desde: 'perdido',
      hacia: 'otro-dueno',
      explicacion: 'Lo que ocupa no se le puede dar a nadie.',
    },
  ],
  recorridos: [
    {
      id: 'por-el-sitio',
      titulo: 'Salirse por la derecha',
      pasos: [
        {
          pieza: 'objeto',
          texto:
            'El rectángulo dice qué accesos valen. Todos los de este recorrido ocurren mientras el objeto vive.',
        },
        { pieza: 'escritura-fuera', texto: 'Un byte de más ya está fuera.' },
        { pieza: 'cabecera', texto: 'Lo que hay allí no es un hueco. Son las cuentas del asignador.' },
        { pieza: 'vecino', texto: 'Con unos bytes más se llega a los datos del vecino.' },
        { pieza: 'lectura-fuera', texto: 'Leyendo se llega a los mismos sitios, y no queda rastro.' },
      ],
    },
    {
      id: 'por-el-tiempo',
      titulo: 'Salirse por abajo',
      pasos: [
        { pieza: 'final', texto: 'El objeto termina. El puntero sigue valiendo lo mismo.' },
        { pieza: 'uso-pronto', texto: 'Recién liberado, el hueco conserva casi todo lo que había.' },
        { pieza: 'otro-dueno', texto: 'Un `malloc` del mismo tamaño lo recibe y escribe en él.' },
        { pieza: 'uso-tarde', texto: 'El puntero viejo lee ahora lo del dueño nuevo.' },
        {
          pieza: 'segundo-final',
          texto: 'Y si con él se llama a `free`, quien se queda sin memoria es el dueño nuevo.',
        },
      ],
    },
    {
      id: 'los-demas',
      titulo: 'Los que no se salen',
      pasos: [
        { pieza: 'sin-escribir', texto: 'Dentro del rectángulo, pero demasiado pronto.' },
        { pieza: 'tipo-equivocado', texto: 'Dentro y a tiempo, con el tipo cambiado.' },
        {
          pieza: 'misma-direccion',
          texto: 'Sin acceso ninguno. Se comparan dos direcciones y se saca una conclusión falsa.',
        },
        { pieza: 'perdido', texto: 'Un objeto al que le falta el borde de abajo.' },
      ],
    },
  ],
};

export default lamina;
