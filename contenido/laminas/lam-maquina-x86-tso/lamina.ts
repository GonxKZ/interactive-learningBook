import type { Pieza } from '#dominio/anatomia/anatomia.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import type { Relacion } from '#dominio/anatomia/relacion.ts';

const SEWELL = (lugar: string) => ({ recurso: 'sewell-2010-x86tso', lugar });

const DE_CADA_UNO = [
  {
    programa: 'Escribe `x = 1` y después lee `x` y lee `y`.',
    pendiente: '`x = 1`',
    dice: 'Mientras está aquí, el hilo 0 lee un 1 en `x` y el hilo 1 sigue leyendo lo que haya en la memoria.',
  },
  {
    programa: 'Escribe `y = 2` y después `x = 2`.',
    pendiente: '`y = 2` y `x = 2`',
    dice: 'Van a salir en ese orden. Nadie verá el 2 de `x` si todavía no se puede ver el de `y`.',
  },
] as const;

function hilo(numero: 0 | 1): readonly Pieza[] {
  const este = `hilo-${numero}`;
  const { programa, pendiente, dice } = DE_CADA_UNO[numero];
  return [
    {
      id: este,
      padre: null,
      nombre: `Hilo ${numero}`,
      ingles: 'hardware thread',
      categoria: 'ilustracion',
      queEs: `Hace sus instrucciones por orden y de una en una. ${programa}`,
      porQue:
        'En esta máquina nadie adelanta instrucciones. Lo raro que se vea tiene que salir de las colas.',
      sinElla: 'Con un hilo solo no hay final que extrañe a nadie.',
      detalle: [
        'Es un hilo de los que ve el sistema operativo. Si dos comparten núcleo, cada uno tiene aquí su búfer.',
      ],
      cita: SEWELL('§3.1, p. 4'),
    },
    {
      id: `${este}/registros`,
      padre: este,
      nombre: 'Sus registros',
      categoria: 'ilustracion',
      queEs: 'Donde quedan los valores que lee. Al final se miran para saber cómo ha acabado.',
      porQue: 'Un final es lo que hay en los registros y en la memoria cuando ya no queda nada por hacer.',
      sinElla: 'No se sabría qué ha visto cada hilo.',
    },
    {
      id: `${este}/bufer`,
      padre: este,
      nombre: 'Su búfer de escrituras',
      ingles: 'store buffer',
      categoria: 'implementacion',
      termino: 'bufer-de-almacenamiento',
      queEs: 'Una cola. Las escrituras entran por un lado y salen por el otro, en el mismo orden.',
      porQue: 'Es lo único que separa esta máquina de una en la que todo va en una sola fila.',
      sinElla: 'Los dos ceros de las banderas no podrían salir.',
      detalle: [
        'Puede vaciarse en cualquier momento. La máquina no dice cuándo, y por eso hay más de un final posible.',
        'No tiene límite de sitio. El de un procesador sí, y cuando se llena el núcleo se para.',
      ],
      cita: SEWELL('§3.1, pp. 4 y 5'),
    },
    {
      id: `${este}/bufer/pendiente`,
      padre: `${este}/bufer`,
      nombre: pendiente,
      categoria: 'ilustracion',
      queEs: 'Lo que ha escrito el hilo y no ha llegado a la memoria.',
      porQue: dice,
      sinElla: 'La memoria ya tendría lo último que ha escrito.',
    },
  ];
}

const deCadaHilo = (numero: 0 | 1): readonly Relacion[] => {
  const este = `hilo-${numero}`;
  return [
    {
      tipo: 'alimenta',
      desde: este,
      hacia: `${este}/bufer`,
      explicacion: 'Escribir es dejar en la cola la dirección y el valor.',
    },
    {
      tipo: 'alimenta',
      desde: `${este}/bufer`,
      hacia: `${este}/registros`,
      explicacion:
        'Si en la cola hay una escritura a la dirección que se lee, vale la más reciente y no se mira la memoria.',
    },
    {
      tipo: 'alimenta',
      desde: 'memoria',
      hacia: `${este}/registros`,
      explicacion: 'Si en la cola no hay ninguna a esa dirección, se lee aquí.',
    },
    {
      tipo: 'alimenta',
      desde: `${este}/bufer/pendiente`,
      hacia: 'memoria',
      explicacion: 'Sale la más antigua. En ese momento pasa a verla el otro hilo.',
    },
  ];
};

