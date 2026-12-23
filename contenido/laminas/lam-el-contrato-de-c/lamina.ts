import type { Pieza } from '#dominio/anatomia/anatomia.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import type { Cita } from '#dominio/compartido/identificadores.ts';

const N3220 = '04-especificacion-2024-wg14-c23-n3220';
const NO_CABE: Cita = { recurso: N3220, lugar: '§6.5.1, párr. 5' };
const INDEFINIDO: Cita = { recurso: N3220, lugar: '§3.5.3' };
const FUNCIONES: Cita = { recurso: '04-guia_curso-2010-regehr-ub', lugar: '«Type 2 Functions»' };

const SEGUN = 'Clang 21.1.8 en x86-64, según `ejemplos/comportamiento-indefinido/desborda`';

/** Lo que contesta una traducción cuando le dan el mayor de los `int`. */
const conElMayor = (valor: string): Pick<Pieza, 'cifras'> => ({
  cifras: [{ nombre: 'Con el mayor de los `int`', valor, categoria: 'observacion', matiz: SEGUN }],
});

const lamina: Lamina = {
  id: 'lam-el-contrato-de-c',
  titulo: 'El contrato de una función de C',
  pregunta: '¿Qué tiene que respetar quien traduce `x + 1 > x`?',
  omite: [
    'Los enteros sin signo, que dan la vuelta porque la norma lo dice.',
    'Las otras cosas que se tienen que conservar, como lo que se escribe en la pantalla.',
    'Lo que hace GCC, que contesta 1 también sin optimizar.',
  ],
  fuentes: [NO_CABE, INDEFINIDO, FUNCIONES],
  piezas: [
    {
      id: 'programa',
      padre: null,
      nombre: 'El programa',
      categoria: 'ilustracion',
      queEs: '`bool crece(int x) { return x + 1 > x; }`',
      porQue: 'Es lo que han escrito, y lo único que ve el compilador.',
      sinElla: 'No habría nada que traducir.',
    },
    {
      id: 'maquina',
      padre: null,
      nombre: 'La máquina abstracta',
      categoria: 'norma',
      queEs: 'La que describe la norma, que hace el programa paso a paso.',
      porQue: 'Dice qué tiene que verse. No existe, y nadie está obligado a imitarla por dentro.',
      sinElla: 'No habría con qué comparar una traducción.',
      cita: { recurso: N3220, lugar: '§5.1.2.4' },
    },
    {
      id: 'maquina/caben',
      padre: 'maquina',
      nombre: 'Los que caben',
      categoria: 'norma',
      queEs: 'Todos los `int` menos el mayor. La respuesta es 1.',
      porQue: 'La suma cabe, y es mayor que `x`. Aquí la norma manda.',
      cita: FUNCIONES,
    },
    {
      id: 'maquina/el-mayor',
      padre: 'maquina',
      nombre: 'El mayor',
      categoria: 'norma',
      queEs: '2\u202f147\u202f483\u202f647. No hay respuesta.',
      porQue: 'La suma no cabe en un `int`, y para ese caso la norma no pide nada.',
      termino: 'comportamiento-indefinido',
      cita: NO_CABE,
    },
    {
      id: 'sin-optimizar',
      padre: null,
      nombre: 'La traducción de Clang con `-O0`',
      categoria: 'implementacion',
      queEs: 'Suma y compara.',
      porQue: 'Traduce cada operación por separado, sin preguntarse para qué sirve.',
      sinElla: 'Faltaría una de las dos traducciones que se comparan.',
      ...conElMayor('0'),
    },
    {
      id: 'sin-optimizar/suma',
      padre: 'sin-optimizar',
      nombre: 'La suma del procesador',
      categoria: 'observacion',
      queEs: '`add` da la vuelta y sale el menor de los `int`.',
      porQue: 'Es lo que hace un x86 con cualquier suma. El 0 viene de aquí, y no de C.',
    },
    {
      id: 'optimizada',
      padre: null,
      nombre: 'La traducción de Clang con `-O2`',
      categoria: 'implementacion',
      queEs: 'Devuelve 1 sin mirar `x`.',
      porQue: 'En el único caso que la norma define, la respuesta es siempre esa.',
      sinElla: 'Faltaría la otra traducción.',
      ...conElMayor('1'),
    },
    {
      id: 'con-otra-regla',
      padre: null,
      nombre: 'La traducción con `-O2 -fwrapv`',
      categoria: 'implementacion',
      queEs: 'Compara `x` con el mayor de los `int`.',
      porQue:
        'La opción promete que la suma da la vuelta. El caso que faltaba tiene ya una respuesta, y es 0.',
      sinElla: 'No se vería que lo que cambia es la regla.',
      cita: { recurso: '06-2026-gcc-using-gnu-compiler-collection', lugar: '§3.18, «-fwrapv»' },
      ...conElMayor('0'),
    },
  ],
  relaciones: [
    {
      tipo: 'describe',
      desde: 'maquina',
      hacia: 'programa',
      explicacion: 'Dice qué significa cada operación.',
    },
    {
      tipo: 'controla',
      desde: 'maquina/caben',
      hacia: 'sin-optimizar',
      explicacion: 'Tiene que dar 1 con todos ellos, y lo da.',
    },
    {
      tipo: 'controla',
      desde: 'maquina/caben',
      hacia: 'optimizada',
      explicacion: 'Esta también da 1 con todos. Las dos valen.',
    },
    {
      tipo: 'alimenta',
      desde: 'sin-optimizar/suma',
      hacia: 'sin-optimizar',
      explicacion: 'Lo que contesta con el mayor es lo que haga esta instrucción.',
    },
    {
      tipo: 'compite',
      desde: 'sin-optimizar',
      hacia: 'optimizada',
      explicacion: 'Solo dan cosas distintas en el caso sin requisitos.',
    },
    {
      tipo: 'transforma',
      desde: 'maquina/el-mayor',
      hacia: 'con-otra-regla',
      explicacion: 'Aquí la respuesta la pone el manual del compilador.',
    },
  ],
  recorridos: [
    {
      id: 'quien-manda',
      titulo: 'Quién decide cada respuesta',
      pasos: [
        { pieza: 'programa', texto: 'La pregunta parece tener una sola respuesta.' },
        { pieza: 'maquina/caben', texto: 'Casi siempre la tiene, y es 1.' },
        { pieza: 'maquina/el-mayor', texto: 'Queda un número para el que la norma no dice nada.' },
        { pieza: 'sin-optimizar/suma', texto: 'Una traducción deja que decida el procesador.' },
        {
          pieza: 'optimizada',
          texto: 'La otra se olvida de ese número. Las dos cumplen lo que se les pide.',
        },
      ],
    },
  ],
};

export default lamina;
