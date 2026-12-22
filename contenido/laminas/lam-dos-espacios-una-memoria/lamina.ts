import type { Cifra, Pieza } from '#dominio/anatomia/anatomia.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import type { Relacion } from '#dominio/anatomia/relacion.ts';
import type { Cita } from '#dominio/compartido/identificadores.ts';

const MAPA: Cita = { recurso: '03-especificacion-2025-kdoc-x86_64_mm_memory_map', lugar: '§30.2.1' };
const CONCEPTOS: Cita = {
  recurso: '03-especificacion-2025-linux-mm-concepts',
  lugar: '«Virtual Memory Primer»',
};
const PAGEMAP: Cita = { recurso: '03-especificacion-2025-kdoc-admin_mm_pagemap', lugar: '«pagemap»' };
const PAGINACION: Cita = { recurso: '03-libro-2023-ostep-18-vm-paging', lugar: '§18.1 a §18.3' };

/** Direcciones de `misma-direccion` en esta máquina, con el sorteo de direcciones apagado. */
const visto = (nombre: string, valor: string): Cifra => ({
  nombre,
  valor,
  categoria: 'observacion',
  matiz: 'con el sorteo de direcciones apagado',
});

interface Proceso {
  readonly id: 'padre' | 'hijo';
  readonly otro: 'padre' | 'hijo';
  readonly valor: string;
  /** Qué deja hacer su línea de `x` y por qué. */
  readonly permisos: string;
}

const PADRE: Proceso = {
  id: 'padre',
  otro: 'hijo',
  valor: '1',
  permisos:
    'Aquí pone `r--`. El programa puede escribir en su `x`, y su línea todavía no lo permite. Al hacer `fork`, Linux quitó el permiso de escribir en las dos tablas. Se lo devolverá al padre la primera vez que lo intente.',
};
const HIJO: Proceso = {
  id: 'hijo',
  otro: 'padre',
  valor: '2',
  permisos:
    'Aquí pone `rw-`. Después de `fork` tampoco dejaba escribir. El permiso llegó con la copia, cuando el hijo puso el 2.',
};

