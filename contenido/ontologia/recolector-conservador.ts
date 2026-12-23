import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'recolector-conservador',
  nombre: 'recolector conservador',
  ingles: 'conservative garbage collector',
  variantes: [
    'recolectores conservadores',
    'recolección conservadora',
    'conservative collector',
    'conservative GC',
  ],
  necesidad:
    'En un programa de C nadie ha apuntado qué bytes son direcciones, y se quiere recoger basura sin cambiar el compilador.',
  definicion: 'El que da por referencia cualquier palabra cuyo valor coincida con la dirección de un objeto.',
  frontera:
    'Si se equivoca, un objeto que sobraba se queda, y nada más. Por eso mismo no puede mover un objeto del que dude, ya que tendría que cambiar un número que quizá no era una dirección.',
  falsosAmigos: [
    {
      palabra: 'conservador',
      idioma: 'es',
      aclaracion:
        'Todo recolector lo es un poco, porque se queda con lo alcanzable aunque no se vaya a usar. Aquí se habla solo de cómo reconoce las direcciones.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'recolector-exacto',
      vinculo: 'alternativa-a',
      explicacion: 'El otro sabe con seguridad qué es una referencia.',
    },
    {
      termino: 'marcado-y-barrido',
      vinculo: 'se-implementa-con',
      explicacion: 'Los objetos se quedan en su sitio.',
    },
  ],
  citas: [
    { recurso: '09-1988-boehm-weiser-gc-uncooperative-environment', lugar: 'p. 4' },
    { recurso: '09-1992-wilson-uniprocessor-garbage-collection-techniques', lugar: '§2.6, pp. 15 y 16' },
  ],
});
