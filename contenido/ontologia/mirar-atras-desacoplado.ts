import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'mirar-atras-desacoplado',
  nombre: 'mirar atrás sin esperar el prefijo',
  ingles: 'decoupled look-back',
  variantes: ['decoupled look-back', 'decoupled lookback', 'mirar atrás desacoplado'],
  necesidad:
    'Si cada bloque espera a que el anterior sepa su prefijo, el aviso tiene que recorrer la cola entera de uno en uno, y la GPU se pasa el rato esperando.',
  definicion:
    'Manera de calcular prefijos en un solo recorrido. Cada bloque publica la suma de su trozo en cuanto la tiene, sin saber lo que hay delante, y después va leyendo las fichas de los anteriores y sumándolas hasta dar con una que ya tenga el prefijo.',
  frontera:
    'A cambio de no esperar, varios bloques suman las mismas fichas. Y necesita que todos los trozos anteriores al suyo estén ya en marcha, que se consigue dándoles número en el orden en que empiezan.',
  falsosAmigos: [
    {
      palabra: 'look-back',
      idioma: 'en',
      aclaracion:
        'En las expresiones regulares, *look-behind* mira el texto anterior. Aquí se miran los resultados de otros bloques.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'suma-de-prefijos-paralela',
      vinculo: 'se-distingue-de',
      explicacion: 'Es una de las maneras de calcularla, la que menos datos mueve.',
    },
  ],
  citas: [{ recurso: '17-2016-merrill-garland-decoupled-lookback-scan', lugar: '§4.1, p. 5' }],
});
