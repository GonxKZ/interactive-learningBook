import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'hipotesis-generacional',
  nombre: 'hipótesis generacional',
  ingles: 'weak generational hypothesis',
  variantes: ['hipótesis generacional débil', 'generational hypothesis', 'weak generational hypothesis'],
  necesidad:
    'Recorrer todo lo vivo en cada recogida cuesta más cuantos más datos guarda el programa, y casi todo lo que se recorre estaba ya la vez anterior.',
  definicion:
    'La observación de que, en casi todos los programas, la mayoría de los objetos deja de usarse muy poco después de crearse.',
  frontera:
    'Es algo que se ha medido en muchos programas, y se puede medir en el tuyo. No lo promete nadie. Una cola larga o una caché que renueva todo lo que guarda no lo cumplen.',
  falsosAmigos: [
    {
      palabra: 'generación',
      idioma: 'es',
      aclaracion:
        'En una biblioteca o en un procesador es una versión. Aquí es el grupo de los objetos que tienen más o menos la misma edad.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'recoleccion-por-copia',
      vinculo: 'se-distingue-de',
      explicacion:
        'Copiar es la manera de recoger que más gana cuando la hipótesis se cumple, porque solo paga por lo que sigue vivo.',
    },
  ],
  citas: [
    { recurso: '09-2026-hotspot-gc-tuning-guide-se25', lugar: 'cap. 3, PDF p. 15' },
    { recurso: '09-1984-ungar-generation-scavenging', lugar: '§8, PDF p. 5' },
  ],
});
