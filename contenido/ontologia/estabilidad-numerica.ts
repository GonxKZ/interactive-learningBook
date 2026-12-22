import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'estabilidad-numerica',
  nombre: 'estabilidad numérica',
  ingles: 'numerical stability',
  variantes: ['numéricamente estable', 'numéricamente inestable', 'algoritmo inestable'],
  necesidad:
    'De dos fórmulas equivalentes en el papel, una da un buen resultado y la otra, una barbaridad con los mismos datos.',
  definicion:
    'Propiedad de un algoritmo cuyo resultado es la solución exacta de un problema muy parecido al que se le dio. Un algoritmo inestable añade errores propios, mucho mayores que los que venían en los datos.',
  frontera:
    'Un algoritmo estable puede dar un mal resultado si el problema tiene mal [[condicionamiento]]. Lo que se le pide es que no lo empeore. Y no es sí o no para siempre: sumar en fila es estable con unos miles de números en `float` y deja de serlo con millones. También se llama inestable a una regla que hace crecer los errores de un paso al siguiente, aunque cumpla esta definición.',
  falsosAmigos: [
    {
      palabra: 'ordenación estable',
      idioma: 'es',
      aclaracion:
        'Una ordenación es estable si deja en el orden que traían los elementos que empatan. No tiene que ver con el redondeo.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'condicionamiento',
      vinculo: 'se-distingue-de',
      explicacion: 'Uno habla del algoritmo y otro del problema. El error final depende de los dos.',
    },
    {
      termino: 'cota-de-error',
      vinculo: 'presupone',
      explicacion: 'Que un algoritmo es estable se demuestra con una cota.',
    },
  ],
  citas: [
    { recurso: '17-2025-eijkhout-intro-hpc-vol1', lugar: '§3.6.3, p. 177 a 179' },
    { recurso: 'goldberg-1991-floating-point', lugar: 'p. 181 y 182' },
  ],
});
