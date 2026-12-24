import type { Secuencia } from '#dominio/explicaciones/secuencia.ts';

const guia = (lugar: string) => ({ recurso: 'linux-2026-dma-api-howto', lugar });

/** Una recepción por DMA, de principio a fin. El orden es el real; las distancias entre pasos, no. */
const secuencia: Secuencia = {
  id: 'sec-recibir-un-paquete',
  titulo: 'La tarjeta de red deja un paquete en la memoria',
  unidadDeTiempo: null,
  participantes: [
    {
      id: 'procesador',
      nombre: 'Procesador',
      queEs:
        'Un núcleo que ejecuta el controlador de la tarjeta, que es la parte del sistema que sabe hablar con ella.',
    },
    {
      id: 'memoria',
      nombre: 'Memoria',
      queEs: 'La DRAM. Aquí están el búfer donde irá el paquete y el anillo de fichas.',
      termino: 'dram',
    },
    {
      id: 'iommu',
      nombre: 'IOMMU',
      queEs:
        'Mira cada dirección que usa la tarjeta y la cambia por la física. Si no la tiene en su tabla, la rechaza.',
      termino: 'iommu',
    },
    {
      id: 'tarjeta',
      nombre: 'Tarjeta de red',
      queEs: 'Recibe paquetes por el cable y los escribe en la memoria por DMA.',
      termino: 'dma',
    },
  ],
  intercambios: [
    {
      id: 'concede',
      de: 'procesador',
      a: 'iommu',
      sale: 0,
      llega: 1,
      texto: 'Concede el búfer a la tarjeta',
      explicacion:
        'Es lo que hace `dma_map_single`. Apunta en la tabla de la tarjeta que esa dirección de bus lleva a esas páginas. Lo que hubiera del búfer en las cachés se escribe o se tira, si la máquina lo necesita.',
    },
    {
      id: 'ficha',
      de: 'procesador',
      a: 'memoria',
      sale: 1.5,
      llega: 2.5,
      texto: 'Escribe la ficha',
      explicacion:
        'Primero la dirección de bus y el tamaño, después una barrera y al final la marca de que está lista. Al revés, la tarjeta podría usar una dirección a medio escribir.',
    },
    {
      id: 'timbre',
      de: 'procesador',
      a: 'tarjeta',
      sale: 3,
      llega: 4,
      texto: 'Llama al timbre',
      explicacion:
        'Escribe en un registro de la tarjeta el número de la última ficha. Es una escritura en una dirección que no lleva a la DRAM.',
    },
    {
      id: 'lee-ficha',
      de: 'memoria',
      a: 'tarjeta',
      sale: 4.5,
      llega: 5.5,
      texto: 'La ficha',
      explicacion: 'La tarjeta la lee por DMA y la guarda. Ya sabe dónde irá el próximo paquete que llegue.',
    },
    {
      id: 'escribe',
      de: 'tarjeta',
      a: 'iommu',
      sale: 8,
      llega: 9,
      texto: 'El paquete, con dirección de bus',
      explicacion:
        'Ha llegado por el cable y lo reparte en escrituras. En todas pone la dirección que leyó en la ficha.',
    },
    {
      id: 'traducido',
      de: 'iommu',
      a: 'memoria',
      sale: 9.2,
      llega: 10.2,
      texto: 'El paquete, con dirección física',
      explicacion:
        'La dirección estaba concedida, así que pasa. Si alguna caché tenía una copia de esas líneas, en un PC el propio hardware la descarta.',
    },
    {
      id: 'terminada',
      de: 'tarjeta',
      a: 'memoria',
      sale: 10,
      llega: 11,
      texto: 'Ficha terminada',
      explicacion:
        'Marca en la ficha cuántos bytes ha escrito. Tiene que llegar después que el paquete, porque es lo que dice que está entero.',
    },
    {
      id: 'aviso',
      de: 'tarjeta',
      a: 'procesador',
      sale: 11.2,
      llega: 12.2,
      texto: 'Interrupción',
      explicacion: 'El núcleo deja lo que estaba haciendo y vuelve al controlador.',
    },
    {
      id: 'retira',
      de: 'procesador',
      a: 'iommu',
      sale: 12.6,
      llega: 13.6,
      texto: 'Retira el permiso',
      explicacion:
        'Es lo que hace `dma_unmap_single`. Desde aquí el búfer vuelve a ser del programa, que ya puede leerlo. El IOMMU puede tardar un poco en olvidar la dirección, porque Linux suele juntar varias retiradas en una.',
    },
    {
      id: 'lee',
      de: 'memoria',
      a: 'procesador',
      sale: 14,
      llega: 15,
      texto: 'Los bytes del paquete',
      explicacion: 'Un núcleo los toca por primera vez.',
    },
  ],
  actividades: [
    {
      id: 'otra-cosa',
      de: 'procesador',
      desde: 3.2,
      hasta: 12.2,
      texto: 'Otra cosa',
      explicacion:
        'Ejecuta otros programas. El búfer no es suyo, y lo que leyera ahora podría ser un paquete a medias.',
      espera: false,
    },
    {
      id: 'espera-cable',
      de: 'tarjeta',
      desde: 5.5,
      hasta: 7.5,
      texto: 'Espera un paquete',
      explicacion: 'Puede durar un microsegundo o una hora. Las fichas están preparadas de antemano por eso.',
      espera: true,
    },
    {
      id: 'es-de-la-tarjeta',
      de: 'memoria',
      desde: 1,
      hasta: 13.6,
      texto: 'El búfer es de la tarjeta',
      explicacion:
        'Desde que se concede hasta que se retira el permiso, el programa no debe leerlo ni escribirlo.',
      espera: false,
    },
  ],
  citas: [
    guia('«CPU and DMA addresses», «Types of DMA mappings» y «Using Streaming DMA mappings»'),
    { recurso: '03-libro-2023-ostep-36-file-devices', lugar: '§36.4 y §36.5, pp. 5-7' },
    { recurso: 'corbet-rubini-kroah-hartman-2005-ldd3', lugar: 'cap. 15, pp. 445-449' },
  ],
};

export default secuencia;
