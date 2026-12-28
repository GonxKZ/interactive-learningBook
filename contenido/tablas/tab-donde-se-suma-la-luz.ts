import type { TablaExplicada } from '#dominio/explicaciones/tabla.ts';

const tabla: TablaExplicada = {
  id: 'tab-donde-se-suma-la-luz',
  filas: [
    {
      id: 'directo',
      rotulo: 'De una pasada',
      causa: 'Cada fragmento que gana la prueba de profundidad calcula su luz en el momento.',
      relaciones: [
        { con: 'diferido', explicacion: 'Hace las mismas cuentas, y además las de lo que se tapa después.' },
      ],
      celdas: [
        {
          columna: 'Qué se guarda por muestra',
          causa: 'El color y la profundidad, como siempre.',
          citas: [{ recurso: '15_lib_2020_de_vries_learnopengl_complete_book', lugar: 'cap. 41, p. 351' }],
        },
        {
          columna: 'Luces que se suman',
          causa: 'Todas las luces en cada fragmento, también en los que luego se tapan.',
          casos: [
            {
              cuando: 'Hay 64 luces y las cajas llegan sin ordenar',
              pasa: 'Salen 4,7 fragmentos por píxel.',
              visto: {
                ejemplo: 'luz-y-materiales/diferido',
                linea: 'de una pasada                   306446        19612544',
              },
            },
          ],
        },
        {
          columna: 'Qué lleva mal',
          causa: 'Muchas luces y muchas cosas unas delante de otras.',
          citas: [{ recurso: '15_lib_2020_de_vries_learnopengl_complete_book', lugar: 'cap. 41, p. 351' }],
        },
      ],
    },
    {
      id: 'diferido',
      rotulo: 'Diferido',
      causa: 'Una pasada guarda la superficie de cada píxel y otra le da luz.',
      relaciones: [
        {
          con: 'clusteres',
          explicacion: 'Quita las luces de lo tapado. Las que no llegan a ese sitio las sigue sumando.',
        },
      ],
      celdas: [
        {
          columna: 'Qué se guarda por muestra',
          causa: 'Dónde está, hacia dónde mira y de qué es. Entre 16 y 32 bytes.',
          casos: [
            {
              cuando: 'La pantalla es de 1920 × 1080',
              pasa: 'Con 24 bytes son 6 GB/s a 60 imágenes, entre escribirlo y leerlo.',
              visto: {
                ejemplo: 'luz-y-materiales/bytes',
                linea: 'a 60 imágenes                     6.0 GB/s        1.0 GB/s',
              },
            },
          ],
          citas: [{ recurso: '15_pap_2013_burns_hunt_visibility_buffer_jcgt', lugar: '§ 1' }],
        },
        {
          columna: 'Luces que se suman',
          causa: 'Todas, una sola vez por píxel.',
          casos: [
            {
              cuando: 'Es la escena de antes',
              pasa: 'Las 64 en 65 536 píxeles.',
              visto: {
                ejemplo: 'luz-y-materiales/diferido',
                linea: 'de dos, al alumbrar              65536         4194304',
              },
            },
          ],
        },
        {
          columna: 'Qué lleva mal',
          causa: 'Los cristales, varias muestras por píxel y los materiales que piden datos distintos.',
          citas: [{ recurso: '15_lib_2020_de_vries_learnopengl_complete_book', lugar: 'cap. 41, p. 352' }],
        },
      ],
    },
    {
      id: 'clusteres',
      rotulo: 'Con clústeres',
      causa:
        'Antes de dar luz se reparte cada lámpara por las cajas que toca. Vale con una pasada y con dos.',
      relaciones: [
        {
          con: 'visibilidad',
          explicacion: 'Se pueden juntar. Uno dice qué luces mirar y el otro, qué superficie hay.',
        },
      ],
      celdas: [
        {
          columna: 'Qué se guarda por muestra',
          causa: 'Lo mismo que sin ellos, y una lista de luces por caja.',
          citas: [{ recurso: '15_pap_2012_olsson_billeter_assarsson_clustered_shading_hpg', lugar: '§ 3' }],
        },
        {
          columna: 'Luces que se suman',
          causa: 'Las de su caja, que son pocas más que las que llegan.',
          casos: [
            {
              cuando: 'Hay 512 luces',
              pasa: 'Salen 7,7 de media, y las que llegan son 6,7.',
              visto: {
                ejemplo: 'luz-y-materiales/luces',
                linea: '7736 clústeres                           7.7            27',
              },
            },
          ],
        },
        {
          columna: 'Qué lleva mal',
          causa: 'Las escenas con pocas luces. Repartirlas cuesta más de lo que ahorra.',
          citas: [{ recurso: '15_pap_2012_olsson_billeter_assarsson_clustered_shading_hpg', lugar: '§ 5.1' }],
        },
      ],
    },
    {
      id: 'visibilidad',
      rotulo: 'Con búfer de visibilidad',
      causa: 'Se guarda qué triángulo se ve, y se vuelve a por él.',
      relaciones: [{ con: 'diferido', explicacion: 'Cambia bytes por cuentas.' }],
      celdas: [
        {
          columna: 'Qué se guarda por muestra',
          causa: 'Un número de cuatro bytes, con la copia y el triángulo.',
          casos: [
            {
              cuando: 'Hay ocho muestras por píxel',
              pasa: '66 MB en lugar de 398.',
              visto: {
                ejemplo: 'luz-y-materiales/bytes',
                linea: '1920 × 1080, ocho                     398 MB           66 MB',
              },
            },
          ],
          citas: [{ recurso: '15_pap_2013_burns_hunt_visibility_buffer_jcgt', lugar: '§ 1' }],
        },
        {
          columna: 'Luces que se suman',
          causa: 'Las mismas que en el diferido.',
          citas: [{ recurso: '15_pap_2013_burns_hunt_visibility_buffer_jcgt', lugar: '§ 3.2' }],
        },
        {
          columna: 'Qué lleva mal',
          causa: 'Los triángulos muy pequeños, porque cada uno trae sus tres vértices para pocos píxeles.',
          citas: [{ recurso: '15_pap_2013_burns_hunt_visibility_buffer_jcgt', lugar: '§ 4' }],
        },
      ],
    },
  ],
};

export default tabla;
