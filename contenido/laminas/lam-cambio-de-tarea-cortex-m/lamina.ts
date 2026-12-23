import type { Pieza } from '#dominio/anatomia/anatomia.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import type { Relacion } from '#dominio/anatomia/relacion.ts';

const ARM = 'arm-2010-cortex-m4-dgug';

/** Las direcciones y los valores son los de ejemplos/rtos-por-dentro/pendsv/traza.txt, en el tercer tic. */
const PILAS = [
  { letra: 'a', cima: 0x200000d4, marca: 'aaaa00', r1: '0000012b', pc: '08000172' },
  { letra: 'b', cima: 0x200001d4, marca: 'bbbb00', r1: '000000f1', pc: '08000182' },
] as const;

const hex = (numero: number): string => numero.toString(16).padStart(8, '0');

interface Palabra {
  readonly registro: string;
  readonly valor: string;
  readonly queEs: string;
}

/** De la dirección más baja a la más alta. */
const delRtos = (marca: string): readonly Palabra[] => [
  ...[4, 5, 6, 7, 8, 9, 10, 11].map((numero) => ({
    registro: `R${numero}`,
    valor: `${marca}${hex(numero).slice(-2)}`,
    queEs: `Lo que valía R${numero} en la tarea. Lo inventamos al crearla para reconocerlo aquí.`,
  })),
  {
    registro: 'EXC_RETURN',
    valor: 'fffffffd',
    queEs: 'El LR del manejador. Dice que hay que volver a una tarea y buscar el resto en la pila del PSP.',
  },
];

const delProcesador = (r1: string, pc: string): readonly Palabra[] => [
  { registro: 'R0', valor: '20000218', queEs: 'La dirección de `vueltas`, el array de contadores.' },
  { registro: 'R1', valor: r1, queEs: 'La cuenta de vueltas, a medio camino entre leerla y escribirla.' },
  { registro: 'R2', valor: '00000000', queEs: 'Un registro que esta tarea no usa.' },
  { registro: 'R3', valor: '00000000', queEs: 'Un registro que esta tarea no usa.' },
  { registro: 'R12', valor: '00000000', queEs: 'Un registro que esta tarea no usa.' },
  {
    registro: 'LR',
    valor: '00000000',
    queEs: 'A dónde volver. Una tarea no vuelve, así que se quedó en cero.',
  },
  { registro: 'PC', valor: pc, queEs: 'La instrucción por la que seguirá la tarea.' },
  {
    registro: 'xPSR',
    valor: '01000000',
    queEs: 'El estado del procesador. El bit 24 dice que ejecuta Thumb.',
  },
];

const palabras = (letra: string, padre: string, base: number, lista: readonly Palabra[]): readonly Pieza[] =>
  lista.map(({ registro, valor, queEs }, i) => ({
    id: `${letra}-${registro.toLowerCase().replace('_', '-')}`,
    padre,
    nombre: registro,
    categoria: 'observacion',
    queEs,
    porQue: 'Sin este valor, la tarea notaría que alguien ha usado el procesador en su ausencia.',
    cifras: [
      { nombre: 'Dirección', valor: hex(base + 4 * i), categoria: 'observacion' },
      { nombre: 'Valor', valor, categoria: 'observacion' },
    ],
  }));

