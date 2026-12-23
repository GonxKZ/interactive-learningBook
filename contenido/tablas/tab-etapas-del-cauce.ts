import type { TablaExplicada } from '#dominio/explicaciones/tabla.ts';

const tabla: TablaExplicada = {
  id: 'tab-etapas-del-cauce',
  filas: [
    {
      id: 'leer',
      rotulo: 'Leer vértices',
      causa: 'Va al búfer a por los bytes de cada vértice y los convierte en números.',
      relaciones: [{ con: 'vertices', explicacion: 'Le entrega los atributos ya convertidos.' }],
      celdas: [
        {
          columna: 'Qué le llega',
          causa:
            'Direcciones de memoria. Cada una sale de multiplicar el número del vértice por el paso y sumar el desplazamiento.',
          casos: [
            {
              cuando: 'El vértice ocupa 16 bytes',
              pasa: 'El segundo empieza en el 16.',
              visto: {
                ejemplo: 'del-triangulo-al-pixel/triangulo',
                linea: '16   00 00 80 bf  00 00 40 bf  00 00 00 00  00 ff 00 ff',
              },
            },
          ],
          citas: [{ recurso: '15_esp_2021_khronos_gltf_2_0_specification', lugar: '§ 3.6.2' }],
        },
        {
          columna: 'Qué deja',
          causa: 'Los atributos de un vértice, cada uno con su tipo.',
          casos: [
            {
              cuando: 'El color son cuatro bytes',
              pasa: 'Salen cuatro números.',
              visto: {
                ejemplo: 'del-triangulo-al-pixel/triangulo',
                linea: 'vértice 1  (-1.00, -0.75,  0.00)  color (0, 255, 0, 255)',
              },
            },
          ],
        },
        {
          columna: 'Quién decide lo que hace',
          causa: 'Es un circuito. Solo se le dice el paso, el tipo y el desplazamiento.',
          citas: [{ recurso: '15_lib_2020_de_vries_learnopengl_complete_book', lugar: 'cap. 5, p. 34' }],
        },
      ],
    },
    {
      id: 'vertices',
      rotulo: 'Sombreador de vértices',
      causa: 'Un programa que se ejecuta una vez por vértice.',
      relaciones: [
        {
          con: 'rasterizar',
          explicacion: 'Le dice dónde está cada esquina, y le da lo que tiene que mezclar.',
        },
      ],
      celdas: [
        {
          columna: 'Qué le llega',
          causa: 'Los atributos de un vértice y los valores comunes a toda la llamada, como las matrices.',
          citas: [{ recurso: '15_lib_2020_de_vries_learnopengl_complete_book', lugar: 'cap. 6, p. 48' }],
        },
        {
          columna: 'Qué deja',
          causa: 'Un punto de cuatro coordenadas en el espacio de recorte, y lo que haya que mezclar.',
          casos: [
            {
              cuando: 'La cámara está a 3 metros',
              pasa: 'La `w` es 3.',
              visto: {
                ejemplo: 'del-triangulo-al-pixel/cauce',
                linea: 'recorte    0.00   2.40   1.44   w = 3.00',
              },
            },
          ],
        },
        {
          columna: 'Quién decide lo que hace',
          causa: 'El programa es tuyo, y tiene que escribir `gl_Position`.',
          citas: [{ recurso: '15_lib_2020_de_vries_learnopengl_complete_book', lugar: 'cap. 5, p. 27' }],
        },
      ],
    },
    {
      id: 'rasterizar',
      rotulo: 'Recortar y rasterizar',
      causa:
        'Quita lo que se sale, divide entre `w`, junta los vértices de tres en tres y busca los píxeles que tapa cada triángulo.',
      relaciones: [{ con: 'fragmentos', explicacion: 'Lo despierta una vez por cada píxel cubierto.' }],
      celdas: [
        {
          columna: 'Qué le llega',
          causa: 'Tres vértices ya colocados.',
          citas: [{ recurso: '15_lib_2020_de_vries_learnopengl_complete_book', lugar: 'cap. 5, p. 27' }],
        },
        {
          columna: 'Qué deja',
          causa: 'Un fragmento por cada píxel cubierto, con lo que sale de mezclar los tres vértices.',
          casos: [
            {
              cuando: 'El triángulo es el del capítulo',
              pasa: 'Son 48.',
              visto: { ejemplo: 'del-triangulo-al-pixel/cauce', linea: '48 píxeles' },
            },
          ],
        },
        {
          columna: 'Quién decide lo que hace',
          causa: 'Es un circuito. Se elige si se tiran las caras traseras y poco más.',
          citas: [{ recurso: '15_lib_2020_de_vries_learnopengl_complete_book', lugar: 'cap. 25, p. 198' }],
        },
      ],
    },
    {
      id: 'fragmentos',
      rotulo: 'Sombreador de fragmentos',
      causa: 'Un programa que se ejecuta una vez por fragmento. Suele ser la etapa que más trabaja.',
      relaciones: [{ con: 'mezclar', explicacion: 'Le da un color. Todavía puede acabar en nada.' }],
      celdas: [
        {
          columna: 'Qué le llega',
          causa: 'Los valores mezclados de ese píxel, y las texturas que quiera leer.',
          citas: [{ recurso: '15_lib_2020_de_vries_learnopengl_complete_book', lugar: 'cap. 6, p. 49' }],
        },
        {
          columna: 'Qué deja',
          causa: 'Un color con su alfa. Si quiere, también otra profundidad.',
          casos: [
            {
              cuando: 'Escribe la profundidad',
              pasa: 'Se tiene que ejecutar en todos los fragmentos, también en los tapados.',
              visto: {
                ejemplo: 'del-triangulo-al-pixel/profundidad',
                linea: 'escribe la profundidad  de cerca a lejos  655360, de lejos a cerca  655360',
              },
            },
          ],
        },
        {
          columna: 'Quién decide lo que hace',
          causa: 'El programa es tuyo.',
          citas: [{ recurso: '15_lib_2020_de_vries_learnopengl_complete_book', lugar: 'cap. 5, p. 27' }],
        },
      ],
    },
    {
      id: 'mezclar',
      rotulo: 'Pruebas y mezcla',
      causa:
        'Compara la profundidad del fragmento con la guardada. Si gana, escribe su color o lo mezcla con el que hay.',
      relaciones: [
        {
          con: 'leer',
          explicacion: 'Entre las dos se llevan casi todo el tráfico con la memoria que no es de texturas.',
        },
      ],
      celdas: [
        {
          columna: 'Qué le llega',
          causa: 'El color y la profundidad de un fragmento.',
          citas: [
            { recurso: '15_lib_2004_nvidia_gpugems1_ch28_graphics_pipeline_performance', lugar: '§ 28.2.1' },
          ],
        },
        {
          columna: 'Qué deja',
          causa: 'Un píxel de la imagen y su profundidad.',
          casos: [
            {
              cuando: 'Hay diez capas y se dibujan de cerca a lejos',
              pasa: 'Solo se colorea la primera, porque la prueba se adelanta.',
              visto: {
                ejemplo: 'del-triangulo-al-pixel/profundidad',
                linea: 'normal                  de cerca a lejos   65536, de lejos a cerca  655360',
              },
            },
          ],
        },
        {
          columna: 'Quién decide lo que hace',
          causa: 'Es un circuito. Se elige qué comparación hace y con qué fórmula mezcla.',
          citas: [
            { recurso: '15_lib_2020_de_vries_learnopengl_complete_book', lugar: 'cap. 24, pp. 191 y 192' },
          ],
        },
      ],
    },
  ],
};

export default tabla;
