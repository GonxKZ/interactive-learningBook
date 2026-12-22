import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'registro-fisico',
  nombre: 'registro físico',
  ingles: 'physical register',
  variantes: ['registros físicos', 'physical registers', 'PRF'],
  necesidad:
    'Un núcleo tiene en marcha varios valores de un mismo registro a la vez, y cada uno tiene que estar en alguna parte. Hay que poder hablar de esas partes sin confundirlas con los nombres del programa.',
  definicion:
    'Cada una de las filas numeradas de celdas, dentro del núcleo, en las que se guarda el valor que produce una instrucción. Un núcleo Zen 4 tiene 224 para enteros.',
  frontera:
    'Ninguna instrucción puede nombrar uno, así que un programa solo los nota por el tiempo: cuando se acaban, el núcleo deja de aceptar instrucciones. No todas las que escriben un registro gastan uno. Una copia entre registros o un `xor` de un registro consigo mismo se resuelven, en muchos núcleos, cambiando la tabla.',
  falsosAmigos: [
    {
      palabra: 'dirección física',
      idioma: 'es',
      aclaracion:
        'En los dos casos «físico» se opone al nombre que usa el programa, pero una dirección física señala un sitio de la memoria principal, fuera del núcleo.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'registro-arquitectonico',
      vinculo: 'se-distingue-de',
      explicacion: 'Un mismo nombre pasa por muchos registros físicos a lo largo del programa.',
    },
    {
      termino: 'renombrado-de-registros',
      vinculo: 'presupone',
      explicacion: 'Sin una tabla que diga qué nombre está en cada uno no se podrían usar.',
    },
  ],
  citas: [
    { recurso: 'amd-2023-sog-zen4-57647', lugar: '§2.10.3, pág. 34' },
    { recurso: 'agner-fog-2026-microarchitecture', lugar: '§24, pág. 249' },
  ],
});
