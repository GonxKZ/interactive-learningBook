import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'etiquetado-de-memoria',
  nombre: 'Etiquetado de memoria',
  ingles: 'memory tagging',
  variantes: ['etiquetas de memoria', 'memory tagging', 'MTE', 'Memory Tagging Extension'],
  necesidad:
    'Un puntero lleva una dirección y no dice de qué bloque es. Si el bloque se libera o el puntero se sale, el procesador lee lo que haya en esa dirección, aunque sea de otro.',
  definicion:
    'Defensa en la que cada grupo pequeño de bytes lleva un número, su etiqueta, y cada puntero lleva una copia de la etiqueta de su bloque en bits que la [[direccion-virtual|dirección]] no necesita. El procesador las compara en cada acceso y avisa si no coinciden.',
  frontera:
    'Hay pocas etiquetas, así que un puntero equivocado puede llevar por casualidad la buena. Tampoco distingue los bytes de un mismo grupo ni los miembros de una misma `struct`, porque comparten etiqueta.',
  falsosAmigos: [
    {
      palabra: 'etiqueta de validez',
      idioma: 'es',
      aclaracion:
        'La de una capacidad de CHERI es un solo bit que dice si la capacidad vale. No se compara con ninguna otra.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'puntero-etiquetado',
      vinculo: 'presupone',
      explicacion: 'El puntero tiene que llevar su copia de la etiqueta.',
    },
    {
      termino: 'uso-tras-liberar',
      vinculo: 'presupone',
      explicacion: 'Al liberar un bloque su etiqueta cambia, y los punteros que queden llevan la vieja.',
    },
  ],
  citas: [
    { recurso: '04-especificacion-2019-arm-mte-wp', lugar: 'págs. 2 y 3' },
    { recurso: '04-paper-2018-serebryany-mte-2018', lugar: 'págs. 3 y 4' },
  ],
});