const espacio = ({ id, otro, valor }: Proceso): readonly Pieza[] => [
  {
    id,
    padre: null,
    nombre: `El espacio de direcciones del ${id}`,
    ingles: 'address space',
    categoria: 'implementacion',
    queEs: `Todas las direcciones que puede usar el ${id}, de abajo arriba. Las del ${otro} son los mismos números.`,
    porQue:
      'Un programa se escribe sin saber con quién va a compartir la máquina. Con un espacio propio, todos pueden usar las mismas direcciones sin ponerse de acuerdo.',
    sinElla: 'Habría que repartir las direcciones entre los programas antes de compilarlos.',
    detalle: [
      'Es una tira de papel porque no está en ninguna parte. Lo que está en la memoria son la tabla y los marcos.',
      'La tira no está a escala. El hueco de en medio mide decenas de TiB, y las zonas con algo dentro, unos pocos MiB.',
    ],
    cifras: [
      { nombre: 'Lo que puede usar el programa', valor: '128 TiB', categoria: 'implementacion', cita: MAPA },
    ],
    termino: 'espacio-de-direcciones',
  },
  {
    id: `${id}/codigo`,
    padre: id,
    nombre: 'La página de `main`',
    categoria: 'observacion',
    queEs: 'Las instrucciones del programa. Se pueden leer y ejecutar, y no se pueden cambiar.',
    porQue:
      'Los dos procesos ejecutan las mismas instrucciones, así que con un solo ejemplar en la RAM basta para los dos.',
    cifras: [visto('Dirección de `main`', '0x555555555189'), visto('Página', '0x555555555')],
    capitulo: 'del-archivo-al-proceso',
  },
  {
    id: `${id}/x`,
    padre: id,
    nombre: 'La página de `x`',
    categoria: 'observacion',
    queEs: `Aquí está la \`x\` del ${id}, que vale ${valor}.`,
    porQue:
      'Es la única variable global del programa, y la que enseña que una dirección no basta para saber de qué byte se habla.',
    sinElla: 'El programa no tendría dónde guardar la `x`.',
    detalle: [
      'Hasta que el hijo escribió, las dos páginas de `x` llevaban al mismo marco. La copia se hizo en ese momento.',
    ],
    cifras: [
      visto('Dirección de `x`', '0x555555558010'),
      visto('Página', '0x555555558'),
      visto('Posición dentro de ella', '16 bytes'),
    ],
    termino: 'pagina',
  },
  {
    id: `${id}/hueco`,
    padre: id,
    nombre: 'El hueco',
    categoria: 'observacion',
    queEs: 'Direcciones que el programa puede escribir en un puntero y que no llevan a ninguna parte.',
    porQue:
      'Deja sitio para que el montón y las bibliotecas crezcan sin tropezar. No cuesta memoria, porque no tiene marcos.',
    detalle: ['Leer o escribir aquí termina en `SIGSEGV`.'],
    cifras: [
      {
        nombre: 'Entre el montón y las bibliotecas',
        valor: 'casi 43 TiB',
        categoria: 'observacion',
        matiz: 'en el programa `mapa` de este capítulo',
      },
    ],
  },
  {
    id: `${id}/biblioteca`,
    padre: id,
    nombre: 'La página de `printf`',
    categoria: 'observacion',
    queEs: 'Una de las páginas del código de la biblioteca de C.',
    porQue: 'La usan casi todos los procesos de la máquina, y por eso es la primera que interesa compartir.',
    cifras: [visto('Dirección de `printf`', '0x7ffff7c64080')],
  },
  {
    id: `${id}/pila`,
    padre: id,
    nombre: 'La pila',
    categoria: 'observacion',
    queEs: 'Los marcos de llamada de las funciones que están a medias. Cuelga del final de la tira.',
    porQue: `Cada proceso va por su cuenta. El ${id} necesita sus propias variables locales y sus direcciones de vuelta.`,
    capitulo: 'llamadas-y-pila',
  },
  {
    id: `${id}/mitad-del-nucleo`,
    padre: id,
    nombre: 'La mitad del núcleo del sistema operativo',
    categoria: 'implementacion',
    queEs: 'Las direcciones altas, que el programa no puede usar aunque aparezcan en su tabla.',
    porQue:
      'Cuando el proceso hace una llamada al sistema, el núcleo encuentra su código y sus datos sin tener que cambiar de tabla.',
    detalle: [
      'En los procesadores con Meltdown, mientras corre el programa se usa otra tabla de la que falta casi toda esta parte.',
    ],
    cifras: [{ nombre: 'Empieza en', valor: '0xffff800000000000', categoria: 'implementacion', cita: MAPA }],
    capitulo: 'llamadas-al-sistema',
  },
];