const lamina: Lamina = {
  id: 'lam-maquina-x86-tso',
  titulo: 'Un x86 visto desde fuera',
  pregunta: '¿Qué piezas bastan para explicar todos los finales que da un x86?',
  omite: [
    'No están las cachés, ni la ejecución fuera de orden, ni la predicción. Existen, y en la memoria corriente no se nota nada de ellas en los finales.',
    'Hay dos hilos para que quepa. La máquina vale para cualquier cantidad.',
    'Los valores son los de la prueba n6.',
  ],
  fuentes: [SEWELL('§3.1, figura 1, pp. 4 y 5')],
  piezas: [
    ...hilo(0),
    ...hilo(1),
    {
      id: 'memoria',
      padre: null,
      nombre: 'La memoria',
      ingles: 'shared memory',
      categoria: 'ilustracion',
      queEs: 'Un valor por dirección, el mismo para todos los hilos.',
      porQue:
        'Que sea una es lo que impide que dos hilos se lleven la contraria sobre lo que han escrito otros.',
      sinElla: 'Los dos testigos podrían contar historias distintas.',
      detalle: ['Hace el papel de las cachés y de la RAM juntas, que la coherencia mantiene de acuerdo.'],
      termino: 'atomicidad-multicopia',
      cita: SEWELL('§3.1, p. 4'),
    },
    {
      id: 'cerrojo',
      padre: null,
      nombre: 'El cerrojo de `lock`',
      ingles: 'global lock',
      categoria: 'implementacion',
      queEs: 'Lo coge el hilo que hace una instrucción con `lock`, y lo suelta después de vaciar su búfer.',
      porQue: 'Mientras lo tiene, ninguno de los otros lee, y nada de lo suyo llega a la memoria.',
      sinElla: 'Entre leer y escribir podría colarse otro hilo, y una suma se perdería.',
      detalle: [
        'Es uno para toda la memoria. Un procesador de verdad cierra una línea y deja en paz las demás, y desde fuera no se distingue.',
      ],
      cita: SEWELL('§3.1, pp. 4 y 5'),
    },
    {
      id: 'valla',
      padre: null,
      nombre: '`mfence`',
      categoria: 'implementacion',
      queEs: 'Una instrucción que no se acaba hasta que el búfer de su hilo está vacío.',
      porQue: 'Es la manera de asegurarse de que lo escrito lo ven los demás antes de seguir leyendo.',
      sinElla: 'Quedarían las instrucciones con `lock`, que también vacían el búfer.',
      detalle: ['Las otras dos, `lfence` y `sfence`, no cambian ningún final en la memoria corriente.'],
      termino: 'barrera-de-memoria',
      cita: SEWELL('§3.1, pp. 4 y 5'),
    },
  ],
  relaciones: [
    ...deCadaHilo(0),
    ...deCadaHilo(1),
    {
      tipo: 'controla',
      desde: 'cerrojo',
      hacia: 'memoria',
      explicacion: 'Con el cerrojo cogido, solo lee y escribe en ella quien lo tiene.',
    },
    {
      tipo: 'espera',
      desde: 'valla',
      hacia: 'hilo-0/bufer',
      explicacion: 'Hasta que esté vacío. Los búferes de los demás le dan igual.',
    },
  ],
  recorridos: [
    {
      id: 'n6',
      titulo: 'El final que el manual prohibía',
      pasos: [
        { pieza: 'hilo-0/bufer/pendiente', texto: 'El hilo 0 escribe `x = 1`. Se queda en su cola.' },
        {
          pieza: 'hilo-0/bufer',
          texto: 'Lee `x`. Está en la cola, así que lee su 1, aunque en la memoria haya un 0.',
        },
        { pieza: 'memoria', texto: 'Lee `y`. En la cola no está, y en la memoria vale 0.' },
        {
          pieza: 'hilo-1/bufer/pendiente',
          texto: 'Ahora el hilo 1 hace sus dos escrituras, y las dos salen a la memoria. `x` vale 2.',
        },
        {
          pieza: 'hilo-0/bufer/pendiente',
          texto: 'Por fin sale la del principio y tapa el 2. Acaba con `x` igual a 1, `r1` a 1 y `r2` a 0.',
        },
      ],
    },
    {
      id: 'soltar-un-cerrojo',
      titulo: 'Soltar un cerrojo con una escritura corriente',
      pasos: [
        { pieza: 'cerrojo', texto: 'Para echarlo hace falta una instrucción con `lock`.' },
        {
          pieza: 'hilo-1/bufer/pendiente',
          texto: 'Lo que se escribe dentro entra en la cola, y detrás la escritura que lo suelta.',
        },
        {
          pieza: 'hilo-1/bufer',
          texto: 'Salen por orden. Cuando otro hilo vea el cerrojo suelto, lo demás ya está en la memoria.',
        },
      ],
    },
  ],
};

export default lamina;
