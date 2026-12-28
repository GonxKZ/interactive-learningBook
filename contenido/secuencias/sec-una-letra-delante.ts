import type { Secuencia } from '#dominio/explicaciones/secuencia.ts';

const secuencia: Secuencia = {
  id: 'sec-una-letra-delante',
  titulo: 'La posición 2 no es la misma en las dos pantallas',
  unidadDeTiempo: 'ms',
  participantes: [
    { id: 'ana', nombre: 'Ana', queEs: 'Tiene la nota en su pantalla, y pone BC.' },
    { id: 'bea', nombre: 'Bea', queEs: 'Tiene la misma nota, también con BC.' },
  ],
  intercambios: [
    {
      id: 'pone-a',
      de: 'ana',
      a: 'bea',
      sale: 100,
      llega: 500,
      texto: 'A en la 0',
      explicacion:
        'Bea ya tenía BCD. Con la A delante le queda ABCD, porque la posición 0 es la misma para las dos.',
    },
    {
      id: 'pone-d',
      de: 'bea',
      a: 'ana',
      sale: 150,
      llega: 550,
      texto: 'D en la 2',
      explicacion:
        'Bea la contó sobre BC, y en su pantalla la 2 era detrás de la C. En la de Ana ahora es delante, y le queda ABDC.',
    },
  ],
  actividades: [
    {
      id: 'ana-escribe',
      de: 'ana',
      desde: 60,
      hasta: 100,
      texto: 'escribe la A',
      explicacion: 'No espera a nadie. En su pantalla ya pone ABC.',
      espera: false,
    },
    {
      id: 'bea-escribe',
      de: 'bea',
      desde: 110,
      hasta: 150,
      texto: 'escribe la D',
      explicacion: 'Todavía no le ha llegado la A. En la suya pone BCD.',
      espera: false,
    },
  ],
  citas: [
    {
      recurso: '16_lib_2021_kleppmann_distributed_systems_cambridge_notes',
      lugar: '§8.1, p. 82',
    },
  ],
};

export default secuencia;
