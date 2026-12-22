/**
 * El reproductor de una simulación: qué escena se ve, por qué punto va y qué ha hecho el lector con ella.
 *
 * Es una función pura, como los motores. El banco le manda órdenes («adelante», «el lector ha hecho esto») y
 * dibuja lo que devuelve; no sabe nada de pantallas ni de relojes. Una orden que no procede devuelve la misma
 * reproducción.
 *
 * La línea de tiempo son `marcas`: por qué paso va cada historia en cada punto (ver `alinear`). Con una sola
 * historia, la marca y el paso son el mismo número.
 */
import { escenaComparada } from '#dominio/laboratorios/nucleo/historias.ts';
import type { Escenario, Mesa, Motor } from '#dominio/laboratorios/nucleo/motor.ts';
import { actuarEn, alargar, alinear, empezar, estadoEn } from './pista.ts';
import type { PasoDado, Pista } from './pista.ts';

/** Pasos por segundo respecto a lo normal. */
export const VELOCIDADES = [0.5, 1, 2, 4, 8] as const;
export type Velocidad = (typeof VELOCIDADES)[number];

/** Pasos que se calculan de una vez: los que caben sin que se note en un motor que tarda 0,1 ms. */
export const LOTE = 200;
/** Decisiones que se pueden deshacer. */
const MEMORIA = 50;

/**
 * Lo que apostó el lector: la opción, `pasada` si prefirió mirar, `pendiente` si no ha contestado y `no-hay`
 * si la escena no pregunta nada.
 */
export type Apuesta = number | 'pasada' | 'pendiente' | 'no-hay';

export type Aviso<Suceso> =
  /** Lo que venía después ya no es lo mismo. `decisiones`: cuántas de las que había tomado el lector se pierden. */
  | { readonly clase: 'futuro-cambiado'; readonly decisiones: number }
  /** Lo que ha intentado no se puede hacer ahora; los sucesos cuentan por qué. */
  | { readonly clase: 'no-procede'; readonly pista: number; readonly sucesos: readonly Suceso[] };

interface Punto<Configuracion, Estado, Accion, Suceso> {
  /** Una historia, o las dos de una comparación, primero la de la escena. */
  readonly pistas: readonly Pista<Configuracion, Estado, Accion, Suceso>[];
  readonly marca: number;
  readonly horizonte: number;
  /** El lector ha cambiado la configuración: ya no es la escena que pregunta el capítulo. */
  readonly aMedida: boolean;
}

export interface Reproduccion<Configuracion, Estado, Accion, Suceso> extends Punto<
  Configuracion,
  Estado,
  Accion,
  Suceso
> {
  readonly escena: Escenario<Configuracion, Estado, Accion>;
  readonly marcas: readonly (readonly number[])[];
  /** Queda historia por calcular: el banco manda `calcular` cuando tenga un rato. */
  readonly calculando: boolean;
  /** 1 si se reproduce, −1 si se rebobina, 0 si está parada. */
  readonly sentido: -1 | 0 | 1;
  readonly velocidad: Velocidad;
  readonly apuesta: Apuesta;
  readonly aviso: Aviso<Suceso> | null;
  /** Cómo estaba todo antes de cada decisión, la última al final. */
  readonly anteriores: readonly Punto<Configuracion, Estado, Accion, Suceso>[];
  /** El ajuste que se está moviendo: mientras no se haga otra cosa, todos sus valores son una sola decisión. */
  readonly moviendo: string | null;
}

export type Orden<Configuracion, Accion> =
  | { readonly tipo: 'ir'; readonly marca: number }
  | { readonly tipo: 'adelante' }
  | { readonly tipo: 'atras' }
  | { readonly tipo: 'reproducir'; readonly sentido: -1 | 1 }
  | { readonly tipo: 'pausar' }
  /** Ha pasado el tiempo de un paso. */
  | { readonly tipo: 'latido' }
  | { readonly tipo: 'velocidad'; readonly velocidad: Velocidad }
  | { readonly tipo: 'actuar'; readonly pista: number; readonly accion: Accion }
  /** Una configuración por historia. Con `moviendo`, es un valor de los que da ese ajuste al arrastrarlo. */
  | {
      readonly tipo: 'configurar';
      readonly configuraciones: readonly Configuracion[];
      readonly moviendo?: string;
    }
  /** `null` si prefiere mirar sin apostar. */
  | { readonly tipo: 'contestar'; readonly opcion: number | null }
  /** Deja que la simulación siga más allá del horizonte. */
  | { readonly tipo: 'seguir' }
  | { readonly tipo: 'calcular' }
  | { readonly tipo: 'deshacer' }
  /** La escena tal como la dejó su autor. */
  | { readonly tipo: 'reiniciar' };

