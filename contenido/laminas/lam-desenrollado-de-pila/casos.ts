/**
 * Lo que hay en cada paso: qué marcos quedan en la pila, quién vive, quién ha muerto y en qué puesto, qué excepciones hay
 * en marcha y quién las atiende.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { pasosDe } from '#dominio/montaje/formas.ts';

export type Marco = 'main' | 'paso' | 'mover';
export type Objeto = 'ventana' | 'simulacion' | 'rejilla' | 'resumen' | 'fuerza' | 'aceleracion';

/** Lo que se lee en una excepción. */
export type Dice = readonly [tipo: string, texto: string];

export interface Estado {
  readonly marcos: readonly Marco[];
  /** El que se está abandonando: todavía se ve, pero ya no está en su escalón. */
  readonly seVa?: Marco;
  /** En el orden en que han nacido. */
  readonly vivos: readonly Objeto[];
  /** En el orden en que han muerto. */
  readonly muertos: readonly Objeto[];
  /** El que tiene el constructor empezado y no lo va a acabar. */
  readonly aMedias?: Objeto;
  /** Lo que recibe `mover`. */
  readonly masa: 0 | 2;
  /** Lo que hace `mover` cuando la masa es cero. */
  readonly corta: 'throw' | 'return;' | 'exit(0);';
  /** Cómo está escrita `paso`. */
  readonly paso: 'corriente' | 'atiende' | 'relanza' | 'noexcept' | 'puntero';
  /** Las que hay en marcha, en el orden en que se han lanzado. */
  readonly excepciones: readonly Dice[];
  /** La pieza que acaba de lanzar la última. Todavía está a su lado, y no se lee lo que dice. */
  readonly recien?: string;
  readonly atiende?: 'main' | 'paso';
  /** Lo que se dice delante de `main`, y de qué pieza es. */
  readonly cartel?: { readonly pieza: string; readonly renglones: readonly string[] };
  readonly luz: readonly string[];
}

const SIN_MASA: Dice = ['std::domain_error', '"una partícula sin masa"'];

/** `mover` acaba de lanzar, y arriba no se ha enterado nadie todavía. */
export const REPOSO: Estado = {
  marcos: ['main', 'paso', 'mover'],
  vivos: ['ventana', 'simulacion', 'rejilla', 'fuerza'],
  muertos: [],
  masa: 0,
  corta: 'throw',
  paso: 'corriente',
  excepciones: [SIN_MASA],
  luz: [],
};

const mueren = (quienes: readonly Objeto[], antes: Estado): Estado => ({
  ...antes,
  vivos: antes.vivos.filter((uno) => !quienes.includes(uno)),
  muertos: [...antes.muertos, ...quienes],
});
const nace = (quien: Objeto, antes: Estado): Estado => ({ ...antes, vivos: [...antes.vivos, quien] });
const sinMarcos = (cuales: readonly Marco[], antes: Estado): Estado => ({
  ...antes,
  marcos: antes.marcos.filter((uno) => !cuales.includes(uno)),
});

/** La subida, función a función. En cada estado ya se ha recogido la que le da nombre. */
const recogidaMover = (antes: Estado): Estado => mueren(['fuerza'], antes);
const recogidaPaso = (antes: Estado): Estado => mueren(['rejilla'], sinMarcos(['mover'], antes));
const recogidoElTry = (antes: Estado): Estado => mueren(['simulacion'], sinMarcos(['paso'], antes));

const atendidaEnMain = (antes: Estado): Estado => ({
  ...antes,
  atiende: 'main',
  luz: ['main/catch', 'excepcion'],
});

function subida(): readonly Estado[] {
  const enMover = recogidaMover(REPOSO);
  const enPaso = recogidaPaso(enMover);
  const enMain = recogidoElTry(enPaso);
  return [
    { ...REPOSO, recien: 'mover/lanzar', luz: ['mover/lanzar'] },
    { ...REPOSO, luz: ['excepcion'] },
    { ...enMover, luz: ['mover/fuerza'] },
    { ...enMover, seVa: 'mover', luz: ['mover/aceleracion'] },
    { ...enPaso, luz: ['paso/rejilla'] },
    { ...enPaso, seVa: 'paso', luz: ['paso/resumen'] },
    { ...enMain, luz: ['main/try/simulacion'] },
    atendidaEnMain(enMain),
    { ...mueren(['ventana'], enMain), excepciones: [], luz: ['main/ventana'] },
  ];
}

function sinExcepcion(): readonly Estado[] {
  const empieza: Estado = { ...REPOSO, masa: 2, excepciones: [] };
  const deVuelta = nace(
    'resumen',
    sinMarcos(['mover'], mueren(['aceleracion', 'fuerza'], nace('aceleracion', empieza))),
  );
  const fueraDelTry = mueren(['resumen', 'rejilla', 'simulacion'], sinMarcos(['paso'], deVuelta));
  return [
    { ...empieza, luz: ['mover/fuerza'] },
    { ...nace('aceleracion', empieza), luz: ['mover/aceleracion'] },
    { ...deVuelta, luz: ['paso/resumen'] },
    { ...fueraDelTry, luz: ['main/try/simulacion'] },
    { ...mueren(['ventana'], fueraDelTry), luz: ['main/ventana'] },
  ];
}

function conReturn(): readonly Estado[] {
  const empieza: Estado = { ...REPOSO, corta: 'return;', excepciones: [] };
  const enMover = recogidaMover(empieza);
  const deVuelta = nace('resumen', sinMarcos(['mover'], enMover));
  const fueraDelTry = mueren(['resumen', 'rejilla', 'simulacion'], sinMarcos(['paso'], deVuelta));
  return [
    { ...empieza, luz: ['mover/lanzar'] },
    { ...enMover, seVa: 'mover', luz: ['mover/fuerza'] },
    { ...deVuelta, luz: ['paso/resumen'] },
    { ...fueraDelTry, luz: ['main/try/simulacion'] },
    { ...mueren(['ventana'], fueraDelTry), luz: ['main/ventana'] },
  ];
}

