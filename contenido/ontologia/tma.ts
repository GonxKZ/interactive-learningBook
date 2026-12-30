import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'tma',
  nombre: 'TMA',
  ingles: 'Tensor Memory Accelerator',
  variantes: ['UTMALDG', 'cp.async.bulk.tensor'],
  necesidad:
    'Copiar una tesela con copias pequeñas gasta miles de instrucciones y obliga a cada hilo a calcular sus direcciones.',
  definicion:
    'Unidad de Hopper que copia una tesela entera entre la memoria global y la compartida. Un solo hilo le da un descriptor del array y la esquina, y ella calcula las direcciones.',
  frontera:
    'Existe desde Hopper. El descriptor lo suele preparar la CPU, y lo que mueve son teselas de un tamaño fijo, no direcciones sueltas.',
  falsosAmigos: [
    {
      palabra: 'tensor',
      idioma: 'es',
      aclaracion:
        'Aquí un tensor es solo un array de una a cinco dimensiones. La TMA no hace ninguna cuenta con él.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'copia-asincrona',
      vinculo: 'se-distingue-de',
      explicacion: 'En la copia asíncrona cada hilo pide lo suyo.',
    },
    {
      termino: 'memoria-compartida-de-bloque',
      vinculo: 'presupone',
      explicacion: 'Es una de las dos puntas de la copia.',
    },
  ],
  citas: [
    { recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar: '§4.13' },
    { recurso: '17-2026-nvidia-ptx-isa-9-5', lugar: '§9.7.10.28.5' },
    { recurso: '17-2022-choquette-hopper-in-depth', lugar: '§Tensor Memory Accelerator' },
  ],
});
