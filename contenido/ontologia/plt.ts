import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'plt',
  nombre: 'PLT',
  ingles: 'procedure linkage table',
  variantes: ['tabla de enlazado de procedimientos', 'procedure linkage table'],
  necesidad:
    'Un `call` lleva dentro la distancia a la que salta, y la de una función de otro archivo no se sabe al enlazar. Cambiar el `call` después obligaría a tener una copia del código por proceso.',
  definicion:
    'Lista de trozos de código muy cortos, uno por cada función de fuera que se llama. El `call` va al trozo, y el trozo salta a la dirección que haya en una casilla de la [[got|GOT]].',
  frontera:
    'Solo hace falta para lo que puede estar en otro archivo. Si la función acaba en el mismo ejecutable, el enlazador escribe la distancia hasta ella y la parada sobra. Y se puede prescindir de ella del todo con `-fno-plt`, que pone el salto indirecto en cada llamada.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    { termino: 'got', vinculo: 'presupone', explicacion: 'Sin la casilla no sabría a dónde saltar.' },
    {
      termino: 'enlazado-dinamico',
      vinculo: 'parte-de',
      explicacion: 'Es la mitad que se ejecuta. La otra son las tablas.',
    },
  ],
  citas: [
    { recurso: 'system-v-2025-amd64-psabi', lugar: '§5.2, fig. 5.2' },
    { recurso: '06-2021-maskray-all-about-plt', lugar: 'principio' },
  ],
});
