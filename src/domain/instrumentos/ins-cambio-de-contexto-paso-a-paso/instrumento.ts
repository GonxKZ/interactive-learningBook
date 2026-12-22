/**
 * Un cambio de contexto de xv6, desde que salta el reloj hasta que otro proceso ejecuta su siguiente
 * instrucción. En cada paso se ve qué registros se guardan, dónde y de quién son los que hay en el
 * procesador.
 */
import { haCambiado, registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { FichaDeMesa, Mesa, Motor, PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';

export interface Configuracion {
  /** Cómo se llaman los procesos. El primero empieza en el procesador. */
  readonly procesos: readonly string[];
  /** Instrucciones que ejecuta cada uno antes de que salte el reloj, si nadie interviene. */
  readonly porTurno: number;
  /** Si `uservec` guarda los registros del programa. Sin eso, xv6 no funcionaría. */
  readonly guardaAlEntrar: boolean;
}

/** Cinco de los registros de RISC-V, uno por cada papel. Dentro va lo que significan, no un número. */
interface Registros {
  readonly pc: string;
  readonly sp: string;
  readonly ra: string;
  readonly s0: string;
  readonly a0: string;
}

interface Proceso {
  readonly pid: number;
  readonly nombre: string;
  readonly listo: boolean;
  readonly trapframe: Registros;
  readonly context: Registros;
  /** Los que tenía de verdad cuando saltó el reloj. Solo sirve para saber si los ha recuperado. */
  readonly tenia: Registros;
  readonly haSalidoAlgunaVez: boolean;
  readonly estropeado: boolean;
}

type Fase =
  | 'usuario'
  | 'recien-entrado'
  | 'guardado'
  | 'en-el-nucleo'
  | 'cede'
  | 'carga-planificador'
  | 'planificador'
  | 'elegido'
  | 'carga-proceso'
  | 'vuelve';

export interface Estado {
  readonly fase: Fase;
  readonly registros: Registros;
  /** De quién son las tablas de páginas que usa el procesador; `null`, las del núcleo. */
  readonly tablas: number | null;
  /** Para quién trabaja el procesador. En el planificador, el último que lo tuvo. */
  readonly actual: number;
  readonly procesos: readonly Proceso[];
  readonly delPlanificador: Registros;
  readonly porTurno: number;
  readonly enEsteTurno: number;
  readonly guardaAlEntrar: boolean;
  /** Sitios de la memoria en los que se han guardado registros, por orden y sin repetir. */
  readonly guardados: readonly string[];
}

export type Accion =
  { readonly tipo: 'ejecuta' | 'tic' | 'sigue' } | { readonly tipo: 'elige'; readonly pid: number };

export interface Suceso {
  readonly texto: string;
  readonly piezas: readonly string[];
}

type MesaDelCambio = Mesa<Configuracion, Estado, Accion, Suceso>;
type Escena = MesaDelCambio['escenarios'][number];

const MAXIMO_DE_PROCESOS = 4;

const deUsuario = (nombre: string, ejecutadas: number): Registros => ({
  pc: `${nombre}+${4 * ejecutadas}`,
  sp: `pila de ${nombre}`,
  ra: `main de ${nombre}`,
  s0: `dato de ${nombre}`,
  a0: String(ejecutadas),
});

const deNucleo = (nombre: string, pc: string, ra: string): Registros => ({
  pc,
  sp: `pila del núcleo para ${nombre}`,
  ra,
  s0: `dato del núcleo por ${nombre}`,
  a0: 'cosas del núcleo',
});

const DEL_PLANIFICADOR: Registros = {
  pc: 'scheduler',
  sp: 'pila del planificador',
  ra: 'scheduler',
  s0: 'dato del planificador',
  a0: 'cosas del núcleo',
};

function iniciar({ procesos, porTurno, guardaAlEntrar }: Configuracion): Estado {
  const nombres = (procesos.length === 0 ? [''] : procesos)
    .slice(0, MAXIMO_DE_PROCESOS)
    .map((nombre) => (nombre.trim() === '' ? 'proceso' : nombre.trim()));
  const fichas = nombres.map((nombre, lugar): Proceso => ({
    pid: lugar + 1,
    nombre,
    listo: lugar > 0,
    trapframe: deUsuario(nombre, 0),
    context: deNucleo(nombre, 'forkret', 'forkret'),
    tenia: deUsuario(nombre, 0),
    haSalidoAlgunaVez: lugar === 0,
    estropeado: false,
  }));
  return {
    fase: 'usuario',
    registros: deUsuario(nombres[0] ?? 'proceso', 0),
    tablas: 1,
    actual: 1,
    procesos: fichas,
    delPlanificador: DEL_PLANIFICADOR,
    porTurno: Math.max(0, Math.trunc(porTurno) || 0),
    enEsteTurno: 0,
    guardaAlEntrar,
    guardados: [],
  };
}

const buscar = (estado: Estado, pid: number): Proceso | undefined =>
  estado.procesos.find((proceso) => proceso.pid === pid);

const nombreDe = (estado: Estado, pid: number): string => buscar(estado, pid)?.nombre ?? 'proceso';

const conFicha = (estado: Estado, pid: number, cambio: (proceso: Proceso) => Partial<Proceso>): Estado => ({
  ...estado,
  procesos: estado.procesos.map((proceso) =>
    proceso.pid === pid ? { ...proceso, ...cambio(proceso) } : proceso,
  ),
});

const apuntar = (estado: Estado, sitio: string): readonly string[] =>
  estado.guardados.includes(sitio) ? estado.guardados : [...estado.guardados, sitio];

const iguales = (unos: Registros, otros: Registros): boolean => unos.pc === otros.pc && unos.a0 === otros.a0;

interface Paso {
  readonly estado: Estado;
  readonly texto: string;
}

/** Lo que hace el núcleo en cada fase. Donde hay que esperar una decisión, nada. */
interface PasoDelNucleo {
  readonly describir: (nombre: string, estado: Estado) => string;
  readonly dar: (estado: Estado, proceso: Proceso) => Paso;
}

const NUCLEO: Readonly<Partial<Record<Fase, PasoDelNucleo>>> = {
  'recien-entrado': {
    describir: (nombre, { guardaAlEntrar }) =>
      guardaAlEntrar ? `Guardar los registros de ${nombre}` : `Entrar sin guardar los de ${nombre}`,
    dar: (estado, { pid, nombre, tenia }) =>
      estado.guardaAlEntrar
        ? {
            estado: {
              ...conFicha(estado, pid, () => ({ trapframe: tenia })),
              fase: 'guardado',
              guardados: apuntar(estado, `trapframe de ${nombre}`),
            },
            texto: `\`uservec\` copia los registros de ${nombre} en su \`trapframe\`, que está en la memoria.`,
          }
        : {
            estado: { ...estado, fase: 'guardado' },
            texto: `Nadie guarda los registros de ${nombre}. En su \`trapframe\` siguen los de la vez anterior.`,
          },
  },
  guardado: {
    describir: () => 'Entrar en el núcleo',
    dar: (estado, { nombre }) => ({
      estado: {
        ...estado,
        fase: 'en-el-nucleo',
        tablas: null,
        registros: deNucleo(nombre, 'usertrap', `usertrap de ${nombre}`),
      },
      texto: `El procesador pasa a la pila que el núcleo tiene para ${nombre}, y a las tablas del núcleo. Desde aquí, lo que hay en los registros es del núcleo.`,
    }),
  },
  'en-el-nucleo': {
    describir: () => 'Ceder el turno',
    dar: (estado, { pid, nombre }) => ({
      estado: {
        ...conFicha(estado, pid, () => ({ listo: true })),
        fase: 'cede',
        registros: deNucleo(nombre, 'swtch', `yield de ${nombre}`),
      },
      texto: `\`yield\` deja a ${nombre} en la lista de los listos y llama a \`swtch\` para irse al planificador.`,
    }),
  },
  cede: {
    describir: () => 'Guardar los del núcleo',
    dar: (estado, { pid, nombre }) => ({
      estado: {
        ...conFicha(estado, pid, () => ({ context: estado.registros })),
        fase: 'carga-planificador',
        guardados: apuntar(estado, `context de ${nombre}`),
      },
      texto: `\`swtch\` guarda catorce registros en el \`context\` de ${nombre}. Entre ellos van la pila y la dirección de vuelta.`,
    }),
  },
  'carga-planificador': {
    describir: () => 'Cargar los del planificador',
    dar: (estado) => ({
      estado: { ...estado, fase: 'planificador', registros: estado.delPlanificador },
      texto:
        '`swtch` carga los catorce que guardó el planificador y vuelve. Como la pila y la dirección de vuelta son otras, vuelve a la función `scheduler`.',
    }),
  },
  elegido: {
    describir: () => 'Guardar los del planificador',
    dar: (estado) => ({
      estado: {
        ...estado,
        fase: 'carga-proceso',
        delPlanificador: estado.registros,
        guardados: apuntar(estado, 'context del planificador'),
      },
      texto: '`swtch` guarda los catorce registros del planificador, para cuando haya que volver a él.',
    }),
  },
  'carga-proceso': {
    describir: (nombre) => `Cargar los del núcleo para ${nombre}`,
    dar: (estado, { nombre, context, haSalidoAlgunaVez }) => ({
      estado: { ...estado, fase: 'vuelve', registros: { ...context, pc: context.ra } },
      texto: `\`swtch\` carga los catorce de ${nombre} y vuelve. ${
        haSalidoAlgunaVez
          ? `Sigue dentro de \`yield\`, donde ${nombre} se quedó la última vez.`
          : `Es la primera vez que ${nombre} se ejecuta, así que va a parar a \`forkret\`.`
      }`,
    }),
  },
  vuelve: {
    describir: () => 'Volver al modo usuario',
    dar: (estado, { pid, nombre, trapframe, tenia, haSalidoAlgunaVez }) => {
      const bien = iguales(trapframe, tenia);
      const comoSigue = !haSalidoAlgunaVez
        ? `El programa ${nombre} empieza en ${trapframe.pc}.`
        : bien
          ? `El programa ${nombre} sigue en ${trapframe.pc} sin haber notado nada.`
          : `El programa ${nombre} iba por ${tenia.pc} y se encuentra en ${trapframe.pc}, con otros valores en los registros.`;
      return {
        estado: {
          ...conFicha(estado, pid, ({ estropeado }) => ({
            haSalidoAlgunaVez: true,
            estropeado: estropeado || !bien,
          })),
          fase: 'usuario',
          tablas: pid,
          registros: trapframe,
          enEsteTurno: 0,
        },
        texto: `\`userret\` pone las tablas de ${nombre} y repone sus registros desde el \`trapframe\`, y \`sret\` baja al modo usuario. ${comoSigue}`,
      };
    },
  },
};

function ejecutar(estado: Estado, { nombre }: Proceso): Paso {
  const ejecutadas = Number(estado.registros.a0) + 1;
  return {
    estado: { ...estado, registros: deUsuario(nombre, ejecutadas), enEsteTurno: estado.enEsteTurno + 1 },
    texto: `El programa ${nombre} ejecuta la instrucción de ${estado.registros.pc} y suma 1 en \`a0\`, que pasa a valer ${ejecutadas}.`,
  };
}

const saltarElReloj = (estado: Estado, { pid, nombre }: Proceso): Paso => ({
  estado: {
    ...conFicha(estado, pid, () => ({ tenia: estado.registros })),
    fase: 'recien-entrado',
    registros: { ...estado.registros, pc: 'uservec' },
  },
  texto: `Salta el reloj. El procesador pasa a modo privilegiado, apunta en \`sepc\` que ${nombre} iba por ${estado.registros.pc} y salta a \`uservec\`. Los demás registros siguen siendo los de ${nombre}.`,
});

function dar(estado: Estado, accion: Accion): Paso {
  const nada = (texto: string): Paso => ({ estado, texto });
  const proceso = buscar(estado, estado.actual);
  if (proceso === undefined) return nada('No hay ningún proceso.');
  const { fase } = estado;
  switch (accion.tipo) {
    case 'ejecuta':
      return fase === 'usuario'
        ? ejecutar(estado, proceso)
        : nada('Ahora ejecuta el núcleo. Ningún programa puede avanzar.');
    case 'tic':
      return fase === 'usuario'
        ? saltarElReloj(estado, proceso)
        : nada('Dentro del núcleo, xv6 no cede el turno en estos pasos. El reloj tendrá que esperar.');
    case 'sigue': {
      if (fase === 'usuario')
        return nada('El núcleo no está ejecutando nada. Está esperando a que salte el reloj.');
      return (
        NUCLEO[fase]?.dar(estado, proceso) ?? nada('El planificador tiene que elegir antes a quién le toca.')
      );
    }
    case 'elige': {
      if (fase !== 'planificador')
        return nada('El planificador no está en marcha, y no puede elegir a nadie.');
      const elegido = buscar(estado, accion.pid);
      if (elegido === undefined) return nada(`No hay ningún proceso ${accion.pid}.`);
      return {
        estado: {
          ...conFicha(estado, elegido.pid, () => ({ listo: false })),
          fase: 'elegido',
          actual: elegido.pid,
        },
        texto: `El planificador recorre la lista y elige a ${elegido.nombre}.`,
      };
    }
  }
}

function alternativas(estado: Estado): readonly Accion[] {
  if (estado.fase === 'usuario') return [{ tipo: 'ejecuta' }, { tipo: 'tic' }];
  if (estado.fase !== 'planificador') return [{ tipo: 'sigue' }];
  return estado.procesos.filter(({ listo }) => listo).map(({ pid }) => ({ tipo: 'elige', pid }));
}

function siguiente(estado: Estado): Accion {
  const { fase, actual, enEsteTurno, porTurno, procesos } = estado;
  if (fase === 'usuario') return { tipo: enEsteTurno < porTurno ? 'ejecuta' : 'tic' };
  if (fase !== 'planificador') return { tipo: 'sigue' };
  // Por turnos: el que va detrás del que acaba de salir y, si no queda ninguno, el primero.
  return { tipo: 'elige', pid: (actual % procesos.length) + 1 };
}

function describir(accion: Accion, estado: Estado): string {
  const nombre = nombreDe(estado, estado.actual);
  switch (accion.tipo) {
    case 'ejecuta':
      return estado.fase === 'usuario'
        ? `El programa ${nombre} ejecuta una instrucción`
        : 'Ningún programa puede avanzar';
    case 'tic':
      return 'Salta el reloj';
    case 'sigue':
      return NUCLEO[estado.fase]?.describir(nombre, estado) ?? 'El núcleo no tiene nada que hacer';
    case 'elige': {
      const elegido = buscar(estado, accion.pid);
      return elegido === undefined
        ? `Elegir al proceso ${accion.pid}, que no existe`
        : `El planificador elige a ${elegido.nombre}`;
    }
  }
}

// — Lo que se puede señalar ————————————————————————————————————————————————————

const NOMBRES_DE_REGISTRO = ['pc', 'sp', 'ra', 's0', 'a0'] as const;

const SOBRE_CADA_REGISTRO: Readonly<
  Record<(typeof NOMBRES_DE_REGISTRO)[number], { readonly termino: string; readonly explicacion: string }>
> = {
  pc: { termino: 'contador-de-programa', explicacion: 'La siguiente instrucción.' },
  sp: { termino: 'puntero-de-pila', explicacion: 'La cima de la pila que se está usando.' },
  ra: { termino: 'direccion-de-vuelta', explicacion: 'Adónde se vuelve al acabar la función.' },
  s0: {
    termino: 'registro-preservado',
    explicacion: 'Uno de los doce que toda función devuelve como los encontró. `swtch` los guarda.',
  },
  a0: {
    termino: 'registro',
    explicacion: 'Uno de los que cualquier función puede pisar. `swtch` no lo guarda.',
  },
};

const DEL_PLANIFICADOR_SOLO: readonly Fase[] = ['planificador', 'elegido', 'carga-proceso'];

function examinarProcesador(estado: Estado): PiezaViva {
  const nombre = nombreDe(estado, estado.actual);
  const enUsuario = estado.fase === 'usuario';
  const tablas =
    estado.tablas === null
      ? 'Usa las tablas del núcleo, y ve toda la memoria.'
      : enUsuario
        ? `Usa las tablas de páginas de ${nombre}, y solo ve su memoria.`
        : `Ya está en modo privilegiado, pero todavía usa las tablas de ${nombre}.`;
  return {
    id: 'procesador',
    padre: null,
    nombre: 'El procesador',
    valor: enUsuario
      ? `modo usuario, con ${nombre}`
      : DEL_PLANIFICADOR_SOLO.includes(estado.fase)
        ? 'modo privilegiado, con el planificador'
        : `modo privilegiado, por ${nombre}`,
    explicacion: `Tiene un solo juego de registros para todos. ${tablas}`,
    partes: NOMBRES_DE_REGISTRO.map((registro) => `procesador/${registro}`),
    relaciones: [],
  };
}

const examinarProceso = ({ pid, nombre, listo }: Proceso): PiezaViva => ({
  id: `proceso-${pid}`,
  padre: null,
  nombre: `Proceso ${nombre}`,
  termino: 'proceso',
  valor: listo ? 'listo' : 'en ejecución',
  explicacion: 'Lo que el núcleo guarda para poder pararlo y seguirlo.',
  partes: [`proceso-${pid}/trapframe`, `proceso-${pid}/context`],
  relaciones: [],
});

const examinarTrapframe = ({ pid, nombre, trapframe }: Proceso): PiezaViva => ({
  id: `proceso-${pid}/trapframe`,
  padre: `proceso-${pid}`,
  nombre: `\`trapframe\` de ${nombre}`,
  valor: `pc ${trapframe.pc}, a0 ${trapframe.a0}`,
  explicacion:
    'Los registros del programa, tal como estaban al entrar en el núcleo por última vez. Son 31, más la dirección de la siguiente instrucción.',
  partes: [],
  relaciones: [
    {
      tipo: 'copia',
      hacia: 'procesador',
      explicacion: `De aquí saldrán los registros cuando ${nombre} vuelva al modo usuario.`,
    },
  ],
});

const loGuardado = ({ ra, sp }: Registros): string => `ra ${ra}, sp ${sp}`;

const examinarContext = ({ pid, nombre, context }: Proceso): PiezaViva => ({
  id: `proceso-${pid}/context`,
  padre: `proceso-${pid}`,
  nombre: `\`context\` de ${nombre}`,
  valor: loGuardado(context),
  explicacion: `Los registros del núcleo cuando dejó de trabajar para ${nombre}. Son catorce, los que una función tiene que conservar.`,
  partes: [],
  relaciones: [],
});

function examinar(estado: Estado, id: string): PiezaViva | null {
  if (id === 'procesador') return examinarProcesador(estado);
  if (id === 'planificador') {
    return {
      id,
      padre: null,
      nombre: 'El planificador',
      termino: 'planificador',
      valor: DEL_PLANIFICADOR_SOLO.includes(estado.fase) ? 'en marcha' : 'parado',
      explicacion:
        'Un hilo del núcleo con su propia pila, uno por procesador. Decide quién sigue y no es de ningún proceso.',
      partes: ['planificador/context'],
      relaciones: [],
    };
  }
  if (id === 'planificador/context') {
    return {
      id,
      padre: 'planificador',
      nombre: '`context` del planificador',
      valor: loGuardado(estado.delPlanificador),
      explicacion: 'Los catorce registros con los que el planificador seguirá su bucle.',
      partes: [],
      relaciones: [],
    };
  }
  const registro = NOMBRES_DE_REGISTRO.find((nombre) => id === `procesador/${nombre}`);
  if (registro !== undefined) {
    return {
      id,
      padre: 'procesador',
      nombre: `\`${registro}\``,
      ...SOBRE_CADA_REGISTRO[registro],
      valor: estado.registros[registro],
      partes: [],
      relaciones: [],
    };
  }
  const [, pid, parte] = /^proceso-(\d+)(?:\/(trapframe|context))?$/u.exec(id) ?? [];
  const proceso = pid === undefined ? undefined : buscar(estado, Number(pid));
  if (proceso === undefined) return null;
  if (parte === undefined) return examinarProceso(proceso);
  return parte === 'trapframe' ? examinarTrapframe(proceso) : examinarContext(proceso);
}

const piezas = ({ procesos }: Estado): readonly string[] => [
  'procesador',
  ...procesos.map(({ pid }) => `proceso-${pid}`),
  'planificador',
];

function piezasCambiadas(antes: Estado, ahora: Estado): readonly string[] {
  const todas = piezas(antes).flatMap((id) => [id, ...(examinar(antes, id)?.partes ?? [])]);
  return todas.filter((id) => haCambiado(examinar(antes, id), examinar(ahora, id)));
}

const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-cambio-de-contexto-paso-a-paso',
  iniciar,
  reducir: (estado, accion) => {
    const { estado: despues, texto } = dar(estado, accion);
    return { estado: despues, sucesos: [{ texto, piezas: piezasCambiadas(estado, despues) }] };
  },
  siguiente,
  alternativas,
  describir,
  narrar: ({ texto, piezas: cambiadas }) => ({
    texto,
    ...(cambiadas.length === 0 ? {} : { piezas: cambiadas }),
  }),
  piezas,
  examinar,
  invariantes: [
    {
      nombre: 'cada proceso vuelve al modo usuario con los registros que tenía',
      seCumple: ({ procesos }) => procesos.every(({ estropeado }) => !estropeado),
      exigible: ({ guardaAlEntrar }) => guardaAlEntrar,
    },
    {
      nombre: 'hay como mucho un proceso en ejecución',
      seCumple: ({ procesos }) => procesos.filter(({ listo }) => !listo).length <= 1,
    },
    {
      nombre: 'en modo usuario, las tablas son las del proceso que se ejecuta',
      seCumple: ({ fase, tablas, actual }) => fase !== 'usuario' || tablas === actual,
    },
  ],
};

