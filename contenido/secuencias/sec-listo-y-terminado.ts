import type { Secuencia } from '#dominio/explicaciones/secuencia.ts';

/** El orden es lo único que se lee en el eje: lo que tarda cada paso no está medido. */
const secuencia: Secuencia = {
  id: 'sec-listo-y-terminado',
  titulo: 'Los mismos 64 bytes, con un aviso antes y con un aviso después',
  unidadDeTiempo: null,
  participantes: [
    {
      id: 'con-epoll',
      nombre: 'Programa con epoll',
      queEs: 'Pregunta qué hay listo y después lo lee él. Usa un búfer suyo solo un momento.',
      termino: 'aviso-de-disponibilidad',
    },
    {
      id: 'nucleo',
      nombre: 'Núcleo',
      queEs: 'Recibe los paquetes y guarda los bytes en la cola de cada socket.',
      termino: 'nucleo-del-sistema-operativo',
    },
    {
      id: 'con-anillos',
      nombre: 'Programa con io_uring',
      queEs: 'Encarga la lectura entera, con el búfer incluido, y espera a que esté hecha.',
      termino: 'aviso-de-terminacion',
    },
    {
      id: 'red',
      nombre: 'La red',
      queEs: 'De donde llegan los bytes de los dos clientes, cuando quieren ellos.',
    },
  ],
  intercambios: [
    {
      id: 'pregunta',
      de: 'con-epoll',
      a: 'nucleo',
      sale: 1,
      llega: 2,
      texto: 'epoll_wait',
      explicacion: '«¿Hay algo que leer?». No dice dónde quiere los bytes, porque todavía no pide ninguno.',
    },
    {
      id: 'encargo',
      de: 'con-anillos',
      a: 'nucleo',
      sale: 1,
      llega: 2,
      texto: 'lee 64 bytes aquí',
      explicacion:
        'Va la operación completa, con el descriptor, el búfer y cuántos bytes caben. Desde ahora ese búfer es del núcleo.',
    },
    {
      id: 'llegan',
      de: 'red',
      a: 'nucleo',
      sale: 6,
      llega: 7,
      texto: '64 bytes para cada uno',
      explicacion:
        'Los deja la tarjeta de red. El núcleo mira de qué conexión son y los apunta en la cola de cada socket.',
    },
    {
      id: 'listo',
      de: 'nucleo',
      a: 'con-epoll',
      sale: 8,
      llega: 9,
      texto: 'está listo',
      explicacion: 'Es solo una pista. Los bytes siguen en el núcleo y otro hilo podría llevárselos antes.',
    },
    {
      id: 'terminado',
      de: 'nucleo',
      a: 'con-anillos',
      sale: 10,
      llega: 11,
      texto: 'hecho: 64',
      explicacion: 'Los bytes ya están en el búfer. No hace falta volver a entrar a por ellos.',
    },
    {
      id: 'lee',
      de: 'con-epoll',
      a: 'nucleo',
      sale: 10,
      llega: 11,
      texto: 'read',
      explicacion: 'La segunda llamada al sistema. Ahora sí dice dónde quiere los bytes.',
    },
    {
      id: 'bytes',
      de: 'nucleo',
      a: 'con-epoll',
      sale: 13,
      llega: 14,
      texto: '64 bytes',
      explicacion: 'Al volver de `read`, los bytes están en el búfer del programa.',
    },
  ],
  actividades: [
    {
      id: 'duerme-epoll',
      de: 'con-epoll',
      desde: 2,
      hasta: 9,
      texto: 'dormido',
      explicacion:
        'Espera en `epoll_wait` a que hable cualquiera de sus clientes. No tiene ningún búfer apartado.',
      espera: true,
    },
    {
      id: 'duerme-anillos',
      de: 'con-anillos',
      desde: 2,
      hasta: 11,
      texto: 'el búfer está prestado',
      explicacion:
        'Puede dormir o seguir con otra cosa. Lo que no puede es tocar ese búfer. Con diez mil clientes callados habría diez mil prestados.',
      espera: true,
    },
    {
      id: 'copia-anillos',
      de: 'nucleo',
      desde: 8,
      hasta: 10,
      texto: 'copia a su búfer',
      explicacion:
        'La copia es la misma que hará `read` para el otro. Aquí la hace el núcleo sin que se la pidan otra vez.',
      espera: false,
    },
    {
      id: 'copia-epoll',
      de: 'nucleo',
      desde: 11,
      hasta: 13,
      texto: 'copia al búfer de read',
      explicacion: 'Los bytes pasan de la cola del socket al programa, y dejan su sitio en la cola.',
      espera: false,
    },
  ],
  citas: [
    {
      recurso: '16_gui_1999_kegel_the_c10k_problem',
      lugar: '«I/O Strategies»',
    },
    { recurso: '16_pap_2019_axboe_efficient_io_with_io_uring', lugar: '§4.0 y §4.1, págs. 3 y 4' },
  ],
};

export default secuencia;
