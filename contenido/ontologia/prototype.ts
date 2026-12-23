import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'prototype',
  nombre: 'Prototype',
  ingles: 'Prototype',
  variantes: ['patrón Prototype'],
  necesidad: 'Preparar un objeto cuesta, y hacen falta muchos casi iguales.',
  definicion:
    'Patrón que crea objetos copiando uno que ya está preparado. Cada objeto sabe copiarse, y quien pide la copia no necesita saber de qué clase es.',
  frontera:
    'Copiar no es delegar. Aquí la copia y el original ya no tienen que ver. En JavaScript, un objeto sigue preguntando a su prototipo lo que no tiene.',
  falsosAmigos: [
    {
      palabra: 'prototype',
      idioma: 'en',
      aclaracion:
        'En JavaScript es el objeto al que se pregunta lo que falta. En este patrón es el que se copia.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'patron-de-diseno',
      vinculo: 'es-un',
      explicacion: 'El artículo de 1993 lo pone entre los de creación.',
    },
    {
      termino: 'copia-superficial',
      vinculo: 'presupone',
      explicacion: 'Hay que decidir, campo por campo, qué se copia y qué se comparte.',
    },
  ],
  citas: [
    {
      recurso: '16_pap_1993_gamma_helm_johnson_vlissides_design_patterns_ecoop',
      lugar: '«A Catalog Overview», p. 13',
    },
    { recurso: '15_lib_2014_nystrom_gpp_prototype', lugar: '«The Prototype Design Pattern»' },
  ],
});
