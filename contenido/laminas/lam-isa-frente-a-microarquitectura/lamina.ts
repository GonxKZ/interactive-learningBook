import type { Lamina } from '#dominio/anatomia/lamina.ts';

const amd = (lugar: string) => ({ recurso: 'amd-2023-sog-zen4-57647', lugar });
const intel = (lugar: string) => ({ recurso: 'intel-2026-sdm-vol1', lugar });

const lamina: Lamina = {
  id: 'lam-isa-frente-a-microarquitectura',
  titulo: 'Un contrato y dos maneras de cumplirlo',
  pregunta: '¿Qué puede ver un programa del procesador que lo ejecuta?',
  omite: [
    'Las instrucciones pasan por tres etapas en los dos núcleos: descifrar, calcular y apuntar el resultado. En un Zen 4 de verdad hay muchas más.',
    'El núcleo sencillo no es de ningún fabricante. Se le ha puesto el mismo reloj que a Zen 4, y una memoria que tarda lo mismo.',
    'De Zen 4 faltan la parte de los números con coma, las cachés de datos y la que adivina los saltos. Si acierta o no, aquí lo decide cada caso.',
    'Lo que se lee de la memoria está siempre en la caché más cercana, que contesta en 4 ciclos.',
    'La caché de operaciones solo da instrucciones en «La segunda vuelta de un bucle». En los demás casos se va llenando.',
    'Zen 4 junta una comparación y el salto que la sigue en una sola operación. Aquí van sueltas.',
    'No están dibujadas las banderas, que es donde deja su resultado una comparación.',
    'Tampoco las listas donde cada operación espera a su unidad. Aquí esperan todas encima de la cola.',
  ],
  fuentes: [
    amd('§2.2, §2.8, §2.9, §2.9.1, §2.9.6, §2.9.8, §2.10.2, §2.10.3 y §2.12'),
    intel('§2.1, tabla 5-2, §5.1.6, §6.5, §7.2 y §12.12'),
    { recurso: 'intel-2025-sdm-vol2a', lugar: '§2.3.11, p. 2-20' },
    { recurso: 'agner-fog-2026-microarchitecture', lugar: '§24.1 a §24.5, §24.13 y §24.15, pp. 248 a 252' },
    { recurso: 'agner-fog-2025-instruction-tables', lugar: 'Zen 4, pp. 126 y 128' },
    { recurso: 'patterson-ditzel-1980-case-for-risc', lugar: '«Upward Compatibility», p. 26' },
    { recurso: 'mutlu-eth-2021-lec15b-ooo', lugar: 'diapositiva 15' },
  ],
  piezas: [
    {
      id: 'isa',
      padre: null,
      nombre: 'La ISA',
      ingles: 'instruction set architecture',
      categoria: 'norma',
      termino: 'isa',
      queEs:
        'Lo que el fabricante promete a los programas: qué instrucciones hay y qué resultado deja cada una.',
      porQue: 'Con esa promesa, un programa de hoy funciona en un procesador que aún no se ha diseñado.',
      sinElla: 'Habría que volver a compilar cada programa para cada modelo de procesador.',
      detalle: ['De cuánto tarda cada cosa no promete nada, y eso le deja libertad a quien diseña el chip.'],
      cita: intel('§2.1'),
    },
    {
      id: 'instrucciones',
      padre: 'isa',
      nombre: 'El programa',
      categoria: 'norma',
      termino: 'instruccion',
      queEs: 'Ocho instrucciones de x86-64. Las mismas entran en los dos núcleos.',
      porQue: 'Son lo único que el programa le dice al procesador.',
      sinElla: 'No habría nada que ejecutar.',
    },
    {
      id: 'fichas',
      padre: 'instrucciones',
      nombre: 'Las fichas',
      categoria: 'ilustracion',
      queEs: 'Cada instrucción tiene una en cada núcleo, con su número.',
      porQue: 'Se la puede seguir mientras avanza, y ver cuáles van a la vez.',
      sinElla: 'Solo se vería cuándo empieza el programa y cuándo acaba.',
    },
    {
      id: 'registros-visibles',
      padre: 'isa',
      nombre: 'Dieciséis registros',
      categoria: 'norma',
      termino: 'registro',
      queEs: 'Los registros que el programa puede nombrar, con lo que valen.',
      porQue: 'Es donde se ve el resultado. Un núcleo cumple la ISA si aquí queda lo que tiene que quedar.',
      sinElla: 'No habría manera de comprobar si los dos han hecho lo mismo.',
      detalle: [
        'En cada casilla hay dos valores. El de la izquierda lo ha dejado el núcleo sencillo, y el de la derecha, Zen 4.',
      ],
      cifras: [
        { nombre: 'Hay', valor: '16', categoria: 'norma', matiz: 'para enteros', cita: intel('§7.2') },
      ],
      cita: intel('§7.2'),
    },
    {
      id: 'pared',
      padre: null,
      nombre: 'La pared',
      categoria: 'ilustracion',
      queEs: 'El límite entre lo prometido y lo que cada fabricante resuelve a su manera.',
      porQue: 'De este lado se puede cambiar cualquier cosa sin que ningún programa deje de funcionar.',
      sinElla: 'Los programas dependerían de cómo está hecho el chip por dentro, y no se podría mejorar.',
      detalle: [
        'Lo que se escapa por ella es el tiempo. Un programa con un cronómetro puede averiguar cosas del otro lado.',
      ],
    },
    {
      id: 'ciclos',
      padre: null,
      nombre: 'Los ciclos',
      ingles: 'clock cycles',
      categoria: 'ilustracion',
      termino: 'ciclo-de-reloj',
      queEs: 'Cuántos ciclos de reloj lleva cada núcleo con el programa.',
      porQue: 'Es la diferencia entre los dos, y la ISA no habla de ella.',
      sinElla: 'Los dos núcleos parecerían iguales.',
    },
    {
      id: 'sencillo',
      padre: null,
      nombre: 'Núcleo sencillo',
      categoria: 'ilustracion',
      termino: 'microarquitectura',
      queEs: 'Un procesador que toma las instrucciones de una en una y en su orden.',
      porQue: 'Ocupa poco silicio y gasta poco. Para una lavadora basta.',
      sinElla: 'Haría falta un chip caro para tareas pequeñas.',
    },
    {
      id: 's-decodificador',
      padre: 'sencillo',
      nombre: 'Un decodificador',
      ingles: 'decoder',
      categoria: 'ilustracion',
      queEs: 'El circuito que averigua qué pide una instrucción. Hay uno.',
      porQue: 'Los bytes de una instrucción no sirven para mover los circuitos sin descifrarlos antes.',
      sinElla: 'El núcleo no sabría qué hacer con lo que lee.',
    },
    {
      id: 's-registros',
      padre: 'sencillo',
      nombre: 'Un sitio por registro',
      ingles: 'register file',
      categoria: 'ilustracion',
      termino: 'banco-de-registros',
      queEs: 'Dieciséis casillas, una para cada registro del programa.',
      porQue: 'Si las instrucciones van en orden, no hace falta guardar más de un valor de cada uno.',
      sinElla: 'No habría dónde dejar los resultados.',
    },
    {
      id: 's-alu',
      padre: 'sencillo',
      nombre: 'Una ALU',
      categoria: 'ilustracion',
      termino: 'alu',
      queEs: 'La única que calcula en este núcleo.',
      porQue: 'De una en una, con una sobra.',
      sinElla: 'No se podría sumar.',
    },
    {
      id: 'zen4',
      padre: null,
      nombre: 'Zen 4',
      categoria: 'implementacion',
      termino: 'microarquitectura',
      queEs:
        'El núcleo que AMD puso en los Ryzen 7000. Hace varias instrucciones a la vez, y no siempre en su orden.',
      porQue: 'Muchas instrucciones no dependen de la anterior. Hacerlas juntas ahorra ciclos.',
      sinElla: 'El mismo programa tardaría bastante más con el mismo reloj.',
      cita: amd('§2.10'),
    },
    {
      id: 'z-decodificadores',
      padre: 'zen4',
      nombre: 'Cuatro decodificadores',
      ingles: 'decoders',
      categoria: 'implementacion',
      queEs: 'Descifran hasta cuatro instrucciones en cada ciclo.',
      porQue: 'De nada sirve poder calcular cuatro cosas a la vez si las instrucciones llegan de una en una.',
      sinElla: 'Las cuatro ALU estarían casi siempre paradas.',
      detalle: ['Solo el primero acepta las instrucciones de más de 10 bytes.'],
      cifras: [
        {
          nombre: 'Hay',
          valor: '4',
          categoria: 'implementacion',
          matiz: 'en Zen 4',
          cita: amd('§2.9, pág. 26'),
        },
      ],
      cita: amd('§2.9, pág. 26'),
    },
    {
      id: 'z-cache',
      padre: 'zen4',
      nombre: 'Caché de operaciones',
      ingles: 'op cache',
      categoria: 'implementacion',
      queEs: 'Guarda instrucciones ya descifradas, por si vuelven a hacer falta.',
      porQue: 'Los programas pasan muchas veces por los mismos bucles, y descifrar cuesta tiempo y energía.',
      sinElla: 'Cada vuelta de un bucle volvería a pasar por los decodificadores.',
      cifras: [
        {
          nombre: 'Caben',
          valor: '6912 operaciones',
          categoria: 'implementacion',
          matiz: 'en Zen 4. Aquí están todas dibujadas',
          cita: amd('§2.9.1, pág. 27'),
        },
      ],
      cita: amd('§2.9.1, págs. 26 y 27'),
    },
    {
      id: 'z-cola',
      padre: 'zen4',
      nombre: 'Cola de retiro',
      ingles: 'retire queue',
      categoria: 'implementacion',
      queEs: 'La lista de lo que está a medias, en el orden del programa.',
      porQue:
        'Se puede calcular en cualquier orden, pero los resultados se dan por buenos en el del programa.',
      sinElla: 'Si una instrucción fallase, no se sabría cuáles de las otras ya habían contado.',
      cifras: [
        {
          nombre: 'Caben',
          valor: '320 operaciones',
          categoria: 'implementacion',
          matiz: 'en Zen 4, con un solo hilo',
          cita: amd('§2.10.3, pág. 33'),
        },
      ],
      cita: amd('§2.10.3, págs. 33 y 34'),
    },
    {
      id: 'z-registros',
      padre: 'zen4',
      nombre: 'Registros físicos',
      ingles: 'physical register file',
      categoria: 'implementacion',
      termino: 'banco-de-registros',
      queEs: 'Las 224 casillas donde están de verdad los valores. Llevan luz las que se están usando.',
      porQue:
        'Cada resultado se guarda en una casilla libre. Así se puede calcular el siguiente valor de `rax` sin haber perdido el de antes.',
      sinElla:
        'Dos instrucciones que escribieran en el mismo registro tendrían que esperarse, aunque no se pasaran ningún dato.',
      cifras: [
        {
          nombre: 'Hay',
          valor: '224',
          categoria: 'implementacion',
          matiz: 'en Zen 4, para enteros',
          cita: amd('§2.10.3, pág. 34'),
        },
      ],
      capitulo: 'renombrado-de-registros',
      cita: amd('§2.10.3, pág. 34'),
    },
    {
      id: 'z-alus',
      padre: 'zen4',
      nombre: 'Cuatro ALU',
      categoria: 'implementacion',
      termino: 'alu',
      queEs: 'Cuatro sumadores que pueden trabajar en el mismo ciclo.',
      porQue: 'Cuando hay cuatro cuentas que no se necesitan entre sí, se hacen a la vez.',
      sinElla: 'Daría igual descifrar cuatro instrucciones, porque se calcularían de una en una.',
      cifras: [
        {
          nombre: 'Hay',
          valor: '4',
          categoria: 'implementacion',
          matiz: 'en Zen 4',
          cita: amd('§2.10.2, pág. 33'),
        },
      ],
      cita: amd('§2.10.2, pág. 33'),
    },
    {
      id: 'z-agus',
      padre: 'zen4',
      nombre: 'Tres AGU',
      ingles: 'address generation units',
      categoria: 'implementacion',
      queEs: 'Calculan las direcciones de los datos que hay que leer o escribir.',
      porQue: 'Casi todos los programas tocan mucho la memoria, y esas sumas ocuparían a las ALU.',
      sinElla: 'Cada lectura le quitaría un ciclo a una ALU.',
      cifras: [
        {
          nombre: 'Hay',
          valor: '3',
          categoria: 'implementacion',
          matiz: 'en Zen 4',
          cita: amd('§2.10.2, pág. 33'),
        },
      ],
      cita: amd('§2.10.2, pág. 33'),
    },
    {
      id: 'z-saltos',
      padre: 'zen4',
      nombre: 'Unidad de saltos',
      ingles: 'branch unit',
      categoria: 'implementacion',
      queEs: 'Comprueba si los saltos han ido a donde se esperaba.',
      porQue: 'El núcleo sigue por donde cree que irá el programa. Alguien tiene que mirar si ha acertado.',
      sinElla: 'Los saltos solo podrían pasar por la ALU 0, que también sabe hacerlo.',
      cita: amd('§2.10.2, pág. 33'),
    },
  ],
  relaciones: [
    {
      tipo: 'controla',
      desde: 'instrucciones',
      hacia: 'registros-visibles',
      explicacion: 'Cada instrucción dice en qué registro deja su resultado.',
    },
    {
      tipo: 'describe',
      desde: 'fichas',
      hacia: 'ciclos',
      explicacion:
        'Las que avanzan a la vez son el trabajo de ese ciclo. Cuantas más, antes acaba el programa.',
    },
    {
      tipo: 'protege',
      desde: 'pared',
      hacia: 'isa',
      explicacion: 'Lo que pasa detrás no cambia ningún resultado.',
    },
    {
      tipo: 'alimenta',
      desde: 'instrucciones',
      hacia: 's-decodificador',
      explicacion: 'Una instrucción por ciclo.',
    },
    {
      tipo: 'alimenta',
      desde: 'instrucciones',
      hacia: 'z-decodificadores',
      explicacion: 'Hasta cuatro instrucciones por ciclo.',
    },
    { tipo: 'controla', desde: 's-decodificador', hacia: 's-alu', explicacion: 'Le dice qué cuenta toca.' },
    { tipo: 'alimenta', desde: 's-registros', hacia: 's-alu', explicacion: 'De ahí salen los dos sumandos.' },
    {
      tipo: 'alimenta',
      desde: 's-registros',
      hacia: 'registros-visibles',
      explicacion: 'Lo que hay en cada casilla es lo que ve el programa.',
    },
    {
      tipo: 'copia',
      desde: 'z-cache',
      hacia: 'z-decodificadores',
      explicacion: 'Guarda lo que han descifrado para no repetirlo.',
    },
    {
      tipo: 'precede',
      desde: 'z-decodificadores',
      hacia: 'z-cola',
      explicacion: 'Cada instrucción descifrada ocupa el siguiente puesto de la cola.',
    },
    {
      tipo: 'alimenta',
      desde: 'z-registros',
      hacia: 'z-alus',
      explicacion: 'De ahí salen los sumandos, y ahí vuelve cada resultado.',
    },
    {
      tipo: 'controla',
      desde: 'z-cola',
      hacia: 'registros-visibles',
      explicacion: 'Un resultado cuenta para el programa cuando le toca el turno a su instrucción.',
    },
    {
      tipo: 'controla',
      desde: 'z-cola',
      hacia: 'z-registros',
      explicacion: 'Cuando un resultado cuenta, la casilla con el valor anterior queda libre.',
    },
    {
      tipo: 'alimenta',
      desde: 'z-registros',
      hacia: 'z-agus',
      explicacion: 'De ahí salen los números con los que se calcula cada dirección.',
    },
    {
      tipo: 'controla',
      desde: 'z-saltos',
      hacia: 'z-cola',
      explicacion: 'Si el salto fue a otro sitio, se tira lo que hay detrás en la cola.',
    },
    {
      tipo: 'describe',
      desde: 'ciclos',
      hacia: 'zen4',
      explicacion: 'Cuenta lo que tarda, que es lo único en lo que se nota.',
    },
    {
      tipo: 'describe',
      desde: 'ciclos',
      hacia: 'sencillo',
      explicacion: 'Cuenta lo que tarda, que es lo único en lo que se nota.',
    },
  ],
  recorridos: [
    {
      id: 'dos-ritmos',
      titulo: 'Las mismas ocho instrucciones',
      pasos: [
        {
          pieza: 'instrucciones',
          texto: 'Cuatro ponen un número en un registro y cuatro suman. Nadie ha empezado.',
        },
        {
          pieza: 'z-decodificadores',
          texto: 'Ciclo 1. Zen 4 descifra las cuatro primeras a la vez. El sencillo, una.',
        },
        {
          pieza: 'z-alus',
          texto:
            'Ciclo 2. Las cuatro primeras no se necesitan entre sí, y Zen 4 las calcula juntas. Detrás ya está descifrando las otras cuatro.',
        },
        {
          pieza: 'z-alus',
          texto: 'Ciclo 3. La quinta y la sexta necesitaban esos resultados. Se calculan las dos a la vez.',
        },
        {
          pieza: 'z-cola',
          texto:
            'Ciclo 4. La séptima suma lo que han dejado la quinta y la sexta, así que va sola. La octava necesita a la séptima, y espera en la cola.',
        },
        { pieza: 'ciclos', texto: 'En el ciclo 6, Zen 4 ha terminado. El sencillo lleva cuatro.' },
        {
          pieza: 'registros-visibles',
          texto:
            'En el 10 termina el sencillo, y en los registros han quedado los mismos valores. Desde el programa, los dos núcleos solo se distinguen mirando el reloj.',
        },
      ],
    },
    {
      id: 'sueltas',
      titulo: 'Ocho que no se necesitan',
      pasos: [
        {
          pieza: 'instrucciones',
          texto: 'Ocho números para ocho registros distintos. Ninguna necesita nada de otra.',
        },
        {
          pieza: 'z-decodificadores',
          texto: 'Ciclo 1. Entran cuatro, que son las que puede descifrar Zen 4 en un ciclo.',
        },
        {
          pieza: 'z-alus',
          texto: 'Ciclo 2. Las cuatro ALU trabajan, y en los decodificadores están las otras cuatro.',
        },
        {
          pieza: 'z-alus',
          texto: 'Ciclo 3. Las cuatro ALU vuelven a trabajar. Nadie ha tenido que esperar.',
        },
        { pieza: 'registros-visibles', texto: 'Zen 4 ha hecho las ocho en 4 ciclos. El sencillo lleva dos.' },
        {
          pieza: 'ciclos',
          texto:
            'El sencillo tarda 10, los mismos que con las otras ocho. A él le da igual si unas necesitan a otras, porque las hace siempre de una en una.',
        },
      ],
    },
    {
      id: 'en-cadena',
      titulo: 'Cada una necesita a la anterior',
      pasos: [
        {
          pieza: 'instrucciones',
          texto:
            'La primera pone un 1 en `rax`, y las otras siete lo duplican. Cada una necesita lo que deje la de antes.',
        },
        { pieza: 'z-decodificadores', texto: 'Ciclo 1. Zen 4 descifra cuatro, como siempre.' },
        {
          pieza: 'z-cola',
          texto:
            'Ciclo 3. Las ocho han entrado ya. Una se está calculando y seis esperan en la cola a que les llegue su dato.',
        },
        {
          pieza: 'z-alus',
          texto: 'Ciclo 6. Sigue saliendo una por ciclo. Hay tres ALU paradas, y ninguna puede ayudar.',
        },
        {
          pieza: 'registros-visibles',
          texto:
            'Los dos terminan en el ciclo 10, con 128 en `rax`. En esto, Zen 4 no le ha ganado nada al sencillo.',
        },
      ],
    },
    {
      id: 'muchas-casillas',
      titulo: 'Dieciséis nombres y 224 casillas',
      pasos: [
        {
          pieza: 'registros-visibles',
          texto: 'El programa conoce dieciséis registros, y no puede nombrar ninguno más.',
        },
        {
          pieza: 'z-registros',
          texto:
            'Al empezar hay dieciséis casillas ocupadas, una por registro. El papel señala la de `rax`, que guarda un 0.',
        },
        {
          pieza: 'z-registros',
          texto:
            'Ciclo 2. Han entrado las ocho instrucciones. Cada una ha pedido una casilla para su resultado, y hay 24 ocupadas. Las que tienen dos puntos esperan a que se calcule.',
        },
        {
          pieza: 'z-registros',
          texto:
            'Ciclo 4. `rax` valía 3 y ahora vale 8. La casilla del 3 ha quedado libre, porque ya no la puede pedir nadie.',
        },
        {
          pieza: 'z-registros',
          texto:
            'Al terminar vuelven a ser dieciséis. Cuatro son otras: el valor de `rax` ya no está en la casilla en la que empezó, y el programa no se ha enterado.',
        },
      ],
    },
    {
      id: 'cuatro-veces-rax',
      titulo: 'Cuatro `rax` a la vez',
      pasos: [
        {
          pieza: 'instrucciones',
          texto:
            'Son cuatro parejas. Cada una deja un número en `rax` y lo suma a otro registro. Todas usan `rax`, y ninguna necesita el de las demás.',
        },
        {
          pieza: 'z-registros',
          texto:
            'Ciclo 1. Han entrado dos parejas. Ya hay dos casillas reservadas para `rax`, además de la que tenía al empezar.',
        },
        {
          pieza: 'z-registros',
          texto: 'Ciclo 2. El 3 y el 5 se calculan a la vez, cada uno en su casilla. Ninguno borra al otro.',
        },
        {
          pieza: 'z-registros',
          texto: 'Ciclo 3. Hay cuatro `rax` al mismo tiempo: 3, 5, 7 y 9. Cada suma lee el de su pareja.',
        },
        {
          pieza: 'z-registros',
          texto:
            'Zen 4 ha terminado en el ciclo 5. De los cuatro queda uno, el 9, que es el último que escribe el programa.',
        },
        {
          pieza: 'registros-visibles',
          texto:
            'El sencillo termina en el 10. Tiene una sola casilla para `rax` y ha tenido que usarla cuatro veces seguidas. Los valores son los mismos.',
        },
      ],
    },
    {
      id: 'copias',
      titulo: 'Copiar sin mover nada',
      pasos: [
        {
          pieza: 'instrucciones',
          texto:
            'La primera pone un 7 en `rax`. Las otras siete lo copian, cada una en un registro distinto.',
        },
        {
          pieza: 'z-registros',
          texto:
            'Ciclo 1. Entran cuatro y solo se ha pedido una casilla, la del 7. Las tres copias no piden nada, porque `rcx`, `rdx` y `rbx` se apuntan en la misma.',
        },
        {
          pieza: 'z-alus',
          texto:
            'Ciclo 2. Una ALU pone el 7, y no hay otra cuenta que hacer. Las otras tres están paradas mientras siguen entrando copias.',
        },
        {
          pieza: 'z-registros',
          texto:
            'Zen 4 ha terminado en el ciclo 3. Ocho registros valen 7 y los ocho están en una sola casilla.',
        },
        {
          pieza: 'ciclos',
          texto:
            'El sencillo tarda 10. En él cada registro tiene su casilla fija, así que el 7 ha tenido que pasar por la ALU una vez por cada copia.',
        },
      ],
    },
    {
      id: 'tres-lecturas',
      titulo: 'Tres datos de la memoria',
      pasos: [
        {
          pieza: 'instrucciones',
          texto:
            'Tres instrucciones leen de la memoria los números de una lista, y la cuarta suma dos de ellos. En `rdi` está la dirección del primero.',
        },
        {
          pieza: 'z-agus',
          texto:
            'Ciclo 2. Las tres AGU calculan a la vez las tres direcciones: `rdi`, `rdi` más 8 y `rdi` más 16.',
        },
        {
          pieza: 'z-cola',
          texto:
            'Ciclo 4. La memoria tarda cuatro ciclos en contestar. Zen 4 tiene pedidos los tres datos, y el sencillo, uno.',
        },
        { pieza: 'z-alus', texto: 'Ciclo 6. Los tres han llegado a la vez, y ya se puede sumar.' },
        {
          pieza: 'registros-visibles',
          texto: 'Zen 4 termina en el 7. El sencillo tiene un dato y está esperando el segundo.',
        },
        {
          pieza: 'ciclos',
          texto:
            'El sencillo termina en el 15. Ha esperado tres veces, una detrás de otra, lo que Zen 4 ha esperado una.',
        },
      ],
    },
    {
      id: 'segunda-vuelta',
      titulo: 'La segunda vuelta de un bucle',
      pasos: [
        {
          pieza: 'z-cache',
          texto:
            'Estas ocho ya se descifraron en la vuelta anterior, y siguen guardadas aquí. Caben en una línea.',
        },
        { pieza: 'z-cache', texto: 'Ciclo 1. Salen seis de golpe, y los decodificadores están apagados.' },
        {
          pieza: 'z-alus',
          texto: 'Ciclo 2. Se calculan las cuatro primeras, y de la caché salen las dos que faltaban.',
        },
        {
          pieza: 'ciclos',
          texto:
            'Ha terminado en el 6, igual que la primera vez. Han entrado antes, pero unas sumas siguen esperando a otras. Lo que se ha ahorrado es descifrarlas.',
        },
      ],
    },
    {
      id: 'no-se-puede',
      titulo: 'Una lectura que no se puede hacer',
      pasos: [
        {
          pieza: 'instrucciones',
          texto:
            'La segunda lee en la dirección que hay en `rax`, que es la 0. Ahí el programa no tiene nada.',
        },
        {
          pieza: 'z-alus',
          texto:
            'Ciclo 2. Se calculan la primera y la tercera. La tercera no necesita nada de la segunda, y no la espera.',
        },
        {
          pieza: 'z-agus',
          texto:
            'Ciclo 3. Se pide lo que haya en la dirección 0. A la vez se calcula la cuarta, que va detrás.',
        },
        {
          pieza: 'z-registros',
          texto:
            'Ciclo 5. Aún no hay respuesta. Lo de detrás ya está hecho, un 9 y un 18, y el programa sigue viendo un 0 en `rdx`.',
        },
        {
          pieza: 'z-registros',
          texto:
            'Ciclo 7. Le toca el turno a la segunda, y no se puede hacer. Zen 4 tira lo que iba detrás, y con ello el 9 y el 18. Los dos núcleos se paran con los mismos registros.',
        },
      ],
    },
    {
      id: 'salto-acertado',
      titulo: 'Un salto que se ve venir',
      pasos: [
        {
          pieza: 'instrucciones',
          texto:
            'La segunda compara `rax` con 3, y la tercera salta a `otra` si son iguales. Lo son, así que el programa no pasa por la 4, la 5 ni la 6.',
        },
        {
          pieza: 'z-decodificadores',
          texto: 'Ciclo 1. Entran tres. La tercera es el salto, y nadie ha comparado nada todavía.',
        },
        {
          pieza: 'z-decodificadores',
          texto: 'Ciclo 2. Zen 4 no espera a saberlo. Supone que el salto se hará, y mete la 7 y la 8.',
        },
        {
          pieza: 'z-saltos',
          texto:
            'Ciclo 4. Ya se ha comparado, y la unidad de saltos mira si se había supuesto bien. Se había acertado. El sencillo lo está averiguando ahora, con el decodificador vacío.',
        },
        { pieza: 'ciclos', texto: 'Zen 4 ha terminado en el 5. En ese ciclo, el sencillo mete la 7.' },
        {
          pieza: 'instrucciones',
          texto:
            'El sencillo termina en el 8. Un ciclo lo ha perdido esperando al salto. En el programa se han oscurecido las tres por las que no ha pasado nadie.',
        },
      ],
    },
    {
      id: 'salto-fallado',
      titulo: 'Un salto que sale mal',
      pasos: [
        {
          pieza: 'instrucciones',
          texto: 'El mismo programa. Esta vez, Zen 4 va a suponer que el salto no se hace.',
        },
        { pieza: 'z-decodificadores', texto: 'Ciclo 1. Como cree que no salta, mete también la 4.' },
        {
          pieza: 'z-alus',
          texto:
            'Ciclo 3. Las cuatro ALU trabajan. Una hace la comparación, y las otras tres adelantan la 5, la 6 y la 7.',
        },
        {
          pieza: 'z-saltos',
          texto: 'Ciclo 4. La comparación ha dado iguales. El salto se hace, y todo lo que hay detrás sobra.',
        },
        {
          pieza: 'z-decodificadores',
          texto:
            'Ciclo 5. Se tiran las cinco que iban detrás del salto, y se entra por el sitio bueno. La 7 y la 8 vuelven a los decodificadores.',
        },
        {
          pieza: 'registros-visibles',
          texto:
            'Termina en el 8, los mismos ciclos que el sencillo. Acertando habrían sido 5. En los registros queda lo mismo.',
        },
      ],
    },
    {
      id: 'no-la-conoce',
      titulo: 'Una instrucción más nueva que el chip',
      pasos: [
        {
          pieza: 'instrucciones',
          texto:
            'La segunda, `popcnt`, cuenta los unos que hay en un número. Se añadió a la ISA más tarde que las otras, y este núcleo sencillo es de antes.',
        },
        {
          pieza: 's-decodificador',
          texto: 'Ciclo 2. El sencillo recibe la segunda y no reconoce sus bytes.',
        },
        {
          pieza: 's-decodificador',
          texto:
            'Ciclo 3. No puede seguir, y se para. En Zen 4 la está haciendo una ALU, como cualquier otra.',
        },
        {
          pieza: 'registros-visibles',
          texto:
            'Zen 4 termina con 10 en `rcx`. El 7 es `111`, que tiene tres unos, y 3 más 7 son 10. En el sencillo solo ha contado la primera.',
        },
      ],
    },
  ],
};

export default lamina;
