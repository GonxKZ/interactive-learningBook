import type { Secuencia } from '#dominio/explicaciones/secuencia.ts';

const secuencia: Secuencia = {
  id: 'sec-la-bandera-perdida',
  titulo: 'Una bandera que se enciende y se apaga sola',
  unidadDeTiempo: null,
  participantes: [
    {
      id: 'programa',
      nombre: 'El programa',
      queEs: 'Quiere encender el bit 5 con `BANDERAS = BANDERAS | (1u << 5)`, que son tres instrucciones.',
    },
    {
      id: 'palabra',
      nombre: 'La palabra 0x20000100',
      queEs: 'Las 32 banderas, en la SRAM. Al empezar valen `0x00`.',
    },
    {
      id: 'interrupcion',
      nombre: 'La interrupción',
      queEs: 'Salta cuando se pulsa un botón y enciende el bit 0 de la misma palabra.',
      termino: 'interrupcion',
    },
  ],
  intercambios: [
    {
      id: 'lee',
      de: 'palabra',
      a: 'programa',
      sale: 1,
      llega: 2,
      texto: 'ldr: 0x00',
      explicacion:
        'El programa copia la palabra en un registro. Desde ahora trabaja con esa copia y no volverá a mirar la original.',
    },
    {
      id: 'lee-la-interrupcion',
      de: 'palabra',
      a: 'interrupcion',
      sale: 4,
      llega: 5,
      texto: 'ldr: 0x00',
      explicacion:
        'Alguien pulsa el botón justo ahora. El procesador deja el programa a medias, ejecuta la función de la interrupción y esta lee la palabra. Sigue valiendo cero, porque el programa aún no ha escrito.',
    },
    {
      id: 'escribe-la-interrupcion',
      de: 'interrupcion',
      a: 'palabra',
      sale: 6,
      llega: 7,
      texto: 'str: 0x01',
      explicacion: 'Enciende el bit 0. La palabra vale `0x01` y la interrupción ha hecho bien su trabajo.',
    },
    {
      id: 'escribe',
      de: 'programa',
      a: 'palabra',
      sale: 9,
      llega: 10,
      texto: 'str: 0x20',
      explicacion:
        'El programa sigue donde estaba y escribe su copia, que tiene el bit 5 encendido y el bit 0 como estaba antes de la interrupción. La palabra vale `0x20` y la pulsación se ha perdido.',
    },
  ],
  actividades: [
    {
      id: 'parado',
      de: 'programa',
      desde: 3,
      hasta: 8,
      texto: 'A medias',
      explicacion:
        'Tiene la copia en un registro y todavía no ha escrito. El procesador guarda sus registros y se los devuelve luego, así que la copia sigue siendo la vieja.',
      espera: true,
    },
    {
      id: 'atiende',
      de: 'interrupcion',
      desde: 4,
      hasta: 7,
      texto: 'orr con 0x01',
      explicacion:
        'Lee, cambia y escribe, igual que el programa, y en esta historia nadie la interrumpe a ella.',
      espera: false,
    },
    {
      id: 'cambia',
      de: 'programa',
      desde: 8,
      hasta: 9,
      texto: 'orr con 0x20',
      explicacion: 'Enciende el bit 5 en su copia, que no sabe nada de la pulsación.',
      espera: false,
    },
  ],
  citas: [{ recurso: 'arm-2010-cortex-m4-dgug', lugar: '§2.2.5, p. 2-16' }],
};

export default secuencia;
