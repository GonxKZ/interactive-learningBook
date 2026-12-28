import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const CPP26 = '07-spec-2026-wg21-cpp26-n5050';

const texto = `template <typename... Ts>
using Ultimo = Ts...[sizeof...(Ts) - 1];
`;

const diseccion: Diseccion = {
  id: 'dis-indexacion-de-paquete',
  titulo: 'El último tipo de un paquete',
  pregunta: '¿Qué tipo es `Ultimo<int, double, char>`?',
  gramatica: 'cpp',
  texto,
  seLee: 'Para unos tipos cualesquiera Ts, Ultimo es otro nombre del último de ellos.',
  tramos: {
    tipos: [{ linea: 1, columna: 11, lineaFinal: 1, columnaFinal: 25 }],
    nombre: [{ linea: 2, columna: 1, lineaFinal: 2, columnaFinal: 13 }],
    indexado: [{ linea: 2, columna: 16, lineaFinal: 2, columnaFinal: 40 }],
    'indexado/cuantos': [{ linea: 2, columna: 22, lineaFinal: 2, columnaFinal: 35 }],
    'indexado/menos-uno': [{ linea: 2, columna: 36, lineaFinal: 2, columnaFinal: 39 }],
  },
  piezas: [
    {
      id: 'tipos',
      padre: null,
      nombre: '`typename... Ts`',
      categoria: 'norma',
      queEs: 'Los tipos que se den, sean los que sean.',
      porQue: 'Los puntos van delante del nombre, y ahí juntan.',
      sinElla: 'No habría ningún paquete del que sacar nada.',
      termino: 'paquete-de-parametros',
      cita: { recurso: CPP26, lugar: '§13.7.4, párr. 1' },
    },
    {
      id: 'nombre',
      padre: null,
      nombre: '`using Ultimo`',
      categoria: 'norma',
      queEs: 'Da nombre al tipo que sale.',
      porQue: 'Con una plantilla delante, el nombre vale para cada lista de tipos.',
    },
    {
      id: 'indexado',
      padre: null,
      nombre: '`Ts...[ ]`',
      categoria: 'norma',
      queEs: 'Uno de los tipos del paquete.',
      porQue: 'Los puntos dicen que `Ts` es un paquete, y los corchetes, cuál se quiere.',
      sinElla: '`Ts[2]` no compila, porque `Ts` son varios.',
      detalle: [
        'Se puede usar donde vaya un tipo.',
        'Con el paquete vacío no hay último, y `Ultimo<>` no compila.',
      ],
      termino: 'indexacion-de-paquetes',
      cita: { recurso: CPP26, lugar: '§9.2.9.4' },
    },
    {
      id: 'indexado/cuantos',
      padre: 'indexado',
      nombre: '`sizeof...(Ts)`',
      categoria: 'norma',
      queEs: 'Cuántos tipos hay.',
      porQue: 'No mide bytes. Cuenta elementos, y se sabe al compilar.',
      cita: { recurso: CPP26, lugar: '§7.6.2.5' },
    },
    {
      id: 'indexado/menos-uno',
      padre: 'indexado',
      nombre: '`- 1`',
      categoria: 'norma',
      queEs: 'Se cuenta desde cero.',
      porQue: 'De tres elementos, el último es el 2.',
      sinElla: 'Se pediría uno que no existe, y el programa no compilaría.',
      cita: { recurso: CPP26, lugar: '§9.2.9.4, párr. 2' },
    },
  ],
  relaciones: [
    { tipo: 'alimenta', desde: 'tipos', hacia: 'indexado', explicacion: 'De ahí sale el tipo elegido.' },
    { tipo: 'controla', desde: 'indexado/cuantos', hacia: 'indexado', explicacion: 'Dice cuántos hay.' },
    {
      tipo: 'precede',
      desde: 'indexado/cuantos',
      hacia: 'indexado/menos-uno',
      explicacion: 'Se cuenta y después se resta.',
    },
    {
      tipo: 'equivale',
      desde: 'nombre',
      hacia: 'indexado',
      explicacion: 'Es el mismo tipo con otro nombre.',
    },
  ],
  recorridos: [
    {
      id: 'tres-tipos',
      titulo: '`Ultimo<int, double, char>`',
      pasos: [
        { pieza: 'tipos', texto: '`Ts` son tres tipos.' },
        { pieza: 'indexado/cuantos', texto: 'Son 3.' },
        { pieza: 'indexado/menos-uno', texto: 'El último es el 2.' },
        { pieza: 'indexado', texto: 'El tipo es `char`.' },
      ],
    },
  ],
  fuentes: [{ recurso: CPP26, lugar: '§7.5.5.4 y §9.2.9.4' }],
};

export default diseccion;
