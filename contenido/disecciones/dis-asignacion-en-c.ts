import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const C23 = '04-especificacion-2024-wg14-c23-n3220';
const STRACHEY = '05-1967-strachey-fundamental-concepts-in-programming-languages';

const texto = `x = x + 1;
`;

const diseccion: Diseccion = {
  id: 'dis-asignacion-en-c',
  titulo: 'Qué hace una asignación',
  pregunta: '¿Cómo puede `x` querer decir dos cosas en la misma línea?',
  gramatica: 'c',
  texto,
  seLee: 'Saca lo que hay en el sitio de x, súmale 1 y guarda el resultado en ese mismo sitio.',
  tramos: {
    destino: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 2 }],
    igual: [{ linea: 1, columna: 3, lineaFinal: 1, columnaFinal: 4 }],
    suma: [{ linea: 1, columna: 5, lineaFinal: 1, columnaFinal: 10 }],
    'suma/contenido': [{ linea: 1, columna: 5, lineaFinal: 1, columnaFinal: 6 }],
    'suma/mas': [{ linea: 1, columna: 7, lineaFinal: 1, columnaFinal: 8 }],
    'suma/uno': [{ linea: 1, columna: 9, lineaFinal: 1, columnaFinal: 10 }],
    'punto-y-coma': [{ linea: 1, columna: 10, lineaFinal: 1, columnaFinal: 11 }],
  },
  piezas: [
    {
      id: 'destino',
      padre: null,
      nombre: 'La `x` de la izquierda',
      categoria: 'norma',
      queEs: 'El sitio de `x`. Aquí no se lee lo que hay dentro.',
      porQue: 'Para guardar algo hay que saber dónde, y eso es lo único que se le pide a esta `x`.',
      sinElla: 'La suma se calcularía igual y el resultado se perdería.',
      detalle: [
        'Es lo que Strachey llamó *L-value*, por estar a la izquierda (*left*).',
        'También valen `caja[2]`, `p->v` o `*p`. No vale `x + 1`, que no está en ningún sitio.',
      ],
      termino: 'lvalue',
      capitulo: 'categorias-de-valor',
      cita: { recurso: C23, lugar: '§6.5.17.1, párr. 2' },
    },
    {
      id: 'igual',
      padre: null,
      nombre: 'El `=`',
      ingles: 'assignment',
      categoria: 'norma',
      queEs: 'Guarda el valor de la derecha en el sitio de la izquierda.',
      porQue: 'Es la orden que cambia la memoria. Las demás piezas solo preparan qué guardar y dónde.',
      sinElla: 'No cambiaría nada.',
      detalle: [
        'No afirma que los dos lados sean iguales. Para preguntarlo se escribe `==`.',
        'El sitio se sigue llamando `x` después. Lo que cambia es su contenido.',
      ],
      capitulo: 'orden-de-evaluacion',
      cita: { recurso: C23, lugar: '§6.5.17.1, párr. 3' },
    },
    {
      id: 'suma',
      padre: null,
      nombre: 'La derecha entera',
      categoria: 'norma',
      queEs: 'Una expresión que da un valor.',
      porQue: 'Se calcula antes de guardar nada, y por eso puede usar el contenido viejo de `x`.',
      detalle: [
        'El resultado no tiene sitio propio. Pasa un momento por un registro y acaba guardado en `x`.',
      ],
      cita: { recurso: C23, lugar: '§6.5.17.1, párr. 3' },
    },
    {
      id: 'suma/contenido',
      padre: 'suma',
      nombre: 'La `x` de la derecha',
      categoria: 'norma',
      queEs: 'Lo que hay ahora mismo en el sitio de `x`.',
      porQue: 'Para sumar hace falta un número, y el nombre se cambia por el contenido de su sitio.',
      sinElla: 'No habría qué sumar.',
      detalle: [
        'La norma de C llama a este paso *lvalue conversion*. Se convierte el sitio en el valor que guarda.',
        'Es lo que Strachey llamó *R-value*, por estar a la derecha (*right*).',
      ],
      termino: 'valor',
      cita: { recurso: C23, lugar: '§6.3.2.1, párr. 2' },
    },
    {
      id: 'suma/mas',
      padre: 'suma',
      nombre: 'El `+`',
      categoria: 'norma',
      queEs: 'Suma los dos valores.',
      porQue:
        'Qué instrucción se usa depende del tipo de `x`. Con un `int` es una suma de enteros y con un `double`, otra.',
      termino: 'tipo',
    },
    {
      id: 'suma/uno',
      padre: 'suma',
      nombre: 'El `1`',
      categoria: 'norma',
      queEs: 'Un valor escrito en el propio programa.',
      porQue: 'No está en ninguna variable. El compilador suele meterlo dentro de la instrucción que suma.',
      detalle: ['Por eso no se puede escribir `1 = x`. El 1 no tiene un sitio en el que guardar nada.'],
    },
    {
      id: 'punto-y-coma',
      padre: null,
      nombre: 'El punto y coma',
      categoria: 'norma',
      queEs: 'Acaba la sentencia.',
      porQue:
        'La asignación también da un valor, el que ha quedado en `x`. Con el punto y coma detrás, ese valor no se usa.',
    },
  ],
  relaciones: [
    {
      tipo: 'alimenta',
      desde: 'suma/contenido',
      hacia: 'suma/mas',
      explicacion: 'El contenido viejo de `x` es el primer sumando.',
    },
    {
      tipo: 'alimenta',
      desde: 'suma/uno',
      hacia: 'suma/mas',
      explicacion: 'Es el segundo sumando.',
    },
    {
      tipo: 'alimenta',
      desde: 'suma',
      hacia: 'igual',
      explicacion: 'Da el valor que se va a guardar.',
    },
    {
      tipo: 'alimenta',
      desde: 'destino',
      hacia: 'igual',
      explicacion: 'Dice en qué sitio se guarda.',
    },
    {
      tipo: 'precede',
      desde: 'suma/contenido',
      hacia: 'igual',
      explicacion: 'El contenido se lee antes de cambiarlo. Si no, el resultado no se podría predecir.',
    },
    {
      tipo: 'controla',
      desde: 'igual',
      hacia: 'destino',
      explicacion: 'Cambia lo que hay en el sitio, y el sitio sigue siendo el mismo.',
    },
    {
      tipo: 'describe',
      desde: 'punto-y-coma',
      hacia: 'igual',
      explicacion: 'Convierte la asignación en una sentencia, que se hace y ya está.',
    },
  ],
  recorridos: [
    {
      id: 'con-41-dentro',
      titulo: 'Del contenido viejo al nuevo',
      pasos: [
        {
          pieza: 'suma/contenido',
          texto: 'Se va al sitio de `x` y se saca una copia de lo que hay. Supón que es un 41.',
        },
        {
          pieza: 'suma/mas',
          texto: 'Se le suma 1. El 42 todavía no está en la memoria, y en `x` sigue habiendo un 41.',
        },
        { pieza: 'destino', texto: 'Se vuelve al sitio de `x`, esta vez para escribir.' },
        { pieza: 'igual', texto: 'Se guarda el 42. El 41 ya no está en ninguna parte.' },
      ],
    },
  ],
  fuentes: [
    { recurso: C23, lugar: '§6.3.2.1 y §6.5.17.1' },
    { recurso: STRACHEY, lugar: '§2.1 y §2.2' },
  ],
};

export default diseccion;
