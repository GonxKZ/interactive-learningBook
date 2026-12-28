/**
 * Una base de datos de seis cuentas que trabaja hasta que se va la luz. Al volver, lee el registro tres veces y queda como
 * tenía que estar. El lector corta cuando quiere, también mientras se recupera.
 */
import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Escenario, Mesa, Motor, PiezaViva, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import {
  analizar,
  apunteDe,
  cortar,
  CUENTAS,
  deshacer,
  elFinal,
  empiezaARehacer,
  empiezaElAnalisis,
  hacer,
  HISTORIAS,
  laSiguiente,
  motorNuevo,
  PAGINAS,
  POR_PAGINA,
  rehacer,
  saldosDe,
} from './aries.ts';
import type { Apunte, Fila, Historia, Motor as Aries, NoSeRehace, Orden, Pagina } from './aries.ts';

export interface Configuracion {
  readonly historia: Historia;
}
export type Fase = 'trabaja' | 'apagado' | 'analiza' | 'rehace' | 'deshace' | 'listo';
export interface Estado extends Configuracion {
  readonly fase: Fase;
  readonly aries: Aries;
  /** Las órdenes de la historia que ya se han hecho. */
  readonly hechas: number;
  /** El apunte que toca leer en el análisis y al rehacer. */
  readonly lee: number;
  /** Las páginas sucias que salieron del análisis, que es con lo que se rehace. */
  readonly sospechosas: readonly Fila[];
  /** Lo que queda por deshacer de cada transacción. */
  readonly quedan: readonly Fila[];
  readonly cortes: number;
  /** Las que habían confirmado cuando se fue la luz la primera vez. */
  readonly confirmadas: readonly number[];
}

export type Accion = { readonly tipo: 'sigue' } | { readonly tipo: 'corta' };
export type Suceso =
  | { readonly tipo: 'pasa'; readonly antes: Estado; readonly queda: Estado }
  | { readonly tipo: 'corta'; readonly antes: Estado; readonly queda: Estado }
  | { readonly tipo: 'nada' };

/* — Lo que se sabe de un estado —————————————————————————————————————————————————— */

const ordenesDe = ({ historia }: Configuracion): readonly Orden[] => HISTORIAS[historia];
const cambiaAlgo = (apunte: Apunte | undefined): boolean =>
  apunte?.clase === 'cambio' || apunte?.clase === 'compensa';
/** El primer apunte que cambia algo desde uno. Los demás no hay que rehacerlos. */
function elQueCambia(aries: Aries, desde: number): number {
  let lsn = desde;
  while (lsn <= elFinal(aries) && !cambiaAlgo(apunteDe(aries, lsn))) lsn += 1;
  return lsn;
}
export const sePuedeCortar = ({ fase }: Estado): boolean => fase !== 'apagado' && fase !== 'listo';
/** Los saldos que tienen que quedar: los del principio y lo que hicieron las que confirmaron. */
export const loQueDebe = (estado: Estado): readonly number[] =>
  ordenesDe(estado).reduce<readonly number[]>(
    (saldos, orden) =>
      orden.que === 'suma' && estado.confirmadas.includes(orden.tx)
        ? saldos.map((saldo, cuenta) => (cuenta === orden.cuenta ? saldo + orden.cuanto : saldo))
        : saldos,
    CUENTAS.map(() => 100),
  );

/* — Cómo se dice cada cosa —————————————————————————————————————————————————————— */

export const NOMBRE_DE_FASE: Readonly<Record<Fase, string>> = {
  trabaja: 'trabajando',
  apagado: 'sin luz',
  analiza: 'análisis',
  rehace: 'rehacer',
  deshace: 'deshacer',
  listo: 'recuperada',
};
const lista = (partes: readonly string[]): string =>
  partes.length < 2 ? partes.join('') : `${partes.slice(0, -1).join(', ')} y ${partes.at(-1) ?? ''}`;
const cuentaDe = ({ pagina, hueco }: Pick<Apunte, 'pagina' | 'hueco'>): string =>
  CUENTAS[pagina * POR_PAGINA + hueco] ?? '';
const saldosDicho = ({ numero, saldos }: Pagina): string =>
  lista(saldos.map((saldo, hueco) => `${cuentaDe({ pagina: numero, hueco })} ${saldo}`));

