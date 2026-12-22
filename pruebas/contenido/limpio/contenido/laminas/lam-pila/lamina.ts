import type { Lamina } from '#dominio/anatomia/lamina.ts';

export default {
  id: 'lam-pila',
  titulo: 'La pila de llamadas',
  pregunta: '¿Dónde viven las variables locales?',
  omite: ['Los registros que se guardan al llamar.'],
  fuentes: [{ recurso: 'r-c23', lugar: '§6.2.4' }],
  piezas: [
    {
      id: 'pila',
      padre: null,
      nombre: 'Pila',
      categoria: 'ilustracion',
      termino: 'pila',
      capitulo: 'ambito',
      queEs: 'La zona de memoria de las llamadas.',
      porQue: 'Para que cada llamada tenga su sitio.',
    },
    {
      id: 'marco',
      padre: 'pila',
      nombre: 'Marco',
      categoria: 'abi',
      queEs: 'Lo que ocupa una llamada.',
      porQue: 'Para guardar sus variables.',
      hito: 'ms-1960-algol',
    },
  ],
  relaciones: [{ tipo: 'posee', desde: 'pila', hacia: 'marco', explicacion: 'La pila guarda los marcos.' }],
  recorridos: [
    {
      id: 'llamar',
      titulo: 'Una llamada',
      pasos: [
        { pieza: 'pila', texto: 'La pila tiene sitio libre encima.' },
        { pieza: 'marco', texto: 'La llamada ocupa el suyo.' },
      ],
    },
  ],
} satisfies Lamina;
