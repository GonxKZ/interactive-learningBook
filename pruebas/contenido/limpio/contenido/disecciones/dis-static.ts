import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

export default {
  id: 'dis-static',
  titulo: 'static int cuenta;',
  pregunta: '¿Qué cambia static?',
  texto: 'static int cuenta;',
  gramatica: 'declaración',
  tramos: {
    especificador: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 6 }],
    nombre: [{ linea: 1, columna: 12, lineaFinal: 1, columnaFinal: 16 }],
  },
  seLee: 'Una variable que vive todo el programa.',
  fuentes: [{ recurso: 'r-c23', lugar: '§6.2.4' }],
  piezas: [
    {
      id: 'especificador',
      padre: null,
      nombre: 'static',
      categoria: 'norma',
      queEs: 'Un especificador de almacenamiento.',
      porQue: 'Fija la duración.',
    },
    {
      id: 'nombre',
      padre: null,
      nombre: 'cuenta',
      categoria: 'norma',
      queEs: 'El nombre de la variable.',
      porQue: 'Para poder usarla.',
    },
  ],
  relaciones: [
    {
      tipo: 'controla',
      desde: 'especificador',
      hacia: 'nombre',
      explicacion: 'Dice cuánto dura la variable.',
    },
  ],
  recorridos: [
    {
      id: 'leer',
      titulo: 'De izquierda a derecha',
      pasos: [
        { pieza: 'especificador', texto: 'Primero, cuánto dura.' },
        { pieza: 'nombre', texto: 'Después, cómo se llama.' },
      ],
    },
  ],
} satisfies Diseccion;
