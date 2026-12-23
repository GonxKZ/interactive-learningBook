import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'cancelacion-catastrofica',
  nombre: 'cancelación catastrófica',
  ingles: 'catastrophic cancellation',
  variantes: ['cancelaciones catastróficas', 'catastrophic cancellation'],
  necesidad:
    'Una cuenta con todos los datos buenos hasta la tercera cifra da un resultado que no tiene ninguna buena. Hay que saber en qué línea ha pasado.',
  definicion:
    'Pérdida de cifras significativas al restar dos números casi iguales que ya traían error de [[redondeo]]. La resta borra las cifras que coinciden y deja solo las que estaban equivocadas.',
  frontera:
    'La resta no suele tener la culpa. Si uno de los números no pasa del doble del otro, ni siquiera redondea. El error lo cometieron las operaciones anteriores. Cuando los dos números son exactos la cancelación es benigna y el resultado también es bueno.',
  falsosAmigos: [
    {
      palabra: 'cancelación',
      idioma: 'es',
      aclaracion:
        'Que se anulen términos en el papel es lo contrario de un problema: la fórmula queda más corta y hay menos redondeos.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'condicionamiento',
      vinculo: 'presupone',
      explicacion:
        'Restar dos números muy parecidos es un problema mal condicionado, y cualquier error de los datos crece.',
    },
    {
      termino: 'redondeo',
      vinculo: 'presupone',
      explicacion: 'Si las operaciones anteriores no hubieran redondeado, no habría error que enseñar.',
    },
  ],
  citas: [{ recurso: 'goldberg-1991-floating-point', lugar: '«Cancellation», p. 180 a 182' }],
});
