import type { Secuencia } from '#dominio/explicaciones/secuencia.ts';

/** Es la mezcla que imprime `nunca.py`. Los tiempos son inventados, y el orden, el suyo. */
const secuencia: Secuencia = {
  id: 'sec-una-foto-con-marcadores',
  titulo: 'Contar el dinero de dos sucursales mientras se lo mandan',
  unidadDeTiempo: 'ms',
  participantes: [
    {
      id: 'norte',
      nombre: 'Norte',
      queEs: 'Empieza con 100 euros. Manda 10 y después 30, y empieza la foto.',
    },
    { id: 'sur', nombre: 'Sur', queEs: 'Empieza con 100 euros y manda 20.' },
  ],
  intercambios: [
    {
      id: 'diez',
      de: 'norte',
      a: 'sur',
      sale: 0,
      llega: 40,
      texto: '10 €',
      explicacion:
        'Sale antes de que el norte se anote. En la foto tiene que contar como dinero que ya ha salido.',
    },
    {
      id: 'treinta',
      de: 'norte',
      a: 'sur',
      sale: 10,
      llega: 70,
      texto: '30 €',
      explicacion: 'Detrás del anterior, por el mismo canal. El norte se queda con 60.',
    },
    {
      id: 'veinte',
      de: 'sur',
      a: 'norte',
      sale: 25,
      llega: 55,
      texto: '20 €',
      explicacion:
        'Sale cuando el sur no se ha anotado y llega cuando el norte ya sí. El norte lo apunta como dinero que iba de camino.',
    },
    {
      id: 'marcador',
      de: 'norte',
      a: 'sur',
      sale: 20,
      llega: 80,
      texto: 'marcador',
      explicacion:
        'El norte se acaba de anotar con 60 euros. Todo lo que llegue por este canal antes que el marcador salió antes de la foto.',
    },
    {
      id: 'marcador-de-vuelta',
      de: 'sur',
      a: 'norte',
      sale: 85,
      llega: 115,
      texto: 'marcador',
      explicacion:
        'El sur se ha anotado con 120. Con este marcador el norte deja de apuntar, y la foto está completa.',
    },
  ],
  actividades: [
    {
      id: 'apunta',
      de: 'norte',
      desde: 20,
      hasta: 115,
      texto: 'apunta lo que llega del sur',
      explicacion:
        'Sigue trabajando. Lo que entra por ese canal lo suma a su dinero y además lo apunta para la foto.',
      espera: false,
    },
    {
      id: 'se-anota',
      de: 'sur',
      desde: 80,
      hasta: 85,
      texto: 'se anota con 120',
      explicacion: 'Ha recibido un marcador y no estaba anotado. Por ese canal ya no venía nada.',
      espera: false,
    },
  ],
  citas: [{ recurso: '16_pap_1985_chandy_lamport_distributed_snapshots', lugar: '§3.2, p. 8, y §4, p. 9' }],
};

export default secuencia;