export interface Reproductor<Configuracion, Estado, Accion, Suceso> {
  readonly abrir: (
    escena: string,
    opciones?: { readonly velocidad?: Velocidad; readonly apuesta?: Apuesta },
  ) => Reproduccion<Configuracion, Estado, Accion, Suceso>;
  readonly ordenar: (
    reproduccion: Reproduccion<Configuracion, Estado, Accion, Suceso>,
    orden: Orden<Configuracion, Accion>,
  ) => Reproduccion<Configuracion, Estado, Accion, Suceso>;
}

/** Si la escena está cerrada hasta que el lector conteste. */
export function esperaRespuesta<Configuracion, Estado, Accion, Suceso>({
  apuesta,
  aMedida,
}: Pick<Reproduccion<Configuracion, Estado, Accion, Suceso>, 'apuesta' | 'aMedida'>): boolean {
  return apuesta === 'pendiente' && !aMedida;
}

/**
 * Cuántas marcas tiene la línea de tiempo. Mientras falta historia por calcular, o la pregunta está sin
 * contestar, las del horizonte: cuánto dura la historia ya es media respuesta.
 */
export function duracion<Configuracion, Estado, Accion, Suceso>(
  reproduccion: Reproduccion<Configuracion, Estado, Accion, Suceso>,
): number {
  const { marcas, horizonte, calculando } = reproduccion;
  if (esperaRespuesta(reproduccion)) return horizonte;
  return calculando ? Math.max(horizonte, marcas.length - 1) : marcas.length - 1;
}

/** Cómo está una historia en la marca que se mira. */
export interface Instante<Configuracion, Estado, Accion, Suceso> {
  readonly configuracion: Configuracion;
  readonly paso: number;
  /** Los que dura la más larga de las historias que se ven. */
  readonly pasos: number;
  readonly estado: Estado;
  /** Un paso antes; `null` en la partida. */
  readonly anterior: Estado | null;
  readonly sucesos: readonly Suceso[];
  /** El paso que ha traído hasta aquí; `null` en la partida. */
  readonly dado: PasoDado<Estado, Accion, Suceso> | null;
}

export function instantes<Configuracion, Estado, Accion, Suceso>(
  reproduccion: Reproduccion<Configuracion, Estado, Accion, Suceso>,
): readonly Instante<Configuracion, Estado, Accion, Suceso>[] {
  const { pistas, marcas, marca, horizonte, calculando } = reproduccion;
  const largas = Math.max(...pistas.map((pista) => pista.pasos.length));
  const pasos = esperaRespuesta(reproduccion) ? horizonte : calculando ? Math.max(horizonte, largas) : largas;
  return pistas.map((pista, cual) => {
    const paso = marcas[marca]?.[cual] ?? 0;
    const dado = pista.pasos[paso - 1] ?? null;
    return {
      configuracion: pista.configuracion,
      paso,
      pasos,
      estado: estadoEn(pista, paso),
      anterior: paso === 0 ? null : estadoEn(pista, paso - 1),
      sucesos: dado?.sucesos ?? [],
      dado,
    };
  });
}

/** Cómo se lee el momento de la marca, si el motor tiene reloj: «ciclo 40». */
export function momentoDe<Configuracion, Estado, Accion, Suceso>(
  { reloj }: Motor<Configuracion, Estado, Accion, Suceso>,
  reproduccion: Reproduccion<Configuracion, Estado, Accion, Suceso>,
): string | null {
  if (reloj === undefined) return null;
  return reloj.describir(Math.max(...instantes(reproduccion).map(({ estado }) => reloj.momento(estado))));
}

