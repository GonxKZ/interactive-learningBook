import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'iommu',
  nombre: 'IOMMU',
  ingles: 'I/O memory management unit',
  variantes: ['unidad de gestión de memoria de entrada y salida', 'IOMMUs'],
  necesidad:
    'Un dispositivo que escribe en la memoria sin pasar por el procesador se salta todas las protecciones entre programas. Una dirección equivocada en una ficha puede destrozar la memoria de cualquiera.',
  definicion:
    'Una pieza entre los dispositivos y la memoria que traduce cada dirección de bus a una física, con una tabla por dispositivo o grupo de dispositivos, y rechaza las que no están en ella.',
  frontera:
    'No mira los datos. Si la dirección está concedida, pasa lo que venga, aunque sea un disparate. Y solo protege si el sistema la ha configurado para traducir. En algunos grupos se deja la dirección de bus igual a la física, por velocidad o porque un dispositivo lo necesita.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'direccion-de-bus',
      vinculo: 'presupone',
      explicacion: 'Es lo que recibe. Lo que entrega es una dirección física.',
    },
    {
      termino: 'mmu',
      vinculo: 'se-distingue-de',
      explicacion:
        'La MMU traduce lo que piden los núcleos, con la tabla del programa que está corriendo. Esta traduce lo que piden los dispositivos, con la tabla de cada uno.',
    },
  ],
  citas: [
    { recurso: 'linux-2026-dma-api-howto', lugar: '«CPU and DMA addresses»' },
    { recurso: 'corbet-rubini-kroah-hartman-2005-ldd3', lugar: 'cap. 15, p. 445' },
  ],
});
