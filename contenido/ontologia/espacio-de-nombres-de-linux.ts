import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'espacio-de-nombres-de-linux',
  nombre: 'Espacio de nombres de Linux',
  ingles: 'Linux namespace',
  variantes: [
    'espacio de nombres de Linux',
    'espacios de nombres de Linux',
    'Linux namespace',
    'espacio de PID',
    'espacios de PID',
  ],
  necesidad:
    'Los números de proceso, las rutas, los puertos y los usuarios son únicos en toda la máquina. Dos programas que quieran el mismo no pueden tenerlo, y cualquiera puede nombrar lo de los demás.',
  definicion:
    'Tabla del [[nucleo-del-sistema-operativo|núcleo]] que da sentido a los nombres de una clase de cosas, como los números de proceso o las rutas. Cada [[proceso|proceso]] está en uno de cada clase, y sus hijos nacen en los mismos si nadie pide otra cosa.',
  frontera:
    'Separa nombres, no cantidades. Quien está dentro no puede nombrar la memoria de otro, y puede gastar toda la de la máquina si no hay además un grupo de control. Desde fuera se ve todo lo que hay dentro.',
  falsosAmigos: [
    {
      palabra: 'espacio de nombres',
      idioma: 'es',
      aclaracion:
        'El `namespace` de C++ agrupa identificadores para que no choquen y desaparece al compilar. El de Linux existe mientras el programa está en marcha y lo lleva el núcleo.',
    },
    {
      palabra: 'espacio de direcciones',
      idioma: 'es',
      aclaracion:
        'Es la memoria que ve un proceso, y tiene uno cada proceso desde mucho antes. Los espacios de nombres los comparten grupos enteros.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'contenedor-de-linux',
      vinculo: 'parte-de',
      explicacion: 'Es lo que le da al contenedor su propia vista de la máquina.',
    },
    {
      termino: 'grupo-de-control',
      vinculo: 'se-distingue-de',
      explicacion: 'El espacio decide qué se puede nombrar. El grupo, cuánto se puede gastar.',
    },
  ],
  citas: [
    { recurso: '03-especificacion-2025-man-man2_clone', lugar: 'CLONE_NEWNS a CLONE_NEWUTS' },
    { recurso: '03-especificacion-2025-man-man5_proc_pid_status', lugar: 'NSpid' },
  ],
});
