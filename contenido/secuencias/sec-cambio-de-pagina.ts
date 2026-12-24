import type { Secuencia } from '#dominio/explicaciones/secuencia.ts';

const ABRASH = '15_lib_1997_abrash_graphics_programming_black_book_complete';

const secuencia: Secuencia = {
  id: 'sec-cambio-de-pagina',
  titulo: 'Un cambio de página a 60 imágenes por segundo',
  unidadDeTiempo: 'ms',
  participantes: [
    {
      id: 'programa',
      nombre: 'El programa',
      queEs: 'Dibuja siempre en la página que no se ve. Este tarda 9 ms por imagen.',
    },
    {
      id: 'inicio',
      nombre: 'Los registros de inicio',
      queEs: 'Dos registros de un byte que dicen en qué dirección empieza la imagen.',
    },
    {
      id: 'tarjeta',
      nombre: 'La tarjeta',
      queEs: 'Lee la imagen y la manda al monitor, haga lo que haga el programa.',
    },
  ],
  intercambios: [
    {
      id: 'hay-imagen',
      de: 'tarjeta',
      a: 'programa',
      sale: 9,
      llega: 9.3,
      texto: 'Hay imagen',
      explicacion:
        'El programa lee un registro de estado. Si la tarjeta está mandando píxeles, el sincronismo queda lejos y da tiempo a escribir los dos bytes.',
    },
    {
      id: 'pide-1',
      de: 'programa',
      a: 'inicio',
      sale: 9.3,
      llega: 9.6,
      texto: 'Empieza en la página 1',
      explicacion: 'No se nota nada todavía. La tarjeta sigue con la dirección que cogió hace un rato.',
    },
    {
      id: 'engancha-1',
      de: 'inicio',
      a: 'tarjeta',
      sale: 15.5,
      llega: 15.8,
      texto: 'Página 1',
      explicacion:
        'Al empezar el sincronismo vertical, y solo entonces, la tarjeta copia la dirección. Es la que usará en toda la imagen siguiente.',
    },
    {
      id: 'sincronismo-1',
      de: 'tarjeta',
      a: 'programa',
      sale: 15.6,
      llega: 15.9,
      texto: 'Sincronismo',
      explicacion:
        'El programa lo ve en otro bit del registro de estado. Si lo ve, es que el cambio ya está hecho y la página 0 ha quedado libre.',
    },
  ],
  actividades: [
    {
      id: 'dibuja-1',
      de: 'programa',
      desde: 0,
      hasta: 9,
      texto: 'Dibuja en la 1',
      explicacion: 'Borra, repone el fondo y pinta, sin prisa por el orden. Nadie está mirando esa página.',
      espera: false,
    },
    {
      id: 'espera-1',
      de: 'programa',
      desde: 9.6,
      hasta: 15.9,
      texto: 'Espera',
      explicacion:
        'Da vueltas leyendo el registro de estado. Si se pone a dibujar en la página 0, se ve, porque todavía es la que está en pantalla.',
      espera: true,
    },
    {
      id: 'dibuja-0',
      de: 'programa',
      desde: 15.9,
      hasta: 24.9,
      texto: 'Dibuja en la 0',
      explicacion: 'En la página 0 está lo que se dibujó hace dos imágenes, y eso es lo que hay que borrar.',
      espera: false,
    },
    {
      id: 'lee-0',
      de: 'tarjeta',
      desde: 0,
      hasta: 15,
      texto: 'Lee la página 0',
      explicacion: 'Línea a línea, de arriba abajo. Da igual lo que se escriba en la 1.',
      espera: false,
    },
    {
      id: 'hueco',
      de: 'tarjeta',
      desde: 15,
      hasta: 16.7,
      texto: 'Sin imagen',
      explicacion:
        'El tiempo de volver arriba. En medio cae el sincronismo vertical, que es la señal de que empieza otra imagen.',
      espera: false,
    },
    {
      id: 'lee-1',
      de: 'tarjeta',
      desde: 16.7,
      hasta: 25,
      texto: 'Lee la página 1',
      explicacion: 'La imagen nueva sale entera desde la primera línea.',
      espera: false,
    },
  ],
  citas: [{ recurso: ABRASH, lugar: 'cap. 23, «Page Flipping»' }],
};

export default secuencia;
