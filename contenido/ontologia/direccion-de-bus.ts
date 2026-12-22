import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'direccion-de-bus',
  nombre: 'dirección de bus',
  ingles: 'bus address',
  variantes: ['direcciones de bus', 'dirección DMA', 'direcciones DMA', 'DMA address'],
  necesidad:
    'Un dispositivo no pasa por las tablas de páginas del programa. Si se le da un puntero, para él es un número que no significa nada.',
  definicion:
    'La dirección con la que un dispositivo nombra un byte de la memoria. La consigue el sistema operativo para cada búfer y cada dispositivo, y es la que se escribe en sus registros o en sus fichas.',
  frontera:
    'En algunos ordenadores coincide con la dirección física, y de ahí la tentación de usar una por la otra. En cuanto hay un IOMMU por medio dejan de coincidir. Tampoco vale para otro dispositivo, que puede tener su propia traducción.',
  falsosAmigos: [
    {
      palabra: 'bus',
      idioma: 'en',
      aclaracion:
        'El nombre viene de cuando los dispositivos compartían unos mismos cables. PCIe no los comparte, y las direcciones se siguen llamando así.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'dma',
      vinculo: 'presupone',
      explicacion: 'Solo hace falta porque el dispositivo entra en la memoria por su cuenta.',
    },
    {
      termino: 'iommu',
      vinculo: 'presupone',
      explicacion: 'Es quien la convierte en una dirección física, en los ordenadores que lo tienen.',
    },
  ],
  citas: [
    { recurso: 'linux-2026-dma-api-howto', lugar: '«CPU and DMA addresses»' },
    { recurso: 'corbet-rubini-kroah-hartman-2005-ldd3', lugar: 'cap. 15, p. 443' },
  ],
});
