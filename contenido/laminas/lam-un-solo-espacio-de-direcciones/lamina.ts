import type { Lamina } from '#dominio/anatomia/lamina.ts';

const guia = (lugar: string) => ({ recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar });
const manual = (lugar: string) => ({ recurso: '17-2026-nvidia-cuda-runtime-api-13-5', lugar });
const UNO = guia('§2.6.1');
const FIJADA = guia('§2.6.3.1');
const UNIFICADAS = manual('§6.36.3, pág. 583');
const DISTINTAS = manual('§6.36.6, pág. 584');
const COPIAR = manual('pág. 472');
const MAPAS = { recurso: '03-especificacion-2025-man-man5_proc_pid_maps', lugar: 'perms' };
const CUANTAS = { recurso: '03-especificacion-2025-kdoc-x86_64_mm_memory_map', lugar: '§30.2.1' };
const ANTES = { recurso: '17-2026-nvidia-cuda-best-practices-13-5', lugar: '§10.1.4, pág. 35' };

const lamina: Lamina = {
  id: 'lam-un-solo-espacio-de-direcciones',
  titulo: 'De quién es cada puntero',
  pregunta: '¿Cómo sabe CUDA en qué memoria está lo que señala un puntero?',
  omite: [
    'Las direcciones de verdad, que tienen doce cifras hexadecimales y cambian cada vez que se lanza el programa.',
    'Las distancias. Entre la dirección de `malloc` y la de la tarjeta hay billones de números sin usar.',
    'La memoria unificada, que puede estar en un lado o en el otro.',
    'Las demás GPU. Cada una tendría su propio tramo.',
  ],
  fuentes: [UNO, FIJADA, UNIFICADAS, DISTINTAS, COPIAR, ANTES, MAPAS, CUANTAS],
  piezas: [
    {
      id: 'proceso',
      padre: null,
      nombre: 'Las direcciones del proceso',
      categoria: 'implementacion',
      queEs: 'Los números con los que un programa señala la memoria, la de la CPU y la de la GPU.',
      porQue: 'Ninguno se repite. Cada uno es de un solo sitio.',
      sinElla:
        'El mismo número podría valer en la CPU y en la GPU, y habría que apuntar aparte de quién es cada puntero.',
      termino: 'espacio-de-direcciones-virtual-unificado',
      cita: UNO,
    },
    {
      id: 'proceso/permisos',
      padre: 'proceso',
      nombre: 'Los permisos',
      categoria: 'observacion',
      queEs: 'Lo que Linux deja hacer a la CPU en cada tramo de direcciones.',
      porQue: 'En el de la tarjeta no le deja nada, y así esos números quedan reservados.',
      sinElla: 'Un `malloc` podría devolver una dirección que ya es de la tarjeta.',
      cita: MAPAS,
    },
    {
      id: 'proceso/cpu',
      padre: 'proceso',
      nombre: 'La memoria de la CPU',
      categoria: 'implementacion',
      queEs: 'Los tramos de direcciones que llevan a la RAM.',
      porQue: 'La CPU los usa siempre, y la GPU, según cómo se hayan pedido.',
      cita: UNO,
    },
    {
      id: 'proceso/cpu/malloc',
      padre: 'proceso/cpu',
      nombre: 'Un puntero de malloc',
      categoria: 'observacion',
      queEs: 'Una dirección de la que CUDA no sabe nada.',
      porQue: 'La ha dado la biblioteca de C, que no avisa a nadie.',
    },
    {
      id: 'proceso/cpu/registrado',
      padre: 'proceso/cpu',
      nombre: 'Otro, registrado después',
      categoria: 'observacion',
      queEs: 'También salió de `malloc`, y luego pasó por `cudaHostRegister`.',
      porQue: 'Sirve para memoria que ha pedido una biblioteca que no es nuestra.',
      cita: guia('§2.6.3'),
    },
    {
      id: 'proceso/cpu/fijado',
      padre: 'proceso/cpu',
      nombre: 'Un puntero de cudaMallocHost',
      categoria: 'implementacion',
      queEs: 'Memoria de la CPU, fijada. Vale tal cual dentro de un kernel.',
      porQue: 'La ha pedido CUDA, así que la conoce desde el principio.',
      termino: 'memoria-anfitrion-mapeada',
      cita: FIJADA,
    },
    {
      id: 'proceso/gpu',
      padre: 'proceso',
      nombre: 'La memoria de la GPU',
      categoria: 'implementacion',
      queEs: 'El tramo que lleva a los chips de la tarjeta.',
      porQue: 'La GPU tiene sus números, y ninguno coincide con los de la RAM.',
      cita: UNO,
    },
    {
      id: 'proceso/gpu/cudamalloc',
      padre: 'proceso/gpu',
      nombre: 'Un puntero de cudaMalloc',
      categoria: 'implementacion',
      queEs: 'Una dirección de la tarjeta, guardada en una variable de la CPU.',
      porQue: 'Es la que necesitan los kernels para ir deprisa.',
      termino: 'memoria-global',
      cita: UNO,
    },
    {
      id: 'proceso/pregunta',
      padre: 'proceso',
      nombre: 'La pregunta a CUDA',
      categoria: 'implementacion',
      queEs: '`cudaPointerGetAttributes`. Se le da una dirección y dice de quién es.',
      porQue: 'Como ninguna se repite, le basta con el número.',
      cita: UNIFICADAS,
    },
    {
      id: 'copia',
      padre: null,
      nombre: 'Una copia',
      categoria: 'implementacion',
      queEs:
        '`cudaMemcpy`. Recibe la dirección a la que va, la dirección de la que sale y cuántos bytes son.',
      porQue: 'Con `cudaMemcpyDefault` averigua ella sola en qué sentido tiene que ir.',
      sinElla: 'Lo que está en una memoria no se podría usar en la otra.',
      cita: COPIAR,
    },
    {
      id: 'cpu',
      padre: null,
      nombre: 'La CPU',
      categoria: 'abi',
      queEs: 'Quien ejecuta el programa y tiene guardados los cuatro punteros.',
      porQue: 'Puede leer con tres de ellos. Con el cuarto, el programa se para.',
    },
    {
      id: 'kernel',
      padre: null,
      nombre: 'Un kernel',
      categoria: 'implementacion',
      queEs: 'Código que se ejecuta en la GPU y recibe los punteros como argumentos.',
      porQue: 'Dos le valen siempre. Los otros dos, según el ordenador.',
      cita: DISTINTAS,
    },
  ],
  relaciones: [
    {
      tipo: 'protege',
      desde: 'proceso/permisos',
      hacia: 'proceso/gpu',
      explicacion:
        'Sin permiso para nada, el tramo no se lo puede quedar otro `malloc` y la CPU no puede entrar.',
    },
    {
      tipo: 'controla',
      desde: 'proceso/permisos',
      hacia: 'cpu',
      explicacion: 'En cada lectura se mira si el tramo la permite. Si no, Linux para el programa.',
    },
    {
      tipo: 'precede',
      desde: 'proceso/cpu/malloc',
      hacia: 'proceso/cpu/registrado',
      explicacion: '`cudaHostRegister` la fija donde está. La dirección no cambia, y CUDA ya la conoce.',
    },
    {
      tipo: 'describe',
      desde: 'proceso/pregunta',
      hacia: 'proceso/gpu/cudamalloc',
      explicacion: 'Dice que es de la GPU, y de cuál, sin leer lo que hay en ella.',
      cita: UNIFICADAS,
    },
    {
      tipo: 'necesita',
      desde: 'copia',
      hacia: 'proceso',
      explicacion: 'Si dos memorias pudieran usar la misma dirección, no habría manera de saber el sentido.',
      cita: UNO,
    },
    {
      tipo: 'copia',
      desde: 'proceso/gpu/cudamalloc',
      hacia: 'proceso/cpu/malloc',
      explicacion: 'Sube, porque el origen es de la CPU y el destino, de la GPU.',
    },
    {
      tipo: 'copia',
      desde: 'proceso/cpu/fijado',
      hacia: 'proceso/gpu/cudamalloc',
      explicacion: 'Baja.',
    },
    {
      tipo: 'apunta',
      desde: 'kernel',
      hacia: 'proceso/cpu/fijado',
      explicacion: 'Lee con el mismo número que la CPU, y cada lectura cruza el bus.',
      cita: FIJADA,
    },
  ],
  recorridos: [
    {
      id: 'de-quien-es',
      titulo: 'Cuatro punteros, uno por uno',
      pasos: [
        {
          pieza: 'proceso/cpu/malloc',
          texto: 'Se pregunta por la dirección 2. CUDA contesta que no es suya, porque la ha dado `malloc`.',
        },
        {
          pieza: 'proceso/cpu/registrado',
          texto: 'La 9 también salió de `malloc`, pero después se ha registrado y ya la conoce.',
        },
        {
          pieza: 'proceso/cpu/fijado',
          texto: 'La 19 la ha dado `cudaMallocHost`, así que nació fijada.',
        },
        { pieza: 'proceso/gpu/cudamalloc', texto: 'Y la 26 es de la tarjeta.' },
        {
          pieza: 'copia',
          texto:
            'A una copia le llegan solo dos números, el de destino y el de origen. Con lo que ya se sabe de ellos, le toca ir de la CPU a la GPU.',
        },
        {
          pieza: 'proceso/gpu',
          texto: 'El 5 cruza el bus y queda en la tarjeta, en la 26. El que había en la 2 sigue en su sitio.',
        },
      ],
    },
    {
      id: 'antes',
      titulo: 'Cuando cada memoria contaba desde cero',
      pasos: [
        {
          pieza: 'proceso',
          texto: 'Antes había dos cuentas. La de la RAM empieza en el 0, y la de la tarjeta, también.',
        },
        {
          pieza: 'proceso/gpu/cudamalloc',
          texto: '`cudaMalloc` devuelve un 2, que es el mismo número que ha dado `malloc`.',
        },
        {
          pieza: 'copia',
          texto: 'A la copia le llegan dos doses, y no hay manera de saber de qué memoria es cada uno.',
        },
        {
          pieza: 'copia',
          texto:
            'Por eso había que decirle el sentido, y el programa tenía que llevar apuntado de quién era cada puntero.',
        },
        {
          pieza: 'proceso',
          texto:
            'Con una sola cuenta, a la tarjeta le tocan números que no usa nadie más. Su 2 pasa a ser el 26.',
        },
      ],
    },
    {
      id: 'registrar',
      titulo: 'Registrar memoria que ha pedido otro',
      pasos: [
        {
          pieza: 'proceso/cpu/registrado',
          texto:
            'Esta memoria la ha pedido con `malloc` una biblioteca que no usa CUDA. Si se pregunta por la 9, contesta que no es suya.',
        },
        {
          pieza: 'proceso/cpu/registrado',
          texto:
            'Con `cudaHostRegister` se clava donde está. El número sigue siendo el 9, y lo que hay dentro no se toca.',
        },
        {
          pieza: 'proceso/pregunta',
          texto: 'Se vuelve a preguntar por la 9, y ahora la respuesta es otra.',
        },
        {
          pieza: 'proceso/pregunta',
          texto:
            'Por la 10 sigue diciendo que no, aunque esté en la misma página y se haya clavado con ella. Solo responde de lo que se le ha registrado.',
        },
      ],
    },
    {
      id: 'la-cpu-la-usa',
      titulo: 'La CPU lee una dirección de la tarjeta',
      pasos: [
        {
          pieza: 'cpu',
          texto: 'El programa lee la dirección 26 desde la CPU, sin acordarse de que es de la GPU.',
        },
        {
          pieza: 'proceso/permisos',
          texto:
            'Antes de leer se mira el permiso del tramo, y son tres rayas. No deja leer, ni escribir, ni ejecutar.',
        },
        {
          pieza: 'cpu',
          texto:
            'Linux para el programa y da el motivo, `SEGV_ACCERR`. La dirección existe, pero está prohibida.',
        },
        {
          pieza: 'proceso/cpu/malloc',
          texto:
            'Así esos números no los puede usar nadie más. Si se vuelve a llamar a `malloc`, dará uno que esté libre, como el 6.',
        },
      ],
    },
    {
      id: 'desde-un-kernel',
      titulo: 'Los cuatro, en un kernel',
      pasos: [
        { pieza: 'kernel', texto: 'Un kernel recibe la 26. Está en su tarjeta, y la lee a 250 GB/s.' },
        {
          pieza: 'proceso/cpu/fijado',
          texto:
            'La 19 le vale con el mismo número que a la CPU. Cada lectura cruza el bus, y son 13 como mucho.',
        },
        {
          pieza: 'proceso/cpu/registrado',
          texto:
            'La 9 también la puede leer, pero para la GPU puede ser otro número, y hay que pedirlo con `cudaHostGetDevicePointer`. En este portátil sale el mismo.',
        },
        {
          pieza: 'proceso/cpu/malloc',
          texto:
            'Con la 2 depende del ordenador. En este funciona, porque el controlador sabe seguir la tabla de Linux. En otros, el kernel se para.',
        },
      ],
    },
    {
      id: 'al-reves',
      titulo: 'Una copia con el sentido cambiado',
      pasos: [
        {
          pieza: 'copia',
          texto:
            'El programa quiere llevar el 5 a la tarjeta, pero escribe `cudaMemcpyDeviceToHost`, que es volver.',
        },
        {
          pieza: 'proceso/pregunta',
          texto: 'CUDA mira de quién es cada número. El 2 no es suyo, y el 26 es de la GPU.',
        },
        {
          pieza: 'proceso/gpu',
          texto:
            'En este portátil hace caso a los números, y el 5 llega a la tarjeta, como quería el programa.',
        },
        {
          pieza: 'copia',
          texto:
            'El manual no lo promete. Con `cudaMemcpyDefault` no se dice ningún sentido, y no hay nada que equivocar.',
        },
      ],
    },
    {
      id: 'la-vuelta',
      titulo: 'De la tarjeta a la RAM',
      pasos: [
        {
          pieza: 'copia',
          texto: 'El 5 está en la tarjeta, y se quiere en la memoria fijada. La copia recibe un 19 y un 26.',
        },
        {
          pieza: 'proceso/cpu/fijado',
          texto: 'El origen es de la GPU y el destino, de la CPU, así que ahora baja.',
        },
        { pieza: 'cpu', texto: 'La CPU lee la 19 como leería cualquier otra, y encuentra el 5.' },
        {
          pieza: 'proceso/cpu/malloc',
          texto: 'Entre dos direcciones de la CPU también se puede copiar, y entonces no hay bus que cruzar.',
        },
      ],
    },
  ],
};

export default lamina;