const piezasDeUnaPila = ({ letra, cima, marca, r1, pc }: (typeof PILAS)[number]): readonly Pieza[] => [
  {
    id: `pila-${letra}`,
    padre: 'memoria',
    nombre: `Pila de tarea_${letra}`,
    categoria: 'implementacion',
    queEs: 'Un array de 64 palabras que solo usa esta tarea. Crece hacia las direcciones bajas.',
    porQue: 'Es lo que permite dejar la tarea a medias: mientras duerme, nadie más escribe aquí.',
    sinElla: 'Las dos tareas apilarían en el mismo sitio y cada una pisaría las variables de la otra.',
    termino: 'pila',
    cifras: [{ nombre: 'Tamaño', valor: '256 bytes', categoria: 'implementacion' }],
  },
  {
    id: `${letra}-rtos`,
    padre: `pila-${letra}`,
    nombre: 'Las guarda PendSV',
    categoria: 'implementacion',
    queEs: 'Nueve palabras, de R4 a R11 y el `EXC_RETURN`, que mete y saca el código del RTOS.',
    porQue: 'El procesador no las toca al entrar en una excepción, y la otra tarea las va a usar.',
    sinElla: 'La tarea volvería con los registros de la otra.',
    cifras: [{ nombre: 'Desde', valor: hex(cima), categoria: 'observacion' }],
  },
  ...palabras(letra, `${letra}-rtos`, cima, delRtos(marca)),
  {
    id: `${letra}-procesador`,
    padre: `pila-${letra}`,
    nombre: 'Las guarda el procesador',
    categoria: 'implementacion',
    queEs: 'Ocho palabras que el procesador apila al entrar en una excepción y saca al salir.',
    porQue:
      'Son los registros que cualquier función de C puede machacar, y un manejador es una función de C.',
    sinElla: 'La tarea no tendría instrucción por la que seguir.',
    cita: { recurso: ARM, lugar: 'figura 2-3, p. 2-27' },
    cifras: [{ nombre: 'Desde', valor: hex(cima + 36), categoria: 'observacion' }],
  },
  ...palabras(letra, `${letra}-procesador`, cima + 36, delProcesador(r1, pc)),
  {
    id: `ficha-${letra}`,
    padre: 'memoria',
    nombre: `Ficha de tarea_${letra}`,
    categoria: 'implementacion',
    queEs: 'Una sola palabra, `cima`, con la dirección donde se quedó la pila de la tarea.',
    porQue: 'De una tarea parada basta con saber eso, porque todo lo demás está en su pila.',
    sinElla: 'Su pila seguiría entera en la memoria y nadie sabría por dónde empezar a sacarla.',
    cifras: [
      { nombre: 'Dirección', valor: letra === 'a' ? '20000008' : '2000000c', categoria: 'observacion' },
      { nombre: 'Vale', valor: hex(cima), categoria: 'observacion' },
    ],
  },
];

const relacionesDeUnaPila = ({ letra }: (typeof PILAS)[number]): readonly Relacion[] => [
  {
    tipo: 'apunta',
    desde: `ficha-${letra}`,
    hacia: `${letra}-rtos`,
    explicacion: 'A la última palabra que se guardó, el R4, que es la primera que se cargará.',
  },
  {
    tipo: 'alimenta',
    desde: 'pendsv',
    hacia: `${letra}-rtos`,
    explicacion: '`stmdb` escribe aquí nueve registros cuando esta tarea pierde el procesador.',
  },
  {
    tipo: 'alimenta',
    desde: `${letra}-rtos`,
    hacia: 'preservados',
    explicacion: '`ldmia` los devuelve a sus registros cuando le vuelve a tocar.',
  },
  {
    tipo: 'alimenta',
    desde: 'apilado',
    hacia: `${letra}-procesador`,
    explicacion: 'Al entrar en la excepción, sin que haya ninguna instrucción que lo pida.',
  },
  {
    tipo: 'alimenta',
    desde: `${letra}-pc`,
    hacia: 'pc',
    explicacion: 'Al salir de la excepción. Desde ese momento corre esta tarea.',
  },
];

