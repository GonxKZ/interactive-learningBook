import type { TablaExplicada } from '#dominio/explicaciones/tabla.ts';

const tabla: TablaExplicada = {
  id: 'tab-que-se-calcula-antes',
  filas: [
    {
      id: 'arbol',
      rotulo: 'Árbol BSP',
      causa: 'El orden de las paredes está guardado de una manera que sirve para cualquier sitio.',
      relaciones: [
        { con: 'visible', explicacion: 'Las hojas del árbol son las partes de las que se apunta qué se ve.' },
      ],
      celdas: [
        {
          columna: 'Qué se calcula antes',
          causa:
            'Se elige una pared, se parte en dos lo que cruce su recta y se repite con cada mitad. Con mundos grandes son minutos u horas.',
          citas: [
            { recurso: '15_lib_1997_abrash_gpbb_ch59_quake_bsp_trees', lugar: '§ Limitations of BSP Trees' },
          ],
          casos: [
            {
              cuando: 'El mapa tiene 1024 paredes y se corta por la primera',
              pasa: 'Salen 1613 trozos.',
              visto: {
                ejemplo: 'tres-dimensiones-sin-gpu/paredes',
                linea: 'la primera      1613 trozos, 589 cortes, 55 niveles',
              },
            },
            {
              cuando: 'Se mira cuál corta menos y reparte mejor',
              pasa: 'Salen 1089.',
              visto: {
                ejemplo: 'tres-dimensiones-sin-gpu/paredes',
                linea: 'las dos cosas   1089 trozos, 65 cortes, 13 niveles',
              },
            },
          ],
        },
        {
          columna: 'Qué queda para cada imagen',
          causa: 'En cada nodo, un producto para saber de qué lado está el ojo.',
          casos: [
            {
              cuando: 'Se lanzan cien mil rayos desde sitios al azar',
              pasa: 'Ninguno se encuentra las paredes desordenadas.',
              visto: {
                ejemplo: 'tres-dimensiones-sin-gpu/paredes',
                linea: '411593 cruces, 0 fuera de orden',
              },
            },
          ],
        },
        {
          columna: 'Qué se pierde',
          causa: 'Al mover una pared, su recta corta por otro sitio y deja mal todo lo que cuelga de ella.',
        },
      ],
    },
    {
      id: 'visible',
      rotulo: 'Conjunto visible',
      causa: 'Cada parte del nivel lleva apuntadas las que se ven desde ella.',
      relaciones: [
        {
          con: 'luz',
          explicacion:
            'Los dos se calculan con el nivel ya cerrado, y los dos dejan de valer si se mueve un muro.',
        },
      ],
      celdas: [
        {
          columna: 'Qué se calcula antes',
          causa:
            'Se mira, desde cada hoja, a cuáles se llega por los huecos. Quake tardaba entre 10 y 30 minutos por nivel en un ordenador de cuatro procesadores.',
          citas: [
            {
              recurso: '15_lib_1997_abrash_gpbb_ch70_quake_pvs_and_bsps',
              lugar: '§ The Potentially Visible Set (PVS)',
            },
          ],
          casos: [
            {
              cuando: 'El nivel tiene 1024 habitaciones',
              pasa: 'Desde ninguna se ven más de 27.',
              visto: {
                ejemplo: 'tres-dimensiones-sin-gpu/conjunto',
                linea: '1024 hojas. Desde una se ven 13 de media, y 27 como mucho',
              },
            },
          ],
        },
        {
          columna: 'Qué queda para cada imagen',
          causa: 'Buscar en qué hoja está el ojo, descomprimir su lista y olvidarse del resto.',
          citas: [
            {
              recurso: '15_lib_1997_abrash_gpbb_ch64_quake_visible_surface_determination',
              lugar: '§ Breakthrough!',
            },
          ],
        },
        {
          columna: 'Qué se pierde',
          causa:
            'La lista vale para la hoja entera y sobran cosas. Una puerta cerrada tampoco quita nada de ella.',
          citas: [{ recurso: '15_lib_1997_abrash_gpbb_ch70_quake_pvs_and_bsps', lugar: '§ BSP Models' }],
        },
      ],
    },
    {
      id: 'luz',
      rotulo: 'Mapa de luz',
      causa: 'La luz de las lámparas quietas está medida y pegada a cada pared.',
      relaciones: [
        {
          con: 'giradas',
          explicacion:
            'En los dos casos se prepara la textura para que el bucle que pinta tenga menos que hacer.',
        },
      ],
      celdas: [
        {
          columna: 'Qué se calcula antes',
          causa: 'Desde cada lámpara se mira a qué paredes llega, y se guarda una medida cada 16 téxeles.',
          citas: [
            {
              recurso: '15_lib_1997_abrash_gpbb_ch70_quake_pvs_and_bsps',
              lugar: '§ The Potentially Visible Set (PVS)',
            },
          ],
          casos: [
            {
              cuando: 'La pared mide 64 × 32 téxeles',
              pasa: 'Bastan quince medidas.',
              visto: {
                ejemplo: 'tres-dimensiones-sin-gpu/superficies',
                linea: '15 medidas de luz para 2048 téxeles',
              },
            },
          ],
        },
        {
          columna: 'Qué queda para cada imagen',
          causa:
            'Mezclarla con la textura la primera vez que se ve la pared. Después se usa la copia guardada.',
          citas: [
            {
              recurso: '15_lib_1997_abrash_gpbb_ch68_quake_lighting_surface_caching',
              lugar: '§ Surface Caching',
            },
          ],
        },
        {
          columna: 'Qué se pierde',
          causa: 'Si una explosión ilumina la pared, hay que mezclarla otra vez en cada imagen que dure.',
          citas: [
            { recurso: '15_lib_1997_abrash_gpbb_ch70_quake_pvs_and_bsps', lugar: '§ Dynamic Lighting' },
          ],
        },
      ],
    },
    {
      id: 'giradas',
      rotulo: 'Texturas giradas',
      causa: 'DOOM guarda las de las paredes por columnas.',
      relaciones: [
        { con: 'arbol', explicacion: 'Sirven porque el árbol de DOOM solo tiene paredes de pie.' },
      ],
      celdas: [
        {
          columna: 'Qué se calcula antes',
          causa:
            'Se giran un cuarto de vuelta, y los píxeles que se van a pintar uno debajo de otro quedan seguidos en la memoria.',
          citas: [{ recurso: '15_gui_2010_sanglard_doom_classic_renderer', lugar: '§ Walls' }],
        },
        {
          columna: 'Qué queda para cada imagen',
          causa: 'Avanzar por bytes seguidos, que es lo que mejor se le da a la caché.',
          citas: [{ recurso: '15_gui_2010_sanglard_doom_classic_renderer', lugar: '§ Walls' }],
          casos: [
            {
              cuando: 'La pared se aleja hacia un lado',
              pasa: 'Dentro de cada columna la distancia sigue siendo una sola, y basta con un punto por columna.',
              visto: {
                ejemplo: 'tres-dimensiones-sin-gpu/rayos',
                linea: '##::##::#::#:#:###::#::#::##:##::#::####:#:#######:::::#####::::|',
              },
            },
          ],
        },
        {
          columna: 'Qué se pierde',
          causa: 'Una pared inclinada, o ladear la cabeza, ya no sale de columnas rectas.',
        },
      ],
    },
  ],
};

export default tabla;
