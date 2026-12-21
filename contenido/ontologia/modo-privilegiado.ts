import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'modo-privilegiado',
  nombre: 'modo privilegiado',
  ingles: 'kernel mode',
  variantes: ['modo núcleo', 'modo supervisor', 'supervisor mode', 'privileged mode', 'anillo 0'],
  necesidad:
    'El mismo procesador ejecuta el núcleo y los programas que el núcleo tiene que controlar. Si obedeciera por igual a los dos, un programa podría apagar las interrupciones, cambiar el mapa de la memoria y quedarse con la máquina.',
  definicion:
    'Estado del procesador en el que acepta todas sus instrucciones y deja usar todos sus registros, incluidos los que configuran la memoria, las interrupciones y las entradas al núcleo.',
  frontera:
    'Es un estado del procesador y no de un programa ni de un usuario. Un programa del administrador del sistema (`root`) corre en modo usuario como cualquier otro, y lo que cambia es lo que el núcleo le concede cuando pide algo. El modo tampoco dice nada de archivos: que un programa no pueda abrir uno lo decide el código del núcleo.',
  falsosAmigos: [
    {
      palabra: 'root',
      idioma: 'en',
      aclaracion:
        'Es el usuario administrador de un Unix. Sus programas también se estrellan si ejecutan `cli`, porque su nivel en el procesador es el de todos.',
    },
    {
      palabra: 'modo',
      idioma: 'es',
      aclaracion:
        'En x86 se llama también *modo* a la anchura con la que trabaja el procesador (modo real, protegido o de 64 bits). Es otra cosa, y dentro del modo de 64 bits hay un nivel privilegiado y otro que no lo es.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'nucleo-del-sistema-operativo',
      vinculo: 'se-distingue-de',
      explicacion: 'El modo es un estado del circuito. El núcleo es el programa que corre en él.',
    },
    {
      termino: 'interrupcion',
      vinculo: 'se-distingue-de',
      explicacion:
        'Una interrupción es una de las causas por las que el procesador pasa a este modo, a la vez que salta a una dirección que fijó el núcleo.',
    },
  ],
  citas: [
    { recurso: 'intel-2026-sdm-vol3a', lugar: '§6.5, págs. 6-6 y 6-7, y §6.9, págs. 6-23 y 6-24' },
    { recurso: '03-especificacion-2021-riscv-priv', lugar: '§1.2' },
  ],
});
