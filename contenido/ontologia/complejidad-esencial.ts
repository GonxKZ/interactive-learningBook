import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'complejidad-esencial',
  nombre: 'complejidad esencial',
  ingles: 'essential complexity',
  variantes: ['esencial'],
  necesidad:
    'Antes de intentar que un programa sea más sencillo hay que saber qué parte no se puede quitar, porque la ha pedido quien lo usa.',
  definicion:
    'La que viene del problema. Seguiría estando en un mundo con el lenguaje perfecto y ordenadores que no tardan nada.',
  frontera:
    'No quiere decir importante. Guardar bien los datos es importante y casi todo lo que cuesta es accidental. Para saberlo, Moseley y Marks proponen mirar si quien usa el programa sabe que eso existe. Nadie que use un índice de títulos ha oído hablar de un índice ordenado de enteros.',
  falsosAmigos: [
    {
      palabra: 'complejidad',
      idioma: 'es',
      aclaracion:
        'La complejidad de un algoritmo son las operaciones que hace según lo grande que sea la entrada. Aquí se habla de lo que cuesta entender un programa.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'complejidad-accidental',
      vinculo: 'se-distingue-de',
      explicacion: 'La accidental es todo lo demás, y se puede quitar.',
    },
    {
      termino: 'estado',
      vinculo: 'presupone',
      explicacion: 'Para Moseley y Marks, la mayor parte de lo que cuesta entender un programa es su estado.',
    },
  ],
  citas: [
    { recurso: '16_pap_2006_moseley_marks_out_of_the_tar_pit', lugar: 'p. 21 y 22' },
    { recurso: '16_pap_1986_brooks_no_silver_bullet_unc_tr86_020', lugar: 'p. 5' },
  ],
});
