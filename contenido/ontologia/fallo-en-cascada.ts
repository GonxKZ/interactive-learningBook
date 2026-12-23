import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'fallo-en-cascada',
  nombre: 'fallo en cascada',
  ingles: 'cascading failure',
  variantes: ['fallos en cascada', 'en cascada'],
  necesidad:
    'Un servicio con diez servidores no se cae porque se estropee uno. A veces se cae porque los otros nueve se quedan con su trabajo.',
  definicion:
    'Fallo que hace más probables otros iguales y que por eso crece solo. Lo habitual es que la carga del que cae pase a los que quedan, que se sobrecargan y caen también.',
  frontera:
    'Quitar lo que lo empezó no lo para, porque ya se alimenta de sí mismo. Si todos los servidores se caen a la vez por un mismo error de programación, es un fallo común a todos y no una cascada.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'fallo-parcial',
      vinculo: 'presupone',
      explicacion: 'Empieza cuando una parte falla y las demás siguen.',
    },
    {
      termino: 'descarte-de-carga',
      vinculo: 'se-distingue-de',
      explicacion: 'Es lo que se hace para que no empiece.',
    },
  ],
  citas: [
    {
      recurso: '16_lib_2016_google_sre_22_addressing_cascading_failures',
      lugar: '«Addressing Cascading Failures»',
    },
  ],
});
