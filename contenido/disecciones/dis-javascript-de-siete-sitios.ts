import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const HISTORIA = '05-2020-wirfsbrock-eich-hopl4-javascript-first-20-years';

const texto = `function Particula(masa) {
  this.masa = masa;
}
Particula.prototype.acelera = function (fuerza) {
  return fuerza / this.masa;
};

var masas = [2, 4];
masas.push(8);
for (var i = 0; i < masas.length; i++) {
  var una = new Particula(masas[i]);
  console.log(una.acelera(16), 64 >>> i);
}
`;

const diseccion: Diseccion = {
  id: 'dis-javascript-de-siete-sitios',
  titulo: 'De dónde vino cada cosa',
  pregunta: '¿Qué parte de estas líneas es de JavaScript?',
  gramatica: 'javascript',
  texto,
  seLee: 'Define cómo se hace una partícula y cómo acelera, y prueba con tres.',
  tramos: {
    awk: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 9 }],
    este: [
      { linea: 2, columna: 3, lineaFinal: 2, columnaFinal: 7 },
      { linea: 5, columna: 19, lineaFinal: 5, columnaFinal: 23 },
    ],
    prototipo: [{ linea: 4, columna: 11, lineaFinal: 4, columnaFinal: 20 }],
    valor: [{ linea: 4, columna: 31, lineaFinal: 4, columnaFinal: 48 }],
    corchetes: [{ linea: 8, columna: 13, lineaFinal: 8, columnaFinal: 19 }],
    push: [{ linea: 9, columna: 7, lineaFinal: 9, columnaFinal: 11 }],
    bucle: [{ linea: 10, columna: 1, lineaFinal: 10, columnaFinal: 39 }],
    desplaza: [{ linea: 12, columna: 35, lineaFinal: 12, columnaFinal: 38 }],
  },
  piezas: [
    {
      id: 'awk',
      padre: null,
      nombre: '`function`',
      categoria: 'observacion',
      queEs: 'La palabra con la que se declara una función.',
      porQue: 'Está copiada de AWK, un lenguaje para tratar textos línea a línea.',
      cita: { recurso: HISTORIA, lugar: '§3.1, p. 12' },
    },
    {
      id: 'este',
      padre: null,
      nombre: '`this`',
      categoria: 'observacion',
      queEs: 'El objeto con el que se está trabajando.',
      porQue:
        'Viene de Java, que lo había tomado de C++. En JavaScript depende de cómo se llame a la función, y eso ya no es de ninguno de los dos.',
      sinElla: 'La función no sabría qué partícula tiene que mover.',
      cita: { recurso: HISTORIA, lugar: '§2.2, p. 9' },
    },
    {
      id: 'prototipo',
      padre: null,
      nombre: '`prototype`',
      categoria: 'observacion',
      queEs: 'El objeto en el que se buscan los métodos que una partícula no tiene.',
      porQue:
        'Eich admiraba Self, donde no hay clases y un objeto delega en otro. Aquí se llega dando un rodeo por la función que los crea.',
      sinElla: 'Habría que guardar una copia de `acelera` en cada partícula.',
      cita: { recurso: HISTORIA, lugar: '§2.2, p. 8, y §3.3, p. 17' },
    },
    {
      id: 'valor',
      padre: null,
      nombre: '`= function (fuerza) …`',
      categoria: 'observacion',
      queEs: 'Una función que se guarda como si fuera un dato.',
      porQue:
        'Era lo que más le atraía de Scheme. Escribirla así, sin nombre, no dio tiempo en los diez días, y llegó en JavaScript 1.2.',
      sinElla: 'No habría métodos, porque en JavaScript un método es una función guardada en un objeto.',
      cita: { recurso: HISTORIA, lugar: '§2.2, p. 9, y §5, p. 29' },
    },
    {
      id: 'corchetes',
      padre: null,
      nombre: '`[2, 4]`',
      categoria: 'observacion',
      queEs: 'Un array escrito con sus elementos.',
      porQue:
        'Se inspira en las listas de Python. Antes había que crearlo vacío y rellenar las casillas de una en una.',
      cita: { recurso: HISTORIA, lugar: '§5, p. 29' },
    },
    {
      id: 'push',
      padre: null,
      nombre: '`push`',
      categoria: 'observacion',
      queEs: 'Añade un elemento al final.',
      porQue:
        'Está hecho sobre la función de Perl que se llama igual, como `pop`, `shift`, `unshift` y `splice`.',
      cita: { recurso: HISTORIA, lugar: '§5, p. 28' },
    },
    {
      id: 'bucle',
      padre: null,
      nombre: '`for`',
      categoria: 'observacion',
      queEs: 'El bucle de siempre, con sus tres partes.',
      porQue: 'Las sentencias se tomaron de C. Era también la manera de que pareciera Java.',
      cita: { recurso: HISTORIA, lugar: '§3.1, p. 11' },
    },
    {
      id: 'desplaza',
      padre: null,
      nombre: '`>>>`',
      categoria: 'observacion',
      queEs: 'Desplaza los bits a la derecha y rellena con ceros.',
      porQue: 'Es de Java. Allí hacía falta porque no hay enteros sin signo.',
      cita: { recurso: HISTORIA, lugar: '§3.1, p. 13' },
    },
  ],
  relaciones: [
    {
      tipo: 'equivale',
      desde: 'awk',
      hacia: 'valor',
      explicacion:
        'Es la misma palabra, con nombre y sin él. Con nombre es de los diez días de mayo. Sin él llegó después.',
    },
    {
      tipo: 'necesita',
      desde: 'prototipo',
      hacia: 'valor',
      explicacion:
        'Lo que se deja en el prototipo es una función, para que la encuentren todas las partículas.',
    },
    {
      tipo: 'necesita',
      desde: 'valor',
      hacia: 'este',
      explicacion: 'El método es uno solo, y `this` le dice con qué partícula lo han llamado.',
    },
    {
      tipo: 'transforma',
      desde: 'push',
      hacia: 'corchetes',
      explicacion: 'Le añade un 6 al array que se ha escrito con sus elementos.',
    },
    {
      tipo: 'alimenta',
      desde: 'corchetes',
      hacia: 'bucle',
      explicacion: 'El bucle recorre los números del array.',
    },
    {
      tipo: 'controla',
      desde: 'bucle',
      hacia: 'desplaza',
      explicacion: 'El número de vuelta es también el número de sitios que se mueven los bits.',
    },
  ],
  recorridos: [
    {
      id: 'por-fechas',
      titulo: 'En el orden en que llegaron',
      pasos: [
        {
          pieza: 'awk',
          texto:
            'Mayo de 1995. En los diez días ya se podía declarar una función con nombre, con la palabra de AWK.',
        },
        {
          pieza: 'este',
          texto:
            'También de esos días. Se tomó de Java para que una función supiera sobre qué objeto trabaja.',
        },
        {
          pieza: 'prototipo',
          texto:
            'La idea estaba desde el principio, pero no dio tiempo a que un programa pudiera tocarla. Es de la versión 1.1, de agosto de 1996.',
        },
        {
          pieza: 'valor',
          texto:
            'La función sin nombre es de la 1.2. Hasta entonces había que declararla aparte y guardarla después.',
        },
        { pieza: 'corchetes', texto: 'También de la 1.2, mirando a Python.' },
        { pieza: 'push', texto: 'Y también, mirando a Perl.' },
      ],
    },
  ],
  fuentes: [{ recurso: HISTORIA, lugar: '§2.2, §3.1, §3.3 y §5' }],
};

export default diseccion;
