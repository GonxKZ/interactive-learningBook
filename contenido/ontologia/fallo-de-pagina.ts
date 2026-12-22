import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'fallo-de-pagina',
  nombre: 'fallo de página',
  ingles: 'page fault',
  variantes: ['fallo de página', 'fallos de página', 'page fault', 'page faults', '#PF'],
  necesidad:
    'La MMU no puede terminar un acceso si en la tabla no hay marco para la página o el permiso no alcanza. Alguien tiene que decidir si eso es un error del programa o un trabajo que quedaba pendiente, y la MMU no tiene con qué decidirlo.',
  definicion:
    '[[excepcion-del-procesador|Excepción del procesador]] que salta cuando la [[mmu|MMU]] no encuentra traducción para una dirección o la encuentra y no permite ese acceso. El procesador deja la instrucción sin hacer, apunta la dirección y el motivo y salta al [[nucleo-del-sistema-operativo|núcleo del sistema operativo]], que arregla la tabla para que la instrucción se repita o envía una señal al programa.',
  frontera:
    'No dice si el programa ha hecho algo mal. Casi todos los fallos de página se resuelven sin que el programa se entere. Es *menor* si se resuelve con lo que ya hay en la RAM, y *mayor* si hay que esperar al disco.',
  falsosAmigos: [
    {
      palabra: 'segmentation fault',
      idioma: 'en',
      aclaracion:
        'Es el mensaje que sale cuando el programa muere por `SIGSEGV`. Detrás hay casi siempre un fallo de página que el núcleo no ha podido resolver, y la inmensa mayoría de los fallos de página no acaban así.',
    },
    {
      palabra: 'fallo de TLB',
      idioma: 'es',
      aclaracion:
        'Falta la copia de la traducción, y en x86-64 el procesador la busca en las tablas por su cuenta. Si allí tampoco está, entonces hay un fallo de página.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Se cuentan con `getrusage`, en los campos `ru_minflt` y `ru_majflt`. Un programa se entera de los que no se resuelven instalando un manejador de `SIGSEGV`.',
      codigo: 'struct rusage uso;\ngetrusage(RUSAGE_SELF, &uso);\nprintf("%ld\\n", uso.ru_minflt);',
    },
    cpp: { como: 'Igual que en C.' },
    java: {
      noExiste:
        'El lenguaje no los nombra. La máquina virtual sí los usa por dentro, y convierte algunos en un `NullPointerException`.',
    },
    python: { como: 'Con el módulo `resource`, en `resource.getrusage(resource.RUSAGE_SELF).ru_minflt`.' },
    rust: { como: 'Con la función `getrusage` de la biblioteca `libc`, igual que en C.' },
    cuda: {
      noExiste:
        'Un programa de CUDA no los ve. Con la memoria unificada, la tarjeta también los tiene, y el controlador le lleva la página que falta.',
    },
  },
  vecinos: [
    {
      termino: 'excepcion-del-procesador',
      vinculo: 'es-un',
      explicacion: 'En x86 es la número 14.',
    },
    {
      termino: 'tabla-de-paginas',
      vinculo: 'presupone',
      explicacion: 'Salta por lo que hay, o no hay, en una entrada de la tabla.',
    },
    {
      termino: 'senal',
      vinculo: 'se-distingue-de',
      explicacion:
        'El fallo lo lanza el procesador y lo recibe el núcleo del sistema operativo. La señal la envía el núcleo al programa, solo cuando el fallo no tiene arreglo.',
    },
  ],
  citas: [
    { recurso: 'intel-2026-sdm-vol3a', lugar: '§5.7' },
    { recurso: '03-libro-2023-ostep-21-vm-beyondphys', lugar: '§21.3' },
    { recurso: '03-especificacion-2025-man-man2_getrusage', lugar: 'ru_minflt y ru_majflt' },
  ],
});
