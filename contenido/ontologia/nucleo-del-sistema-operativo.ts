import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'nucleo-del-sistema-operativo',
  nombre: 'núcleo del sistema operativo',
  ingles: 'kernel',
  variantes: ['núcleo', 'kernel'],
  necesidad:
    'Quien reparte la máquina necesita que los demás programas no puedan saltarse el reparto. Para eso tiene que poder hacer cosas que ellos no pueden, y conviene saber qué código es ese y qué código no.',
  definicion:
    'Programa que corre en [[modo-privilegiado|modo privilegiado]] desde que arranca la máquina hasta que se apaga, atiende las peticiones, los fallos y las interrupciones, y decide qué programa usa el procesador, qué memoria tiene y a qué dispositivos llega.',
  frontera:
    'No corre todo el tiempo. Mientras un procesador ejecuta un programa corriente, el núcleo está parado en ese procesador, y vuelve cuando el programa pide algo, falla o llega una interrupción. Qué servicios van dentro es una decisión de diseño: Linux mete los archivos, la red y los controladores, y un micronúcleo los deja fuera.',
  falsosAmigos: [
    {
      palabra: 'core',
      idioma: 'en',
      aclaracion:
        'El [[nucleo-de-procesador|núcleo de un procesador]] es un circuito que ejecuta instrucciones. En inglés son dos palabras, *core* y *kernel*, y en español se llaman igual.',
    },
    {
      palabra: 'kernel',
      idioma: 'en',
      aclaracion:
        'En CUDA, un *kernel* es una función que ejecutan a la vez miles de hilos de la tarjeta gráfica. No tiene nada que ver con el sistema operativo.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'sistema-operativo',
      vinculo: 'parte-de',
      explicacion:
        'El resto del sistema operativo son programas corrientes y bibliotecas, que le piden las cosas al núcleo como los tuyos.',
    },
    {
      termino: 'modo-privilegiado',
      vinculo: 'presupone',
      explicacion:
        'Si el procesador obedeciera igual a todos, nada distinguiría al núcleo de una biblioteca que cualquiera puede saltarse.',
    },
    {
      termino: 'nucleo-de-procesador',
      vinculo: 'se-distingue-de',
      explicacion: 'Uno es un programa y el otro, un circuito que lo ejecuta.',
    },
  ],
  citas: [
    { recurso: '03-libro-2025-xv6-riscv-rev5', lugar: '§2.2 y §2.3, págs. 23 y 24' },
    { recurso: '03-libro-2023-ostep-06-cpu-mechanisms', lugar: 'págs. 3 a 9' },
  ],
});
