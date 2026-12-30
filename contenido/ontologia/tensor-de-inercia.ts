import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'tensor-de-inercia',
  nombre: 'tensor de inercia',
  ingles: 'inertia tensor',
  variantes: ['tensores de inercia', 'inertia tensors'],
  necesidad:
    'Hacer girar un libro cuesta más o menos según alrededor de qué eje, y ese eje cambia de sitio mientras el libro da vueltas.',
  definicion:
    'Matriz de 3 × 3 que, multiplicada por la velocidad de giro, da el momento angular. Dice cuánto se resiste un cuerpo a girar alrededor de cada eje. En los ejes del propio cuerpo no cambia, y desde el mundo cambia al girar.',
  frontera:
    'En un plano se queda en un número. No depende de dónde esté el cuerpo, solo de su forma, de cómo se reparte su masa y de hacia dónde mira.',
  falsosAmigos: [
    {
      palabra: 'tensor',
      idioma: 'en',
      aclaracion:
        'En aprendizaje automático se llama así a un array de varias dimensiones. Aquí es una matriz que cambia de una manera concreta cuando se gira el sistema de ejes.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'cuaternion',
      vinculo: 'presupone',
      explicacion: 'Para pasarlo de los ejes del cuerpo a los del mundo hace falta la orientación.',
    },
  ],
  citas: [{ recurso: '15_pap_1997_baraff_rigid_body_simulation_1_unconstrained', lugar: '§2.10' }],
});
