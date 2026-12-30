import type { Lamina } from '#dominio/anatomia/lamina.ts';

const ada = (lugar: string) => ({ recurso: '17-2022-nvidia-ada-lovelace-whitepaper', lugar });
const guia = (lugar: string) => ({ recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar });
const ajuste = { recurso: '17-2026-nvidia-ada-tuning-guide-13-5', lugar: '§1.4.1.1' };
const amd = (lugar: string) => ({ recurso: 'amd-2023-sog-zen4-57647', lugar });

const lamina: Lamina = {
  id: 'lam-cosas-que-se-llaman-nucleo-o-hilo',
  titulo: 'Lo que se llama núcleo y lo que se llama hilo',
  pregunta: '¿Cuántos núcleos y cuántos hilos tiene este portátil, y qué hace cada uno?',
  omite: [
    'Son las cifras de un portátil con un Ryzen 9 8945HS y una GeForce RTX 4070 Laptop. En otro cambian los números y no los nombres.',
    'Solo cuenta unidades de coma flotante de 32 bits. Faltan los Tensor Cores y los RT Cores de la GPU, y las unidades de enteros de la CPU.',
    'Dibuja la GPU llena, con 48 warps en cada SM. Un kernel que use muchos registros tiene menos.',
    'El Ryzen lleva dentro otra GPU pequeña, de AMD, que no está dibujada.',
    'Los tamaños no son los de los chips. Está a la misma escala lo que se cuenta, las unidades y los hilos.',
  ],
  fuentes: [ada('págs. 8 y 10'), ajuste, amd('§2.11.1, pág. 36')],
  piezas: [
    {
      id: 'cpu',
      padre: null,
      nombre: 'CPU',
      categoria: 'implementacion',
      queEs: 'Un Ryzen 9 8945HS, con ocho núcleos Zen 4.',
      porQue: 'Está hecha para acabar cuanto antes cada hilo, aunque sean pocos.',
    },
    {
      id: 'nucleo-cpu',
      padre: 'cpu',
      nombre: 'Núcleo',
      ingles: 'core',
      categoria: 'implementacion',
      queEs: 'Un procesador completo. Busca instrucciones, las reordena, adivina los saltos y las ejecuta.',
      porQue: 'Cada uno puede llevar un programa distinto sin saber nada de los demás.',
      sinElla: 'No habría quien ejecutara los hilos de la CPU.',
      familia: { cuantas: 8, seDistinguenPor: 'el número que les da Linux' },
      termino: 'nucleo-de-procesador',
    },
    {
      id: 'hilo-cpu',
      padre: 'nucleo-cpu',
      nombre: 'Hilo de CPU',
      ingles: 'hardware thread',
      categoria: 'implementacion',
      queEs:
        'Un contador de programa y unos registros propios dentro de un núcleo. Cada núcleo tiene dos y los atiende a la vez.',
      porQue:
        'Cuando uno espera un dato, el otro sigue usando las unidades. Linux los cuenta como si fueran 16 procesadores.',
      sinElla: 'Ningún hilo del sistema tendría dónde ejecutarse.',
      familia: { cuantas: 2, seDistinguenPor: 'el número de procesador que ve Linux, del 0 al 15' },
      cifras: [{ nombre: 'En toda la CPU', valor: '16', categoria: 'observacion' }],
    },
    {
      id: 'carril-cpu',
      padre: 'nucleo-cpu',
      nombre: 'Carril de FMA',
      categoria: 'implementacion',
      queEs:
        'La parte de una unidad vectorial que multiplica y suma un número de 32 bits. Hay dos unidades de 256 bits, con ocho carriles cada una.',
      porQue: 'Si se cuenta como NVIDIA cuenta los suyos, esto es un núcleo.',
      familia: { cuantas: 16, seDistinguenPor: 'la unidad y el sitio que ocupan en el registro vectorial' },
      cifras: [
        {
          nombre: 'En toda la CPU',
          valor: '128',
          categoria: 'implementacion',
          matiz: '8 núcleos por 2 unidades por 8 números',
          cita: amd('§2.11.1, pág. 36'),
        },
      ],
      cita: amd('§2.11.1, pág. 36'),
    },
    {
      id: 'hilo-so',
      padre: null,
      nombre: 'Hilo del sistema',
      ingles: 'thread',
      categoria: 'norma',
      queEs: 'Lo que crea `std::thread`. Tiene su pila y sus registros, y lo reparte el sistema operativo.',
      porQue: 'Un programa puede pedir muchos más de los que caben a la vez. El sistema los va turnando.',
      detalle: [
        'Se crean de uno en uno, con una llamada al sistema. Los de CUDA los pone en marcha la GPU, un bloque entero cada vez.',
      ],
      termino: 'hilo',
    },
    {
      id: 'gpu',
      padre: null,
      nombre: 'GPU',
      categoria: 'implementacion',
      queEs: 'Una GeForce RTX 4070 Laptop, de la familia Ada.',
      porQue: 'Está hecha para acabar cuanto antes el conjunto, aunque cada hilo vaya despacio.',
    },
    {
      id: 'sm',
      padre: 'gpu',
      nombre: 'SM',
      ingles: 'streaming multiprocessor',
      categoria: 'implementacion',
      queEs: 'La parte de la GPU que recibe bloques de hilos y los ejecuta. Busca sus propias instrucciones.',
      porQue: 'Es lo que en una CPU se llamaría núcleo, porque hace su trabajo sin contar con los demás.',
      sinElla: 'No habría dónde poner un bloque de hilos.',
      familia: { cuantas: 36, seDistinguenPor: 'el número que lee un hilo en `%smid`' },
      termino: 'sm',
    },
    {
      id: 'particion',
      padre: 'sm',
      nombre: 'Partición',
      ingles: 'processing block',
      categoria: 'implementacion',
      queEs: 'Un cuarto de SM, con un planificador que lanza una instrucción por ciclo.',
      porQue: 'Si «núcleo» es quien lanza instrucciones, en la GPU habría 144.',
      sinElla: 'Los warps no tendrían quien lanzara sus instrucciones.',
      familia: { cuantas: 4, seDistinguenPor: 'su número dentro del SM' },
      cifras: [{ nombre: 'En toda la GPU', valor: '144', categoria: 'implementacion', cita: ada('pág. 10') }],
      abre: 'lam-sm-de-ada',
    },
    {
      id: 'nucleo-cuda',
      padre: 'particion',
      nombre: 'Núcleo CUDA',
      ingles: 'CUDA core',
      categoria: 'implementacion',
      queEs:
        'Una unidad que hace cuentas de coma flotante de 32 bits. No busca instrucciones ni decide nada.',
      porQue: 'Es la cifra que sale en las cajas y sirve para comparar una GPU de NVIDIA con otra.',
      familia: { cuantas: 32, seDistinguenPor: 'su sitio en la partición' },
      cifras: [
        {
          nombre: 'En toda la GPU',
          valor: '4608',
          categoria: 'implementacion',
          matiz: '36 SM por 128',
          cita: ada('pág. 8'),
        },
      ],
      termino: 'nucleo-cuda',
    },
    {
      id: 'warp',
      padre: 'particion',
      nombre: 'Warp',
      categoria: 'implementacion',
      queEs: 'Treinta y dos hilos que reciben juntos cada instrucción.',
      porQue:
        'Es lo que el planificador elige. Hace el papel de los dos hilos de un núcleo de la CPU, y aquí hay doce para cada planificador.',
      sinElla: 'Habría que decidir hilo a hilo qué instrucción toca.',
      familia: { cuantas: 12, seDistinguenPor: 'el número que lee un hilo en `%warpid`' },
      cifras: [
        {
          nombre: 'En toda la GPU',
          valor: '1728',
          categoria: 'implementacion',
          matiz: 'como mucho; son 48 en cada SM',
          cita: ajuste,
        },
      ],
      termino: 'warp',
    },
    {
      id: 'hilo-cuda',
      padre: 'warp',
      nombre: 'Hilo de CUDA',
      ingles: 'CUDA thread',
      categoria: 'norma',
      queEs: 'Un carril de un warp, con sus registros y su índice. Es para quien se escribe el kernel.',
      porQue: 'Escribir el programa de uno solo es más fácil que escribir el de 32.',
      familia: { cuantas: 32, seDistinguenPor: 'su carril, del 0 al 31' },
      cifras: [
        {
          nombre: 'En toda la GPU',
          valor: '55 296',
          categoria: 'implementacion',
          matiz: 'como mucho; son 1536 en cada SM',
          cita: guia('§5.1.3, tabla 33'),
        },
      ],
    },
  ],
  relaciones: [
    {
      tipo: 'equivale',
      desde: 'nucleo-cpu',
      hacia: 'sm',
      explicacion:
        'Los dos buscan sus instrucciones y tienen sus registros, sus unidades y su L1. Es la comparación menos mala.',
    },
    {
      tipo: 'equivale',
      desde: 'carril-cpu',
      hacia: 'nucleo-cuda',
      explicacion:
        'Los dos hacen una multiplicación y una suma de 32 bits por ciclo, y ninguno sabe qué programa ejecuta.',
    },
    {
      tipo: 'equivale',
      desde: 'hilo-cpu',
      hacia: 'warp',
      explicacion:
        'Los dos tienen sus registros siempre dentro del chip, y existen para que haya algo que hacer mientras otro espera.',
    },
    {
      tipo: 'necesita',
      desde: 'hilo-so',
      hacia: 'hilo-cpu',
      explicacion: 'Solo avanza mientras el sistema lo tiene puesto en uno de los dieciséis.',
    },
    {
      tipo: 'compite',
      desde: 'warp',
      hacia: 'nucleo-cuda',
      explicacion:
        'Los doce warps de la partición se turnan las mismas 32 unidades, que en cada ciclo trabajan para uno.',
    },
    {
      tipo: 'necesita',
      desde: 'warp',
      hacia: 'particion',
      explicacion: 'Cada warp se queda en la suya, y es su planificador quien lanza sus instrucciones.',
    },
    {
      tipo: 'necesita',
      desde: 'hilo-cuda',
      hacia: 'warp',
      explicacion:
        'Un hilo de CUDA no se lanza nunca solo. Va en su warp, aunque los otros 31 carriles estén vacíos.',
    },
  ],
  recorridos: [
    {
      id: 'contar-lo-mismo',
      titulo: 'Contar lo mismo en los dos lados',
      pasos: [
        { pieza: 'nucleo-cuda', texto: 'En la caja de la GPU pone 4608 núcleos. Son unidades de cálculo.' },
        {
          pieza: 'carril-cpu',
          texto: 'Contadas igual, la CPU tiene 128, dieciséis en cada uno de sus ocho núcleos.',
        },
        {
          pieza: 'particion',
          texto:
            'Son las mismas que tiene un solo SM, el que está fuera de su sitio: 32 en cada una de sus cuatro particiones.',
        },
        {
          pieza: 'nucleo-cpu',
          texto:
            'En la caja de la CPU pone 8. Ahí se cuentan los que buscan y ejecutan instrucciones por su cuenta.',
        },
        { pieza: 'sm', texto: 'Contados igual, la GPU tiene 36.' },
      ],
    },
    {
      id: 'del-hilo-a-la-unidad',
      titulo: 'Quién lleva a quién',
      pasos: [
        {
          pieza: 'hilo-so',
          texto: 'En la CPU, el programa crea un hilo y el sistema operativo le busca sitio.',
        },
        { pieza: 'hilo-cpu', texto: 'Lo pone en uno de los dieciséis, y ahí se queda unos milisegundos.' },
        {
          pieza: 'hilo-cuda',
          texto: 'En la GPU, el programa pide una rejilla y los hilos aparecen todos ya numerados.',
        },
        {
          pieza: 'warp',
          texto: 'Cada uno va en un warp con otros 31, y el warp entra en un SM con su bloque.',
        },
        {
          pieza: 'particion',
          texto: 'El planificador de su partición elige un warp en cada ciclo, sin que intervenga Linux.',
        },
        {
          pieza: 'particion',
          texto: 'Las 32 unidades hacen la cuenta de sus 32 hilos y quedan libres para otro warp.',
        },
      ],
    },
  ],
};

export default lamina;