const tabla = ({ id, valor, permisos }: Proceso): readonly Pieza[] => [
  {
    id: `tabla-${id}`,
    padre: null,
    nombre: `La tabla de páginas del ${id}`,
    ingles: 'page table',
    categoria: 'implementacion',
    queEs: `Una línea por cada página del espacio del ${id}. La línea dice en qué marco está y qué se puede hacer con ella.`,
    porQue:
      'Es lo único que distingue a los dos procesos cuando usan la misma dirección. Cambiar de tabla es cambiar de espacio.',
    sinElla: 'La MMU no sabría en qué marco está ninguna página del proceso, y cada acceso sería un fallo.',
    detalle: [
      'Aquí se dibuja como una lista. En la memoria está partida en trozos que forman un árbol, porque una lista entera para 48 bits ocuparía 512 GiB.',
    ],
    capitulo: 'traducir-direcciones',
    termino: 'tabla-de-paginas',
    cita: PAGINACION,
  },
  {
    id: `tabla-${id}/linea-codigo`,
    padre: `tabla-${id}`,
    nombre: 'La línea de la página de `main`',
    categoria: 'implementacion',
    queEs: 'Lleva al marco del código, con permiso para leer y para ejecutar.',
    porQue:
      'Como nadie puede escribir en esa página, las dos tablas pueden llevar al mismo marco sin peligro.',
    termino: 'entrada-de-tabla-de-paginas',
  },
  {
    id: `tabla-${id}/linea-x`,
    padre: `tabla-${id}`,
    nombre: 'La línea de la página de `x`',
    categoria: 'implementacion',
    queEs: `Lleva al marco en el que está la \`x\` del ${id}, la que vale ${valor}.`,
    porQue:
      'Está en la misma posición en las dos tablas, porque la posición es el número de página. Lo que cambia es el marco que hay escrito.',
    sinElla: 'La MMU avisaría al sistema operativo en cada acceso a `x`.',
    termino: 'entrada-de-tabla-de-paginas',
  },
  {
    id: `tabla-${id}/linea-x/marco`,
    padre: `tabla-${id}/linea-x`,
    nombre: 'El número de marco',
    ingles: 'page frame number',
    categoria: 'implementacion',
    queEs: 'Lo que se pone en lugar del número de página para tener la dirección física.',
    porQue: 'Es la traducción. Todo lo demás que hay en la línea son condiciones para usarla.',
    sinElla: 'No habría dirección física que mandar a la memoria.',
    detalle: [
      'No se puede poner aquí el número de verdad. Linux lo sabe y a un programa corriente le da un cero, para no ayudar a quien quiera aprovechar Rowhammer.',
    ],
    cita: PAGEMAP,
  },
  {
    id: `tabla-${id}/linea-x/permisos`,
    padre: `tabla-${id}/linea-x`,
    nombre: 'Los permisos',
    categoria: 'implementacion',
    queEs: 'Unos bits que dicen si la página se puede escribir, ejecutar y tocar en modo usuario.',
    porQue: 'La MMU pasa por la línea en cada acceso, así que comprobarlos ahí no obliga a leer nada más.',
    detalle: [permisos],
    capitulo: 'fallos-de-pagina',
  },
  {
    id: `tabla-${id}/linea-vacia`,
    padre: `tabla-${id}`,
    nombre: 'Una línea vacía',
    categoria: 'implementacion',
    queEs: 'La de una página sin marco. Son casi todas.',
    porQue:
      'Decir que una página no está es tan útil como decir dónde está. La MMU se para y el sistema operativo decide si traerla o acabar con el programa.',
    capitulo: 'fallos-de-pagina',
  },
];

