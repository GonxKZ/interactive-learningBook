import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

export default {
  id: 'dis-static',
  titulo: 'static int cuenta;',
  pregunta: '¿Qué cambia static?',
  texto: 'static int cuenta;',
  gramatica: 'declaración',
  tramos: { especificador: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 6 }] },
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
  ],
  relaciones: [],
  recorridos: [],
} satisfies Diseccion;