/** Lo que dice un apunte. */
export function loQueDice(r: Apunte): string {
  switch (r.clase) {
    case 'cambio':
      return `T${r.tx}, página ${r.pagina}: ${cuentaDe(r)} pasa de ${r.viejo} a ${r.nuevo}`;
    case 'compensa':
      return `T${r.tx}, página ${r.pagina}: ${cuentaDe(r)} vuelve de ${r.viejo} a ${r.nuevo}. ${r.sigue === 0 ? 'No queda nada por deshacer' : `Sigue por el ${r.sigue}`}`;
    case 'confirma':
      return `T${r.tx} confirma`;
    case 'fin':
      return `T${r.tx} está deshecha entera`;
    case 'punto':
      return 'Empieza un punto de control';
    case 'activa':
      return `T${r.tx} está activa, y su último apunte es el ${r.anterior}`;
    case 'sucia':
      return `La página ${r.pagina} está sucia desde el ${r.sigue}`;
    case 'fin-punto':
      return 'Acaba el punto de control';
  }
}

/* — Lo que puede pasar —————————————————————————————————————————————————————— */

/** Si una pasada ha acabado, empieza la siguiente. */
function acomodar(estado: Estado): Estado {
  const { fase, aries, lee, quedan } = estado;
  if (fase === 'analiza' && lee > elFinal(aries))
    return acomodar({
      ...estado,
      fase: 'rehace',
      sospechosas: aries.sucias,
      aries: { ...aries, sucias: [] },
      lee: elQueCambia(aries, empiezaARehacer(aries.sucias, elFinal(aries))),
    });
  if (fase === 'rehace' && lee > elFinal(aries))
    return acomodar({ ...estado, fase: 'deshace', quedan: aries.activas });
  return fase === 'deshace' && quedan.length === 0 ? { ...estado, fase: 'listo' } : estado;
}

function pasar(estado: Estado): Estado {
  const { fase, aries, lee, sospechosas, quedan } = estado;
  switch (fase) {
    case 'trabaja': {
      const orden = ordenesDe(estado)[estado.hechas];
      return orden === undefined
        ? seVaLaLuz(estado)
        : { ...estado, aries: hacer(aries, orden), hechas: estado.hechas + 1 };
    }
    case 'apagado':
      return acomodar({ ...estado, fase: 'analiza', lee: empiezaElAnalisis(aries) });
    case 'analiza':
      return acomodar({ ...estado, aries: analizar(aries, lee), lee: lee + 1 });
    case 'rehace':
      return acomodar({
        ...estado,
        aries: rehacer(aries, sospechosas, lee).motor,
        lee: elQueCambia(aries, lee + 1),
      });
    case 'deshace': {
      const da = deshacer(aries, quedan);
      return acomodar({ ...estado, aries: da.motor, quedan: da.quedan });
    }
    case 'listo':
      return estado;
  }
}

function seVaLaLuz(estado: Estado): Estado {
  const aries = cortar(estado.aries);
  return {
    ...estado,
    fase: 'apagado',
    aries,
    lee: 0,
    sospechosas: [],
    quedan: [],
    cortes: estado.cortes + 1,
    confirmadas:
      estado.cortes === 0
        ? aries.registro.filter(({ clase }) => clase === 'confirma').map(({ tx }) => tx)
        : estado.confirmadas,
  };
}

function reducir(estado: Estado, accion: Accion): Transicion<Estado, Suceso> {
  if (accion.tipo === 'corta') {
    if (!sePuedeCortar(estado)) return { estado, sucesos: [{ tipo: 'nada' }] };
    const queda = seVaLaLuz(estado);
    return { estado: queda, sucesos: [{ tipo: 'corta', antes: estado, queda }] };
  }
  if (estado.fase === 'listo') return { estado, sucesos: [{ tipo: 'nada' }] };
  const queda = pasar(estado);
  return {
    estado: queda,
    sucesos: [{ tipo: queda.fase === 'apagado' ? 'corta' : 'pasa', antes: estado, queda }],
  };
}

/* — Lo que se cuenta ————————————————————————————————————————————————————————— */

/** Las páginas que han vuelto al disco en un paso. */
export const lasQueVuelven = (antes: Aries, ahora: Aries): readonly number[] =>
  PAGINAS.filter((numero) => antes.disco[numero]?.lsn !== ahora.disco[numero]?.lsn);

function narrarVuelta(antes: Estado, { aries }: Estado): string {
  const vuelven = lasQueVuelven(antes.aries, aries);
  if (vuelven.length === 0) return '';
  const hasta =
    aries.seguro > antes.aries.seguro ? `, y antes que ella el registro, hasta el ${aries.seguro}` : '';
  return ` En la memoria no caben tres, y la página ${lista(vuelven.map(String))} vuelve al disco${hasta}.`;
}