const comunes: readonly Pieza[] = [
  {
    id: 'mmu',
    padre: null,
    nombre: 'La MMU',
    ingles: 'memory management unit',
    categoria: 'implementacion',
    queEs: 'La parte del procesador por la que pasa cada dirección antes de llegar a la memoria.',
    porQue:
      'La traducción tiene que hacerse en cada acceso y sin que el programa pueda evitarla. Solo el procesador está en todos.',
    sinElla:
      'Las direcciones de los programas llegarían tal cual a la RAM, y la `x` de los dos sería la misma.',
    termino: 'mmu',
    cita: CONCEPTOS,
  },
  {
    id: 'mmu/raiz',
    padre: 'mmu',
    nombre: 'El registro que dice de quién es el turno',
    categoria: 'implementacion',
    queEs: 'Guarda la dirección física en la que empieza la tabla del proceso que está corriendo.',
    porQue:
      'Con cambiar este número, todas las direcciones del procesador pasan a significar otra cosa. Es lo que hace el sistema operativo al cambiar de proceso.',
    sinElla: 'La MMU no sabría qué tabla mirar.',
    detalle: [
      'En x86-64 se llama CR3, en RISC-V `satp` y en AArch64 hay dos, TTBR0 y TTBR1. Solo se puede cambiar con los privilegios del sistema operativo.',
    ],
    cita: CONCEPTOS,
    capitulo: 'traducir-direcciones',
  },
  {
    id: 'mmu/numero-de-pagina',
    padre: 'mmu',
    nombre: 'La parte alta de la dirección',
    categoria: 'implementacion',
    queEs: 'El número de página. Es la posición de la línea que hay que mirar en la tabla.',
    porQue: 'Es la única parte de la dirección que la traducción cambia.',
    sinElla: 'No se sabría qué línea mirar.',
  },
  {
    id: 'mmu/posicion',
    padre: 'mmu',
    nombre: 'Los 12 bits de abajo',
    ingles: 'page offset',
    categoria: 'implementacion',
    queEs: 'La posición del byte dentro de la página, de 0 a 4095. Pasa a la dirección física sin tocarla.',
    porQue: 'La página entera va a un marco y en el mismo orden, así que no hay nada que traducir.',
    cifras: [
      { nombre: 'Cuántos bits', valor: '12', categoria: 'implementacion', matiz: 'con páginas de 4 KiB' },
    ],
  },
  {
    id: 'nucleo',
    padre: null,
    nombre: 'El núcleo del sistema operativo',
    ingles: 'kernel',
    categoria: 'implementacion',
    queEs: 'Escribe las tablas, reparte los marcos y decide qué tabla está puesta.',
    porQue:
      'Si un programa pudiera escribir en su tabla, se apuntaría el marco que quisiera, también los de otros.',
    sinElla: 'Nadie habría escrito las tablas, y la MMU no podría traducir nada.',
    termino: 'nucleo-del-sistema-operativo',
    capitulo: 'nucleo-y-privilegios',
  },
  {
    id: 'ram',
    padre: null,
    nombre: 'La memoria física',
    ingles: 'physical memory',
    categoria: 'implementacion',
    queEs: 'La RAM, cortada en marcos del tamaño de una página. Hay una para todos los procesos.',
    porQue: 'Al final los bits tienen que estar en algún sitio, y ese sitio es uno solo.',
    sinElla: 'No habría dónde guardar ni las páginas ni las propias tablas.',
    detalle: [
      'Está hecha de silicio y no de papel, porque es lo único de esta lámina que se puede tocar con la mano.',
      'Los marcos se dibujan sin número. Linux no enseña el de verdad a un programa corriente, y aquí no se inventa.',
    ],
    capitulo: 'dram',
    termino: 'direccion-fisica',
  },
  {
    id: 'ram/marco-codigo',
    padre: 'ram',
    nombre: 'El marco del código',
    categoria: 'implementacion',
    queEs: 'Tiene las instrucciones de `main`. Las dos tablas llevan a él.',
    porQue: 'Guardar dos veces lo que nadie puede cambiar sería gastar RAM para nada.',
    termino: 'marco-de-pagina',
    cita: CONCEPTOS,
  },
  {
    id: 'ram/marco-x-padre',
    padre: 'ram',
    nombre: 'El marco de la `x` que vale 1',
    categoria: 'implementacion',
    queEs: 'Solo lleva a él la tabla del padre.',
    porQue: 'El hijo no tiene ninguna dirección que acabe aquí, y por eso no puede ni leerlo ni estropearlo.',
    termino: 'marco-de-pagina',
  },
  {
    id: 'ram/marco-x-hijo',
    padre: 'ram',
    nombre: 'El marco de la `x` que vale 2',
    categoria: 'implementacion',
    queEs: 'Solo lleva a él la tabla del hijo.',
    porQue:
      'Apareció cuando el hijo escribió. Hasta entonces la página de `x` estaba una sola vez, y la leían los dos.',
    termino: 'marco-de-pagina',
    capitulo: 'fallos-de-pagina',
  },
  {
    id: 'ram/marco-biblioteca',
    padre: 'ram',
    nombre: 'Un marco de la biblioteca de C',
    categoria: 'observacion',
    queEs: 'El código de `printf`. Lo usan estos dos procesos y casi todos los demás.',
    porQue:
      'Está una vez en la RAM aunque lo usen cientos de procesos. `pagemap` lo delata, porque dice que la página no es solo del proceso que pregunta.',
    termino: 'marco-de-pagina',
  },
  {
    id: 'ram/marcos-de-tablas',
    padre: 'ram',
    nombre: 'Los marcos donde están las tablas',
    categoria: 'implementacion',
    queEs: 'Las propias tablas de páginas también ocupan RAM, cada trozo en su marco.',
    porQue: 'No caben en el procesador. La MMU las lee de la memoria cuando le hacen falta.',
    sinElla: 'La MMU no tendría de dónde leer las tablas.',
    detalle: ['Ningún proceso puede tocarlos en modo usuario. Si pudiera, se daría permiso para todo.'],
    capitulo: 'traducir-direcciones',
  },
  {
    id: 'ram/marco-libre',
    padre: 'ram',
    nombre: 'Un marco libre',
    categoria: 'implementacion',
    queEs: 'No es de nadie. Ninguna tabla lleva a él.',
    porQue:
      'Está esperando a que alguien toque una página sin marco. Le sirve a cualquiera, porque todas las páginas miden lo mismo.',
    termino: 'marco-de-pagina',
  },
];