export function crearReproductor<Configuracion, Estado, Accion, Suceso>(
  { ficha, motor, escenarios }: Mesa<Configuracion, Estado, Accion, Suceso>,
  lote = LOTE,
): Reproductor<Configuracion, Estado, Accion, Suceso> {
  type Suya = Reproduccion<Configuracion, Estado, Accion, Suceso>;
  type SuPunto = Punto<Configuracion, Estado, Accion, Suceso>;

  const calcular = (punto: SuPunto): Pick<Suya, 'pistas' | 'marcas' | 'calculando'> => {
    const pistas = punto.pistas.map((pista) => alargar(motor, pista, punto.horizonte, lote));
    return {
      pistas,
      marcas: alinear(motor, pistas),
      calculando: pistas.some(({ cierre }) => cierre === 'calculando'),
    };
  };

  const puntoDe = ({ pistas, marca, horizonte, aMedida }: Suya): SuPunto => ({
    pistas,
    marca,
    horizonte,
    aMedida,
  });

  /** Una decisión que se puede deshacer. */
  const decidir = (reproduccion: Suya, punto: SuPunto, aviso: Aviso<Suceso> | null): Suya => ({
    ...reproduccion,
    ...punto,
    ...calcular(punto),
    sentido: 0,
    aviso,
    anteriores: [...reproduccion.anteriores, puntoDe(reproduccion)].slice(-MEMORIA),
    moviendo: null,
  });

  const partida = (escena: Escenario<Configuracion, Estado, Accion>): SuPunto => {
    const comparada = escenaComparada(escena);
    return {
      pistas: [escena, ...(comparada === null ? [] : [comparada])].map((una) =>
        empezar(motor, una, una.configuracion),
      ),
      marca: 0,
      horizonte: escena.horizonte,
      aMedida: false,
    };
  };

  const irA = (reproduccion: Suya, marca: number, sentido: Suya['sentido'] = 0): Suya => {
    const entera = Number.isFinite(marca) ? Math.round(marca) : 0;
    const destino = Math.min(Math.max(0, entera), reproduccion.marcas.length - 1);
    const quieta =
      destino === reproduccion.marca && sentido === reproduccion.sentido && reproduccion.aviso === null;
    return quieta ? reproduccion : { ...reproduccion, marca: destino, sentido, aviso: null, moviendo: null };
  };

  const latir = (reproduccion: Suya): Suya => {
    const { sentido, marca, marcas, calculando } = reproduccion;
    if (sentido === 0) return reproduccion;
    const ultima = marcas.length - 1;
    if (sentido === 1 && marca >= ultima && calculando) return reproduccion;
    const destino = marca + sentido;
    const llega = sentido === 1 ? destino >= ultima && !calculando : destino <= 0;
    return irA(reproduccion, destino, llega ? 0 : sentido);
  };

  const reproducir = (reproduccion: Suya, sentido: -1 | 1): Suya => {
    const { marca, marcas, calculando } = reproduccion;
    if (sentido === -1) return marca === 0 ? reproduccion : irA(reproduccion, marca, -1);
    const alFinal = marca >= marcas.length - 1 && !calculando;
    return irA(reproduccion, alFinal ? 0 : marca, marcas.length === 1 && !calculando ? 0 : 1);
  };

  const actuar = (reproduccion: Suya, cual: number, accion: Accion): Suya => {
    const { pistas, marcas, marca, horizonte } = reproduccion;
    const pista = pistas[cual];
    const paso = marcas[marca]?.[cual];
    if (pista === undefined || paso === undefined) return reproduccion;
    const intervencion = actuarEn(motor, pista, paso, accion);
    if (!intervencion.procede) {
      const aviso = { clase: 'no-procede', pista: cual, sucesos: intervencion.sucesos } as const;
      return { ...reproduccion, sentido: 0, aviso };
    }
    const alPaso = (nueva: Suya): number => nueva.marcas.findIndex((lugares) => lugares[cual] === paso + 1);
    if (intervencion.pista === pista) return irA(reproduccion, alPaso(reproduccion));
    const punto: SuPunto = {
      ...puntoDe(reproduccion),
      pistas: pistas.map((otra, lugar) => (lugar === cual ? intervencion.pista : otra)),
      horizonte: Math.max(horizonte, paso + 1),
    };
    const decisiones = pista.pasos.slice(paso).filter(({ propio }) => propio).length;
    const nueva = decidir(reproduccion, punto, { clase: 'futuro-cambiado', decisiones });
    return { ...nueva, marca: Math.max(0, alPaso(nueva)) };
  };

  const configurar = (
    reproduccion: Suya,
    configuraciones: readonly Configuracion[],
    moviendo: string | null,
  ): Suya => {
    const { escena, pistas } = reproduccion;
    if (configuraciones.length !== pistas.length) return reproduccion;
    const escenas = [escena, escenaComparada(escena) ?? escena];
    const punto: SuPunto = {
      pistas: configuraciones.map((configuracion, cual) =>
        empezar(motor, escenas[cual] ?? escena, configuracion),
      ),
      marca: 0,
      horizonte: escena.horizonte,
      aMedida: true,
    };
    const nueva = decidir(reproduccion, punto, null);
    // Por el camino de 12 a 57 no se decide nada: se vuelve a como estaba antes de coger el ajuste.
    const sigue = moviendo !== null && moviendo === reproduccion.moviendo;
    return { ...nueva, moviendo, anteriores: sigue ? reproduccion.anteriores : nueva.anteriores };
  };

  const seguir = (reproduccion: Suya): Suya => {
    if (!reproduccion.pistas.some(({ cierre }) => cierre === 'cortada')) return reproduccion;
    const punto: SuPunto = {
      ...puntoDe(reproduccion),
      pistas: reproduccion.pistas.map((pista) =>
        pista.cierre === 'cortada' ? { ...pista, cierre: 'calculando' } : pista,
      ),
      horizonte: reproduccion.horizonte + Math.max(1, reproduccion.escena.horizonte),
    };
    return { ...reproduccion, ...punto, ...calcular(punto), aviso: null, moviendo: null };
  };

  const deshacer = (reproduccion: Suya): Suya => {
    const punto = reproduccion.anteriores.at(-1);
    if (punto === undefined) return reproduccion;
    return {
      ...reproduccion,
      ...punto,
      ...calcular(punto),
      sentido: 0,
      aviso: null,
      anteriores: reproduccion.anteriores.slice(0, -1),
      moviendo: null,
    };
  };

  const contestar = (reproduccion: Suya, opcion: number | null): Suya => {
    const { escena } = reproduccion;
    if (!esperaRespuesta(reproduccion)) return reproduccion;
    if (opcion === null) return { ...reproduccion, apuesta: 'pasada' };
    return escena.prediccion?.opciones[opcion] === undefined
      ? reproduccion
      : { ...reproduccion, apuesta: opcion };
  };

  const ordenar: Reproductor<Configuracion, Estado, Accion, Suceso>['ordenar'] = (reproduccion, orden) => {
    switch (orden.tipo) {
      case 'velocidad':
        return { ...reproduccion, velocidad: orden.velocidad };
      case 'configurar':
        return configurar(reproduccion, orden.configuraciones, orden.moviendo ?? null);
      case 'contestar':
        return contestar(reproduccion, orden.opcion);
      case 'calcular':
        return reproduccion.calculando ? { ...reproduccion, ...calcular(reproduccion) } : reproduccion;
      case 'reiniciar': {
        const punto = partida(reproduccion.escena);
        return {
          ...reproduccion,
          ...punto,
          ...calcular(punto),
          sentido: 0,
          aviso: null,
          anteriores: [],
          moviendo: null,
        };
      }
      case 'deshacer':
        return deshacer(reproduccion);
      case 'ir':
      case 'adelante':
      case 'atras':
      case 'reproducir':
      case 'pausar':
      case 'latido':
      case 'actuar':
      case 'seguir':
        break;
    }
    if (esperaRespuesta(reproduccion)) return reproduccion;
    switch (orden.tipo) {
      case 'ir':
        return irA(reproduccion, orden.marca);
      case 'adelante':
        return irA(reproduccion, reproduccion.marca + 1);
      case 'atras':
        return irA(reproduccion, reproduccion.marca - 1);
      case 'reproducir':
        return reproducir(reproduccion, orden.sentido);
      case 'pausar':
        return irA(reproduccion, reproduccion.marca);
      case 'latido':
        return latir(reproduccion);
      case 'actuar':
        return actuar(reproduccion, orden.pista, orden.accion);
      case 'seguir':
        return seguir(reproduccion);
    }
  };

  return {
    ordenar,
    abrir: (id, { velocidad = 1, apuesta } = {}) => {
      const escena = escenarios.find((una) => una.id === id);
      if (escena === undefined) {
        throw new Error(`«${ficha.id}» no tiene ninguna escena que se llame «${id}»`);
      }
      const punto = partida(escena);
      return {
        escena,
        ...punto,
        ...calcular(punto),
        sentido: 0,
        velocidad,
        apuesta: escena.prediccion === undefined ? 'no-hay' : (apuesta ?? 'pendiente'),
        aviso: null,
        anteriores: [],
        moviendo: null,
      };
    },
  };
}