function narrarTrabajo(antes: Estado, queda: Estado): string {
  const orden = ordenesDe(antes)[antes.hechas];
  const final = elFinal(queda.aries);
  if (orden === undefined) return '';
  switch (orden.que) {
    case 'suma': {
      const cuenta = CUENTAS[orden.cuenta] ?? '';
      const que =
        orden.cuanto < 0 ? `quita ${-orden.cuanto} a ${cuenta}` : `pone ${orden.cuanto} a ${cuenta}`;
      return `T${orden.tx} ${que}. Se apunta en el ${final}, y la página cambia solo en la memoria.${narrarVuelta(antes, queda)}`;
    }
    case 'confirma':
      return `T${orden.tx} confirma. El registro llega al disco hasta el ${final}, y ya no se puede perder.`;
    case 'punto':
      return `Punto de control. Entre el ${elFinal(antes.aries) + 1} y el ${final} se apuntan las dos tablas, y no se escribe ninguna página.`;
  }
}

function narrarAnalisis(antes: Estado): string {
  const r = apunteDe(antes.aries, antes.lee);
  if (r === undefined) return '';
  const { lsn, clase, tx, pagina } = r;
  switch (clase) {
    case 'cambio':
    case 'compensa': {
      const yaEstaba = antes.aries.sucias.find(({ cual }) => cual === pagina);
      return `El ${lsn} cambia la página ${pagina}. La T${tx} está activa, y la página ${yaEstaba === undefined ? 'queda sucia desde aquí' : `ya estaba sucia desde el ${yaEstaba.lsn}`}.`;
    }
    case 'confirma':
      return `El ${lsn} confirma la T${tx}, que sale de la tabla.`;
    case 'fin':
      return `El ${lsn} dice que la T${tx} está deshecha, y sale de la tabla.`;
    case 'activa':
    case 'sucia':
      return `El ${lsn} es del punto de control. ${loQueDice(r)}.`;
    case 'punto':
    case 'fin-punto':
      return `El ${lsn}. ${loQueDice(r)}.`;
  }
}

const NO: Readonly<Record<NoSeRehace, (pagina: number) => string>> = {
  'no-cambia-nada': () => 'no cambia nada',
  'no-esta-sucia': (pagina) => `es de la página ${pagina}, que no está sucia. Ni se trae`,
  'es-de-antes': (pagina) => `es anterior a lo primero que le falta a la página ${pagina}. Ni se trae`,
  'ya-lo-tiene': (pagina) => `ya está en la página ${pagina}, que tiene un LSN igual o mayor`,
};
function narrarRehacer(antes: Estado, queda: Estado): string {
  const { aries, sospechosas, lee, confirmadas } = antes;
  const r = apunteDe(aries, lee);
  if (r === undefined) return '';
  const { no } = rehacer(aries, sospechosas, lee);
  if (no !== null) return `El ${lee} ${NO[no](r.pagina)}.`;
  return `A la página ${r.pagina} le falta el ${lee}, y se repite${
    r.clase === 'cambio' && !confirmadas.includes(r.tx)
      ? `. Es de la T${r.tx}, que no confirmó, y da igual: primero se rehace todo`
      : ''
  }.${narrarVuelta(antes, queda)}`;
}

function narrarDeshacer(antes: Estado, queda: Estado): string {
  const toca = laSiguiente(antes.quedan);
  const r = toca === undefined ? undefined : apunteDe(antes.aries, toca.lsn);
  if (toca === undefined || r === undefined) return '';
  const nuevos = queda.aries.registro.slice(elFinal(antes.aries));
  const compensa = nuevos.find(({ clase }) => clase === 'compensa');
  const fin = nuevos.find(({ clase }) => clase === 'fin');
  const acaba = fin === undefined ? '' : ` De la T${toca.cual} no queda nada, y su fin es el ${fin.lsn}.`;
  if (compensa === undefined)
    return `El último de la T${toca.cual} es el ${r.lsn}, una compensación. ${
      r.sigue === 0
        ? 'Dice que no queda nada por deshacer.'
        : `Dice que siga por el ${r.sigue}, y lo de después ya está deshecho.`
    }${acaba}`;
  return `Se deshace el ${r.lsn} de la T${toca.cual}. Es otro cambio, y se apunta en el ${compensa.lsn}${
    compensa.sigue === 0 ? '' : `, que dice por dónde seguir, el ${compensa.sigue}`
  }.${acaba}`;
}

