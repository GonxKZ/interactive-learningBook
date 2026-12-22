import type { Secuencia } from '#dominio/explicaciones/secuencia.ts';

const VFS = '03-especificacion-2025-kdoc-vfs';

const secuencia: Secuencia = {
  id: 'sec-read-por-las-capas',
  titulo: 'Un read de una página que no está en la memoria',
  unidadDeTiempo: null,
  participantes: [
    {
      id: 'programa',
      nombre: 'Programa',
      queEs: 'El proceso que llama a `read`, con su búfer.',
      termino: 'proceso',
    },
    {
      id: 'vfs',
      nombre: 'VFS',
      queEs:
        'La capa que recibe las llamadas sobre archivos y sabe a qué sistema de archivos pertenece cada uno.',
    },
    {
      id: 'cache',
      nombre: 'Caché de páginas',
      queEs: 'Las páginas de archivos que están en la memoria.',
      termino: 'cache-de-paginas',
    },
    {
      id: 'ext4',
      nombre: 'ext4',
      queEs: 'El sistema de archivos concreto. Sabe en qué bloques del disco está cada página del archivo.',
      termino: 'sistema-de-archivos',
    },
    {
      id: 'disco',
      nombre: 'Disco',
      queEs: 'El aparato que guarda los bloques cuando no hay corriente.',
    },
  ],
  intercambios: [
    {
      id: 'llama',
      de: 'programa',
      a: 'vfs',
      sale: 0,
      llega: 1,
      texto: '`read(fd, buf, 4096)`',
      explicacion:
        'El programa entra en el sistema operativo. Con el descriptor se llega al archivo abierto.',
    },
    {
      id: 'busca',
      de: 'vfs',
      a: 'cache',
      sale: 1,
      llega: 2,
      texto: '¿Está la página 2?',
      explicacion:
        'La página se busca por su archivo y su número. Si estuviera, lo siguiente sería ya la copia.',
    },
    {
      id: 'pide-pagina',
      de: 'cache',
      a: 'ext4',
      sale: 3,
      llega: 4,
      texto: '`readahead`',
      explicacion:
        'No está. Se reserva un marco vacío y se pide al sistema de archivos que lo llene, casi siempre junto con los siguientes. La caché no sabe qué sistema le contesta.',
    },
    {
      id: 'pide-bloque',
      de: 'ext4',
      a: 'disco',
      sale: 5,
      llega: 6,
      texto: 'Bloque del disco',
      explicacion: 'ext4 mira en qué bloque está esa página del archivo y se lo encarga al disco.',
    },
    {
      id: 'datos',
      de: 'disco',
      a: 'cache',
      sale: 11,
      llega: 12,
      texto: '4096 bytes',
      explicacion:
        'El disco escribe los bytes en el marco por su cuenta y avisa con una interrupción. El procesador no los copia.',
    },
    {
      id: 'copia',
      de: 'cache',
      a: 'programa',
      sale: 13,
      llega: 14,
      texto: 'Copia a `buf`',
      explicacion:
        'El segundo viaje, y el único que hace falta cuando la página ya estaba. `read` devuelve 4096 y el programa sigue.',
    },
  ],
  actividades: [
    {
      id: 'dormido',
      de: 'programa',
      desde: 5,
      hasta: 12,
      texto: 'Bloqueado',
      explicacion: 'El proceso no puede seguir sin los datos, y el procesador ejecuta otro mientras tanto.',
      espera: true,
    },
    {
      id: 'trabaja',
      de: 'disco',
      desde: 6,
      hasta: 11,
      texto: 'Leyendo',
      explicacion: 'Casi todo el tiempo de una lectura fría se pasa aquí.',
      espera: false,
    },
  ],
  citas: [
    { recurso: VFS, lugar: 'Introduction y struct address_space_operations' },
    { recurso: '03-especificacion-2025-kdoc-mm_page_cache', lugar: 'Page Cache' },
  ],
};

export default secuencia;
