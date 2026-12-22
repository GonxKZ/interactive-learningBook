import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'dma',
  nombre: 'DMA',
  ingles: 'direct memory access',
  variantes: ['acceso directo a la memoria', 'por DMA', 'motor de DMA'],
  necesidad:
    'Llevar un bloque de datos a un dispositivo palabra a palabra ocupa un núcleo entero en un trabajo que no necesita ninguna decisión.',
  definicion:
    'Que un dispositivo lea o escriba la memoria principal por su cuenta. El procesador le dice dónde están los datos, cuántos son y en qué sentido van, y el dispositivo le avisa cuando ha acabado.',
  frontera:
    'No es gratis para el procesador, que prepara el búfer, le consigue una dirección y atiende el aviso. Con pocos bytes puede costar más que copiarlos. Tampoco lo es para la memoria, porque lo que gasta el dispositivo le falta a los programas.',
  falsosAmigos: [
    {
      palabra: 'direct',
      idioma: 'en',
      aclaracion:
        'Directo quiere decir que los datos no pasan por el procesador. Por el camino puede haber un puente, un IOMMU que traduce y una caché que contesta.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'direccion-de-bus',
      vinculo: 'presupone',
      explicacion: 'Es la dirección que hay que darle al dispositivo. La del programa no le sirve.',
    },
    {
      termino: 'iommu',
      vinculo: 'se-distingue-de',
      explicacion: 'El DMA lleva los datos. El IOMMU decide si esa dirección vale y adónde va a parar.',
    },
  ],
  citas: [
    { recurso: '03-libro-2023-ostep-36-file-devices', lugar: '§36.5, pp. 6-7' },
    { recurso: 'drepper-2007-memory', lugar: '§2, p. 3' },
  ],
});
