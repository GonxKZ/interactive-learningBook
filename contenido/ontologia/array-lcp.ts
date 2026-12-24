import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'array-lcp',
  nombre: 'array LCP',
  ingles: 'LCP array',
  variantes: ['LCP', 'prefijo común más largo', 'longest common prefix'],
  necesidad:
    'En el array de sufijos, dos vecinos suelen empezar igual, y saber hasta dónde evita volver a comparar.',
  definicion:
    'Para cada puesto de un [[array-de-sufijos|array de sufijos]], cuántas letras comparten al empezar su final y el del puesto anterior.',
  frontera:
    'Solo habla de vecinos. Lo que comparten dos finales que no lo son es el menor de los números que hay entre los dos.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    { termino: 'array-de-sufijos', vinculo: 'presupone', explicacion: 'Sin el orden no hay vecinos.' },
    {
      termino: 'arbol-radix',
      vinculo: 'se-distingue-de',
      explicacion:
        'Con el orden y lo que comparten los vecinos se puede dibujar el árbol, y no hace falta guardarlo.',
    },
  ],
  citas: [
    { recurso: 'mit-6851-lec16', lugar: '§4.1 y §4.2, pp. 7-9' },
    { recurso: 'jhu-langmead-2015-sa', lugar: 'pp. 23-24' },
  ],
});
