import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'memoria-comprometida',
  nombre: 'memoria comprometida',
  ingles: 'committed memory',
  variantes: ['memoria comprometida', 'committed memory', 'Committed_AS', 'commit charge'],
  necesidad:
    'Cuando un programa pide memoria y no la toca, el sistema no ha gastado nada, pero ha hecho una promesa. Para saber si podrá cumplirlas todas hace falta sumarlas.',
  definicion:
    'Cantidad de memoria que el [[nucleo-del-sistema-operativo|núcleo del sistema operativo]] tendría que poner, entre RAM y [[espacio-de-intercambio|espacio de intercambio]], si los programas escribieran en todo lo que han pedido y se les ha concedido para escribir. En Linux, la de toda la máquina es `Committed_AS`.',
  frontera:
    'Lo que se proyecta de un archivo solo para leer no cuenta, porque se puede volver a leer del archivo. Las direcciones pedidas sin ningún permiso tampoco. Con `MADV_DONTNEED` se sueltan los marcos y la promesa sigue en pie.',
  falsosAmigos: [
    {
      palabra: 'memoria reservada',
      idioma: 'es',
      aclaracion:
        'Mucha gente usa «reservar» para cualquier petición de memoria. En este libro, reservar es apartar direcciones, y no compromete a nadie a poner memoria detrás.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'memoria-residente',
      vinculo: 'se-distingue-de',
      explicacion: 'La comprometida es lo prometido. La residente, lo que ya tiene un marco.',
    },
    {
      termino: 'sobrecompromiso',
      vinculo: 'se-distingue-de',
      explicacion: 'Hay sobrecompromiso cuando esta suma pasa de lo que la máquina podría poner.',
    },
  ],
  citas: [
    { recurso: '03-especificacion-2025-kdoc-mm_overcommit_accounting', lugar: '«How It Works»' },
    { recurso: '03-especificacion-2025-man-man5_proc_meminfo', lugar: 'Committed_AS' },
  ],
});
