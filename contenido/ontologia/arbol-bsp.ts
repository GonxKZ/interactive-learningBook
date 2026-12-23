import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'arbol-bsp',
  nombre: 'árbol BSP',
  ingles: 'BSP tree',
  variantes: ['BSP', 'binary space partitioning', 'partición binaria del espacio', 'árboles BSP'],
  necesidad:
    'Para pintar paredes sueltas hay que saber cuál está delante de cuál, y la respuesta cambia con cada paso que da el jugador.',
  definicion:
    'Un árbol en el que cada nodo guarda una recta, o un plano si hay tres dimensiones, y reparte lo que queda entre los dos lados. Se construye una vez. Recorriéndolo desde cualquier sitio salen las paredes ordenadas de cerca a lejos.',
  frontera: 'El orden vale mientras las paredes no se muevan. Una puerta que se abre deja mal los cortes.',
  falsosAmigos: [
    {
      palabra: 'divisor',
      idioma: 'es',
      aclaracion: 'El que corta el espacio en un nodo. No divide números.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'arbol-binario-de-busqueda',
      vinculo: 'se-distingue-de',
      explicacion:
        'También parte en dos en cada nodo, pero con un número. Aquí el corte es una recta y se recorren las dos ramas.',
    },
    {
      termino: 'recursion',
      vinculo: 'se-implementa-con',
      explicacion: 'Construirlo y recorrerlo son dos funciones que se llaman a sí mismas con cada mitad.',
    },
  ],
  citas: [
    { recurso: '15_pap_1980_fuchs_kedem_naylor_bsp_visible_surface', lugar: '§1' },
    { recurso: '15_lib_1997_abrash_gpbb_ch59_quake_bsp_trees', lugar: '§ Building a BSP Tree' },
  ],
});
