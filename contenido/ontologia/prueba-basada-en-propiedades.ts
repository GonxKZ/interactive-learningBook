import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'prueba-basada-en-propiedades',
  nombre: 'prueba basada en propiedades',
  ingles: 'property-based testing',
  variantes: [
    'pruebas basadas en propiedades',
    'pruebas de propiedades',
    'property-based testing',
    'property testing',
  ],
  necesidad: 'Las pruebas escritas a mano solo cubren los casos en los que ha pensado quien las escribe.',
  definicion:
    'Escribir una regla que el programa debe cumplir con cualquier entrada, y dejar que una máquina la compruebe con muchas que se inventa.',
  frontera:
    'Que se cumpla en todas las que ha probado no demuestra que se cumpla siempre. Y una regla floja la cumple también un programa que está mal.',
  falsosAmigos: [
    {
      palabra: 'propiedad',
      idioma: 'es',
      aclaracion:
        'No es un dato de un objeto. Es una frase que tiene que ser cierta, como «ordenar dos veces es lo mismo que ordenar una».',
    },
  ],
  lenguajes: {
    c: {
      como: 'Bibliotecas como `theft`.',
    },
    cpp: {
      como: 'RapidCheck.',
    },
    java: {
      como: 'jqwik.',
    },
    python: {
      como: 'Hypothesis.',
    },
    rust: {
      como: '`proptest` y `quickcheck`.',
    },
    cuda: {
      noExiste: 'No hay ninguna propia. Se prueban desde el lado de C++.',
    },
  },
  vecinos: [
    {
      termino: 'oraculo-de-prueba',
      vinculo: 'presupone',
      explicacion: 'La regla dice si lo que sale está bien.',
    },
    {
      termino: 'caso-minimo',
      vinculo: 'se-distingue-de',
      explicacion: 'La regla encuentra un caso cualquiera, y encogerlo lo deja en uno pequeño.',
    },
  ],
  citas: [
    {
      recurso: '06-2000-claessen-hughes-quickcheck',
      lugar: '§1 y §2, pp. 1 y 2',
    },
  ],
});