const DOS: Configuracion = { procesos: ['shell', 'cat'], porTurno: 2, guardaAlEntrar: true };

const unCambio: Escena = {
  id: 'un-cambio',
  titulo: 'De shell a cat',
  invitacion:
    'Avanza paso a paso desde que salta el reloj. En cada paso, mira de quién son los registros que hay en el procesador y adónde van a parar los anteriores.',
  configuracion: DOS,
  preparacion: [{ tipo: 'ejecuta' }, { tipo: 'ejecuta' }],
  horizonte: 10,
  fotogramas: [0, 2, 4, 6, 10],
  prediccion: {
    pregunta: '¿En cuántos sitios de la memoria se guardan registros para pasar de un proceso a otro?',
    opciones: ['En uno, la ficha del que sale', 'En dos, uno por proceso', 'En tres'],
    segun: 'esta-historia',
    hastaElHorizonte: true,
    correcta: ([{ estado }]) => estado.guardados.length - 1,
    explicacion: ([{ estado }]) =>
      `Son estos: ${estado.guardados.join(', ')}. El primero guarda el programa. Los otros dos hacen falta porque el núcleo también se queda a medias, una vez trabajando para el proceso que sale y otra eligiendo.`,
  },
};

const entreDos: Escena = {
  id: 'entre-dos',
  titulo: 'El instante en que no hay nadie',
  invitacion:
    'Entre los dos procesos hay unos pasos en los que shell ya no está y cat aún no ha empezado. Encuéntralos y mira sobre qué pila se está trabajando.',
  configuracion: DOS,
  preparacion: [{ tipo: 'ejecuta' }, { tipo: 'ejecuta' }, { tipo: 'tic' }],
  horizonte: 5,
  fotogramas: [0, 3, 5],
  prediccion: {
    pregunta: '¿Qué pila usa el procesador cuando shell ya se ha ido y cat aún no ha sido elegido?',
    opciones: [
      'La que tiene el núcleo para shell',
      'La que tiene el núcleo para cat',
      'Otra, que no es de ninguno',
    ],
    segun: 'esta-historia',
    hastaElHorizonte: true,
    correcta: ([{ estado }]) =>
      ['pila del núcleo para shell', 'pila del núcleo para cat', DEL_PLANIFICADOR.sp].indexOf(
        estado.registros.sp,
      ),
    explicacion: ([{ estado }]) =>
      `Es la ${estado.registros.sp}. Si el planificador trabajara sobre la pila de shell y shell acabara de terminar, estaría de pie sobre una memoria que hay que devolver.`,
  },
};

