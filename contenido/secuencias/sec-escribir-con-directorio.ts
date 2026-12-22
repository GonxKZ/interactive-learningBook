import type { Secuencia } from '#dominio/explicaciones/secuencia.ts';

const secuencia: Secuencia = {
  id: 'sec-escribir-con-directorio',
  titulo: 'Quitar dos copias sin molestar a los demás',
  unidadDeTiempo: null,
  participantes: [
    {
      id: 'nucleo-0',
      nombre: 'Núcleo 0',
      queEs: 'Quiere escribir en la línea y no la tiene.',
    },
    {
      id: 'directorio',
      nombre: 'El directorio',
      queEs: 'Tiene apuntado que la línea está en S en los núcleos 1 y 2, y guarda la copia buena.',
      termino: 'directorio-de-coherencia',
    },
    {
      id: 'nucleo-1',
      nombre: 'Núcleo 1',
      queEs: 'Tiene una copia en S. Puede estar leyéndola ahora mismo.',
    },
    {
      id: 'nucleo-2',
      nombre: 'Núcleo 2',
      queEs: 'Tiene otra copia en S.',
    },
    {
      id: 'los-demas',
      nombre: 'Núcleos 3 a 7',
      queEs: 'No tienen la línea. En un bus habrían tenido que mirar si la tenían.',
    },
  ],
  intercambios: [
    {
      id: 'pide',
      de: 'nucleo-0',
      a: 'directorio',
      sale: 0,
      llega: 2,
      texto: 'GetM',
      explicacion: 'La petición va a un solo sitio. Nadie más la ve.',
    },
    {
      id: 'manda-el-dato',
      de: 'directorio',
      a: 'nucleo-0',
      sale: 3,
      llega: 5,
      texto: 'La línea, y espera 2 acuses',
      explicacion:
        'El directorio manda los datos y dice cuántas copias hay que quitar. El núcleo 0 ya tiene los 64 bytes y todavía no puede escribir.',
    },
    {
      id: 'invalida-al-1',
      de: 'directorio',
      a: 'nucleo-1',
      sale: 3,
      llega: 5,
      texto: 'Invalida',
      explicacion: 'Solo avisa a los que tiene en la lista.',
    },
    {
      id: 'invalida-al-2',
      de: 'directorio',
      a: 'nucleo-2',
      sale: 3,
      llega: 6,
      texto: 'Invalida',
      explicacion: 'Este aviso puede tardar más que el otro. Por eso hacen falta los acuses.',
    },
    {
      id: 'acuse-del-1',
      de: 'nucleo-1',
      a: 'nucleo-0',
      sale: 6,
      llega: 8,
      texto: 'Hecho',
      explicacion:
        'El núcleo 1 ha tirado su copia. Contesta a quien va a escribir y no al directorio, y así ahorra un viaje.',
    },
    {
      id: 'acuse-del-2',
      de: 'nucleo-2',
      a: 'nucleo-0',
      sale: 7,
      llega: 9,
      texto: 'Hecho',
      explicacion:
        'Con el segundo acuse, el núcleo 0 sabe que nadie puede leer ya el valor de antes, y pasa la línea a M.',
    },
  ],
  actividades: [
    {
      id: 'espera',
      de: 'nucleo-0',
      desde: 5,
      hasta: 9,
      texto: 'Tiene el dato y espera',
      explicacion:
        'Si escribiera ahora, el núcleo 2 podría seguir leyendo el valor viejo. Habría un escritor y un lector a la vez.',
      espera: true,
    },
    {
      id: 'escribe',
      de: 'nucleo-0',
      desde: 9,
      hasta: 11,
      texto: 'Escribe',
      explicacion: 'Tiene la única copia. El directorio ya ha apuntado que el dueño es él.',
      espera: false,
    },
    {
      id: 'sin-enterarse',
      de: 'los-demas',
      desde: 0,
      hasta: 11,
      texto: 'A lo suyo',
      explicacion:
        'No reciben ningún mensaje. En un bus, los cinco habrían buscado la línea en su caché para nada.',
      espera: false,
    },
  ],
  citas: [{ recurso: 'nagarajan-sorin-hill-wood-2020-primer-2ed', lugar: '§8.2.2, figura 8.3, pp. 154-155' }],
};

export default secuencia;
