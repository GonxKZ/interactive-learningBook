import { definirMito } from '#dominio/mitos/mito.ts';

const CPP23 = '07-spec-2023-wg21-cpp23-n4950';
const C23 = '04-especificacion-2024-wg14-c23-n3220';

export default definirMito({
  id: 6,
  creencia: 'Cuando un nombre deja de verse, lo que nombraba deja de existir.',
  porQueConvence:
    'Con las variables locales corrientes acierta. La llave que cierra el bloque acaba con el nombre y con el objeto a la vez, y son las primeras variables que usa todo el mundo.',
  reto: {
    situacion:
      'La función `encender` declara dos faros seguidos, `static Faro puerto` y `Faro cabo`. Cada uno avisa al encenderse y al apagarse. Los dos nombres dejan de verse en la misma llave, y después `main` escribe «-- fuera de encender --».',
    pregunta: '¿Qué faros se han apagado cuando sale ese mensaje?',
    opciones: [
      {
        texto: 'Los dos',
        razonamiento:
          'Los dos nombres acaban en esa llave. Si con el nombre se acabara el objeto, allí se apagarían los dos.',
        ocurriria: {
          clase: 'exito',
          salida: { patron: '^se apaga[^\\n]*\\nse apaga[^\\n]*\\n-- fuera de encender --$' },
        },
      },
      {
        texto: 'Solo el del cabo',
        razonamiento:
          'La llave se lleva los dos nombres, pero `static` le da a uno de los objetos un sitio que dura todo el programa.',
        ocurriria: {
          clase: 'exito',
          salida: { patron: '^se enciende[^\\n]*\\nse apaga el faro del cabo\\n-- fuera de encender --$' },
        },
      },
      {
        texto: 'Ninguno',
        razonamiento:
          'Nadie ha escrito que se apaguen. En un lenguaje con recolector de basura no habría manera de saber cuándo lo harían.',
        ocurriria: {
          clase: 'exito',
          salida: { patron: '^se enciende[^\\n]*\\n-- fuera de encender --$' },
        },
      },
    ],
  },
  contraejemplo: { ejemplo: 'ambito-y-vida/misma-llave', paso: 'ejecutar' },
  queHaPasado:
    'Al cerrar la llave de `encender`, el faro del cabo se apaga, porque su [[duracion-de-almacenamiento|duración]] es automática y su sitio se suelta al salir del bloque. El del puerto sigue encendido. Desde `main` no hay ningún nombre que lleve hasta él, y aun así se apaga después del mensaje, cuando el programa termina.',
  verdad:
    'El [[ambito|ámbito]] dice en qué líneas se puede usar un nombre, y la [[vida-util|vida útil]], durante qué rato existe un objeto.',
  dondeSeRompe:
    'Se rompe en cuanto el objeto no es una variable local corriente. Con `static` o con memoria dinámica, el objeto dura más que el nombre. Al revés también pasa. En C++ se puede destruir un objeto a mano y seguir viendo su nombre, y un puntero que se guardó la dirección de una variable local sigue ahí cuando ella ya no existe.',
  citas: [
    { recurso: CPP23, lugar: '§6.7.5.4, párr. 1' },
    { recurso: CPP23, lugar: '§6.7.5.2, párr. 1' },
    { recurso: CPP23, lugar: '§6.9.3.4, párr. 1' },
    { recurso: C23, lugar: '§6.2.4, párr. 3, 5 y 6' },
  ],
});
