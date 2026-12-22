import type { Pieza } from '#dominio/anatomia/anatomia.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import type { Relacion } from '#dominio/anatomia/relacion.ts';

const PROC = '03-especificacion-2025-linux-proc';
const SMAPS = '03-especificacion-2025-man-man5_proc_pid_smaps';
const INTEL = 'intel-2026-sdm-vol3a';
const CONCEPTOS = '03-especificacion-2025-linux-mm-concepts';

interface Proceso {
  readonly id: string;
  readonly nombre: string;
  readonly queEs: string;
}

/** Los cuatro, en el orden en que nacen. El programa mata primero al primer hijo. */
export const PROCESOS: readonly Proceso[] = [
  {
    id: 'padre',
    nombre: 'El padre',
    queEs: 'El proceso que pidió los 100 MiB y escribió en ellos antes de sacar a los demás con `fork`.',
  },
  {
    id: 'hijo-1',
    nombre: 'El primer hijo',
    queEs:
      'Una copia del padre. Nació con la tabla ya escrita y no ha tocado nada. Será el primero en morir.',
  },
  {
    id: 'hijo-2',
    nombre: 'El segundo hijo',
    queEs: 'Otra copia del padre, igual que la anterior. Morirá en segundo lugar.',
  },
  {
    id: 'hijo-3',
    nombre: 'El tercer hijo',
    queEs: 'La última copia. Cuando muera, el padre se quedará solo con la tabla.',
  },
];

const piezasDe = ({ id, nombre, queEs }: Proceso): readonly Pieza[] => [
  {
    id,
    padre: null,
    nombre,
    categoria: 'implementacion',
    queEs,
    porQue:
      'Puede leer los 100 MiB sin que falle una página. Su memoria residente los cuenta enteros, los compartan cuantos los compartan.',
    termino: 'proceso',
    capitulo: 'fallos-de-pagina',
  },
  {
    id: `${id}/entradas`,
    padre: id,
    nombre: 'Sus últimas tablas',
    ingles: 'page tables',
    categoria: 'implementacion',
    queEs:
      'Cincuenta tablas con 512 entradas cada una. Cada entrada guarda en qué marco está una página de 4 KiB.',
    porQue:
      'Es lo único que `fork` ha copiado de verdad. Las entradas de los cuatro procesos tienen dentro los mismos números de marco.',
    sinElla: 'El proceso no tendría manera de llegar a la tabla, aunque siguiera estando en la memoria.',
    detalle: [
      'No cuentan en la memoria residente ni salen en `smaps`. Están en `VmPTE`, dentro de `/proc/PID/status`, y sí se le apuntan al grupo de control.',
    ],
    cifras: [
      { nombre: 'Entradas', valor: '25\u202f600', categoria: 'implementacion' },
      { nombre: 'Lo que ocupan', valor: '200 KiB', categoria: 'implementacion' },
    ],
    termino: 'tabla-de-paginas',
    cita: { recurso: INTEL, lugar: '§5.5.4' },
  },
  {
    id: `${id}/propias`,
    padre: id,
    nombre: 'Sus páginas propias',
    categoria: 'observacion',
    queEs:
      'Las páginas que no ve nadie más. Son sobre todo las de su pila y las de los datos de la biblioteca de C en las que ha escrito.',
    porQue: 'Son su memoria única. Como no vienen de ningún archivo, se recuperan si el proceso muere ahora.',
    cifras: [
      { nombre: 'Con los cuatro vivos, en el padre', valor: '48 kB, 12 páginas', categoria: 'observacion' },
    ],
    cita: { recurso: SMAPS, lugar: 'Private_Clean y Private_Dirty' },
  },
];

const relacionesDe = ({ id }: Proceso): readonly Relacion[] => [
  {
    tipo: 'apunta',
    desde: `${id}/entradas`,
    hacia: 'tabla',
    explicacion: 'Cada entrada lleva a un marco de la tabla, los mismos que las de los demás.',
  },
  {
    tipo: 'posee',
    desde: id,
    hacia: `${id}/propias`,
    explicacion: 'Nadie más las ve, y se van con él.',
  },
  {
    tipo: 'alimenta',
    desde: `${id}/propias`,
    hacia: 'cuentas/unica',
    explicacion: 'La memoria única de este proceso es la suma de estas páginas.',
  },
];

