import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'error-relativo',
  nombre: 'error relativo',
  ingles: 'relative error',
  variantes: ['errores relativos'],
  necesidad:
    'Equivocarse en un metro al medir una carretera no es lo mismo que equivocarse en un metro al medir una mesa. Hace falta una medida que tenga en cuenta el tamaño de lo que se mide.',
  definicion:
    'Distancia entre un valor aproximado y el exacto, partida por el valor absoluto del exacto. No tiene unidades y se puede dar en tanto por ciento.',
  frontera:
    'No está definido si el valor exacto es 0, y cerca de 0 se vuelve enorme aunque el error absoluto sea pequeño. En coma flotante, el redondeo de un número normal tiene un error relativo que no pasa de 2⁻ᵖ, con p cifras de significando. Con los [[subnormal|subnormales]] esa garantía se pierde.',
  falsosAmigos: [
    {
      palabra: 'error absoluto',
      idioma: 'es',
      aclaracion:
        'Es la distancia sin dividir, en las unidades de lo que se mide. Uno puede ser grande y el otro pequeño.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'ulp',
      vinculo: 'se-distingue-de',
      explicacion:
        'La ulp cuenta números del formato, y dentro de una misma ventana el mismo error relativo son más o menos ulps según el sitio.',
    },
    {
      termino: 'epsilon-de-maquina',
      vinculo: 'presupone',
      explicacion: 'Su mitad es el mayor error relativo de un redondeo.',
    },
  ],
  citas: [{ recurso: 'goldberg-1991-floating-point', lugar: '«Relative Error and Ulps», p. 176 a 178' }],
});
