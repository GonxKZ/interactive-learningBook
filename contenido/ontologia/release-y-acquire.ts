import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'release-y-acquire',
  nombre: 'release y acquire',
  ingles: 'release and acquire',
  variantes: ['release', 'acquire', 'acq_rel', 'memory_order_release', 'memory_order_acquire'],
  necesidad:
    'Un hilo prepara algo y avisa. Quien ve el aviso tiene que encontrárselo terminado, y nadie más tiene por qué pagar nada.',
  definicion:
    'Pareja de [[orden-de-memoria|órdenes de memoria]]. `release` va en la escritura que avisa y `acquire` en la lectura que lo recoge. Si la segunda encuentra lo que dejó la primera, todo lo que iba antes del aviso [[ocurre-antes|ocurre antes]] que lo que va después de verlo.',
  frontera:
    'Hacen falta los dos. Y no ponen en fila una escritura con una lectura posterior de otra variable, que es lo que necesitan las dos banderas.',
  falsosAmigos: [
    {
      palabra: 'release',
      idioma: 'en',
      aclaracion: 'Aquí es soltar, como se suelta un cerrojo. No es publicar una versión.',
    },
    { palabra: 'acquire', idioma: 'en', aclaracion: 'Es coger lo que otro ha soltado.' },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'sincroniza-con',
      vinculo: 'se-implementa-con',
      explicacion: 'Es la manera más corriente de conseguir esa flecha.',
    },
    {
      termino: 'mutex',
      vinculo: 'parte-de',
      explicacion: 'Cogerlo es un `acquire` y soltarlo, un `release`.',
    },
  ],
  citas: [
    { recurso: '07-spec-2026-wg21-cpp26-n5050', lugar: '§32.5.4, párr. 1 y 2' },
    { recurso: '10-2023-bos-memory-ordering', lugar: '«Release and Acquire Ordering»' },
  ],
});
