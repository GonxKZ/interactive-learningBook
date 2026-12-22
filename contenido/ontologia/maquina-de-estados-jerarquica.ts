import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'maquina-de-estados-jerarquica',
  nombre: 'máquina de estados jerárquica',
  ingles: 'hierarchical state machine',
  variantes: [
    'máquinas de estados jerárquicas',
    'HSM',
    'statechart',
    'statecharts',
    'hierarchical state machines',
  ],
  necesidad:
    'Si un aparato hace lo mismo con una avería esté como esté, una máquina corriente obliga a escribirlo una vez por estado. Con treinta estados son treinta copias, y al cambiar el comportamiento alguna se queda atrás.',
  definicion:
    'Máquina de estados en la que un estado puede contener a otros. Estar en uno de dentro es estar también en los que lo contienen. Cada evento se le pregunta primero al de más adentro y, si no tiene nada escrito para él, al que lo contiene, hasta que alguno lo trata o no queda ninguno.',
  frontera:
    'No permite nada que no se pudiera hacer con una máquina corriente. Cualquiera de ellas se puede aplanar, y el resultado hace lo mismo con más transiciones escritas. Lo que se gana es no repetirse. Y meter estados unos dentro de otros sin que compartan comportamiento solo añade cajas.',
  falsosAmigos: [
    {
      palabra: 'herencia',
      idioma: 'es',
      aclaracion:
        'Se parece, porque el de dentro solo escribe en qué se diferencia. Pero un estado no es una clase de otro. «Rojo» no es un tipo de «funcionando», es una de las formas de estar funcionando.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'maquina-de-estados',
      vinculo: 'es-un',
      explicacion: 'Le añade que un estado pueda contener a otros.',
    },
  ],
  citas: [
    { recurso: 'samek-2009-uml-statecharts-cpp-2ed', lugar: '§2.3, p. 85 a 88 del PDF' },
    { recurso: 'lee-seshia-2025-embedded-systems-2ed', lugar: '§5.2, p. 142 del PDF' },
  ],
});