const HA_ACABADO: Partial<Readonly<Record<Fase, string>>> = {
  rehace: ' Ya están las dos tablas.',
  deshace: ' Las páginas están como las dejó el último apunte que se salvó.',
};
function narrarPaso(antes: Estado, queda: Estado): string {
  const que = {
    trabaja: () => narrarTrabajo(antes, queda),
    apagado: () =>
      elFinal(antes.aries) === 0
        ? 'Vuelve la luz, y el registro está vacío. Nadie había confirmado nada, y no hay nada que recuperar.'
        : `Vuelve la luz. El análisis empieza en el ${empiezaElAnalisis(antes.aries)}${antes.aries.punto === 0 ? ', porque no hay ningún punto de control' : ', donde está el último punto de control'}.`,
    analiza: () => narrarAnalisis(antes),
    rehace: () => narrarRehacer(antes, queda),
    deshace: () => narrarDeshacer(antes, queda),
    listo: () => '',
  }[antes.fase]();
  const cambiaDeFase = antes.fase !== queda.fase && antes.fase !== 'apagado';
  const final =
    queda.fase === 'listo'
      ? ` Queda ${lista(saldosDe(queda.aries).map((saldo, i) => `${CUENTAS[i] ?? ''} ${saldo}`))}.`
      : cambiaDeFase
        ? (HA_ACABADO[queda.fase] ?? '')
        : '';
  return `${que}${final}`;
}

function narrarCorte(antes: Estado): string {
  const perdidos = elFinal(antes.aries) - antes.aries.seguro;
  return `Se va la luz. Se pierden la memoria y las dos tablas${
    perdidos === 0
      ? ', y del registro, nada'
      : perdidos === 1
        ? ', y un apunte que no había llegado al disco'
        : `, y ${perdidos} apuntes que no habían llegado al disco`
  }.`;
}

/* — Las piezas ——————————————————————————————————————————————————————————————— */

const filas = (tabla: readonly Fila[], quien: string, une: string): string =>
  tabla.length === 0 ? 'ninguna' : lista(tabla.map(({ cual, lsn }) => `${quien}${cual} ${une} ${lsn}`));
/** Las páginas sucias que se enseñan: al rehacer, las que salieron del análisis. */
export const lasSucias = ({ fase, aries, sospechosas }: Estado): readonly Fila[] =>
  fase === 'rehace' ? sospechosas : aries.sucias;
export const lasActivas = ({ fase, aries, quedan }: Estado): readonly Fila[] =>
  fase === 'deshace' ? quedan : aries.activas;

function examinarPagina(estado: Estado, donde: string, numero: number, id: string): PiezaViva | null {
  const lugar = donde === 'memoria' ? estado.aries.memoria : donde === 'disco' ? estado.aries.disco : [];
  const suya = lugar.find((una) => una.numero === numero);
  if (suya === undefined) return null;
  const enElDisco = estado.aries.disco[numero];
  const atrasada = donde === 'memoria' && enElDisco !== undefined && enElDisco.lsn < suya.lsn;
  return {
    id,
    padre: donde,
    nombre: `La página ${numero}, en ${donde === 'memoria' ? 'la memoria' : 'el disco'}`,
    valor: `LSN ${suya.lsn}`,
    explicacion: `Guarda ${saldosDicho(suya)}. ${
      donde === 'disco'
        ? `Tiene todo lo que se le hizo hasta el ${suya.lsn}.`
        : atrasada
          ? 'Tiene algo que en el disco falta.'
          : 'Es igual que la del disco.'
    } El LSN es el número del último apunte que la cambió.`,
    partes: [],
    relaciones: [],
  };
}

