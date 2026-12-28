import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'recurso-transitorio',
  nombre: 'recurso transitorio',
  ingles: 'transient resource',
  variantes: ['recursos transitorios', 'transient resource'],
  necesidad:
    'Casi todas las texturas intermedias de un fotograma sirven durante unos pocos pases, y reservarlas para siempre es pagar por memoria que casi nunca se usa.',
  definicion:
    'Textura o búfer que se crea, se usa y se olvida dentro de un mismo fotograma. Dos que no hacen falta a la vez pueden ocupar el mismo sitio.',
  frontera:
    'Lo que tiene que durar hasta el fotograma siguiente, como la imagen anterior, se trae de fuera y no comparte su memoria.',
  falsosAmigos: [
    {
      palabra: 'recurso',
      idioma: 'es',
      aclaracion: 'En las API de gráficos, un recurso es una textura o un búfer de la GPU.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'grafo-de-fotograma',
      vinculo: 'presupone',
      explicacion: 'Para saber cuándo deja de hacer falta hay que conocer el fotograma entero.',
    },
  ],
  citas: [{ recurso: '15_pap_2017_odonnell_framegraph_frostbite_gdc', lugar: 'pp. 21, 24 y 41–50' }],
});
