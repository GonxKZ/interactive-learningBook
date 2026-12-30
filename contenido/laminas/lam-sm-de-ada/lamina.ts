import type { Lamina } from '#dominio/anatomia/lamina.ts';

const ada = (lugar: string) => ({ recurso: '17-2022-nvidia-ada-lovelace-whitepaper', lugar });
const guia = (lugar: string) => ({ recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar });
const jia = (lugar: string) => ({ recurso: '17-2018-jia-dissecting-volta', lugar });

const lamina: Lamina = {
  id: 'lam-sm-de-ada',
  titulo: 'Un SM de Ada',
  pregunta: '¿Por dónde pasa una instrucción de un warp dentro de un SM de Ada?',
  omite: [
    'NVIDIA publica qué unidades hay y cuántas, y no cómo están unidas. El camino entre los registros y las unidades está dibujado para que se entienda.',
    'Faltan las dos unidades de coma flotante de 64 bits que tiene cada SM. El documento de NVIDIA tampoco las dibuja, y lo avisa en una nota.',
    'No dibuja la caché de instrucciones que hay entre la L0 y la memoria, porque el documento de Ada no la nombra.',
    'De los warps que esperan solo se ve su sitio en los registros. Cada partición tiene además donde apuntar por qué instrucción va cada uno.',
    'En el chip las cuatro particiones están una al lado de otra. Aquí van apiladas, y los números de los warps siguen el reparto que se midió en Volta.',
  ],
  fuentes: [ada('págs. 8, 10 y 11'), guia('§3.2.2')],
  piezas: [
    {
      id: 'particion',
      padre: null,
      nombre: 'Partición',
      ingles: 'processing block',
      categoria: 'implementacion',
      queEs:
        'Una de las cuatro partes en que se divide el SM. Tiene su planificador, sus registros y sus unidades.',
      porQue:
        'Un solo planificador tendría que lanzar cuatro instrucciones por ciclo y llegar con cables a 128 unidades. Con cuatro, cada uno lanza una y tiene cerca todo lo que maneja.',
      sinElla: 'El SM lanzaría la cuarta parte de las instrucciones.',
      detalle: [
        'Un warp se queda toda su vida en la partición que le toca. En Volta es la que da el resto de dividir su número entre cuatro, y lo averiguaron midiendo.',
      ],
      familia: { cuantas: 4, seDistinguenPor: 'su número, del 0 al 3' },
      cita: jia('§2.2, pág. 14'),
    },
    {
      id: 'cache-l0',
      padre: 'particion',
      nombre: 'Caché L0',
      ingles: 'L0 instruction cache',
      categoria: 'implementacion',
      queEs: 'Una memoria pequeña con las últimas instrucciones que ha usado la partición.',
      porQue:
        'El planificador lanza una instrucción por ciclo, y no puede ir a buscar cada una a la memoria de la tarjeta.',
      sinElla: 'El planificador se quedaría sin instrucciones que lanzar casi todo el tiempo.',
      cita: ada('pág. 10'),
    },
    {
      id: 'planificador',
      padre: 'particion',
      nombre: 'Planificador',
      ingles: 'warp scheduler',
      categoria: 'implementacion',
      queEs: 'Elige en cada ciclo un warp que tenga lista su siguiente instrucción.',
      porQue:
        'Cuando un warp espera un dato, siempre conviene seguir con otro. Alguien tiene que decidir con cuál, y en cada ciclo.',
      sinElla: 'La partición tendría que esperar con cada warp hasta que le llegara su dato.',
      cifras: [
        {
          nombre: 'Warps entre los que elige',
          valor: '12',
          categoria: 'implementacion',
          matiz: 'los 48 del SM repartidos entre cuatro particiones',
          cita: { recurso: '17-2026-nvidia-ada-tuning-guide-13-5', lugar: '§1.4.1.1' },
        },
      ],
      termino: 'planificador-de-warps',
      cita: guia('§3.2.2.2'),
    },
    {
      id: 'despacho',
      padre: 'particion',
      nombre: 'Despacho',
      ingles: 'dispatch unit',
      categoria: 'implementacion',
      queEs: 'Manda la instrucción elegida a las unidades que la van a hacer, una vez para los 32 carriles.',
      porQue:
        'Las unidades no leen instrucciones. Todas las de la partición reciben la misma orden, y cada una la aplica a los datos de su hilo.',
      sinElla: 'La instrucción estaría elegida y no llegaría a ninguna unidad.',
      cifras: [
        {
          nombre: 'Hilos por ciclo',
          valor: '32',
          categoria: 'implementacion',
          matiz: 'un warp entero',
          cita: ada('fig. 5, pág. 11'),
        },
      ],
      cita: ada('pág. 10'),
    },
    {
      id: 'registros',
      padre: 'particion',
      nombre: 'Registros',
      ingles: 'register file',
      categoria: 'implementacion',
      queEs: 'Los registros de todos los warps de la partición, tanto los que calculan como los que esperan.',
      porQue:
        'Si los registros de un warp que espera hubiera que guardarlos fuera, cambiar de warp costaría más que la espera.',
      sinElla: 'Los hilos no tendrían donde dejar ni un resultado.',
      cifras: [
        {
          nombre: 'Tamaño',
          valor: '64 KB',
          categoria: 'implementacion',
          matiz: 'por partición; son 256 KB en el SM, el doble que su L1',
          cita: ada('pág. 10'),
        },
        {
          nombre: 'Registros de 32 bits',
          valor: '16 384',
          categoria: 'implementacion',
          matiz: 'por partición',
          cita: ada('fig. 5, pág. 11'),
        },
      ],
      capitulo: 'registros-de-gpu',
    },
    {
      id: 'registro-de-un-warp',
      padre: 'registros',
      nombre: 'R5 de un warp',
      categoria: 'ilustracion',
      queEs:
        'Treinta y dos números de 32 bits, uno por carril. La instrucción dice `R5` y cada hilo lee el suyo.',
      porQue:
        'Con una sola orden salen 32 resultados distintos porque cada carril tiene sus propios registros.',
      cabida: [{ cuantos: 32, de: 'carriles' }],
    },
    {
      id: 'fp32',
      padre: 'particion',
      nombre: 'FP32',
      categoria: 'implementacion',
      queEs: 'Dieciséis unidades que solo hacen cuentas con números de coma flotante de 32 bits.',
      porQue:
        'Es la cuenta que más hacen los gráficos y las redes neuronales. Con las otras dieciséis, la partición multiplica y suma para un warp entero en cada ciclo.',
      cifras: [
        {
          nombre: 'Operaciones por ciclo',
          valor: '16',
          categoria: 'implementacion',
          cita: ada('pág. 10'),
        },
      ],
      termino: 'nucleo-cuda',
    },
    {
      id: 'fp32-int32',
      padre: 'particion',
      nombre: 'FP32 o INT32',
      categoria: 'implementacion',
      queEs:
        'Otras dieciséis unidades. En cada ciclo hacen cuentas de coma flotante o de enteros, nunca las dos.',
      porQue:
        'Todos los kernels llevan algo de enteros, aunque sea para contar vueltas y calcular direcciones.',
      cifras: [
        {
          nombre: 'Operaciones por ciclo',
          valor: '16',
          categoria: 'implementacion',
          matiz: 'todas de coma flotante o todas de enteros',
          cita: ada('pág. 10'),
        },
      ],
      termino: 'nucleo-cuda',
    },
    {
      id: 'tensor-core',
      padre: 'particion',
      nombre: 'Tensor Core',
      categoria: 'implementacion',
      queEs: 'Una unidad que multiplica matrices pequeñas de una sola vez.',
      porQue:
        'Las redes neuronales pasan casi todo el tiempo multiplicando matrices. Número a número, cada cuenta tendría que leer y escribir registros.',
      cita: ada('pág. 10'),
    },
    {
      id: 'carga',
      padre: 'particion',
      nombre: 'Carga y guardado',
      ingles: 'load/store units',
      categoria: 'implementacion',
      queEs: 'Cuatro unidades por las que salen las lecturas y las escrituras de memoria.',
      porQue:
        'Los 32 hilos de una carga traen 32 direcciones. Hay que mirarlas, juntar las que caen cerca y mandarlas fuera.',
      sinElla: 'Los hilos solo podrían trabajar con lo que ya tuvieran en sus registros.',
      cita: ada('pág. 10'),
    },
    {
      id: 'sfu',
      padre: 'particion',
      nombre: 'SFU',
      ingles: 'special function unit',
      categoria: 'implementacion',
      queEs: 'Calcula senos, cosenos, exponenciales y otras funciones, de forma aproximada.',
      porQue: 'Hacerlas con multiplicaciones y sumas llevaría decenas de instrucciones.',
      cita: ada('pág. 10'),
    },
    {
      id: 'l1',
      padre: null,
      nombre: 'L1 y compartida',
      ingles: 'L1 data cache / shared memory',
      categoria: 'implementacion',
      queEs:
        'Una memoria de las cuatro particiones. Una parte es la memoria compartida de los bloques y el resto hace de caché de datos.',
      porQue:
        'Los hilos de un bloque están repartidos entre las cuatro particiones y necesitan un sitio cercano donde pasarse datos.',
      sinElla: 'Cada dato que un hilo le pasa a otro iría y volvería de la memoria global.',
      cifras: [
        { nombre: 'Tamaño', valor: '128 KB', categoria: 'implementacion', cita: ada('pág. 8') },
        {
          nombre: 'Para la compartida',
          valor: 'hasta 100 KB',
          categoria: 'implementacion',
          cita: { recurso: '17-2026-nvidia-ada-tuning-guide-13-5', lugar: '§1.4.1.1' },
        },
      ],
      capitulo: 'memoria-compartida-de-gpu',
    },
    {
      id: 'texturas',
      padre: null,
      nombre: 'Texturas',
      ingles: 'texture units',
      categoria: 'implementacion',
      queEs: 'Cuatro unidades que leen imágenes y mezclan los puntos vecinos por su cuenta.',
      porQue: 'Un juego lo hace para cada punto de la pantalla, varias veces.',
      cita: ada('pág. 8'),
    },
    {
      id: 'rt-core',
      padre: null,
      nombre: 'RT Core',
      categoria: 'implementacion',
      queEs: 'Busca con qué triángulo de una escena choca un rayo de luz.',
      porQue:
        'La búsqueda baja por un árbol de cajas, y cada rayo baja por un sitio. Con hilos corrientes, un warp de rayos se separaría en cada paso.',
      cita: ada('págs. 8 y 9'),
    },
  ],
  relaciones: [
    {
      tipo: 'alimenta',
      desde: 'cache-l0',
      hacia: 'planificador',
      explicacion: 'Le da la siguiente instrucción de cada warp.',
    },
    {
      tipo: 'necesita',
      desde: 'planificador',
      hacia: 'cache-l0',
      explicacion: 'Sin instrucciones no tiene nada que elegir.',
    },
    {
      tipo: 'controla',
      desde: 'planificador',
      hacia: 'despacho',
      explicacion: 'Le dice de qué warp es la instrucción y qué carriles están activos.',
    },
    {
      tipo: 'necesita',
      desde: 'despacho',
      hacia: 'planificador',
      explicacion: 'Solo manda lo que el planificador ha elegido.',
    },
    {
      tipo: 'controla',
      desde: 'despacho',
      hacia: 'fp32',
      explicacion: 'Con una orden pone a trabajar a las dieciséis.',
    },
    {
      tipo: 'controla',
      desde: 'despacho',
      hacia: 'fp32-int32',
      explicacion: 'Con una orden pone a trabajar a las dieciséis, y dice si toca coma flotante o enteros.',
    },
    {
      tipo: 'controla',
      desde: 'despacho',
      hacia: 'tensor-core',
      explicacion: 'Una instrucción le encarga una matriz entera.',
    },
    {
      tipo: 'controla',
      desde: 'despacho',
      hacia: 'sfu',
      explicacion: 'Recibe las instrucciones de senos, exponenciales y parecidas.',
    },
    {
      tipo: 'controla',
      desde: 'despacho',
      hacia: 'carga',
      explicacion: 'Recibe las instrucciones que leen o escriben memoria.',
    },
    {
      tipo: 'alimenta',
      desde: 'registros',
      hacia: 'fp32',
      explicacion: 'Cada unidad lee los registros del hilo que le toca.',
    },
    {
      tipo: 'alimenta',
      desde: 'registro-de-un-warp',
      hacia: 'fp32-int32',
      explicacion: 'La instrucción nombra `R5` una vez y salen 32 valores, uno para cada carril.',
    },
    {
      tipo: 'alimenta',
      desde: 'registros',
      hacia: 'carga',
      explicacion: 'De aquí salen las direcciones que se van a leer.',
    },
    {
      tipo: 'necesita',
      desde: 'carga',
      hacia: 'registros',
      explicacion: 'Las direcciones están en registros, y lo que se lee acaba en otro.',
    },
    {
      tipo: 'alimenta',
      desde: 'l1',
      hacia: 'carga',
      explicacion: 'Si el dato está en la caché, o en la memoria compartida, sale de aquí sin ir más lejos.',
    },
    {
      tipo: 'compite',
      desde: 'particion',
      hacia: 'l1',
      explicacion: 'Las cuatro particiones usan la misma memoria.',
    },
    {
      tipo: 'alimenta',
      desde: 'texturas',
      hacia: 'registros',
      explicacion: 'Dejan en un registro de cada hilo el color ya mezclado.',
    },
    {
      tipo: 'alimenta',
      desde: 'rt-core',
      hacia: 'registros',
      explicacion: 'Devuelve a cada hilo con qué ha chocado su rayo.',
    },
  ],
  recorridos: [
    {
      id: 'una-cuenta',
      titulo: 'Una multiplicación y suma para 32 hilos',
      pasos: [
        {
          pieza: 'cache-l0',
          texto: 'La siguiente instrucción del warp 5 es una FFMA, multiplicar y sumar. Ya está en la caché.',
        },
        {
          pieza: 'planificador',
          texto: 'De sus doce warps, varios esperan un dato. El 5 tiene los suyos, y lo elige.',
        },
        {
          pieza: 'registros',
          texto: 'Se leen tres registros de cada hilo. Son 96 números en total.',
        },
        {
          pieza: 'despacho',
          texto: 'La orden sale una vez y vale para los 32 carriles.',
        },
        {
          pieza: 'fp32',
          texto: 'La mitad de los carriles calcula aquí y la otra mitad en las unidades de al lado.',
        },
        {
          pieza: 'registro-de-un-warp',
          texto:
            'Cuatro ciclos después de salir la orden, otra instrucción de este warp puede leer los 32 resultados. En esos ciclos el planificador ha lanzado instrucciones de otros warps.',
        },
      ],
    },
    {
      id: 'una-carga',
      titulo: 'Una carga que tiene que salir del SM',
      pasos: [
        {
          pieza: 'planificador',
          texto: 'Ahora el warp 5 quiere leer de la memoria global. El planificador lanza la carga.',
        },
        {
          pieza: 'carga',
          texto: 'Cada carril ha traído su dirección. Las que caen cerca se piden juntas.',
        },
        {
          pieza: 'l1',
          texto: 'El dato no está en la caché, así que la petición sale del SM. Tardará cientos de ciclos.',
        },
        {
          pieza: 'planificador',
          texto:
            'El warp 5 deja de estar listo y sus registros se quedan donde están. En el ciclo siguiente sale una instrucción de otro.',
        },
        {
          pieza: 'registros',
          texto:
            'El dato llega, se escribe en los registros del warp 5 y el planificador vuelve a contar con él.',
        },
      ],
    },
  ],
};

export default lamina;
