import type { Lamina } from '#dominio/anatomia/lamina.ts';

const lamina: Lamina = {
  id: 'lam-techo-de-esta-maquina',
  titulo: 'El tejado de un núcleo de este portátil',
  pregunta: '¿Qué le falta a cada bucle para ir más deprisa?',
  omite: [
    'Las cachés, que tienen cada una su propia línea inclinada, más a la izquierda que la de la memoria.',
    'Los otros siete núcleos. El tejado de los ocho tendría la parte plana ocho veces más alta, y la inclinada, casi en el mismo sitio.',
    'Las escrituras. En estos bucles, con un núcleo, lo que se llena antes es la cola de lecturas.',
  ],
  fuentes: [
    { recurso: 'williams-waterman-patterson-2008-roofline', lugar: '§3 y §4, pp. 3 a 5 del PDF' },
    { recurso: 'amd-2023-sog-zen4-57647', lugar: '§2.11, p. 34, y tabla 2, p. 36' },
  ],
  piezas: [
    {
      id: 'tejado',
      padre: null,
      nombre: 'El tejado',
      categoria: 'observacion',
      queEs:
        'Lo más que hace un núcleo en un ciclo, según cuántas cuentas haga el programa con cada byte que lee.',
      porQue: 'Junta en una línea los dos límites de la máquina, el de la memoria y el del cálculo.',
      sinElla: 'De un bucle se sabría lo que hace, pero no si es poco.',
      detalle: ['Los dos ejes van de doble en doble, y por eso la parte de la memoria sale recta.'],
    },
    {
      id: 'tejado/memoria',
      padre: 'tejado',
      nombre: 'La parte inclinada',
      categoria: 'observacion',
      queEs: 'El límite de la memoria. Con el doble de cuentas por byte se hace el doble por ciclo.',
      porQue:
        'El núcleo lee como mucho 13,7 bytes por ciclo, y no puede hacer cuentas con lo que no ha llegado.',
      sinElla: 'Parecería que cualquier bucle puede llegar a 32.',
      cifras: [{ nombre: 'lectura de la DRAM', valor: '13,7 bytes por ciclo', categoria: 'observacion' }],
    },
    {
      id: 'tejado/calculo',
      padre: 'tejado',
      nombre: 'La parte plana',
      categoria: 'observacion',
      queEs: 'El límite del cálculo. Ahí los datos llegan de sobra.',
      porQue: 'Hay dos unidades que multiplican y suman, y cada una lleva ocho números de una vez.',
      sinElla:
        'Con muchas cuentas por byte, la parte inclinada prometería más de lo que el núcleo sabe hacer.',
      cifras: [{ nombre: 'medido con `float`', valor: '31,9 cuentas por ciclo', categoria: 'observacion' }],
      detalle: ['2 unidades × 8 números × 2 cuentas = 32.'],
    },
    {
      id: 'tejado/esquina',
      padre: 'tejado',
      nombre: 'La esquina',
      categoria: 'observacion',
      queEs: 'Donde se juntan las dos partes, con 2,3 cuentas por cada byte.',
      porQue: 'Es lo menos que tiene que hacer un programa con cada byte para poder usar el núcleo entero.',
      sinElla: 'No se vería qué bucles tienen que preocuparse por la memoria.',
      detalle: [
        '32 / 13,7 ≈ 2,3.',
        'Con el portátil a más velocidad se iría a la derecha, porque el núcleo hace más ciclos y la DRAM entrega lo mismo.',
      ],
    },
    {
      id: 'techos',
      padre: null,
      nombre: 'Los techos de debajo',
      categoria: 'observacion',
      queEs: 'Lo más que se consigue sin usar todo lo que tiene el núcleo.',
      porQue: 'Dicen cuánto se gana con cada mejora, que es lo que hay hasta el techo siguiente.',
      sinElla: 'De un bucle que está lejos del tejado no se sabría qué le falta.',
    },
    {
      id: 'techos/de-uno',
      padre: 'techos',
      nombre: 'De uno en uno',
      categoria: 'observacion',
      queEs: 'El techo de un programa sin SIMD.',
      porQue: 'Las mismas dos unidades hacen una multiplicación y una suma cada una, con un solo número.',
      sinElla: 'No se vería que por debajo de 0,3 cuentas por byte el SIMD no sirve de nada.',
      cifras: [{ nombre: 'medido', valor: '4,0 cuentas por ciclo', categoria: 'observacion' }],
    },
    {
      id: 'techos/de-cuatro',
      padre: 'techos',
      nombre: 'De cuatro en cuatro',
      categoria: 'observacion',
      queEs: 'El techo con registros de 128 bits.',
      porQue: 'Es lo que sale en x86-64 si no se le dice al compilador para qué procesador compila.',
      sinElla: 'Parecería que con encender el SIMD ya se llega arriba.',
      cifras: [{ nombre: 'medido', valor: '15,8 cuentas por ciclo', categoria: 'observacion' }],
    },
    {
      id: 'bucles',
      padre: null,
      nombre: 'Los bucles',
      categoria: 'observacion',
      queEs: 'Cuatro programas pequeños que leen de la DRAM.',
      porQue: 'Cada uno tiene su sitio en el eje horizontal, según lo que haga con cada byte.',
      sinElla: 'El tejado sería una propiedad de la máquina y no diría nada de ningún programa.',
    },
    {
      id: 'bucles/triada',
      padre: 'bucles',
      nombre: 'La tríada',
      categoria: 'observacion',
      queEs: 'Dos cuentas por cada 12 bytes leídos, y 2,2 por ciclo.',
      porQue:
        'Lee dos números y escribe otro. La línea que va a escribir la lee también, porque la caché trabaja con líneas enteras.',
      sinElla: 'No se vería lo que cuesta escribir.',
    },
    {
      id: 'bucles/directa',
      padre: 'bucles',
      nombre: 'La tríada directa',
      categoria: 'observacion',
      queEs: 'Dos cuentas por cada 8 bytes leídos, y 3,3 por ciclo.',
      porQue: 'Escribe en la memoria sin pasar por la caché, y no lee la línea que va a pisar.',
      sinElla: 'Parecería que un bucle no se puede mover hacia la derecha sin cambiar la cuenta que hace.',
    },
    {
      id: 'bucles/escalar',
      padre: 'bucles',
      nombre: 'El producto escalar',
      categoria: 'observacion',
      queEs: 'Dos cuentas por cada 8 bytes leídos, y 3,3 por ciclo.',
      porQue: 'Usa cada número una sola vez, y la memoria no da para más.',
      sinElla: 'Se podría pensar que un bucle con SIMD y sin saltos está siempre cerca de 32.',
    },
    {
      id: 'bucles/grado-16',
      padre: 'bucles',
      nombre: 'El de grado 16',
      categoria: 'observacion',
      queEs: 'Treinta y dos cuentas por cada 4 bytes leídos, y 31,9 por ciclo.',
      porQue: 'Con cada número multiplica y suma dieciséis veces, y mientras tanto llegan los siguientes.',
      sinElla: 'Ningún bucle de los medidos llegaría a la parte plana.',
    },
  ],
  relaciones: [
    {
      tipo: 'controla',
      desde: 'tejado/memoria',
      hacia: 'bucles/triada',
      explicacion: 'La tiene justo encima. Solo iría más deprisa leyendo menos.',
    },
    {
      tipo: 'controla',
      desde: 'tejado/memoria',
      hacia: 'bucles/escalar',
      explicacion: 'Para 0,25 cuentas por byte su límite es de 3,4, y el bucle llega a 3,3.',
    },
    {
      tipo: 'controla',
      desde: 'tejado/calculo',
      hacia: 'bucles/grado-16',
      explicacion: 'Aunque la memoria fuera el doble de rápida, este bucle iría igual.',
    },
    {
      tipo: 'equivale',
      desde: 'bucles/triada',
      hacia: 'bucles/directa',
      explicacion:
        'Hacen la misma cuenta y dejan lo mismo en la memoria. Una lee un tercio menos que la otra.',
    },
    {
      tipo: 'precede',
      desde: 'techos/de-uno',
      hacia: 'techos/de-cuatro',
      explicacion: 'Para pasar al siguiente hay que usar registros de cuatro números.',
    },
    {
      tipo: 'precede',
      desde: 'techos/de-cuatro',
      hacia: 'tejado/calculo',
      explicacion:
        'Con registros de ocho se llega al tejado. Con los de dieciséis se queda en el mismo sitio.',
    },
    {
      tipo: 'describe',
      desde: 'tejado/esquina',
      hacia: 'tejado/calculo',
      explicacion: 'Dice desde dónde se puede alcanzar.',
    },
  ],
  recorridos: [
    {
      id: 'donde-cae-cada-uno',
      titulo: 'Dónde cae cada bucle',
      pasos: [
        {
          pieza: 'tejado/memoria',
          texto: 'A la izquierda manda la memoria. Con pocas cuentas por byte, el núcleo espera.',
        },
        {
          pieza: 'tejado/esquina',
          texto: 'En 2,3 cuentas por byte los datos llegan justo al ritmo al que se gastan.',
        },
        { pieza: 'tejado/calculo', texto: 'Desde ahí manda el cálculo, y son 32 por ciclo.' },
        { pieza: 'bucles/triada', texto: 'La tríada está pegada a la parte inclinada, con 2,2 de 2,3.' },
        {
          pieza: 'bucles/directa',
          texto: 'Si no lee lo que va a pisar, se mueve a la derecha y sube con el tejado.',
        },
        {
          pieza: 'bucles/grado-16',
          texto: 'El de grado 16 está al otro lado, y aprovecha el núcleo entero.',
        },
      ],
    },
    {
      id: 'los-techos',
      titulo: 'Lo que da cada mejora',
      pasos: [
        { pieza: 'techos/de-uno', texto: 'Sin SIMD no se pasa de 4 por ciclo.' },
        { pieza: 'techos/de-cuatro', texto: 'Con registros de cuatro números, el cuádruple.' },
        { pieza: 'tejado/calculo', texto: 'Con los de ocho, otra vez el doble.' },
        {
          pieza: 'bucles/escalar',
          texto:
            'Al producto escalar todo eso le da igual, porque su límite está por debajo del primer techo.',
        },
      ],
    },
  ],
};

export default lamina;