const relacionesDe = ({ id, otro }: Proceso): readonly Relacion[] => [
  {
    tipo: 'describe',
    desde: `tabla-${id}`,
    hacia: id,
    explicacion: 'Tiene una línea por cada página del espacio, esté o no en la RAM.',
  },
  {
    tipo: 'controla',
    desde: 'nucleo',
    hacia: `tabla-${id}`,
    explicacion: 'Es el único que puede escribir en ella.',
  },
  {
    tipo: 'apunta',
    desde: 'mmu/raiz',
    hacia: `tabla-${id}`,
    explicacion: `Mientras el turno es del ${id}, el registro lleva a esta tabla y no a la del ${otro}.`,
  },
  {
    tipo: 'describe',
    desde: `tabla-${id}/linea-codigo`,
    hacia: `${id}/codigo`,
    explicacion: 'La posición de la línea en la tabla es el número de esta página.',
  },
  {
    tipo: 'apunta',
    desde: `tabla-${id}/linea-codigo`,
    hacia: 'ram/marco-codigo',
    explicacion: 'Las dos tablas tienen aquí el mismo número de marco.',
  },
  {
    tipo: 'describe',
    desde: `tabla-${id}/linea-x`,
    hacia: `${id}/x`,
    explicacion: 'La posición de la línea en la tabla es el número de esta página.',
  },
  {
    tipo: 'apunta',
    desde: `tabla-${id}/linea-x/marco`,
    hacia: `ram/marco-x-${id}`,
    explicacion:
      'Aquí se separan los dos procesos. Es la única línea de las dibujadas que cambia de una tabla a otra.',
  },
  {
    tipo: 'protege',
    desde: `tabla-${id}/linea-x/permisos`,
    hacia: `ram/marco-x-${id}`,
    explicacion: 'Un intento de ejecutar lo que hay en el marco se para aquí.',
  },
  {
    tipo: 'describe',
    desde: `tabla-${id}/linea-vacia`,
    hacia: `${id}/hueco`,
    explicacion: 'Todas las páginas del hueco tienen la línea vacía.',
  },
  {
    tipo: 'apunta',
    desde: `${id}/biblioteca`,
    hacia: 'ram/marco-biblioteca',
    explicacion: 'Lleva a él a través de su línea de la tabla, que aquí no se dibuja.',
  },
  {
    tipo: 'posee',
    desde: id,
    hacia: `${id}/pila`,
    explicacion: `Es solo del ${id}. Las llamadas que haga el ${otro} no la tocan.`,
  },
  {
    tipo: 'controla',
    desde: 'nucleo',
    hacia: `${id}/mitad-del-nucleo`,
    explicacion: 'Es suya. El programa la tiene en la tabla y no la puede usar.',
  },
];

const relaciones: readonly Relacion[] = [
  ...relacionesDe(PADRE),
  ...relacionesDe(HIJO),
  {
    tipo: 'equivale',
    desde: 'padre/x',
    hacia: 'hijo/x',
    explicacion: 'Son el mismo número, `0x555555558010`. Lo que hay detrás no es lo mismo.',
  },
  {
    tipo: 'controla',
    desde: 'nucleo',
    hacia: 'mmu/raiz',
    explicacion: 'Lo cambia cada vez que le da el turno a otro proceso.',
  },
  {
    tipo: 'necesita',
    desde: 'mmu',
    hacia: 'mmu/raiz',
    explicacion: 'Es por donde empieza a buscar.',
  },
  {
    tipo: 'necesita',
    desde: 'mmu',
    hacia: 'mmu/numero-de-pagina',
    explicacion: 'Le dice qué línea de la tabla tiene que leer.',
  },
  {
    tipo: 'alimenta',
    desde: 'mmu/posicion',
    hacia: 'ram',
    explicacion: 'Llega a la memoria sin cambiar, y elige el byte dentro del marco.',
  },
  {
    tipo: 'alimenta',
    desde: 'ram/marcos-de-tablas',
    hacia: 'mmu',
    explicacion: 'De aquí salen las líneas que la MMU lee para traducir.',
  },
  {
    tipo: 'traduce',
    desde: 'mmu',
    hacia: 'ram',
    explicacion: 'Lo que sale de la MMU ya es una dirección física.',
  },
  {
    tipo: 'posee',
    desde: 'nucleo',
    hacia: 'ram/marco-libre',
    explicacion: 'Lleva la cuenta de los marcos libres y decide a quién se los da.',
  },
];

