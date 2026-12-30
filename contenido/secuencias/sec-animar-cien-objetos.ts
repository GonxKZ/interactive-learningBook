import type { Secuencia } from '#dominio/explicaciones/secuencia.ts';

const secuencia: Secuencia = {
  id: 'sec-animar-cien-objetos',
  titulo: 'Animar cien objetos con dos hilos',
  unidadDeTiempo: 'momento',
  participantes: [
    { id: 'uno', nombre: 'El hilo 1', queEs: 'Empieza con la fibra A, que ejecuta la función que anima.' },
    { id: 'cola', nombre: 'La cola', queEs: 'Los trabajos que no ha empezado nadie.' },
    { id: 'dos', nombre: 'El hilo 2', queEs: 'No tenía nada que hacer.' },
    { id: 'espera', nombre: 'La lista de espera', queEs: 'Las fibras que están a medias, con su contador.' },
  ],
  intercambios: [
    {
      id: 'lanza',
      de: 'uno',
      a: 'cola',
      sale: 0,
      llega: 1,
      texto: '100 trabajos',
      explicacion: 'Uno por objeto. El contador empieza en 100.',
    },
    {
      id: 'aparca',
      de: 'uno',
      a: 'espera',
      sale: 1,
      llega: 2,
      texto: 'La fibra A',
      explicacion:
        'Llama a esperar. La fibra A se queda en la lista con su contador, y el hilo 1 sigue con una fibra libre, la B.',
    },
    {
      id: 'coge-dos',
      de: 'cola',
      a: 'dos',
      sale: 1,
      llega: 2,
      texto: 'Un objeto detrás de otro',
      explicacion: 'El hilo 2 ha visto que hay trabajo. No sabe quién lo ha lanzado.',
    },
    {
      id: 'coge-uno',
      de: 'cola',
      a: 'uno',
      sale: 2,
      llega: 3,
      texto: 'Un objeto detrás de otro',
      explicacion: 'El hilo 1 ayuda con lo que él mismo ha lanzado.',
    },
    {
      id: 'recoge',
      de: 'espera',
      a: 'dos',
      sale: 5,
      llega: 6,
      texto: 'La fibra A',
      explicacion:
        'El hilo 2 acaba el último objeto, mira la lista y encuentra a la A con el contador a cero. Empezó en el hilo 1 y sigue en el 2.',
    },
  ],
  actividades: [
    {
      id: 'anima-dos',
      de: 'dos',
      desde: 2,
      hasta: 5,
      texto: 'Anima objetos',
      explicacion: 'Al terminar cada uno le resta uno al contador.',
      espera: false,
    },
    {
      id: 'anima-uno',
      de: 'uno',
      desde: 3,
      hasta: 5,
      texto: 'Anima objetos',
      explicacion: 'Con la fibra B. Si se hubiera dormido esperando, los cien los haría el otro.',
      espera: false,
    },
    {
      id: 'parada',
      de: 'espera',
      desde: 2,
      hasta: 5,
      texto: 'La fibra A está quieta',
      explicacion: 'No gasta ningún núcleo. Ocupa su pila y un hueco en la lista.',
      espera: true,
    },
    {
      id: 'sigue',
      de: 'dos',
      desde: 6,
      hasta: 7,
      texto: 'Sigue la función',
      explicacion: 'En la línea que va después de esperar, con sus variables como estaban.',
      espera: false,
    },
  ],
  citas: [{ recurso: '15_pap_2015_gyrling_parallelizing_naughty_dog_engine_fibers', lugar: 'pp. 24–34' }],
};

export default secuencia;
