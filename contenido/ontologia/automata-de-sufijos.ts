import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'automata-de-sufijos',
  nombre: 'autómata de sufijos',
  ingles: 'suffix automaton',
  variantes: ['autómatas de sufijos', 'SAM', 'DAWG'],
  necesidad:
    'Todos los trozos distintos de un texto pueden ser casi tantos como parejas de letras, y muchos se comportan igual.',
  definicion:
    'El [[automata-finito|autómata]] más pequeño que acepta todos los finales de un texto y nada más. Desde el primer estado se puede leer cualquier trozo, y si en algún punto no hay flecha, ese trozo no está.',
  frontera:
    'Con n letras tiene como mucho 2n − 1 estados y 3n − 4 flechas. Dice si un trozo está y no en qué sitio, salvo que se apunte en cada estado.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'automata-finito',
      vinculo: 'es-un',
      explicacion: 'Los estados son grupos de trozos que acaban en los mismos sitios.',
    },
    {
      termino: 'array-de-sufijos',
      vinculo: 'alternativa-a',
      explicacion: 'El array ocupa menos y sus búsquedas dependen de lo que mida el texto.',
    },
  ],
  citas: [
    {
      recurso: 'cpalg-2026-suffix_automaton',
      lugar: '«Definition of a suffix automaton» y «Number of states»',
    },
  ],
});
