import type { Termino } from '#dominio/ontologia/termino.ts';

export default {
  id: 'pila',
  nombre: 'pila',
  ingles: 'stack',
  variantes: [],
  necesidad: 'Cada llamada necesita sitio para sus variables.',
  definicion: 'Zona de [[memoria]] que crece con cada llamada y decrece al volver.',
  frontera: 'No es el montículo.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [{ termino: 'memoria', vinculo: 'presupone', explicacion: 'La pila es una parte de la memoria.' }],
  citas: [{ recurso: 'r-cpp23', lugar: '§6.7.5.4' }],
} satisfies Termino;
