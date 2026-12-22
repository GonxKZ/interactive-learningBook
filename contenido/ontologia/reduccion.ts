import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'reduccion',
  nombre: 'reducción',
  ingles: 'reduction',
  variantes: ['reduction', 'reducciones', 'reducir'],
  necesidad:
    'Demostrar desde cero que cada problema es imposible obligaría a buscar cada vez un truco nuevo. Es más fácil apoyarse en uno del que ya se sabe.',
  definicion:
    'Transformación mecánica de los datos de un problema en los de otro, de manera que la respuesta del segundo sirva para el primero. Si el primero no se puede decidir, el segundo tampoco.',
  frontera:
    'El sentido importa. Para demostrar que un problema es imposible hay que convertir en él uno que ya se sabe imposible. Hacerlo al revés solo demuestra que no es más difícil que el otro.',
  falsosAmigos: [
    {
      palabra: 'reducir',
      idioma: 'es',
      aclaracion:
        'No quiere decir que el problema se haga más pequeño. Se convierte en otro, que a menudo parece más complicado.',
    },
    {
      palabra: 'reduction',
      idioma: 'en',
      aclaracion:
        'En cálculo λ y en los intérpretes, *reduction* es otra cosa, dar un paso de cálculo cambiando una expresión por la siguiente.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'decidible',
      vinculo: 'presupone',
      explicacion: 'Traslada de un problema a otro la pregunta de si es decidible.',
    },
  ],
  citas: [{ recurso: 'erickson-2018-undecidable', lugar: '§7.9, pp. 8 y 9' }],
});
