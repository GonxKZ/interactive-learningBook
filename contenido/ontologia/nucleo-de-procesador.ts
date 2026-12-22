import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'nucleo-de-procesador',
  nombre: 'núcleo',
  ingles: 'core',
  variantes: ['core', 'CPU core', 'processor core'],
  necesidad:
    'Desde que un chip lleva varios procesadores dentro, decir «el procesador» no aclara si se habla del chip o de uno de ellos.',
  definicion:
    'Cada uno de los procesadores completos que comparten un chip. Tiene su contador de programa, sus registros, su cauce y sus unidades, y ejecuta un programa sin depender de los demás.',
  frontera:
    'Compartir chip se nota. Los núcleos suelen repartirse la última caché, el camino a la memoria y el límite de potencia, así que un núcleo va más despacio cuando los otros trabajan.',
  falsosAmigos: [
    {
      palabra: 'kernel',
      idioma: 'en',
      aclaracion:
        'También se traduce por núcleo, y es la parte central de un sistema operativo. En este libro se llama núcleo del sistema operativo cuando puede confundirse.',
    },
    {
      palabra: 'CUDA core',
      idioma: 'en',
      aclaracion:
        'En una tarjeta gráfica de NVIDIA, un *core* es una unidad que hace cuentas, sin contador de programa propio. Se parece más a una ALU que a un núcleo.',
    },
    {
      palabra: 'hyper-threading',
      idioma: 'en',
      aclaracion:
        'Un núcleo puede llevar los registros de dos hilos y repartir sus unidades entre ellos. El sistema operativo ve dos procesadores y hay un solo núcleo.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'segmentacion-de-instrucciones',
      vinculo: 'se-implementa-con',
      explicacion: 'Cada núcleo tiene su propio cauce.',
    },
  ],
  citas: [
    { recurso: '17-2023-cmu-15418-lec01-whyparallelism', lugar: 'pp. 20-22' },
    { recurso: '02-bakhvalov-2024-perf-book-2ed', lugar: '§1, p. 12' },
  ],
});