function examinar(estado: Estado, id: string): PiezaViva | null {
  const { aries, fase } = estado;
  const suelta = { id, padre: null, partes: [], relaciones: [] };
  switch (id) {
    case 'fase':
      return {
        ...suelta,
        nombre: 'Qué está haciendo',
        valor: NOMBRE_DE_FASE[fase],
        explicacion: {
          trabaja: 'Las transacciones cambian saldos. Todo se apunta antes en el registro.',
          apagado: 'De la memoria no queda nada. Solo está lo que había llegado al disco.',
          analiza:
            'Lee hacia delante, desde el último punto de control, y rehace las dos tablas. No toca ninguna página.',
          rehace:
            'Lee hacia delante, desde el primer cambio que falta, y repite todos los que no estén en su página.',
          deshace: 'Va hacia atrás, y deshace solo lo de las que no confirmaron.',
          listo: 'Está lo que confirmó, y nada más.',
        }[fase],
      };
    case 'registro': {
      const perdibles = elFinal(aries) - aries.seguro;
      return {
        ...suelta,
        nombre: 'El registro',
        valor: `${elFinal(aries)} ${elFinal(aries) === 1 ? 'apunte' : 'apuntes'}`,
        explicacion:
          perdibles === 0
            ? 'Está entero en el disco.'
            : `Hasta el ${aries.seguro} está en el disco. Lo que hay detrás se perdería.`,
        partes: aries.registro.map(({ lsn }) => `apunte/${lsn}`),
      };
    }
    case 'memoria':
      return {
        ...suelta,
        nombre: 'La memoria',
        valor: aries.memoria.length === 0 ? 'vacía' : `${aries.memoria.length} de 2 páginas`,
        explicacion:
          'Aquí se cambian las páginas. Caben dos, y para traer otra hay que echar a la que hace más que no se usa.',
        partes: aries.memoria.map(({ numero }) => `memoria/${numero}`),
      };
    case 'disco':
      return {
        ...suelta,
        nombre: 'El disco',
        valor: lista(aries.disco.map(({ lsn }) => String(lsn))),
        explicacion:
          'Las tres páginas, cada una con el LSN de lo último que se le hizo antes de volver aquí.',
        partes: PAGINAS.map((numero) => `disco/${numero}`),
      };
    case 'activas':
      return {
        ...suelta,
        nombre: 'Transacciones activas',
        valor: filas(lasActivas(estado), 'T', 'hasta el'),
        explicacion:
          fase === 'deshace'
            ? 'Las que no confirmaron, con el cambio que toca deshacer de cada una.'
            : 'Las que no han confirmado, con su último apunte.',
      };
    case 'sucias':
      return {
        ...suelta,
        nombre: 'Páginas sucias',
        valor: filas(lasSucias(estado), 'la ', 'desde el'),
        explicacion: 'Las que tienen algo que al disco le falta, con el primer apunte que le falta.',
      };
    default:
      break;
  }
  const [donde = '', numero = ''] = id.split('/');
  if (donde !== 'apunte') return examinarPagina(estado, donde, Number(numero), id);
  const r = apunteDe(aries, Number(numero));
  return r === undefined
    ? null
    : {
        ...suelta,
        padre: 'registro',
        nombre: `El apunte ${r.lsn}`,
        valor: r.lsn <= aries.seguro ? 'en el disco' : 'solo en la memoria',
        explicacion: `${loQueDice(r)}.`,
      };
}

/* — El motor ————————————————————————————————————————————————————————————————— */

const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-caer-y-recuperar',
  iniciar: ({ historia }) => ({
    historia,
    fase: 'trabaja',
    aries: motorNuevo,
    hechas: 0,
    lee: 0,
    sospechosas: [],
    quedan: [],
    cortes: 0,
    confirmadas: [],
  }),
  reducir,
  siguiente: ({ fase }) => (fase === 'listo' ? null : { tipo: 'sigue' }),
  describir: (accion, estado) => {
    if (accion.tipo === 'corta') return sePuedeCortar(estado) ? 'Corta la luz' : 'Aquí no hay luz que cortar';
    switch (estado.fase) {
      case 'trabaja': {
        const orden = ordenesDe(estado)[estado.hechas];
        if (orden === undefined) return 'Corta la luz';
        return orden.que === 'suma'
          ? `T${orden.tx} cambia a ${CUENTAS[orden.cuenta] ?? ''}`
          : orden.que === 'confirma'
            ? `T${orden.tx} confirma`
            : 'Haz un punto de control';
      }
      case 'apagado':
        return 'Enciende';
      case 'analiza':
        return `Lee el ${estado.lee}`;
      case 'rehace':
        return `Mira si falta el ${estado.lee}`;
      case 'deshace':
        return `Deshaz desde el ${laSiguiente(estado.quedan)?.lsn ?? 0}`;
      case 'listo':
        return 'Ya está recuperada';
    }
  },
  narrar: (suceso) => {
    switch (suceso.tipo) {
      case 'pasa':
        return { texto: narrarPaso(suceso.antes, suceso.queda), categoria: 'ilustracion' };
      case 'corta':
        return { texto: narrarCorte(suceso.antes), categoria: 'ilustracion' };
      case 'nada':
        return { texto: 'Aquí eso no cambia nada.' };
    }
  },
  piezas: () => ['fase', 'registro', 'memoria', 'disco', 'activas', 'sucias'],
  examinar,
  invariantes: [
    {
      nombre: 'ninguna página del disco va por delante del registro',
      seCumple: ({ aries }) => aries.disco.every(({ lsn }) => lsn <= aries.seguro),
    },
    {
      nombre: 'al acabar está lo que confirmó, y nada más',
      seCumple: (estado) =>
        estado.fase !== 'listo' || saldosDe(estado.aries).join() === loQueDebe(estado).join(),
    },
    {
      nombre: 'no se hacen más órdenes de las que hay, ni se lee fuera del registro',
      seCumple: (estado) =>
        estado.hechas <= ordenesDe(estado).length &&
        estado.lee >= 0 &&
        estado.lee <= elFinal(estado.aries) + 1,
    },
  ],
};

