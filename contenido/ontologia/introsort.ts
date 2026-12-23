import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'introsort',
  nombre: 'introsort',
  ingles: 'introsort',
  variantes: ['introsorts', 'introspective sort'],
  necesidad:
    'A quicksort casi siempre le sale bien, y una biblioteca tiene que prometer algo también para la vez que le sale mal.',
  definicion:
    '[[quicksort]] que cuenta cuántas veces ha partido. Si pasa de un límite, termina ese trozo con [[heapsort]]. Los trozos pequeños los deja para una ordenación por inserción.',
  frontera: 'En el peor caso hace del orden de n log n comparaciones, como heapsort. No es estable.',
  falsosAmigos: [
    {
      palabra: 'introselect',
      idioma: 'en',
      aclaracion: 'La misma idea para encontrar un solo elemento, sin ordenar los demás.',
    },
  ],
  lenguajes: {
    c: {
      como: 'La norma no dice qué algoritmo usa `qsort`, y ha cambiado de una versión a otra de glibc.',
    },
    cpp: {
      como: 'Es lo que hay dentro de `std::sort` en libstdc++. La norma no obliga a que sea este.',
      codigo: 'std::sort(v.begin(), v.end());',
    },
    java: {
      como: '`Arrays.sort` con enteros es un quicksort de dos pivotes que también tiene heapsort de reserva.',
    },
    python: {
      como: 'No lo usa. `sort` tiene que ser estable, y mezcla tramos.',
    },
    rust: {
      como: '`sort_unstable` viene de esta familia, y además mira cómo llegan los datos.',
      codigo: 'v.sort_unstable();',
    },
    cuda: {
      como: 'No se usa. En una GPU se ordena por cifras o por mezcla.',
    },
  },
  vecinos: [
    {
      termino: 'quicksort',
      vinculo: 'se-implementa-con',
      explicacion: 'Hace casi todo el trabajo.',
    },
    {
      termino: 'heapsort',
      vinculo: 'se-implementa-con',
      explicacion: 'Entra cuando las particiones salen mal.',
    },
  ],
  citas: [
    {
      recurso: '08-spec-2026-eel-alg-sorting',
      lugar: '§26.8.2.1, párr. 5',
    },
  ],
});