const sinGuardar: Escena = {
  id: 'sin-guardar',
  titulo: 'Si nadie guardara los registros del programa',
  invitacion:
    'La segunda historia se salta un solo paso, el de `uservec`. Compara qué encuentra shell cuando le vuelve a tocar.',
  configuracion: DOS,
  comparar: { rotulos: ['Guarda', 'No guarda'], configuracion: { ...DOS, guardaAlEntrar: false } },
  horizonte: 24,
  fotogramas: [0, 4, 12, 24],
  prediccion: {
    pregunta: '¿Por dónde sigue shell cuando le vuelve a tocar, si nadie guardó sus registros?',
    opciones: ['Por donde iba', 'Desde el principio', 'Por donde iba cat'],
    segun: 'las-dos-historias',
    hastaElHorizonte: true,
    correcta: ([bien, mal]) => {
      if (mal.estado.registros.pc === bien.estado.registros.pc) return 0;
      return mal.estado.registros.pc.startsWith('shell') ? 1 : 2;
    },
    explicacion: ([bien, mal]) =>
      `Con el paso sigue en ${bien.estado.registros.pc}. Sin él aparece en ${mal.estado.registros.pc}, porque \`userret\` repone lo que haya en el \`trapframe\`, y ahí siguen los valores de cuando nació.`,
  },
};

