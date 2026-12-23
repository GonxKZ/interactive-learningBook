import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'sm',
  nombre: 'SM',
  ingles: 'streaming multiprocessor',
  variantes: ['streaming multiprocessor', 'multiprocesador de streaming', 'SMX'],
  necesidad:
    'Para añadir potencia a una GPU sin rediseñarla hacía falta una pieza completa que se pudiera repetir muchas veces en el mismo chip.',
  definicion:
    'Parte de una GPU de NVIDIA que ejecuta hilos por su cuenta. Tiene sus registros, sus planificadores, sus unidades de cálculo y su memoria compartida, y recibe bloques de hilos enteros.',
  frontera:
    'No tiene predicción de saltos ni ejecuta fuera de orden. Un bloque no se reparte entre dos SM, y el programa no elige en cuál cae.',
  falsosAmigos: [
    {
      palabra: 'núcleo CUDA',
      idioma: 'es',
      aclaracion:
        'Un SM de Ada tiene 128. Son las unidades que calculan, y ninguna lee instrucciones por su cuenta.',
    },
    {
      palabra: 'streaming',
      idioma: 'en',
      aclaracion:
        'Aquí viene de la manera de llamar a los procesadores de gráficos, que trabajan sobre un flujo de datos. Un SM no tiene que ver con los *streams* de CUDA, que son colas de trabajo.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'nucleo-cuda',
      vinculo: 'se-implementa-con',
      explicacion: 'Son sus unidades de cálculo de 32 bits.',
    },
    {
      termino: 'warp',
      vinculo: 'presupone',
      explicacion:
        'Reparte entre los warps que tiene dentro las instrucciones que puede lanzar en cada ciclo.',
    },
  ],
  citas: [
    { recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar: '§3.2.2' },
    { recurso: '17-2022-nvidia-ada-lovelace-whitepaper', lugar: 'pág. 8' },
  ],
});