/* — Las escenas ——————————————————————————————————————————————————————————————— */

/** Cuántos pasos dura una historia que no toca nadie. */
function cuantoDura(configuracion: Configuracion): number {
  let [estado, pasos] = [motor.iniciar(configuracion), 0];
  while (estado.fase !== 'listo') {
    estado = pasar(estado);
    pasos += 1;
  }
  return pasos;
}
const compensaciones = ({ aries }: Estado): number =>
  aries.registro.filter(({ clase }) => clase === 'compensa').length;

const escenarios: readonly [
  Escenario<Configuracion, Estado, Accion>,
  ...Escenario<Configuracion, Estado, Accion>[],
] = [
  {
    id: 'la-del-capitulo',
    titulo: 'La historia del capítulo',
    invitacion:
      'Se va la luz al final, y puedes cortarla antes. Vuelve a cortarla mientras se recupera y mira qué dice el último apunte de la que se estaba deshaciendo.',
    configuracion: { historia: 'capitulo' },
    horizonte: cuantoDura({ historia: 'capitulo' }),
    fotogramas: [10, 28, cuantoDura({ historia: 'capitulo' })],
    prediccion: {
      pregunta: '¿Cuántos cambios hay que deshacer si se va la luz al final?',
      opciones: ['Uno, el de la T5', 'Tres, los de la T2', 'Cuatro, los de las dos'],
      segun: 'esta-historia',
      correcta: ([{ estado }]) => {
        const cuantos = compensaciones(estado);
        return cuantos === 1 ? 0 : cuantos === 3 ? 1 : 2;
      },
      explicacion: ([{ estado }]) =>
        `Se escriben ${compensaciones(estado)} compensaciones, todas de la T2. El cambio de la T5 no había llegado al disco, y con la luz se fue también su apunte. No queda nada suyo que deshacer.`,
    },
  },
  {
    id: 'cuatro-cambios',
    titulo: 'Cuatro cambios sin confirmar',
    invitacion:
      'La T1 cambia cuatro saldos y no confirma. Corta otra vez cuando haya dos compensaciones escritas, y cuenta las del segundo intento.',
    configuracion: { historia: 'cuatro-cambios' },
    horizonte: cuantoDura({ historia: 'cuatro-cambios' }),
    fotogramas: [6, cuantoDura({ historia: 'cuatro-cambios' })],
  },
];

export const mesaDeRecuperar: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-caer-y-recuperar',
    titulo: 'Se va la luz',
    resumen: 'Una base de datos pequeña con su registro, que se puede cortar en cualquier momento.',
    representa: [
      'El motor del capítulo, con tres páginas de dos cuentas, sitio para dos en la memoria y un registro.',
      'Las tres pasadas de ARIES, con las dos tablas y lo que se decide en cada apunte.',
      'Los mismos apuntes, y en el mismo orden, que escribe el programa.',
    ],
    omite: [
      'Que en el programa las compensaciones esperan en la memoria. Aquí cada una llega al disco en cuanto se escribe.',
      'Los apuntes escritos a medias. Aquí uno está entero o no está, y el programa lo sabe por la suma de comprobación.',
      'El punto de control que hace el programa al acabar de recuperarse.',
    ],
    fuentes: [{ recurso: '16_pap_1992_mohan_aries_wal_transaction_recovery', lugar: '§3 y §10.1' }],
  },
  motor,
  escenarios,
};

export default registrar(mesaDeRecuperar);