const lamina: Lamina = {
  id: 'lam-dos-espacios-una-memoria',
  titulo: 'Dos espacios de direcciones y una sola memoria',
  pregunta: '¿Cómo puede la misma dirección llevar a un 1 en un proceso y a un 2 en otro?',
  omite: [
    'Las tablas se dibujan como listas seguidas. En la memoria son un árbol, que tiene su propia lámina en el capítulo siguiente.',
    'No están la TLB ni las cachés, que evitan leer la tabla y la RAM en cada acceso.',
    'Solo se dibujan unas pocas páginas. El programa tiene unos cientos, y el espacio, 34 000 millones.',
    'Los marcos van sin número, porque Linux no se lo enseña a un programa sin privilegios.',
  ],
  fuentes: [CONCEPTOS, PAGINACION, MAPA, PAGEMAP],
  piezas: [...espacio(PADRE), ...espacio(HIJO), ...tabla(PADRE), ...tabla(HIJO), ...comunes],
  relaciones,
  recorridos: [
    {
      id: 'el-padre-lee-x',
      titulo: 'El padre lee su `x`',
      pasos: [
        { pieza: 'padre/x', texto: 'La instrucción lleva la dirección `0x555555558010`.' },
        { pieza: 'mmu/numero-de-pagina', texto: 'Los bits altos dicen que es la página `0x555555558`.' },
        { pieza: 'mmu/raiz', texto: 'El turno es del padre, así que el registro lleva a su tabla.' },
        { pieza: 'tabla-padre/linea-x', texto: 'En la línea de esa página hay un marco, y se puede leer.' },
        { pieza: 'mmu/posicion', texto: 'Los 12 bits de abajo, un 16, se quedan como estaban.' },
        { pieza: 'ram/marco-x-padre', texto: 'En el byte 16 de este marco hay un 1.' },
      ],
    },
    {
      id: 'el-hijo-lee-x',
      titulo: 'El hijo lee la suya',
      pasos: [
        { pieza: 'hijo/x', texto: 'La instrucción es la misma, con la misma dirección.' },
        {
          pieza: 'mmu/raiz',
          texto: 'Ahora el turno es del hijo. El sistema operativo ha cambiado este número.',
        },
        { pieza: 'tabla-hijo/linea-x', texto: 'La línea está en la misma posición, y dice otro marco.' },
        { pieza: 'ram/marco-x-hijo', texto: 'En el byte 16 de este otro marco hay un 2.' },
      ],
    },
    {
      id: 'el-mismo-codigo',
      titulo: 'Los dos ejecutan el mismo `main`',
      pasos: [
        { pieza: 'padre/codigo', texto: 'El padre ejecuta la instrucción que hay en `0x555555555189`.' },
        {
          pieza: 'tabla-padre/linea-codigo',
          texto: 'Su tabla lleva al marco del código, sin permiso para escribir.',
        },
        { pieza: 'ram/marco-codigo', texto: 'Aquí están las instrucciones, una sola vez.' },
        { pieza: 'tabla-hijo/linea-codigo', texto: 'La tabla del hijo tiene escrito ese mismo marco.' },
        { pieza: 'hijo/codigo', texto: 'Para él también están en `0x555555555189`.' },
      ],
    },
  ],
};

export default lamina;