const lamina: Lamina = {
  id: 'lam-cuatro-procesos-cien-megas',
  titulo: 'Cuatro procesos y los mismos cien megas',
  pregunta: '¿Cuánto ocupa cada uno si los cuatro ven la misma memoria?',
  omite: [
    'Los marcos de la tabla salen juntos. En la memoria de verdad están repartidos por donde hubiera sitio.',
    'Solo se ven las últimas tablas de cada proceso. Los tres niveles de arriba ocupan unos kilobytes más.',
    'Faltan las páginas del programa y de la biblioteca de C, que también comparten y suman unos 2 MiB a la residente.',
    'Las páginas propias están dibujadas mucho más grandes que los marcos de la tabla. A la misma escala no se verían.',
  ],
  fuentes: [
    { recurso: PROC, lugar: 'apartado de smaps, «proportional set size»' },
    { recurso: SMAPS, lugar: 'DESCRIPTION' },
    { recurso: CONCEPTOS, lugar: '«Virtual Memory Primer»' },
  ],
  piezas: [
    {
      id: 'tabla',
      padre: null,
      nombre: 'La tabla, en la memoria física',
      categoria: 'implementacion',
      queEs: '100 MiB repartidos en marcos de 4 KiB. Están una sola vez en la RAM.',
      porQue:
        'Los escribió el padre antes de llamar a `fork`. Mientras nadie escriba, no hay motivo para tener cuatro copias iguales.',
      sinElla:
        'Sin copia en escritura habría cuatro, y el programa habría gastado 400 MiB antes de contestar la primera petición.',
      cifras: [
        { nombre: 'Marcos', valor: '25\u202f600', categoria: 'implementacion' },
        { nombre: 'Tamaño', valor: '102\u202f400 kB', categoria: 'implementacion' },
      ],
      termino: 'copia-en-escritura',
      capitulo: 'fallos-de-pagina',
      cita: { recurso: CONCEPTOS, lugar: '«Virtual Memory Primer»' },
    },
    {
      id: 'tabla/marco',
      padre: 'tabla',
      nombre: 'Uno de sus marcos',
      ingles: 'page frame',
      categoria: 'implementacion',
      queEs: '4096 bytes de la RAM, con una página de la tabla dentro.',
      porQue:
        'Linux lleva la cuenta de cuántas tablas de páginas lo señalan. Con esa cuenta decide si una escritura obliga a copiar, y con ella divide la memoria proporcional.',
      sinElla:
        'Al morir un proceso no se sabría si el marco se puede dar a otro o si alguien lo sigue usando.',
      cifras: [
        { nombre: 'Procesos que lo ven', valor: '4', categoria: 'implementacion' },
        { nombre: 'Lo que le toca a cada uno', valor: '1 kB', categoria: 'implementacion' },
      ],
      termino: 'marco-de-pagina',
      cita: { recurso: PROC, lugar: 'apartado de smaps, «mapped exactly once»' },
    },
    ...PROCESOS.flatMap(piezasDe),
    {
      id: 'cuentas',
      padre: null,
      nombre: 'Las cuentas del padre',
      categoria: 'observacion',
      queEs: 'Lo que dicen de él las tres maneras de contar, y al lado la cuenta del grupo entero.',
      porQue:
        'Las tres están bien hechas y no coinciden, porque cada una le carga lo compartido a alguien distinto.',
      capitulo: 'medir-la-memoria',
    },
    {
      id: 'cuentas/residente',
      padre: 'cuentas',
      nombre: 'Residente',
      ingles: 'RSS',
      categoria: 'observacion',
      queEs: 'Todas las páginas que ve y que están en la RAM.',
      porQue: 'Sirve para saber cuánta memoria tiene a mano el proceso. No se puede sumar con la de otros.',
      cifras: [{ nombre: 'Con cuatro vivos o con uno', valor: '104\u202f476 kB', categoria: 'observacion' }],
      termino: 'memoria-residente',
      cita: { recurso: SMAPS, lugar: 'Rss' },
    },
    {
      id: 'cuentas/proporcional',
      padre: 'cuentas',
      nombre: 'Proporcional',
      ingles: 'PSS',
      categoria: 'observacion',
      queEs: 'Las mismas páginas, cada una dividida entre los procesos que la ven.',
      porQue: 'Es la que se puede sumar. Sube cuando muere un hermano, aunque el padre no haga nada.',
      cifras: [
        { nombre: 'Con cuatro vivos', valor: '25\u202f671 kB', categoria: 'observacion' },
        { nombre: 'Con tres', valor: '34\u202f210 kB', categoria: 'observacion' },
        { nombre: 'Con dos', valor: '51\u202f287 kB', categoria: 'observacion' },
        { nombre: 'Solo', valor: '102\u202f519 kB', categoria: 'observacion' },
      ],
      termino: 'memoria-proporcional',
      cita: { recurso: PROC, lugar: 'apartado de smaps, «proportional set size»' },
    },
    {
      id: 'cuentas/unica',
      padre: 'cuentas',
      nombre: 'Única',
      ingles: 'USS',
      categoria: 'observacion',
      queEs: 'Solo las páginas que no ve nadie más.',
      porQue:
        'Dice lo que se recupera si este proceso muere y los demás siguen, mientras no sean páginas de un archivo. Esas se quedan en la caché.',
      cifras: [
        { nombre: 'Con cuatro vivos', valor: '48 kB', categoria: 'observacion' },
        { nombre: 'Con tres', valor: '52 kB', categoria: 'observacion' },
        { nombre: 'Con dos', valor: '52 kB', categoria: 'observacion' },
        { nombre: 'Solo', valor: '102\u202f516 kB', categoria: 'observacion' },
      ],
      cita: { recurso: SMAPS, lugar: 'Private_Clean y Private_Dirty' },
    },
    {
      id: 'cuentas/grupo',
      padre: 'cuentas',
      nombre: 'El grupo entero',
      ingles: 'cgroup',
      categoria: 'observacion',
      queEs: 'Lo que el sistema operativo tiene apuntado a los cuatro procesos juntos.',
      porQue:
        'Cuenta cada marco una vez y suma lo que gasta el propio sistema en ellos. Es la que enseña que cada muerte libera muy poco.',
      cifras: [
        { nombre: 'Con cuatro vivos', valor: '109\u202f344 kB', categoria: 'observacion' },
        { nombre: 'Con tres', valor: '108\u202f944 kB', categoria: 'observacion' },
        { nombre: 'Con dos', valor: '108\u202f660 kB', categoria: 'observacion' },
        { nombre: 'Solo', valor: '108\u202f348 kB', categoria: 'observacion' },
      ],
      termino: 'grupo-de-control',
    },
  ],
  relaciones: [
    ...PROCESOS.flatMap(relacionesDe),
    {
      tipo: 'controla',
      desde: 'tabla/marco',
      hacia: 'cuentas/proporcional',
      explicacion: 'La cuenta de quienes lo ven es el número entre el que se divide.',
    },
    {
      tipo: 'alimenta',
      desde: 'tabla',
      hacia: 'cuentas/residente',
      explicacion: 'Entra entera, la vean los que la vean.',
    },
    {
      tipo: 'alimenta',
      desde: 'tabla',
      hacia: 'cuentas/grupo',
      explicacion: 'Se apunta una sola vez, al grupo del proceso que la escribió.',
    },
    {
      tipo: 'copia',
      desde: 'hijo-1/entradas',
      hacia: 'padre/entradas',
      explicacion: 'Al hacer `fork` se copian las entradas, y los marcos se quedan donde están.',
    },
  ],
  recorridos: [
    {
      id: 'mueren-uno-a-uno',
      titulo: 'Mueren uno a uno',
      pasos: [
        {
          pieza: 'tabla',
          texto:
            'Los 100 MiB están una vez en la memoria, en 25\u202f600 marcos. Los escribió el padre antes de sacar a sus tres hijos.',
        },
        {
          pieza: 'padre/entradas',
          texto:
            'Cada proceso tiene sus propias tablas de páginas, 200 KiB por cabeza, y las entradas de los cuatro llevan a los mismos marcos.',
        },
        {
          pieza: 'cuentas/residente',
          texto:
            'Por eso la residente de cada uno pasa de 100 MiB. Sumadas dan más de 400, y en la RAM hay 100.',
        },
        {
          pieza: 'cuentas/proporcional',
          texto: 'La proporcional divide cada marco entre cuatro. Al padre le tocan 25\u202f671 kB.',
        },
        {
          pieza: 'cuentas/grupo',
          texto:
            'Muere el primer hijo. Se sueltan sus páginas propias y sus tablas, y la cuenta del grupo baja 400 kB. La tabla no se ha movido.',
        },
        {
          pieza: 'cuentas/proporcional',
          texto:
            'Muere el segundo. Quedan dos para repartir, y la proporcional del padre sube a 51\u202f287 kB.',
        },
        {
          pieza: 'tabla/marco',
          texto: 'Muere el tercero. Ahora cada marco de la tabla lo señala una sola entrada.',
        },
        {
          pieza: 'cuentas/unica',
          texto:
            'La única del padre salta de 52 a 102\u202f516 kB. No ha pedido nada, pero si muere él, esta vez sí se libera la tabla.',
        },
      ],
    },
    {
      id: 'que-cuenta-cada-una',
      titulo: 'Qué cuenta cada cifra',
      pasos: [
        { pieza: 'tabla/marco', texto: 'Toma un marco de la tabla. Son 4 kB y lo ven cuatro procesos.' },
        { pieza: 'cuentas/residente', texto: 'En la residente de cada uno suma 4 kB. En total, 16.' },
        { pieza: 'cuentas/proporcional', texto: 'En la proporcional de cada uno suma 1 kB. En total, 4.' },
        { pieza: 'cuentas/unica', texto: 'En la única no suma nada, porque ninguno lo tiene para él solo.' },
        { pieza: 'cuentas/grupo', texto: 'En la cuenta del grupo suma 4 kB, una vez.' },
        {
          pieza: 'padre/propias',
          texto:
            'Una página propia del padre, en cambio, suma 4 kB en todas: en sus tres cuentas y en la del grupo.',
        },
      ],
    },
  ],
};

export default lamina;