const libre: Escena = {
  id: 'libre',
  titulo: 'Tres procesos, y el reloj en tu mano',
  invitacion:
    'Haz saltar el reloj cuando quieras y elige tú a quién le toca. Prueba a elegir otra vez al que acaba de salir.',
  configuracion: { procesos: ['shell', 'cat', 'wc'], porTurno: 3, guardaAlEntrar: true },
  horizonte: 80,
  fotogramas: [0],
};

const ficha: FichaDeMesa = {
  id: 'ins-cambio-de-contexto-paso-a-paso',
  titulo: 'Un cambio de contexto, paso a paso',
  resumen:
    'El reloj interrumpe a un programa y acaba ejecutándose otro. Se ve qué registros se guardan en cada paso, en qué sitio, y de quién son los que hay en el procesador.',
  representa: [
    'Los pasos y los nombres son los de xv6 para RISC-V: `uservec`, `usertrap`, `yield`, `swtch`, `scheduler` y `userret`.',
    'Se cambia siempre pasando por el planificador, que tiene su propia pila, y nunca de un proceso a otro directamente.',
    'Un proceso nuevo no ha llamado nunca a `swtch`. Su primera vuelta va a `forkret`, porque alguien dejó esa dirección escrita.',
  ],
  omite: [
    'De los 32 registros se ven cinco, uno por cada papel. Los demás se guardan igual.',
    'Hay un solo procesador, y no se ven los cerrojos que impiden que dos procesadores cojan al mismo proceso.',
    'Linux ahorra el paso por el planificador, porque elige al siguiente desde la pila del que sale.',
  ],
  fuentes: [
    { recurso: '03-libro-2025-xv6-riscv-rev5', lugar: '§4.2 y §8.2 a §8.4, págs. 75 a 79' },
    { recurso: '03-guia_curso-2024-mit-61810-l-threads', lugar: '«xv6 context switching»' },
  ],
};

export const mesaDelCambio: MesaDelCambio = {
  ficha,
  motor,
  escenarios: [unCambio, entreDos, sinGuardar, libre],
};

export default registrar(mesaDelCambio);
