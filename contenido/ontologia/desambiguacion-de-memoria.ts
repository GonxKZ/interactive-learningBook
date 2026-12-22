import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'desambiguacion-de-memoria',
  nombre: 'desambiguación de memoria',
  ingles: 'memory disambiguation',
  variantes: ['memory disambiguation'],
  necesidad:
    'Los nombres de los registros están escritos en la instrucción. Las direcciones de memoria se calculan mientras se ejecuta, y hasta entonces no se sabe si una lectura depende de una escritura anterior.',
  definicion:
    'Averiguar si dos accesos a memoria que están en marcha a la vez tocan el mismo sitio, para saber si uno puede adelantar al otro.',
  frontera:
    'La hace el núcleo con direcciones de verdad, en cada ejecución. El compilador intenta lo mismo antes de ejecutar, con lo que sabe de los punteros, y a menudo tiene que quedarse con la duda.',
  falsosAmigos: [
    {
      palabra: 'ambigüedad',
      idioma: 'es',
      aclaracion:
        'El programa no es ambiguo. Lo que falta es un dato, la dirección, que todavía no se ha calculado.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'dependencia-verdadera',
      vinculo: 'presupone',
      explicacion: 'Lo que se busca es si la hay entre una escritura y una lectura posterior.',
    },
    {
      termino: 'ejecucion-fuera-de-orden',
      vinculo: 'parte-de',
      explicacion: 'Hace falta en cuanto las lecturas pueden adelantar a las escrituras.',
    },
  ],
  citas: [
    { recurso: 'mutlu-eth-2022-lec16b-ooo-ldst', lugar: 'diaps. 4 a 7' },
    { recurso: 'amd-2023-sog-zen4-57647', lugar: '§2.12, pág. 39' },
  ],
});
