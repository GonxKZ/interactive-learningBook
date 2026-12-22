/**
 * Un proceso, su hijo y una región de pocas páginas. Cada acceso mira la tabla del proceso y, si no puede hacerse,
 * hay un fallo que el núcleo del sistema operativo resuelve poniendo ceros, estrenando un marco, copiándolo o
 * devolviendo un permiso.
 */
import type { Motor, PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';

export type Quien = 'padre' | 'hijo';

export type Accion =
  | { readonly tipo: 'leer' | 'escribir'; readonly proceso: Quien; readonly pagina: number }
  | { readonly tipo: 'fork' }
  /** El hijo termina o hace `exec`: en los dos casos suelta la memoria que tenía. */
  | { readonly tipo: 'acabar' };

export interface Configuracion {
  readonly paginas: number;
  /** Qué hace `fork` con las páginas escritas. */
  readonly alDividirse: 'compartir' | 'copiar-todo';
  /** Lo que ocurre si el lector no toca nada. */
  readonly guion: readonly Accion[];
}

interface Entrada {
  readonly marco: number;
  readonly escribe: boolean;
}

interface Proceso {
  /** Falso cuando ha acabado. Su cuenta se conserva para poder compararla. */
  readonly vivo: boolean;
  readonly entradas: readonly (Entrada | null)[];
  readonly fallos: number;
  readonly copias: number;
}

interface Marco {
  /** Cuántas entradas de las tablas lo nombran. */
  readonly usos: number;
  /** Lo último que se guardó en él. Un marco libre lo conserva hasta que se le da a otro. */
  readonly valor: number;
}

export interface Estado {
  readonly alDividirse: Configuracion['alDividirse'];
  readonly guion: readonly Accion[];
  readonly padre: Proceso;
  readonly hijo: Proceso | null;
  /** El 0 es el marco de ceros. Los demás son dos por página, así que nunca faltan. */
  readonly marcos: readonly Marco[];
}

type Acceso = 'leer' | 'escribir';
interface EnUnaPagina {
  readonly proceso: Quien;
  readonly pagina: number;
}

export type Suceso =
  | (EnUnaPagina & {
      readonly tipo: 'acceso';
      readonly acceso: Acceso;
      readonly marco: number;
      readonly valor: number;
      /** Cierto si es la segunda vez que se intenta, después de un fallo. */
      readonly repetido: boolean;
    })
  | (EnUnaPagina & { readonly tipo: 'fallo'; readonly acceso: Acceso; readonly vacia: boolean })
  | (EnUnaPagina & { readonly tipo: 'pone-ceros' })
  | (EnUnaPagina & { readonly tipo: 'estrena'; readonly marco: number; readonly dejaCeros: boolean })
  | (EnUnaPagina & { readonly tipo: 'copia'; readonly de: number; readonly a: number })
  | (EnUnaPagina & { readonly tipo: 'devuelve'; readonly marco: number })
  | { readonly tipo: 'comparte'; readonly pierden: number }
  | { readonly tipo: 'copia-todo'; readonly cuantas: number }
  | { readonly tipo: 'acaba'; readonly libres: number }
  | { readonly tipo: 'sin-hijo' }
  | { readonly tipo: 'ya-hay-hijo' }
  | { readonly tipo: 'fuera'; readonly pagina: number; readonly paginas: number };

interface Paso {
  readonly estado: Estado;
  readonly sucesos: readonly Suceso[];
}

/** El marco de los ceros. No es de nadie y no se gasta. */
const CEROS = 0;
/** Lo que escribe cada uno, para que se vea de quién es lo que hay en un marco. */
const LO_QUE_ESCRIBE: Readonly<Record<Quien, number>> = { padre: 1, hijo: 2 };

const poner = <T>(lista: readonly T[], lugar: number, cambio: (valor: T) => T): readonly T[] =>
  lista.map((valor, sitio) => (sitio === lugar ? cambio(valor) : valor));

const conUsos =
  (cuantos: number) =>
  (marco: Marco): Marco => ({ ...marco, usos: marco.usos + cuantos });

const marcoLibre = (marcos: Estado['marcos']): number =>
  marcos.findIndex(({ usos }, lugar) => lugar !== CEROS && usos === 0);

const conProceso = (estado: Estado, quien: Quien, proceso: Proceso): Estado =>
  quien === 'padre' ? { ...estado, padre: proceso } : { ...estado, hijo: proceso };

const conEntrada = (proceso: Proceso, pagina: number, entrada: Entrada): Proceso => ({
  ...proceso,
  entradas: poner(proceso.entradas, pagina, () => entrada),
});

/** Lo que hace el núcleo con un fallo: qué entrada pone, con qué marcos y qué se cuenta de ello. */
interface Arreglo {
  readonly entrada: Entrada;
  readonly marcos: Estado['marcos'];
  readonly copias: number;
  readonly suceso: Suceso;
}

function arreglar(
  marcos: Estado['marcos'],
  { proceso, pagina }: EnUnaPagina,
  acceso: Acceso,
  entrada: Entrada | null,
): Arreglo {
  if (acceso === 'leer') {
    return {
      entrada: { marco: CEROS, escribe: false },
      marcos: poner(marcos, CEROS, conUsos(1)),
      copias: 0,
      suceso: { tipo: 'pone-ceros', proceso, pagina },
    };
  }
  const libre = marcoLibre(marcos);
  if (entrada === null || entrada.marco === CEROS) {
    const sinLosCeros = entrada === null ? marcos : poner(marcos, CEROS, conUsos(-1));
    return {
      entrada: { marco: libre, escribe: true },
      marcos: poner(sinLosCeros, libre, () => ({ usos: 1, valor: 0 })),
      copias: 0,
      suceso: { tipo: 'estrena', proceso, pagina, marco: libre, dejaCeros: entrada !== null },
    };
  }
  const { marco } = entrada;
  const original = marcos[marco];
  if (original === undefined || original.usos === 1) {
    return {
      entrada: { marco, escribe: true },
      marcos,
      copias: 0,
      suceso: { tipo: 'devuelve', proceso, pagina, marco },
    };
  }
  return {
    entrada: { marco: libre, escribe: true },
    marcos: poner(poner(marcos, marco, conUsos(-1)), libre, () => ({ usos: 1, valor: original.valor })),
    copias: 1,
    suceso: { tipo: 'copia', proceso, pagina, de: marco, a: libre },
  };
}

function acceder(estado: Estado, donde: EnUnaPagina, acceso: Acceso, proceso: Proceso): Paso {
  const { proceso: quien, pagina } = donde;
  const entrada = proceso.entradas[pagina] ?? null;

  const terminar = (antes: Estado, { marco }: Entrada, previos: readonly Suceso[]): Paso => {
    const marcos =
      acceso === 'leer'
        ? antes.marcos
        : poner(antes.marcos, marco, (otro) => ({ ...otro, valor: LO_QUE_ESCRIBE[quien] }));
    const suceso: Suceso = {
      tipo: 'acceso',
      proceso: quien,
      pagina,
      acceso,
      marco,
      valor: marcos[marco]?.valor ?? 0,
      repetido: previos.length > 0,
    };
    return { estado: { ...antes, marcos }, sucesos: [...previos, suceso] };
  };

  if (entrada !== null && (acceso === 'leer' || entrada.escribe)) return terminar(estado, entrada, []);

  const arreglo = arreglar(estado.marcos, donde, acceso, entrada);
  const arreglado = conEntrada(
    { ...proceso, fallos: proceso.fallos + 1, copias: proceso.copias + arreglo.copias },
    pagina,
    arreglo.entrada,
  );
  return terminar(conProceso({ ...estado, marcos: arreglo.marcos }, quien, arreglado), arreglo.entrada, [
    { tipo: 'fallo', proceso: quien, pagina, acceso, vacia: entrada === null },
    arreglo.suceso,
  ]);
}

function dividir(estado: Estado): Paso {
  const { padre, marcos, alDividirse } = estado;
  const nuevo = (entradas: Proceso['entradas']): Proceso => ({ vivo: true, entradas, fallos: 0, copias: 0 });
  const compartidos = padre.entradas.reduce(
    (lista, entrada) => (entrada === null ? lista : poner(lista, entrada.marco, conUsos(1))),
    marcos,
  );
  if (alDividirse === 'compartir') {
    const pierden = padre.entradas.filter((entrada) => entrada?.escribe === true).length;
    const entradas = padre.entradas.map((entrada) => entrada && { ...entrada, escribe: false });
    return {
      estado: { ...estado, padre: { ...padre, entradas }, hijo: nuevo(entradas), marcos: compartidos },
      sucesos: [{ tipo: 'comparte', pierden }],
    };
  }
  // Copiar todo: como si el hijo escribiera ya en cada página que no es de ceros.
  const conHijo: Estado = { ...estado, hijo: nuevo(padre.entradas), marcos: compartidos };
  const escritas = padre.entradas.flatMap((entrada, pagina) =>
    entrada === null || entrada.marco === CEROS ? [] : [{ entrada, pagina }],
  );
  const copiado = escritas.reduce((actual, { entrada, pagina }): Estado => {
    const { entrada: propia, marcos: despues } = arreglar(
      actual.marcos,
      { proceso: 'hijo', pagina },
      'escribir',
      entrada,
    );
    return { ...actual, marcos: despues, hijo: actual.hijo && conEntrada(actual.hijo, pagina, propia) };
  }, conHijo);
  return {
    estado: { ...copiado, padre: { ...padre, copias: padre.copias + escritas.length } },
    sucesos: [{ tipo: 'copia-todo', cuantas: escritas.length }],
  };
}

function acabar(estado: Estado, hijo: Proceso): Paso {
  const marcos = hijo.entradas.reduce(
    (lista, entrada) => (entrada === null ? lista : poner(lista, entrada.marco, conUsos(-1))),
    estado.marcos,
  );
  const ocupados = (lista: Estado['marcos']): number => lista.slice(1).filter(({ usos }) => usos > 0).length;
  return {
    estado: { ...estado, marcos, hijo: { ...hijo, vivo: false, entradas: hijo.entradas.map(() => null) } },
    sucesos: [{ tipo: 'acaba', libres: ocupados(estado.marcos) - ocupados(marcos) }],
  };
}

/** Hace lo que se le pide si se puede. Si no, deja el estado como está y dice por qué. */
function intentar(estado: Estado, accion: Accion): Paso {
  const { padre, hijo } = estado;
  if (accion.tipo === 'fork')
    return hijo?.vivo === true ? { estado, sucesos: [{ tipo: 'ya-hay-hijo' }] } : dividir(estado);
  const proceso = accion.tipo !== 'acabar' && accion.proceso === 'padre' ? padre : hijo;
  if (proceso?.vivo !== true) return { estado, sucesos: [{ tipo: 'sin-hijo' }] };
  if (accion.tipo === 'acabar') return acabar(estado, proceso);
  const { pagina } = accion;
  const { entradas } = proceso;
  return entradas[pagina] === undefined
    ? { estado, sucesos: [{ tipo: 'fuera', pagina, paginas: entradas.length }] }
    : acceder(estado, accion, accion.tipo, proceso);
}

const mismaAccion = (una: Accion, otra: Accion): boolean => {
  if (una.tipo === 'fork' || una.tipo === 'acabar') return una.tipo === otra.tipo;
  return una.tipo === otra.tipo && una.proceso === otra.proceso && una.pagina === otra.pagina;
};

/** En qué punto del guion está lo próximo que se puede hacer; −1 si ya no queda nada. */
const loQueToca = (estado: Estado): number =>
  estado.guion.findIndex((accion) => intentar(estado, accion).estado !== estado);

function reducir(estado: Estado, accion: Accion): Paso {
  const { estado: despues, sucesos } = intentar(estado, accion);
  if (despues === estado) return { estado, sucesos };
  const lugar = loQueToca(estado);
  const tocaba = estado.guion[lugar];
  const guion =
    tocaba !== undefined && mismaAccion(tocaba, accion) ? estado.guion.slice(lugar + 1) : estado.guion;
  return { estado: { ...despues, guion }, sucesos };
}

function describir(accion: Accion): string {
  if (accion.tipo === 'fork') return 'El padre hace `fork`';
  if (accion.tipo === 'acabar') return 'El hijo acaba';
  const verbo = accion.tipo === 'leer' ? 'lee' : 'escribe en';
  return `El ${accion.proceso} ${verbo} la página ${String(accion.pagina)}`;
}

const piezaDeMarco = (marco: number): string => `ram/marco-${String(marco)}`;
const piezaDePagina = ({ proceso, pagina }: EnUnaPagina): string => `${proceso}/pagina-${String(pagina)}`;

function narrarAcceso(suceso: Extract<Suceso, { tipo: 'acceso' }>): string {
  const { proceso, pagina, acceso, repetido } = suceso;
  const marco = String(suceso.marco);
  const valor = String(suceso.valor);
  if (repetido)
    return `La instrucción se repite y el ${proceso} ${acceso === 'leer' ? 'lee' : 'deja'} un ${valor} en el marco ${marco}.`;
  const accion = describir({ tipo: acceso, proceso, pagina });
  return acceso === 'leer'
    ? `${accion} sin ningún fallo. En el marco ${marco} hay un ${valor}.`
    : `${accion} sin ningún fallo y deja un ${valor} en el marco ${marco}.`;
}

function narrarFork(suceso: Extract<Suceso, { tipo: 'comparte' | 'copia-todo' }>): string {
  if (suceso.tipo === 'comparte') {
    const principio = 'El hijo recibe una tabla igual que la del padre, con los mismos marcos.';
    if (suceso.pierden === 0)
      return `${principio} No había ninguna entrada que dejara escribir, así que no hay permisos que quitar.`;
    const pierden =
      suceso.pierden === 1
        ? 'La única entrada que dejaba escribir pierde el permiso'
        : `Las ${String(suceso.pierden)} entradas que dejaban escribir pierden el permiso`;
    return `${principio} ${pierden} en las dos tablas, y no se copia ningún dato.`;
  }
  if (suceso.cuantas === 0)
    return 'El padre no había escrito en ninguna página, así que no hay nada que copiar.';
  const cuantas =
    suceso.cuantas === 1 ? 'la única página en la que' : `las ${String(suceso.cuantas)} páginas en las que`;
  return `El núcleo copia ${cuantas} había escrito el padre antes de volver de \`fork\`. El hijo recibe una tabla con sus propios marcos.`;
}

function narrar(suceso: Suceso): { readonly texto: string; readonly piezas?: readonly string[] } {
  switch (suceso.tipo) {
    case 'acceso': {
      const piezas = [piezaDePagina(suceso), piezaDeMarco(suceso.marco)];
      return { texto: narrarAcceso(suceso), piezas };
    }
    case 'fallo': {
      const accion = describir({ tipo: suceso.acceso, proceso: suceso.proceso, pagina: suceso.pagina });
      return {
        texto: `${accion} y su entrada ${suceso.vacia ? 'está vacía' : 'no lo permite'}. Es un fallo de página.`,
        piezas: [piezaDePagina(suceso), suceso.proceso, `${suceso.proceso}/fallos`],
      };
    }
    case 'pone-ceros':
      return {
        texto:
          'La región se puede leer y nadie ha escrito en esa página. El núcleo pone en la entrada el marco 0, el de los ceros, sin permiso para escribir.',
        piezas: [piezaDePagina(suceso), piezaDeMarco(CEROS)],
      };
    case 'estrena': {
      const principio = suceso.dejaCeros
        ? 'La entrada llevaba al marco de ceros, y en ese no escribe nadie.'
        : 'La región se puede escribir.';
      return {
        texto: `${principio} El núcleo coge el marco ${String(suceso.marco)}, que estaba libre, lo llena de ceros y lo pone en la entrada, con permiso para escribir.`,
        piezas: [
          piezaDePagina(suceso),
          'ram',
          piezaDeMarco(suceso.marco),
          ...(suceso.dejaCeros ? [piezaDeMarco(CEROS)] : []),
        ],
      };
    }
    case 'copia':
      return {
        texto: `La región sí se puede escribir, y el marco ${String(suceso.de)} lo usan los dos. El núcleo lo copia entero en el marco ${String(suceso.a)} y se lo pone al que escribe, con permiso.`,
        piezas: [
          suceso.proceso,
          piezaDePagina(suceso),
          `${suceso.proceso}/copias`,
          'ram',
          piezaDeMarco(suceso.de),
          piezaDeMarco(suceso.a),
        ],
      };
    case 'devuelve':
      return {
        texto: `La región sí se puede escribir, y el marco ${String(suceso.marco)} ya no lo usa nadie más. No hay nada que copiar, y el núcleo le devuelve el permiso.`,
        piezas: [piezaDePagina(suceso)],
      };
    case 'comparte':
    case 'copia-todo':
      return { texto: narrarFork(suceso) };
    case 'acaba': {
      const libres =
        suceso.libres === 0
          ? 'No queda libre ningún marco, porque los que tenía los usa también el padre'
          : suceso.libres === 1
            ? 'Queda libre 1 marco'
            : `Quedan libres ${String(suceso.libres)} marcos`;
      return {
        texto: `El hijo acaba y suelta sus páginas. ${libres}. Nadie toca la tabla del padre, que sigue sin permiso donde lo había perdido.`,
      };
    }
    case 'sin-hijo':
      return { texto: 'No hay ningún hijo. El padre tiene que hacer `fork` antes.' };
    case 'ya-hay-hijo':
      return { texto: 'Ya hay un hijo. Aquí solo cabe uno a la vez.' };
    case 'fuera':
      return {
        texto: `La región tiene ${String(suceso.paginas)} páginas, de la 0 a la ${String(suceso.paginas - 1)}. La ${String(suceso.pagina)} no es suya, y con esto un programa de verdad acabaría en \`SIGSEGV\`.`,
      };
  }
}

const contados = (cuantos: number, uno: string, varios: string): string =>
  `${String(cuantos)} ${cuantos === 1 ? uno : varios}`;

function explicarEntrada({ marco, escribe }: Entrada, { usos }: Marco): string {
  if (escribe) return 'Puede leer y escribir, y el marco es solo suyo.';
  if (marco === CEROS)
    return 'Lleva al marco de ceros, que es de todos. Se puede leer, y la primera escritura será un fallo.';
  return usos > 1
    ? 'Se puede leer. No deja escribir porque el marco lo usan los dos, y el que escriba primero se llevará una copia.'
    : 'Se puede leer. No deja escribir porque hubo un `fork`, aunque el marco ya no lo usa nadie más. La próxima escritura fallará y no copiará nada.';
}

function examinarProceso(
  estado: Estado,
  id: string,
  quien: Quien,
  parte: string | undefined,
): PiezaViva | null {
  const proceso = estado[quien];
  if (proceso === null) return null;
  const { fallos, copias, entradas, vivo } = proceso;
  if (parte === undefined) {
    const cuenta = [contados(fallos, 'fallo', 'fallos'), contados(copias, 'copia', 'copias')] as const;
    return {
      id,
      padre: null,
      nombre: `El ${quien}`,
      valor: vivo ? cuenta.join(', ') : `ha acabado, con ${cuenta.join(' y ')}`,
      explicacion:
        'Un proceso con su propia tabla. Los dos usan las mismas direcciones, y cada tabla dice a qué marcos llevan.',
      partes: [
        ...entradas.map((_, pagina) => piezaDePagina({ proceso: quien, pagina })),
        `${quien}/fallos`,
        `${quien}/copias`,
      ],
      relaciones: [],
    };
  }
  const base = { id, padre: quien, partes: [] };
  if (parte === 'fallos') {
    return {
      ...base,
      nombre: 'Fallos de página',
      valor: String(fallos),
      explicacion: 'Las veces que ha tenido que entrar el núcleo. Es lo que contaría `ru_minflt`.',
      relaciones: [],
    };
  }
  if (parte === 'copias') {
    return {
      ...base,
      nombre: 'Páginas copiadas',
      valor: String(copias),
      explicacion: 'Las veces que ha hecho falta copiar los 4096 bytes de un marco en otro.',
      relaciones: [],
    };
  }
  const pagina = /^pagina-(\d+)$/u.exec(parte)?.[1];
  const entrada = pagina === undefined ? undefined : entradas[Number(pagina)];
  if (pagina === undefined || entrada === undefined) return null;
  const nombre = `Página ${pagina}`;
  const marco = entrada === null ? undefined : estado.marcos[entrada.marco];
  if (entrada === null || marco === undefined) {
    return {
      ...base,
      nombre,
      valor: 'vacía',
      explicacion:
        'La página está en la región y todavía no lleva a ningún marco. El primer acceso será un fallo.',
      relaciones: [],
    };
  }
  return {
    ...base,
    nombre,
    valor: `marco ${String(entrada.marco)}, ${entrada.escribe ? 'leer y escribir' : 'solo leer'}`,
    explicacion: explicarEntrada(entrada, marco),
    relaciones: [
      {
        tipo: 'apunta',
        hacia: piezaDeMarco(entrada.marco),
        explicacion: 'El número de marco dice en qué sitio de la memoria está la página.',
      },
    ],
  };
}

function examinarMarco({ marcos }: Estado, id: string, numero: number): PiezaViva | null {
  const marco = marcos[numero];
  if (marco === undefined) return null;
  const { usos, valor } = marco;
  const base = { id, padre: 'ram', partes: [], relaciones: [] };
  if (numero === CEROS) {
    return {
      ...base,
      nombre: 'Marco 0, el de los ceros',
      valor: `ceros, en ${contados(usos, 'entrada', 'entradas')}`,
      explicacion:
        'Lo usan todas las páginas que se han leído y en las que nadie ha escrito. No cambia nunca ni cuenta como memoria de ningún proceso.',
    };
  }
  const nombre = `Marco ${String(numero)}`;
  if (usos === 0) {
    const resto = valor === 0 ? '' : ` Dentro queda un ${String(valor)} del último que lo usó.`;
    return {
      ...base,
      nombre,
      valor: 'libre',
      explicacion: `Se lo puede llevar cualquiera, y antes de darlo se llena de ceros.${resto}`,
    };
  }
  return {
    ...base,
    nombre,
    valor: `un ${String(valor)}, en ${contados(usos, 'tabla', 'tablas')}`,
    explicacion:
      usos === 1
        ? 'Lo usa un solo proceso. Si es el que quiere escribir, no hace falta copiarlo.'
        : 'Lo usan los dos procesos, y ninguno puede escribir en él.',
  };
}

function examinar(estado: Estado, id: string): PiezaViva | null {
  if (id === 'ram') {
    const deVerdad = estado.marcos.slice(1);
    const ocupados = deVerdad.filter(({ usos }) => usos > 0).length;
    return {
      id,
      padre: null,
      nombre: 'La RAM',
      valor: `${contados(ocupados, 'marco ocupado', 'marcos ocupados')} de ${String(deVerdad.length)}`,
      explicacion: 'Los marcos que se pueden repartir, y el de los ceros, que ya estaba y no se gasta.',
      partes: estado.marcos.map((_, numero) => piezaDeMarco(numero)),
      relaciones: [],
    };
  }
  const numero = /^ram\/marco-(\d+)$/u.exec(id)?.[1];
  if (numero !== undefined) return examinarMarco(estado, id, Number(numero));
  const [quien, parte] = id.split('/');
  return quien === 'padre' || quien === 'hijo' ? examinarProceso(estado, id, quien, parte) : null;
}

const todasLasEntradas = ({ padre, hijo }: Estado): readonly Entrada[] =>
  [...padre.entradas, ...(hijo?.entradas ?? [])].filter((entrada) => entrada !== null);

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-contador-de-fallos',
  iniciar: ({ paginas, alDividirse, guion }) => ({
    alDividirse,
    guion,
    padre: { vivo: true, entradas: Array.from({ length: paginas }, () => null), fallos: 0, copias: 0 },
    hijo: null,
    marcos: Array.from({ length: 2 * paginas + 1 }, () => ({ usos: 0, valor: 0 })),
  }),
  reducir,
  siguiente: (estado) => estado.guion[loQueToca(estado)] ?? null,
  describir,
  narrar,
  piezas: ({ hijo }) => (hijo === null ? ['padre', 'ram'] : ['padre', 'hijo', 'ram']),
  examinar,
  invariantes: [
    {
      nombre: 'cada marco tiene apuntados tantos usos como entradas lo nombran',
      seCumple: (estado) =>
        estado.marcos.every(
          ({ usos }, numero) =>
            usos === todasLasEntradas(estado).filter(({ marco }) => marco === numero).length,
        ),
    },
    {
      nombre: 'nadie puede escribir en un marco que usan dos',
      seCumple: (estado) =>
        todasLasEntradas(estado).every(({ marco, escribe }) => !escribe || estado.marcos[marco]?.usos === 1),
    },
    {
      nombre: 'el marco de ceros sigue lleno de ceros',
      seCumple: ({ marcos }) => marcos[CEROS]?.valor === 0,
    },
  ],
};
