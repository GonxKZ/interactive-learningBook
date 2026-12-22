import type { Lamina } from '#dominio/anatomia/lamina.ts';

const amd = (lugar: string) => ({ recurso: 'amd-2023-sog-zen4-57647', lugar });
const agner = (lugar: string) => ({ recurso: 'agner-fog-2026-microarchitecture', lugar });

const lamina: Lamina = {
  id: 'lam-nucleo-superescalar-zen-4',
  titulo: 'Un núcleo Zen 4 entero',
  pregunta:
    '¿Por dónde pasa una instrucción desde que se leen sus bytes hasta que su resultado es definitivo?',
  omite: [
    'Es un esquema, y los tamaños no guardan proporción. En el chip, las cachés ocupan mucho más que las unidades de sumar.',
    'AMD publica las cantidades y las conexiones principales, y no cómo es cada circuito por dentro.',
    'Dibuja un solo hilo. Con dos, el búfer de reordenación se parte por la mitad y las unidades se comparten.',
    'No dibuja la traducción de direcciones ni la caché de nivel 2 y las siguientes.',
    'El predictor está dibujado sin escala. Lo lleno que se ve el búfer en cada paso es un ejemplo, menos cuando llega a las 320 entradas.',
    'Las tres cachés tienen tantas fichas como líneas o entradas, y de lejos se juntan. Cada raya que se ve es una vía.',
  ],
  fuentes: [amd('§2.4 y fig. 4, págs. 15 y 16'), amd('§2.10, págs. 32 a 34'), agner('§24, págs. 248 a 253')],
  piezas: [
    {
      id: 'frente',
      padre: null,
      nombre: 'La entrada',
      ingles: 'front end',
      categoria: 'ilustracion',
      queEs:
        'La parte que trabaja en el orden del programa: decide por dónde sigue, trae las instrucciones, las traduce y las reparte.',
      porQue:
        'Las unidades de detrás solo pueden adelantar trabajo que ya esté dentro. Si la entrada se retrasa, se quedan sin él.',
    },
    {
      id: 'predictor',
      padre: 'frente',
      nombre: 'Predictor de saltos',
      ingles: 'branch prediction',
      categoria: 'implementacion',
      queEs: 'Dice qué dirección hay que leer después, sin esperar a que se resuelvan los saltos.',
      porQue:
        'En la ventana caben cientos de instrucciones, y entre ellas hay muchos saltos. Sin adivinarlos no se podría llenar.',
      sinElla: 'El núcleo dejaría de leer en cada salto hasta que se ejecutase.',
      termino: 'prediccion-de-saltos',
      capitulo: 'prediccion-de-saltos',
      cita: amd('fig. 4, pág. 16'),
    },
    {
      id: 'cache-de-instrucciones',
      padre: 'frente',
      nombre: 'Caché de instrucciones',
      ingles: 'L1 instruction cache',
      categoria: 'implementacion',
      queEs: 'Guarda copias de los bytes del programa que se han leído hace poco.',
      porQue: 'La memoria principal tarda cientos de ciclos, y aquí hacen falta instrucciones en cada uno.',
      cifras: [
        { nombre: 'Tamaño', valor: '32 KiB', categoria: 'implementacion', cita: amd('fig. 4, pág. 16') },
        {
          nombre: 'Lee por ciclo',
          valor: '32 bytes',
          categoria: 'implementacion',
          cita: amd('§2.9, pág. 26'),
        },
        {
          nombre: 'Organización',
          valor: '8 vías de 64 líneas',
          categoria: 'implementacion',
          cita: amd('§2.6.1, pág. 17'),
        },
      ],
      capitulo: 'cache',
      cita: amd('fig. 4, pág. 16'),
    },
    {
      id: 'decodificador',
      padre: 'frente',
      nombre: 'Decodificador',
      ingles: 'decode',
      categoria: 'implementacion',
      queEs:
        'Separa las instrucciones, que no miden todas lo mismo, y convierte cada una en una o varias *macro ops*.',
      porQue: 'Detrás solo se manejan operaciones de tamaño fijo.',
      cifras: [
        {
          nombre: 'Instrucciones por ciclo',
          valor: '4',
          categoria: 'implementacion',
          cita: amd('§2.9, pág. 26'),
        },
      ],
      capitulo: 'isa-y-microarquitectura',
      cita: amd('§2.9, pág. 26'),
    },
    {
      id: 'cache-de-operaciones',
      padre: 'frente',
      nombre: 'Caché de operaciones',
      ingles: 'op cache',
      categoria: 'implementacion',
      queEs: 'Guarda las instrucciones ya traducidas.',
      porQue: 'Un bucle repite las mismas. Si caben aquí, el decodificador, que es más estrecho, descansa.',
      sinElla: 'Ningún bucle pasaría de cuatro instrucciones por ciclo.',
      cifras: [
        {
          nombre: 'Capacidad',
          valor: '6912 macro ops',
          categoria: 'implementacion',
          cita: agner('§24.5, pág. 249'),
        },
        {
          nombre: 'Saca por ciclo',
          valor: '9 macro ops',
          categoria: 'implementacion',
          cita: amd('§2.9.1, pág. 26'),
        },
        {
          nombre: 'Organización',
          valor: '12 vías de 64 entradas',
          categoria: 'implementacion',
          cita: amd('§2.9.1, pág. 27'),
        },
      ],
      cita: amd('§2.9.1, págs. 26 y 27'),
    },
    {
      id: 'despacho',
      padre: 'frente',
      nombre: 'Despacho',
      ingles: 'dispatch',
      categoria: 'implementacion',
      queEs:
        'Reparte las operaciones entre las colas, y a cada una le da su entrada en el búfer de reordenación.',
      porQue:
        'Es el paso más estrecho de los que no se pueden saltar. Ningún programa mantiene más operaciones por ciclo de las que caben aquí.',
      cifras: [
        {
          nombre: 'Por ciclo',
          valor: '6 macro ops',
          categoria: 'implementacion',
          matiz: 'en Zen 5 son 8',
          cita: amd('§2.9.8, pág. 31'),
        },
      ],
      cita: amd('§2.9.8, pág. 31'),
    },
    {
      id: 'renombrado',
      padre: null,
      nombre: 'Tabla de renombrado',
      ingles: 'integer rename',
      categoria: 'implementacion',
      queEs: 'Cambia cada nombre de registro por el registro físico en el que está, o estará, su valor.',
      porQue: 'Quita las esperas que solo se deben a que dos instrucciones usan el mismo nombre.',
      termino: 'renombrado-de-registros',
      capitulo: 'renombrado-de-registros',
      cita: amd('§2.10.3, pág. 34'),
    },
    {
      id: 'bufer',
      padre: null,
      nombre: 'Búfer de reordenación',
      ingles: 'retire queue',
      categoria: 'implementacion',
      queEs:
        'La lista de todo lo que está dentro, en el orden del programa. En cada entrada se apunta si la operación ha terminado y si ha fallado.',
      porQue:
        'Deja que se termine en cualquier orden sin que se note, porque solo se da por bueno lo que está al principio.',
      sinElla: 'Al fallar una instrucción no se sabría cuáles estaban delante y cuáles detrás.',
      detalle: [
        'A veces una entrada lleva dos macro ops de instrucciones vecinas, y entonces caben más de 320.',
      ],
      cifras: [
        {
          nombre: 'Entradas',
          valor: '320',
          categoria: 'implementacion',
          matiz: '160 para cada uno si el núcleo atiende a dos hilos; en Zen 5 son 448',
          cita: amd('§2.10.3, págs. 33 y 34'),
        },
      ],
      termino: 'bufer-de-reordenacion',
      cita: amd('§2.10.3, págs. 33 y 34'),
    },
    {
      id: 'retiro',
      padre: 'bufer',
      nombre: 'Retiro',
      ingles: 'retire',
      categoria: 'implementacion',
      queEs: 'Saca del principio de la lista las operaciones que han terminado bien y las hace definitivas.',
      porQue:
        'Es el único sitio en el que el orden del programa vuelve a contar. Aquí se liberan registros, salen las escrituras y se avisa de los fallos.',
      cifras: [
        {
          nombre: 'Por ciclo',
          valor: '8 entradas',
          categoria: 'implementacion',
          cita: amd('§2.10.3, pág. 34'),
        },
      ],
      termino: 'retiro',
      cita: amd('§2.10.3, pág. 34'),
    },
    {
      id: 'planificadores',
      padre: null,
      nombre: 'Planificadores de enteros',
      ingles: 'schedulers',
      categoria: 'implementacion',
      queEs: 'Cuatro colas donde las operaciones esperan sus datos. Cada una sirve a dos o tres unidades.',
      porQue:
        'En cada ciclo eligen, entre las que ya lo tienen todo, cuáles empiezan. De aquí sale el desorden.',
      cifras: [
        {
          nombre: 'Reciben por ciclo',
          valor: '6 en total y 2 cada una',
          categoria: 'implementacion',
          cita: amd('§2.10.1, pág. 33'),
        },
        {
          nombre: 'Sitios',
          valor: '24 en cada cola',
          categoria: 'implementacion',
          matiz: 'según la descripción de Zen 4 que lleva LLVM 21, porque AMD no lo publica',
        },
      ],
      cita: amd('§2.10.1, pág. 33'),
    },
    {
      id: 'registros',
      padre: null,
      nombre: 'Registros físicos enteros',
      ingles: 'integer register file',
      categoria: 'implementacion',
      queEs: 'Donde están de verdad los valores de los registros, los viejos y los nuevos.',
      porQue: 'Las unidades leen de aquí sus operandos y dejan aquí sus resultados.',
      cifras: [
        { nombre: 'Cuántos', valor: '224', categoria: 'implementacion', cita: amd('§2.10.3, pág. 34') },
      ],
      termino: 'registro-fisico',
      cita: amd('§2.10.3, pág. 34'),
    },
    {
      id: 'unidades',
      padre: null,
      nombre: 'Unidades de enteros',
      ingles: 'integer execution units',
      categoria: 'implementacion',
      queEs: 'Las que hacen las cuentas con enteros, resuelven los saltos y calculan direcciones.',
      porQue: 'Hay varias porque un programa pide en cada ciclo cosas distintas.',
      cifras: [
        {
          nombre: 'Desplazar bits',
          valor: '2 por ciclo, porque solo lo hacen dos de las cuatro ALU',
          categoria: 'implementacion',
          cita: { recurso: 'agner-fog-2025-instruction-tables', lugar: '«AMD Zen 4», pág. 127' },
        },
      ],
      cita: amd('§2.10.2, pág. 33'),
    },
    {
      id: 'alu-0',
      padre: 'unidades',
      nombre: 'ALU0',
      categoria: 'implementacion',
      queEs: 'Suma, resta y compara como las otras tres. Además divide y resuelve saltos.',
      porQue:
        'El único divisor de enteros está aquí, y una división no puede empezar hasta varios ciclos después de la anterior.',
      cifras: [
        {
          nombre: 'Dividir',
          valor: '8 ciclos y uno más por cada 9 bits del cociente',
          categoria: 'implementacion',
          cita: amd('§2.10.2, pág. 33'),
        },
        {
          nombre: 'Empezar otra división',
          valor: '6 ciclos después con 32 bits; con 64, de 7 a 12',
          categoria: 'implementacion',
          cita: { recurso: 'agner-fog-2025-instruction-tables', lugar: '«AMD Zen 4», pág. 127' },
        },
      ],
      cita: amd('§2.10.2, pág. 33'),
    },
    {
      id: 'alu-1',
      padre: 'unidades',
      nombre: 'ALU1',
      categoria: 'implementacion',
      queEs: 'La única que multiplica enteros. También suma, resta y compara.',
      porQue:
        'Está segmentada, de modo que admite una multiplicación en cada ciclo aunque cada una tarde tres.',
      cifras: [
        {
          nombre: 'Multiplicar',
          valor: '3 ciclos',
          categoria: 'implementacion',
          cita: amd('§2.10.2, pág. 33'),
        },
      ],
      cita: amd('§2.10.2, pág. 33'),
    },
    {
      id: 'alu-2-y-3',
      padre: 'unidades',
      nombre: 'ALU2 y ALU3',
      categoria: 'implementacion',
      queEs: 'Hacen las operaciones sencillas, las que tardan un ciclo.',
      porQue: 'Con las otras dos son cuatro, y por eso un bucle de sumas llega casi a cuatro por ciclo.',
      cita: amd('§2.10.2, pág. 33'),
    },
    {
      id: 'saltos',
      padre: 'unidades',
      nombre: 'Unidad de saltos',
      ingles: 'branch execution unit',
      categoria: 'implementacion',
      queEs: 'Comprueba si un salto va adonde dijo el predictor.',
      porQue: 'Si no era, hay que tirar lo que va detrás. Cuanto antes se sepa, menos trabajo se pierde.',
      cita: amd('§2.10.2, pág. 33'),
    },
    {
      id: 'direcciones',
      padre: 'unidades',
      nombre: 'Unidades de direcciones',
      ingles: 'address generation units, AGU',
      categoria: 'implementacion',
      queEs: 'Suman la base, el índice y el desplazamiento de cada acceso a memoria.',
      porQue: 'Hasta que no se conoce la dirección no se sabe si dos accesos tocan el mismo sitio.',
      cifras: [{ nombre: 'Cuántas', valor: '3', categoria: 'implementacion', cita: amd('§2.10.2, pág. 33') }],
      cita: amd('§2.10.2, pág. 33'),
    },
    {
      id: 'coma-flotante',
      padre: null,
      nombre: 'Coma flotante y vectores',
      ingles: 'floating point unit',
      categoria: 'implementacion',
      queEs:
        'Otra mitad casi aparte, con su propio renombrado, sus registros y dos planificadores que sirven a seis tubos.',
      porQue:
        'Sus datos son más anchos y sus operaciones más largas, y no tiene que competir con los enteros.',
      detalle: [
        'De los seis tubos, cuatro calculan y dos sacan datos hacia la memoria o los registros enteros. Pueden empezar dos sumas y dos multiplicaciones por ciclo.',
      ],
      cifras: [
        { nombre: 'Tubos', valor: '6', categoria: 'implementacion', cita: amd('§2.11, pág. 34') },
        {
          nombre: 'Sumar dos `double`',
          valor: '3 ciclos',
          categoria: 'implementacion',
          cita: agner('§24.21, pág. 253'),
        },
      ],
      cita: amd('§2.11, págs. 34 y 35'),
    },
    {
      id: 'memoria',
      padre: null,
      nombre: 'Colas de lecturas y escrituras',
      ingles: 'load and store queues',
      categoria: 'implementacion',
      queEs:
        'Apuntan los accesos a memoria que están en marcha, con su dirección y, si son escrituras, con su dato.',
      porQue: 'Una lectura que adelanta a una escritura tiene que poder comprobar que no iba al mismo sitio.',
      cifras: [
        {
          nombre: 'Lecturas',
          valor: '48 sin terminar y 88 terminadas',
          categoria: 'implementacion',
          cita: amd('§2.12, pág. 39'),
        },
        { nombre: 'Escrituras', valor: '64', categoria: 'implementacion', cita: amd('§2.12, pág. 39') },
      ],
      termino: 'desambiguacion-de-memoria',
      cita: amd('§2.12, pág. 39'),
    },
    {
      id: 'cache-de-datos',
      padre: null,
      nombre: 'Caché de datos',
      ingles: 'L1 data cache',
      categoria: 'implementacion',
      queEs: 'Guarda copias de los datos usados hace poco.',
      porQue:
        'Si el dato está aquí, una lectura tarda unos pocos ciclos. Si hay que ir a la memoria, cientos.',
      cifras: [
        { nombre: 'Tamaño', valor: '32 KiB', categoria: 'implementacion', cita: amd('fig. 4, pág. 16') },
        {
          nombre: 'Accesos por ciclo',
          valor: '3 lecturas o 2 escrituras de enteros; con vectores, 2 o 1',
          categoria: 'implementacion',
          cita: amd('§2.12, pág. 39'),
        },
        {
          nombre: 'Organización',
          valor: '8 vías de 64 líneas',
          categoria: 'implementacion',
          cita: amd('§2.6.2, pág. 17'),
        },
      ],
      capitulo: 'cache',
      cita: amd('fig. 4, pág. 16'),
    },
  ],
  relaciones: [
    {
      tipo: 'controla',
      desde: 'predictor',
      hacia: 'cache-de-instrucciones',
      explicacion: 'Le dice qué dirección tiene que leer ahora.',
    },
    {
      tipo: 'alimenta',
      desde: 'cache-de-instrucciones',
      hacia: 'decodificador',
      explicacion: 'Le pasa 32 bytes en los que hay varias instrucciones pegadas.',
    },
    {
      tipo: 'copia',
      desde: 'cache-de-operaciones',
      hacia: 'decodificador',
      explicacion: 'Se queda con lo que él traduce, para no pedírselo la próxima vez.',
    },
    {
      tipo: 'alimenta',
      desde: 'decodificador',
      hacia: 'despacho',
      explicacion:
        'Hasta cuatro instrucciones por ciclo, cuando el código no está en la caché de operaciones.',
    },
    {
      tipo: 'alimenta',
      desde: 'cache-de-operaciones',
      hacia: 'despacho',
      explicacion: 'Hasta nueve macro ops por ciclo, más de las que el despacho puede repartir.',
    },
    {
      tipo: 'alimenta',
      desde: 'despacho',
      hacia: 'renombrado',
      explicacion: 'Las operaciones entran en el orden del programa.',
    },
    {
      tipo: 'alimenta',
      desde: 'despacho',
      hacia: 'coma-flotante',
      explicacion: 'Las de coma flotante y las vectoriales van a la otra mitad del núcleo.',
    },
    {
      tipo: 'alimenta',
      desde: 'despacho',
      hacia: 'bufer',
      explicacion: 'Cada operación recibe una entrada, y las entradas guardan el orden.',
    },
    {
      tipo: 'espera',
      desde: 'despacho',
      hacia: 'bufer',
      explicacion: 'Si no queda ninguna entrada libre, no entra nada más, aunque haya unidades sin trabajo.',
    },
    {
      tipo: 'apunta',
      desde: 'renombrado',
      hacia: 'registros',
      explicacion: 'Cada nombre lleva al registro físico que tiene su último valor.',
    },
    {
      tipo: 'alimenta',
      desde: 'renombrado',
      hacia: 'planificadores',
      explicacion: 'Las operaciones llegan ya con números de registros físicos en lugar de nombres.',
    },
    {
      tipo: 'espera',
      desde: 'planificadores',
      hacia: 'registros',
      explicacion: 'Una operación se queda en la cola hasta que estén los valores que lee.',
    },
    {
      tipo: 'controla',
      desde: 'planificadores',
      hacia: 'unidades',
      explicacion:
        'Envían a cada unidad una operación por ciclo, y procuran que las más antiguas no esperen de más.',
    },
    {
      tipo: 'alimenta',
      desde: 'alu-0',
      hacia: 'registros',
      explicacion: 'Si divide, el cociente tarda en llegar diez ciclos o más.',
    },
    {
      tipo: 'alimenta',
      desde: 'alu-1',
      hacia: 'registros',
      explicacion: 'Si multiplica, el producto llega tres ciclos después de empezar.',
    },
    {
      tipo: 'alimenta',
      desde: 'alu-2-y-3',
      hacia: 'registros',
      explicacion: 'El resultado está listo en el ciclo siguiente.',
    },
    {
      tipo: 'alimenta',
      desde: 'unidades',
      hacia: 'registros',
      explicacion: 'Dejan el resultado, y con él despiertan a las que lo esperaban.',
    },
    {
      tipo: 'alimenta',
      desde: 'direcciones',
      hacia: 'memoria',
      explicacion: 'Con la dirección ya se puede buscar si alguna escritura pendiente va al mismo sitio.',
    },
    {
      tipo: 'alimenta',
      desde: 'memoria',
      hacia: 'cache-de-datos',
      explicacion: 'Las escrituras retiradas salen de la cola y se guardan en la caché.',
    },
    {
      tipo: 'alimenta',
      desde: 'cache-de-datos',
      hacia: 'registros',
      explicacion: 'El dato leído llega a su registro físico.',
    },
    {
      tipo: 'alimenta',
      desde: 'unidades',
      hacia: 'bufer',
      explicacion: 'Al terminar una operación se apunta en su entrada, y también si ha fallado.',
    },
    {
      tipo: 'controla',
      desde: 'retiro',
      hacia: 'memoria',
      explicacion: 'Una escritura no puede salir hacia la caché hasta que se retira.',
    },
    {
      tipo: 'controla',
      desde: 'retiro',
      hacia: 'renombrado',
      explicacion: 'Al retirar una operación devuelve el registro físico que había sustituido.',
    },
    {
      tipo: 'invalida',
      desde: 'saltos',
      hacia: 'bufer',
      explicacion: 'Si el salto no iba adonde se dijo, sobran todas las entradas que hay detrás de él.',
    },
    {
      tipo: 'controla',
      desde: 'saltos',
      hacia: 'predictor',
      explicacion: 'Le dice cómo ha acabado el salto, y desde dónde hay que volver a leer si se equivocó.',
    },
  ],
  recorridos: [
    {
      id: 'una-suma',
      titulo: 'Una suma de principio a fin',
      pasos: [
        {
          pieza: 'predictor',
          texto: 'El bucle ya ha dado muchas vueltas. El predictor dice que se vuelve a la primera línea.',
        },
        {
          pieza: 'cache-de-operaciones',
          texto:
            'Las sumas del bucle están aquí, traducidas desde la primera vuelta. El decodificador no trabaja.',
        },
        {
          pieza: 'despacho',
          texto: '`add rax, rsi` sale en un grupo de seis macro ops como mucho.',
        },
        {
          pieza: 'bufer',
          texto: 'Recibe una entrada, detrás de la suma anterior y delante de la siguiente.',
        },
        {
          pieza: 'renombrado',
          texto: '`rax` y `rsi` se cambian por dos registros físicos, y se da uno nuevo para el resultado.',
        },
        {
          pieza: 'planificadores',
          texto:
            'Espera en una cola. Le falta el valor de `rax`, y tiene delante otras sumas de la misma cadena, que también esperan.',
        },
        {
          pieza: 'alu-2-y-3',
          texto: 'Llega el dato, hay una ALU libre y la suma se hace en un ciclo.',
        },
        {
          pieza: 'registros',
          texto: 'El resultado va a su registro físico. Quien lo esperaba puede empezar.',
        },
        {
          pieza: 'retiro',
          texto:
            'La entrada llega al principio de la lista y sale, con otras siete como mucho. La suma es definitiva.',
        },
      ],
    },
    {
      id: 'una-lectura-que-falla',
      titulo: 'Una lectura lenta mientras lo demás avanza',
      pasos: [
        {
          pieza: 'direcciones',
          texto: 'La lectura calcula su dirección en cuanto tiene el registro.',
        },
        {
          pieza: 'memoria',
          texto: 'Se busca entre las escrituras pendientes. Ninguna va a ese sitio.',
        },
        {
          pieza: 'cache-de-datos',
          texto:
            'El dato no está. Hay que pedirlo a las cachés siguientes y, al final, a la memoria principal.',
        },
        {
          pieza: 'planificadores',
          texto: 'Mientras tanto salen de las colas las operaciones que no lo necesitan.',
        },
        {
          pieza: 'bufer',
          texto:
            'Terminan, y se quedan en la lista. La lectura está delante de todas y no se puede retirar ninguna.',
        },
        {
          pieza: 'despacho',
          texto: 'A las 320 entradas ya no cabe nada. El núcleo se para hasta que llegue el dato.',
        },
      ],
    },
    {
      id: 'un-salto-mal-predicho',
      titulo: 'Un salto que no iba por ahí',
      pasos: [
        {
          pieza: 'predictor',
          texto: 'Dice que el `if` se cumple, y se empieza a leer por esa rama.',
        },
        {
          pieza: 'bufer',
          texto: 'Detrás del salto entran decenas de operaciones de esa rama. Algunas ya han terminado.',
        },
        {
          pieza: 'saltos',
          texto: 'La comparación acaba y resulta que no se cumplía.',
        },
        {
          pieza: 'renombrado',
          texto: 'La tabla vuelve a decir lo que decía al pasar por el salto. Los registros no han cambiado.',
        },
        {
          pieza: 'cache-de-instrucciones',
          texto: 'Se pide el código de la otra rama, y hay que volver a llenar el camino entero.',
        },
      ],
    },
  ],
};

export default lamina;
