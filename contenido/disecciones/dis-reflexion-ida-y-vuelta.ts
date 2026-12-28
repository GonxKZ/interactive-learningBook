import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const n5050 = (lugar: string) => ({ recurso: '07-spec-2026-wg21-cpp26-n5050', lugar });
const p2996 = (lugar: string) => ({ recurso: '08-paper-2025-childers-p2996r13-reflection', lugar });

const texto = `constexpr std::meta::info cual = ^^Particula::masa;
p.[:cual:] = 8;
`;

const diseccion: Diseccion = {
  id: 'dis-reflexion-ida-y-vuelta',
  titulo: 'Del nombre al valor, y del valor al campo',
  pregunta: '¿Qué parte de estas dos líneas queda en el programa cuando se ejecuta?',
  gramatica: 'cpp',
  texto,
  seLee:
    'Guarda en `cual` cuál de los campos de `Particula` es `masa`. Después, en la partícula `p`, pon un 8 en el campo que diga `cual`.',
  tramos: {
    ida: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 52 }],
    'ida/constexpr': [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 10 }],
    'ida/info': [{ linea: 1, columna: 11, lineaFinal: 1, columnaFinal: 26 }],
    'ida/cual': [{ linea: 1, columna: 27, lineaFinal: 1, columnaFinal: 31 }],
    'ida/operador': [{ linea: 1, columna: 34, lineaFinal: 1, columnaFinal: 36 }],
    'ida/campo': [{ linea: 1, columna: 36, lineaFinal: 1, columnaFinal: 51 }],
    vuelta: [{ linea: 2, columna: 1, lineaFinal: 2, columnaFinal: 16 }],
    'vuelta/objeto': [{ linea: 2, columna: 1, lineaFinal: 2, columnaFinal: 2 }],
    'vuelta/empalme': [{ linea: 2, columna: 3, lineaFinal: 2, columnaFinal: 11 }],
    'vuelta/dentro': [{ linea: 2, columna: 5, lineaFinal: 2, columnaFinal: 9 }],
    'vuelta/ocho': [{ linea: 2, columna: 14, lineaFinal: 2, columnaFinal: 15 }],
  },
  piezas: [
    {
      id: 'ida',
      padre: null,
      nombre: 'La ida',
      categoria: 'norma',
      queEs: 'Una constante que representa un campo de la clase.',
      porQue: 'Con un valor se puede calcular, y con el nombre de un campo no.',
      cita: p2996('§3.1'),
    },
    {
      id: 'ida/constexpr',
      padre: 'ida',
      nombre: 'Al compilar',
      categoria: 'norma',
      queEs: 'Obliga a que el valor se sepa antes de que haya programa.',
      porQue: 'Un `info` no puede existir en otro momento.',
      sinElla: 'No compila. GCC 16.0.1 sugiere ponerlo.',
      cita: n5050('§6.9.1, párr. 12'),
    },
    {
      id: 'ida/info',
      padre: 'ida',
      nombre: 'El tipo de todos los reflejos',
      categoria: 'norma',
      queEs: 'Un tipo opaco, el mismo para una clase, un campo o un espacio de nombres.',
      porQue: 'Si mañana el lenguaje añade otra clase de cosa, este tipo sirve igual.',
      cita: p2996('§2.2'),
    },
    {
      id: 'ida/cual',
      padre: 'ida',
      nombre: 'El reflejo guardado',
      categoria: 'norma',
      queEs: 'Una constante corriente, con el nombre que se quiera.',
      porQue: 'A partir de aquí se puede pasar a una función o meter en una lista.',
    },
    {
      id: 'ida/operador',
      padre: 'ida',
      nombre: 'El operador de reflexión',
      categoria: 'norma',
      queEs: 'Convierte lo que tiene detrás en un `info`.',
      porQue: 'Es la entrada para todo lo que tiene nombre.',
      sinElla: '`Particula::masa` a secas sería intentar usar el campo, y falta la partícula.',
      cita: n5050('§7.6.2.10, párr. 1'),
    },
    {
      id: 'ida/campo',
      padre: 'ida',
      nombre: 'Lo que se refleja',
      categoria: 'norma',
      queEs: 'El campo, tal como está en la clase.',
      porQue: 'No es la masa de ninguna partícula. Todavía no hay ninguna.',
      cita: p2996('§4.1'),
    },
    {
      id: 'vuelta',
      padre: null,
      nombre: 'La vuelta',
      categoria: 'norma',
      queEs: 'Una asignación. Es `p.masa = 8;`.',
      porQue: 'El programa que se ejecuta solo tiene esto.',
      cita: p2996('§3.2'),
    },
    {
      id: 'vuelta/objeto',
      padre: 'vuelta',
      nombre: 'La partícula',
      categoria: 'norma',
      queEs: 'Un objeto que existe al ejecutar.',
      porQue: 'El campo es de la clase, y para escribir en él hace falta un objeto.',
    },
    {
      id: 'vuelta/empalme',
      padre: 'vuelta',
      nombre: 'El empalme',
      categoria: 'norma',
      queEs: 'Pone aquí el campo que representa la constante.',
      porQue: 'No busca ningún nombre ni mira permisos. Ya sabe qué campo es.',
      cita: n5050('§7.5.9, párr. 2.3'),
    },
    {
      id: 'vuelta/dentro',
      padre: 'vuelta',
      nombre: 'Qué se empalma',
      categoria: 'norma',
      queEs: 'Una cuenta que se hace al compilar. Aquí es solo leer la constante.',
      porQue: 'Podría ser una llamada a una función que eligiera el campo.',
      sinElla: 'No hay nada que empalmar.',
    },
    {
      id: 'vuelta/ocho',
      padre: 'vuelta',
      nombre: 'El valor',
      categoria: 'norma',
      queEs: 'El 8 que acaba en la memoria.',
      porQue: 'No tiene nada que ver con la reflexión. Es una asignación como otra.',
    },
  ],
  fuentes: [n5050('§7.6.2.10 y §7.5.9'), p2996('§3.1 y §3.2')],
  relaciones: [
    {
      tipo: 'traduce',
      desde: 'ida/operador',
      hacia: 'ida/campo',
      explicacion: 'Recibe un trozo de programa y da un valor que lo representa.',
    },
    {
      tipo: 'alimenta',
      desde: 'ida/campo',
      hacia: 'ida/cual',
      explicacion: 'Lo que se guarda es de qué campo se trata.',
    },
    {
      tipo: 'necesita',
      desde: 'ida/info',
      hacia: 'ida/constexpr',
      explicacion: 'Un valor de este tipo solo existe al compilar, y la variable tiene que ser `constexpr`.',
    },
    {
      tipo: 'describe',
      desde: 'ida/info',
      hacia: 'ida/cual',
      explicacion: 'Dice que es un reflejo, y no dice de qué.',
    },
    {
      tipo: 'alimenta',
      desde: 'ida/cual',
      hacia: 'vuelta/dentro',
      explicacion: 'La misma constante, leída una línea más abajo.',
    },
    {
      tipo: 'traduce',
      desde: 'vuelta/empalme',
      hacia: 'ida/campo',
      explicacion: 'Vuelve del valor a la cosa que representaba.',
    },
    {
      tipo: 'necesita',
      desde: 'vuelta/empalme',
      hacia: 'vuelta/dentro',
      explicacion: 'El compilador calcula lo de dentro antes de seguir leyendo la línea.',
    },
    {
      tipo: 'controla',
      desde: 'vuelta/dentro',
      hacia: 'vuelta',
      explicacion: 'Según lo que valga, la línea escribe en un campo o en otro.',
    },
    {
      tipo: 'precede',
      desde: 'ida',
      hacia: 'vuelta',
      explicacion: 'La primera línea acaba al compilar. La segunda se ejecuta.',
    },
    {
      tipo: 'posee',
      desde: 'vuelta/objeto',
      hacia: 'ida/campo',
      explicacion: 'Cada partícula tiene su propia masa.',
    },
    {
      tipo: 'alimenta',
      desde: 'vuelta/ocho',
      hacia: 'vuelta/objeto',
      explicacion: 'El 8 se guarda dentro de `p`.',
    },
  ],
  recorridos: [
    {
      id: 'el-camino-de-masa',
      titulo: 'El camino de `masa`',
      pasos: [
        { pieza: 'ida/campo', texto: 'Se empieza en el código, con el nombre de un campo.' },
        { pieza: 'ida/operador', texto: '`^^` lo convierte en un valor.' },
        { pieza: 'ida/cual', texto: 'El valor se guarda. Aquí se podría elegir otro.' },
        { pieza: 'vuelta/dentro', texto: 'El empalme lo lee, todavía al compilar.' },
        { pieza: 'vuelta/empalme', texto: 'Y lo cambia por el campo.' },
        {
          pieza: 'vuelta/objeto',
          texto: 'Lo que queda es escribir en la masa de `p`, que ya se hace al ejecutar.',
        },
      ],
    },
  ],
};

export default diseccion;
