import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'registro-de-varios-valores',
  nombre: 'registro de varios valores',
  ingles: 'multi-value register',
  variantes: ['registros de varios valores', 'MV-Register', 'multi-value register'],
  necesidad:
    'Dos personas cambian el título de una nota a la vez, y quedarse con uno borra el otro sin decir nada.',
  definicion:
    'Dato que se cambia entero y que guarda todos los valores que ninguno sustituye, cada uno con su reloj vectorial. Al escribir otro después de verlos, quedan sustituidos.',
  frontera:
    'Devuelve varios valores y no es un conjunto. Unir los que salen y volver a escribirlos hace reaparecer lo que se quitó, como en el carrito de Dynamo.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'crdt',
      vinculo: 'es-un',
      explicacion: 'La mezcla quita los que ya están incluidos en otro.',
    },
    {
      termino: 'reloj-vectorial',
      vinculo: 'presupone',
      explicacion: 'Dice qué valores ha visto cada cambio.',
    },
  ],
  citas: [
    {
      recurso: '16_pap_2011_shapiro_preguica_baquero_zawirski_crdts_rr7506',
      lugar: '§3.2.2, pp. 21-22',
    },
  ],
});
