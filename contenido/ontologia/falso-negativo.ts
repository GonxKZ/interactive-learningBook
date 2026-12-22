import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'falso-negativo',
  nombre: 'falso negativo',
  ingles: 'false negative',
  variantes: ['false negative', 'falsos negativos'],
  necesidad:
    'Una herramienta no dice nada y el fallo aparece el mes que viene. Su silencio parecía una garantía y no lo era.',
  definicion: 'Fallo que está en el programa y del que la herramienta no avisa.',
  frontera:
    'Solo se puede hablar de falsos negativos respecto a la clase de fallos que la herramienta dice buscar. Que un comprobador de tipos no avise de un reparto mal calculado no es un falso negativo, porque no lo estaba buscando.',
  falsosAmigos: [
    {
      palabra: 'negativo',
      idioma: 'es',
      aclaracion:
        'Un resultado negativo es que la herramienta no ha encontrado nada. Lo falso es la tranquilidad que da.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'analisis-estatico',
      vinculo: 'presupone',
      explicacion: 'Es uno de los dos errores que puede cometer un analizador.',
    },
  ],
  citas: [
    {
      recurso: '06-2026-gcc-using-gnu-compiler-collection',
      lugar: '§3.9, `-Wmaybe-uninitialized`, pp. 130 y 131',
    },
  ],
});