function atenderEnMedio(): readonly Estado[] {
  const empieza: Estado = { ...REPOSO, paso: 'atiende' };
  const enMover = recogidaMover(empieza);
  const enPaso = sinMarcos(['mover'], enMover);
  const sigue: Estado = { ...nace('resumen', enPaso), excepciones: [] };
  return [
    { ...empieza, luz: ['paso'] },
    { ...enMover, seVa: 'mover', luz: ['mover/fuerza'] },
    { ...enPaso, atiende: 'paso', luz: ['paso'] },
    { ...sigue, luz: ['paso/resumen'] },
    {
      ...mueren(['resumen', 'rejilla', 'simulacion', 'ventana'], sinMarcos(['paso'], sigue)),
      luz: ['main/ventana'],
    },
  ];
}

function relanzar(): readonly Estado[] {
  const enPaso = sinMarcos(['mover'], recogidaMover({ ...REPOSO, paso: 'relanza' }));
  const recogida = recogidaPaso(enPaso);
  const enMain = recogidoElTry(recogida);
  return [
    { ...enPaso, atiende: 'paso', luz: ['paso'] },
    { ...recogida, seVa: 'paso', luz: ['paso/rejilla'] },
    { ...enMain, luz: ['main/try/simulacion'] },
    atendidaEnMain(enMain),
  ];
}

const SE_PARA = { pieza: 'main', renglones: ['std::terminate()', 'SIGABRT'] };

function sinNadie(): readonly Estado[] {
  const empieza: Estado = { ...REPOSO, excepciones: [['std::invalid_argument', SIN_MASA[1]]] };
  return [
    { ...empieza, luz: ['excepcion'] },
    {
      ...empieza,
      cartel: { pieza: 'main/catch', renglones: ['invalid_argument', 'no encaja'] },
      luz: ['main/catch'],
    },
    { ...empieza, cartel: SE_PARA, luz: ['main'] },
  ];
}

function conNoexcept(): readonly Estado[] {
  const empieza: Estado = { ...REPOSO, paso: 'noexcept' };
  const enMover = recogidaMover(empieza);
  return [
    { ...empieza, luz: ['paso'] },
    { ...enMover, seVa: 'mover', luz: ['mover/fuerza'] },
    { ...sinMarcos(['mover'], enMover), cartel: SE_PARA, luz: ['main'] },
  ];
}

function lanzaElDestructor(): readonly Estado[] {
  const enMover = recogidaMover(REPOSO);
  const lasDos: Estado = {
    ...recogidaPaso(enMover),
    excepciones: [SIN_MASA, ['std::runtime_error', '"no se ha podido cerrar"']],
  };
  return [
    { ...enMover, seVa: 'mover', luz: ['mover/fuerza'] },
    { ...lasDos, recien: 'paso/rejilla', luz: ['paso/rejilla'] },
    { ...lasDos, luz: ['excepcion'] },
    { ...lasDos, cartel: SE_PARA, luz: ['main'] },
  ];
}

function conExit(): readonly Estado[] {
  const empieza: Estado = { ...REPOSO, corta: 'exit(0);', excepciones: [] };
  return [
    { ...empieza, luz: ['mover/lanzar'] },
    { ...empieza, cartel: { pieza: 'main', renglones: ['std::exit(0)', 'código 0'] }, luz: ['main'] },
  ];
}

function conUnPuntero(): readonly Estado[] {
  const empieza: Estado = { ...REPOSO, paso: 'puntero' };
  const enMover = recogidaMover(empieza);
  const enPaso = sinMarcos(['mover'], enMover);
  return [
    { ...empieza, luz: ['paso/rejilla'] },
    { ...enMover, seVa: 'mover', luz: ['mover/fuerza'] },
    { ...enPaso, seVa: 'paso', luz: ['paso'] },
    { ...recogidoElTry(enPaso), atiende: 'main', luz: ['paso/rejilla'] },
  ];
}

function lanzaElConstructor(): readonly Estado[] {
  const trabaja: Estado = { ...REPOSO, masa: 2, excepciones: [] };
  const enMover = mueren(['aceleracion', 'fuerza'], nace('aceleracion', trabaja));
  const falla: Estado = {
    ...sinMarcos(['mover'], enMover),
    aMedias: 'resumen',
    excepciones: [['std::domain_error', '"un resumen vacío"']],
  };
  const { aMedias: _, ...sinResumen } = falla;
  const enPaso = mueren(['rejilla'], sinResumen);
  return [
    { ...enMover, seVa: 'mover', luz: ['mover/aceleracion', 'mover/fuerza'] },
    { ...falla, recien: 'paso/resumen', luz: ['paso/resumen'] },
    { ...enPaso, seVa: 'paso', luz: ['paso/rejilla'] },
    atendidaEnMain(recogidoElTry(enPaso)),
  ];
}

export const estadoDelPaso = pasosDe<Estado>({
  'sube-la-excepcion': subida(),
  'sin-excepcion': sinExcepcion(),
  'con-return': conReturn(),
  'atender-en-medio': atenderEnMedio(),
  relanzar: relanzar(),
  'sin-nadie-que-la-atienda': sinNadie(),
  'noexcept-en-medio': conNoexcept(),
  'un-destructor-que-lanza': lanzaElDestructor(),
  'con-exit': conExit(),
  'con-un-puntero': conUnPuntero(),
  'un-constructor-que-lanza': lanzaElConstructor(),
}) satisfies EstadoDelPaso<Estado>;