const lamina: Lamina = {
  id: 'lam-cambio-de-tarea-cortex-m',
  titulo: 'Un cambio de tarea en un Cortex-M4',
  pregunta: '¿Dónde está la tarea que no corre?',
  piezas: [
    {
      id: 'nucleo',
      padre: null,
      nombre: 'El procesador',
      categoria: 'implementacion',
      queEs: 'El núcleo Cortex-M4. Solo hay uno, así que solo una tarea tiene sus valores en los registros.',
      porQue: 'Las tareas se lo turnan. Cambiar de tarea es cambiar lo que hay en estos registros.',
    },
    {
      id: 'comunes',
      padre: 'nucleo',
      nombre: 'R0 a R3 y R12',
      categoria: 'abi',
      queEs: 'Los registros que una función puede machacar sin avisar.',
      porQue: 'Los usan los argumentos y los cálculos de paso, y quien llama ya cuenta con perderlos.',
      cita: { recurso: 'arm-2026-aapcs32', lugar: '§6.1.1' },
    },
    {
      id: 'preservados',
      padre: 'nucleo',
      nombre: 'R4 a R11',
      categoria: 'abi',
      queEs: 'Los ocho registros que una función tiene que devolver como los encontró.',
      porQue: 'Guardan lo que tiene que sobrevivir a una llamada, como el contador de un bucle.',
      termino: 'registro-preservado',
      cita: { recurso: 'arm-2026-aapcs32', lugar: '§6.1.1' },
    },
    {
      id: 'pc',
      padre: 'nucleo',
      nombre: 'PC',
      categoria: 'implementacion',
      queEs: 'La dirección de la instrucción que se está ejecutando.',
      porQue: 'Es lo que hace que corra una tarea y no la otra.',
    },
    {
      id: 'psp',
      padre: 'nucleo',
      nombre: 'PSP',
      ingles: 'process stack pointer',
      categoria: 'implementacion',
      queEs: 'El puntero de pila de las tareas.',
      porQue:
        'Con un puntero para las tareas y otro para los manejadores, la pila de cada tarea no tiene que guardar sitio para todas las interrupciones.',
      sinElla: 'El procesador no sabría de qué pila sacar las ocho palabras al salir.',
      termino: 'puntero-de-pila',
      cita: { recurso: ARM, lugar: '§2.1.2, p. 2-2' },
    },
    {
      id: 'msp',
      padre: 'nucleo',
      nombre: 'MSP',
      ingles: 'main stack pointer',
      categoria: 'implementacion',
      queEs: 'El puntero de pila de los manejadores.',
      porQue: 'Un manejador puede interrumpir a cualquier tarea, y su pila es siempre la misma.',
      termino: 'puntero-de-pila',
      cita: { recurso: ARM, lugar: '§2.1.2, p. 2-2' },
    },
    {
      id: 'apilado',
      padre: 'nucleo',
      nombre: 'Apilado automático',
      ingles: 'stacking',
      categoria: 'implementacion',
      queEs: 'Los circuitos que guardan ocho registros al entrar en una excepción y los reponen al salir.',
      porQue: 'Gracias a ellos un manejador puede ser una función de C corriente.',
      sinElla: 'Cada manejador tendría que guardar a mano hasta el PC que ya se ha perdido al saltar.',
      cita: { recurso: ARM, lugar: '§2.3.7, p. 2-26' },
    },
    {
      id: 'manejadores',
      padre: null,
      nombre: 'El RTOS',
      categoria: 'implementacion',
      queEs: 'Dos manejadores y una función: `SysTick_Handler`, `PendSV_Handler` y `elegir`.',
      porQue: 'Alguien tiene que decidir a quién le toca, y las tareas no lo van a hacer.',
    },
    {
      id: 'systick',
      padre: 'manejadores',
      nombre: 'SysTick',
      categoria: 'implementacion',
      queEs: 'El manejador del tic. Suma uno a la cuenta y deja PendSV pendiente.',
      porQue: 'Interrumpe pase lo que pase, así que también a una tarea que no cede.',
      sinElla: 'La primera tarea no soltaría nunca el procesador.',
      termino: 'tic-del-sistema',
      cifras: [
        {
          nombre: 'Instrucciones',
          valor: '10',
          categoria: 'observacion',
          matiz: 'compilado con Clang 21 y `-O1`',
        },
      ],
    },
    {
      id: 'pendsv',
      padre: 'manejadores',
      nombre: 'PendSV',
      categoria: 'implementacion',
      queEs: 'El manejador que cambia de tarea. Tiene la prioridad más baja de todas.',
      porQue:
        'Al ser la menos urgente, espera a que acaben los demás manejadores y nunca deja uno a medias al cambiar.',
      sinElla: 'El tic contaría el tiempo y nadie cambiaría de tarea.',
      cita: { recurso: ARM, lugar: '§2.3.2, p. 2-22' },
      cifras: [
        {
          nombre: 'Instrucciones',
          valor: '25',
          categoria: 'observacion',
          matiz: 'contando las 13 de `elegir`',
        },
      ],
    },
    {
      id: 'memoria',
      padre: null,
      nombre: 'La SRAM',
      categoria: 'implementacion',
      queEs: 'La memoria del chip. Aquí están las dos pilas, las dos fichas y el puntero a la actual.',
      porQue: 'Una tarea parada no necesita nada del procesador, porque cabe entera en la memoria.',
    },
    {
      id: 'actual',
      padre: 'memoria',
      nombre: '`actual`',
      categoria: 'implementacion',
      queEs: 'Un puntero a la ficha de la tarea que tiene el procesador.',
      porQue: 'Es lo único que cambia `elegir`. El resto del manejador hace lo mismo sea cual sea la tarea.',
      sinElla: 'PendSV no sabría en qué ficha apuntar ni de cuál leer.',
      cifras: [{ nombre: 'Dirección', valor: '20000000', categoria: 'observacion' }],
    },
    ...PILAS.flatMap(piezasDeUnaPila),
  ],
  matices: [
    {
      id: 'deja-pendiente',
      verbo: 'controla',
      directa: 'deja pendiente a',
      inversa: 'queda pendiente por',
      detras: { directa: 'que esto deja pendiente', inversa: 'que deja esto pendiente' },
      queSignifica: 'Escribe un bit que dice que hay que atender esa excepción en cuanto se pueda.',
    },
  ],
  relaciones: [
    {
      tipo: 'controla',
      matiz: 'deja-pendiente',
      desde: 'systick',
      hacia: 'pendsv',
      explicacion: 'Escribe el bit `PENDSVSET`. PendSV empieza cuando no quede ningún otro manejador.',
    },
    {
      tipo: 'necesita',
      desde: 'pendsv',
      hacia: 'systick',
      explicacion: 'En este programa nadie más lo pide.',
    },
    {
      tipo: 'necesita',
      desde: 'pendsv',
      hacia: 'actual',
      explicacion: 'Lo lee dos veces, una para guardar y otra para cargar.',
    },
    {
      tipo: 'necesita',
      desde: 'apilado',
      hacia: 'psp',
      explicacion: 'Las ocho palabras de una tarea van a donde señale el PSP.',
    },
    { tipo: 'apunta', desde: 'actual', hacia: 'ficha-a', explicacion: 'Antes de llamar a `elegir`.' },
    { tipo: 'apunta', desde: 'actual', hacia: 'ficha-b', explicacion: 'Después de llamar a `elegir`.' },
    {
      tipo: 'apunta',
      desde: 'psp',
      hacia: 'a-procesador',
      explicacion: 'Vale `200000f8` cuando empieza PendSV.',
    },
    {
      tipo: 'apunta',
      desde: 'psp',
      hacia: 'b-procesador',
      explicacion: 'Vale `200001f8` cuando PendSV acaba.',
    },
    {
      tipo: 'alimenta',
      desde: 'preservados',
      hacia: 'pendsv',
      explicacion: 'Los de la tarea que sale siguen en los registros cuando el manejador empieza.',
    },
    {
      tipo: 'alimenta',
      desde: 'comunes',
      hacia: 'apilado',
      explicacion: 'Se guardan antes de que el manejador ejecute su primera instrucción.',
    },
    {
      tipo: 'controla',
      desde: 'pendsv',
      hacia: 'psp',
      explicacion: '`msr psp, r0` lo lleva a la otra pila.',
    },
    {
      tipo: 'necesita',
      desde: 'manejadores',
      hacia: 'apilado',
      explicacion: 'Sin él no quedaría rastro de la tarea interrumpida.',
    },
    {
      tipo: 'controla',
      desde: 'msp',
      hacia: 'manejadores',
      explicacion: 'Lo que apilan los manejadores va a su propia pila, y las de las tareas no se tocan.',
    },
    ...PILAS.flatMap(relacionesDeUnaPila),
    ...PILAS.flatMap(({ letra }) =>
      ['r4', 'r5', 'r6', 'r7', 'r8', 'r9', 'r10', 'r11'].map((registro): Relacion => ({
        tipo: 'copia',
        desde: `${letra}-${registro}`,
        hacia: 'preservados',
        explicacion: `El ${registro.toUpperCase()} de tarea_${letra} tal como estaba cuando perdió el procesador.`,
      })),
    ),
    ...PILAS.flatMap(({ letra }) =>
      ['r0', 'r1', 'r2', 'r3', 'r12'].map((registro): Relacion => ({
        tipo: 'copia',
        desde: `${letra}-${registro}`,
        hacia: 'comunes',
        explicacion: `El ${registro.toUpperCase()} de tarea_${letra} en el instante de la interrupción.`,
      })),
    ),
    ...PILAS.flatMap(({ letra }): readonly Relacion[] => [
      {
        tipo: 'controla',
        desde: `${letra}-exc-return`,
        hacia: 'apilado',
        explicacion: 'Al llegar al PC, ordena sacar ocho palabras de la pila del PSP.',
      },
      {
        tipo: 'precede',
        desde: `${letra}-lr`,
        hacia: `${letra}-pc`,
        explicacion: 'Van en palabras seguidas, siempre en el mismo orden.',
      },
      {
        tipo: 'describe',
        desde: `${letra}-xpsr`,
        hacia: `${letra}-pc`,
        explicacion: 'Dice con qué juego de instrucciones hay que leer lo que hay en esa dirección.',
      },
    ]),
  ],
  recorridos: [
    {
      id: 'tercer-tic',
      titulo: 'El tercer tic, de `tarea_a` a `tarea_b`',
      pasos: [
        {
          pieza: 'pc',
          texto: 'El PC está en el bucle de `tarea_a`, y R4 vale `aaaa0004`. Vence el temporizador.',
        },
        {
          pieza: 'apilado',
          texto:
            'El procesador mira el PSP y guarda ahí ocho registros antes de ejecutar nada del manejador.',
        },
        {
          pieza: 'a-procesador',
          texto: 'Quedan de `200000f8` a `20000114`, con el PC de `tarea_a` cerca del final.',
        },
        { pieza: 'systick', texto: 'El tic suma uno, deja PendSV pendiente y acaba. No cambia de tarea.' },
        {
          pieza: 'pendsv',
          texto: 'Empieza PendSV. R4 a R11 conservan todavía los valores de `tarea_a`, y los guarda primero.',
        },
        {
          pieza: 'a-rtos',
          texto: 'Nueve palabras más, debajo de las otras ocho. La pila llega ahora a `200000d4`.',
        },
        {
          pieza: 'ficha-a',
          texto: 'Esa dirección queda escrita en la ficha. `tarea_a` está entera en la memoria.',
        },
        { pieza: 'actual', texto: '`elegir` cambia este puntero, que pasa a señalar la otra ficha.' },
        { pieza: 'ficha-b', texto: 'Dice `200001d4`, donde se quedó `tarea_b` en el tic anterior.' },
        {
          pieza: 'b-rtos',
          texto: 'Las nueve palabras vuelven a los registros. R4 vale ahora `bbbb0004`.',
        },
        {
          pieza: 'psp',
          texto: 'El PSP pasa a la pila de `tarea_b`, justo donde empiezan las otras ocho palabras.',
        },
        {
          pieza: 'b-procesador',
          texto: 'Con `bx lr` el procesador las saca, creyendo que vuelve de una interrupción cualquiera.',
        },
        { pieza: 'b-pc', texto: 'Entre ellas viene un PC, `08000182`. Es el del bucle de `tarea_b`.' },
      ],
    },
    {
      id: 'sin-cambio',
      titulo: 'Una interrupción que no cambia de tarea',
      pasos: [
        { pieza: 'pc', texto: 'Corre `tarea_a` y llega una interrupción cualquiera.' },
        { pieza: 'a-procesador', texto: 'El procesador guarda en su pila las mismas ocho palabras.' },
        {
          pieza: 'manejadores',
          texto:
            'El manejador hace lo suyo. Si usa R4, lo guarda y lo repone él, porque es una función de C.',
        },
        {
          pieza: 'psp',
          texto: 'Nadie ha tocado el PSP, así que sigue señalando la pila de `tarea_a`.',
        },
        {
          pieza: 'a-pc',
          texto: 'Salen las ocho palabras que entraron y `tarea_a` sigue donde estaba. No se ha enterado.',
        },
      ],
    },
  ],
  omite: [
    'Cada valor se dibuja en un solo sitio. Al guardarlo en la pila, su registro aparece vacío. En el chip conserva lo que tenía hasta que alguien escriba encima, y el PC pasa a tener la dirección del manejador.',
    'La pila de los manejadores no se dibuja, y en ella hay unas pocas palabras de `elegir` y de SysTick.',
    'Entre SysTick y PendSV un Cortex-M4 real no saca y vuelve a meter las ocho palabras. El emulador con el que se ha hecho la traza, sí.',
    'La unidad de coma flotante está apagada. Con ella encendida, cada tarea que la use guarda 34 palabras más.',
  ],
  fuentes: [
    { recurso: ARM, lugar: '§2.1.2, §2.1.3 y §2.3.7' },
    { recurso: 'memfault-2020-cortex-m-rtos-context-switch', lugar: '«Context Switching»' },
  ],
};

export default lamina;
