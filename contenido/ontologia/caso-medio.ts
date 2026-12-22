import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'caso-medio',
  nombre: 'caso medio',
  ingles: 'average case',
  variantes: ['average case'],
  necesidad:
    'El peor caso puede ser tan raro que nadie lo vea nunca, y entonces no dice mucho de lo que se espera el que usa el programa.',
  definicion:
    'Promedio de lo que cuestan todas las entradas de un mismo tamaño, contando cada una tantas veces como se espera que aparezca.',
  frontera:
    'Sin decir cómo se reparten las entradas no significa nada. La media de buscar en mil casillas es 500,5 si se pide cada una igual de a menudo, y unas 100 si nueve de cada diez veces se pide una de las cien primeras y la otra, una de las demás.',
  falsosAmigos: [
    {
      palabra: 'caso normal',
      idioma: 'es',
      aclaracion:
        'La media puede no parecerse a ninguna entrada. Si la mitad cuestan 1 y la otra mitad 1000, la media es 500,5 y ninguna cuesta eso.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'caso-peor',
      vinculo: 'se-distingue-de',
      explicacion: 'El peor caso vale para cualquier reparto de las entradas, y por eso promete más.',
    },
  ],
  citas: [
    {
      recurso: 'shaffer-2013-dsa-cpp-3ed',
      lugar: '§3.2',
    },
  ],
});
