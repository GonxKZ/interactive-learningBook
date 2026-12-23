import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'relacion-usa',
  nombre: 'relación «usa»',
  ingles: 'uses relation',
  variantes: ['uses'],
  necesidad:
    'Para entregar un programa a medias, o para saber qué probar primero, hace falta saber qué piezas funcionan sin las demás.',
  definicion:
    'Un módulo usa a otro si hay situaciones en las que, para cumplir lo que promete, necesita que el otro esté y funcione bien.',
  frontera:
    'No es lo mismo que llamarlo. Quien solo promete avisar ha cumplido en cuanto llama, aunque al otro lado no haya nadie. Y un programa usa el código que atiende las interrupciones sin llamarlo nunca. Tampoco se ve en los `#include`. Hay que leer lo que cada módulo promete.',
  falsosAmigos: [
    {
      palabra: 'depender',
      idioma: 'es',
      aclaracion:
        'En un gestor de paquetes, un programa depende de otro si hay que instalarlo antes. Puede hacer falta solo para compilar, o estar en la lista sin que nadie lo use ya.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'especificacion',
      vinculo: 'presupone',
      explicacion:
        'Para saber si un módulo necesita a otro hay que saber qué ha prometido, y eso es su especificación.',
    },
    {
      termino: 'acoplamiento',
      vinculo: 'se-distingue-de',
      explicacion:
        'Dos módulos que no se necesitan pueden estar acoplados, por ejemplo si los dos leen el mismo formato de archivo.',
    },
  ],
  citas: [{ recurso: '16_pap_1979_parnas_designing_software_extension_contraction', lugar: 'p. 268 y 269' }],
});
