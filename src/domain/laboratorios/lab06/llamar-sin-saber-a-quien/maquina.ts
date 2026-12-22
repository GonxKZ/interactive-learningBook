/**
 * El procesador de cada franja: ejecuta las órdenes de su programa sobre su memoria, una por paso.
 *
 * No conoce los tipos. Lee la palabra que hay en una dirección, la guarda en un registro y salta a lo
 * que haya leído, así que si una tabla está mal hecha llega al sitio equivocado, como la máquina.
 */
import type { IdPieza } from '../../../compartido/identificadores.ts';
import { enteroDeOctetos, escribirDireccion, escribirNumero, realDeOctetos } from '../comun/bytes.ts';
import { areaDe, FIGURAS } from '../comun/figuras.ts';
import { leerPalabra } from './leer.ts';
import { nombreDeFuncion } from './nombres.ts';
import type { Dato, Suceso } from './sucesos.ts';
import { DESTINO } from './tipos.ts';
import type { Funcion, Lectura, Modo, Mundo, Orden, Palabra, Visita } from './tipos.ts';

/** Lo que cuesta averiguar a qué función hay que llamar. Leer los campos de la figura va aparte. */
export interface Cuenta {
  readonly lecturas: number;
  /** Cuántas de esas lecturas tienen que esperar a que llegue la anterior, contando la primera. */
  readonly cadena: number;
  readonly saltos: number;
  /** En cuántos bloques de memoria distintos se ha leído, contando los campos de la figura. */
  readonly bloques: number;
}

export const SIN_CUENTA: Cuenta = { lecturas: 0, cadena: 0, saltos: 0, bloques: 0 };

export interface Franja {
  readonly id: IdPieza;
  readonly nombre: string;
  readonly modo: Modo;
  readonly mundo: Mundo;
  /** El código que se está ejecutando y por qué orden va. */
  readonly funcion: IdPieza;
  readonly orden: number;
  readonly registros: Readonly<Record<string, number>>;
  readonly terminada: boolean;
  /** Los que ha dado en esta llamada. */
  readonly pasos: number;
  readonly areas: readonly number[];
  readonly suma: number;
  /** Cuántas veces se ha leído cada palabra y se ha entrado en cada función. */
  readonly veces: Readonly<Record<IdPieza, number>>;
  readonly tocados: readonly IdPieza[];
  readonly llamada: Cuenta;
  readonly total: Cuenta;
}

const direccionDeFuncion = ({ funciones }: Mundo, cual: IdPieza): number =>
  funciones.find(({ id }) => id === cual)?.direccion ?? 0;

/** Deja la franja delante de una figura, con los registros sin nada que sirva para la llamada nueva. */
export const empezarLlamada = (franja: Franja, visita: Visita): Franja => ({
  ...franja,
  funcion: visita.bucle,
  orden: 0,
  registros: { rip: direccionDeFuncion(franja.mundo, visita.bucle) },
  terminada: false,
  pasos: 0,
  tocados: [],
  llamada: SIN_CUENTA,
});

export const funcionActual = ({ mundo, funcion }: Franja): Funcion | undefined =>
  mundo.funciones.find(({ id }) => id === funcion);

export const ordenPendiente = (franja: Franja): Orden | undefined =>
  franja.terminada ? undefined : funcionActual(franja)?.ordenes[franja.orden];

const valorDe = (franja: Franja, visita: Visita, registro: string): number =>
  registro === 'elemento' ? visita.elemento : (franja.registros[registro] ?? 0);

const direccionDeLectura = (
  franja: Franja,
  visita: Visita,
  { base, indice, sumando, mas }: Lectura,
): number =>
  valorDe(franja, visita, base) +
  (indice === undefined ? 0 : 8 * valorDe(franja, visita, indice)) +
  (sumando === undefined ? 0 : valorDe(franja, visita, sumando)) +
  mas;

const palabraEn = ({ palabras }: Mundo, direccion: number): Palabra | undefined =>
  palabras.find((palabra) => palabra.direccion === direccion);

/** Lo que hay en una dirección: una función, un bloque o una palabra, que se nombra por su bloque. */
export function queHayEn(
  { mundo }: Pick<Franja, 'mundo'>,
  direccion: number,
): { readonly id: IdPieza; readonly nombre: string } | null {
  const { funciones, bloques, palabras } = mundo;
  const funcion = funciones.find((una) => una.direccion === direccion);
  if (funcion !== undefined) return { id: funcion.id, nombre: nombreDeFuncion(funcion) };
  const bloque = bloques.find((uno) => uno.direccion === direccion);
  if (bloque !== undefined) return { id: bloque.id, nombre: bloque.nombre };
  const palabra = palabras.find((una) => una.direccion === direccion);
  const contiene = bloques.find(({ id }) => id === palabra?.bloque);
  return palabra === undefined || contiene === undefined ? null : { id: palabra.id, nombre: contiene.nombre };
}

/** A qué apunta una palabra, con el nombre de esa parte aunque el objeto entero empiece en el mismo sitio. */
function nombreDelDestino({ mundo }: Franja, palabra: Palabra | undefined): string | undefined {
  const { bloques, funciones } = mundo;
  const funcion = funciones.find(({ id }) => id === palabra?.apunta);
  return funcion === undefined
    ? bloques.find(({ id }) => id === palabra?.apunta)?.nombre
    : nombreDeFuncion(funcion);
}

const sumarVeces = (veces: Franja['veces'], ids: readonly IdPieza[]): Franja['veces'] => {
  const nuevas: Record<IdPieza, number> = { ...veces };
  for (const id of ids) nuevas[id] = (nuevas[id] ?? 0) + 1;
  return nuevas;
};

function anotar(franja: Franja, cambios: Partial<Cuenta>, palabras: readonly Palabra[]): Partial<Franja> {
  const bloques = palabras.map(({ bloque }) => bloque).filter((bloque) => !franja.tocados.includes(bloque));
  const nuevos = [...new Set(bloques)];
  const suma = (cuenta: Cuenta): Cuenta => ({
    lecturas: cuenta.lecturas + (cambios.lecturas ?? 0),
    cadena: cuenta.cadena + (cambios.cadena ?? 0),
    saltos: cuenta.saltos + (cambios.saltos ?? 0),
    bloques: cuenta.bloques + nuevos.length,
  });
  return {
    llamada: suma(franja.llamada),
    total: suma(franja.total),
    pasos: franja.pasos + 1,
    tocados: [...franja.tocados, ...nuevos],
    veces: sumarVeces(
      franja.veces,
      palabras.map(({ id }) => id),
    ),
  };
}

const registroDe = (franja: Franja, registro: string): IdPieza => `${franja.id}/procesador/${registro}`;

/** Contando desde uno. Con una lista por tipo, cada bucle recorre la suya. */
const puestoEnSuLista = ({ mundo }: Franja, visita: Visita): number =>
  mundo.visitas.filter(({ bucle }) => bucle === visita.bucle).indexOf(visita) + 1;

function leer(franja: Franja, visita: Visita, orden: Extract<Orden, { tipo: 'leer' }>): Resultado {
  const leidas = orden.lecturas.map((lectura) => {
    const palabra = palabraEn(franja.mundo, direccionDeLectura(franja, visita, lectura));
    const valor = enteroDeOctetos(palabra?.octetos ?? []) * (lectura.escala ?? 1) + (lectura.suma ?? 0);
    return { lectura, palabra, valor };
  });
  const registros: Record<string, number> = { ...franja.registros, ...orden.valores };
  // Primero se lee todo y después se escribe: una lectura no ve lo que deja otra de la misma orden.
  for (const { lectura, valor } of leidas) {
    if (lectura.registro !== null) registros[lectura.registro] = valor;
  }
  for (const [destino, origen] of Object.entries(orden.copias ?? {}))
    registros[destino] = origen === 'elemento' ? visita.elemento : (registros[origen] ?? 0);
  const palabras = leidas.flatMap(({ palabra }) => (palabra === undefined ? [] : [palabra]));
  const cambiados = [
    ...Object.keys(orden.valores ?? {}),
    ...leidas.flatMap(({ lectura }) => lectura.registro ?? []),
    ...Object.keys(orden.copias ?? {}),
  ];
  return {
    franja: {
      ...franja,
      ...anotar(franja, { lecturas: leidas.length, cadena: 1 }, palabras),
      registros,
      orden: franja.orden + 1,
    },
    suceso: {
      tipo: 'lee',
      en: franja.nombre,
      piezas: [
        ...palabras.map(({ id }) => id),
        ...new Set(cambiados.map((registro) => registroDe(franja, registro))),
      ],
      idea: orden.idea,
      numero: puestoEnSuLista(franja, visita),
      figura: visita.figura.tipo,
      datos: leidas.map(({ lectura, palabra, valor }): Dato => ({
        registro: lectura.registro,
        valor: escribirDireccion(valor),
        palabra: palabra?.nombre ?? null,
        leido: palabra === undefined ? escribirNumero(0) : leerPalabra(palabra),
        lleva: nombreDelDestino(franja, palabra) ?? queHayEn(franja, valor)?.nombre ?? null,
      })),
    },
  };
}

function entrar(
  franja: Franja,
  direccion: number,
): {
  readonly funcion: Funcion | undefined;
  readonly cambios: Partial<Franja> & Pick<Franja, 'registros'>;
} {
  const funcion = franja.mundo.funciones.find((una) => una.direccion === direccion);
  const registros = { ...franja.registros, rip: direccion };
  return {
    funcion,
    cambios:
      funcion === undefined
        ? { terminada: true, registros }
        : { funcion: funcion.id, orden: 0, registros, veces: sumarVeces(franja.veces, [funcion.id]) },
  };
}

const NINGUNA = 'ninguna función';

type Salto = Extract<Orden, { tipo: 'saltar' }>;

/** A dónde va un salto: a la dirección que lleva escrita o a la que se acaba de leer. */
const direccionDeSalto = ({ registros }: Franja, { a }: Salto): number => a ?? registros[DESTINO] ?? 0;

function saltar(franja: Franja, orden: Salto): Resultado {
  const antes = { ...franja, registros: { ...franja.registros, ...orden.valores } };
  const { funcion, cambios } = entrar(antes, direccionDeSalto(franja, orden));
  return {
    franja: { ...franja, ...anotar(franja, { saltos: 1 }, []), ...cambios },
    suceso: {
      tipo: 'salta',
      en: franja.nombre,
      piezas: [
        ...Object.keys(orden.valores ?? {}).map((registro) => registroDe(franja, registro)),
        registroDe(franja, 'rip'),
        ...(funcion === undefined ? [] : [funcion.id]),
      ],
      funcion: funcion === undefined ? NINGUNA : nombreDeFuncion(funcion),
      papel: funcion?.papel ?? null,
      deja: Object.entries(orden.valores ?? {}).flatMap(([registro, valor]) => {
        const hay = queHayEn(franja, valor);
        return hay === null ? [] : [{ registro, lleva: hay.nombre }];
      }),
    },
  };
}

function restar(franja: Franja, { registro, cuanto, sigue }: Extract<Orden, { tipo: 'restar' }>): Resultado {
  const valor = (franja.registros[registro] ?? 0) - cuanto;
  const { funcion, cambios } = entrar(franja, sigue);
  return {
    franja: {
      ...franja,
      ...anotar(franja, { saltos: 1 }, []),
      ...cambios,
      registros: { ...franja.registros, ...cambios.registros, [registro]: valor },
    },
    suceso: {
      tipo: 'resta',
      en: franja.nombre,
      piezas: [
        registroDe(franja, registro),
        registroDe(franja, 'rip'),
        ...(funcion === undefined ? [] : [funcion.id]),
      ],
      cuanto,
      valor: escribirDireccion(valor),
      funcion: funcion === undefined ? NINGUNA : nombreDeFuncion(funcion),
    },
  };
}

function calcular(franja: Franja, visita: Visita, orden: Extract<Orden, { tipo: 'calcular' }>): Resultado {
  const base = valorDe(franja, visita, orden.base);
  const leidos = orden.campos.map(({ nombre, mas }) => {
    const palabra = palabraEn(franja.mundo, base + mas);
    const esSuyo = palabra?.papel === 'campo' && palabra.id.startsWith(`${visita.objeto}/`);
    return {
      palabra,
      campo: {
        nombre,
        valor: palabra === undefined ? 0 : realDeOctetos(palabra.octetos),
        enSuLugar: esSuyo ? null : (palabra?.nombre ?? 'memoria sin usar'),
      },
    };
  });
  const area = areaDe(
    orden.figura,
    leidos.map(({ campo }) => campo.valor),
  );
  const suma = franja.suma + area;
  const palabras = leidos.flatMap(({ palabra }) => (palabra === undefined ? [] : [palabra]));
  const funcion = funcionActual(franja);
  return {
    franja: {
      ...franja,
      ...anotar(franja, {}, palabras),
      terminada: true,
      areas: [...franja.areas, area],
      suma,
    },
    suceso: {
      tipo: 'calcula',
      en: franja.nombre,
      piezas: [...palabras.map(({ id }) => id), `${franja.id}/suma`],
      funcion: funcion === undefined ? NINGUNA : nombreDeFuncion(funcion),
      figura: orden.figura,
      enElBucle: funcion?.papel === 'bucle',
      campos: leidos.map(({ campo }) => campo),
      area,
      suma,
    },
  };
}

export interface Resultado {
  readonly franja: Franja;
  readonly suceso: Suceso;
}

/** Ejecuta la orden pendiente, o dice que la franja ya ha acabado esta llamada. */
export function ejecutar(franja: Franja, visita: Visita): Resultado {
  const orden = ordenPendiente(franja);
  switch (orden?.tipo) {
    case undefined:
      return { franja, suceso: { tipo: 'espera', en: franja.nombre } };
    case 'leer':
      return leer(franja, visita, orden);
    case 'saltar':
      return saltar(franja, orden);
    case 'restar':
      return restar(franja, orden);
    case 'calcular':
      return calcular(franja, visita, orden);
  }
}

/** Las piezas que se tocan en la orden pendiente: las palabras que lee o la función a la que va. */
export function piezasQueTocan(franja: Franja, visita: Visita): readonly IdPieza[] {
  const orden = ordenPendiente(franja);
  const enDireccion = (direccion: number): readonly IdPieza[] => {
    const palabra = palabraEn(franja.mundo, direccion);
    return palabra === undefined ? [] : [palabra.id];
  };
  const enFuncion = (direccion: number): readonly IdPieza[] =>
    franja.mundo.funciones.filter((una) => una.direccion === direccion).map(({ id }) => id);
  switch (orden?.tipo) {
    case undefined:
      return [];
    case 'leer':
      return orden.lecturas.flatMap((lectura) => enDireccion(direccionDeLectura(franja, visita, lectura)));
    case 'saltar':
      return enFuncion(direccionDeSalto(franja, orden));
    case 'restar':
      return [franja.funcion, ...enFuncion(orden.sigue)];
    case 'calcular':
      return orden.campos.flatMap(({ mas }) => enDireccion(valorDe(franja, visita, orden.base) + mas));
  }
}

/** El área que debería salir de cada figura, calculada sin pasar por la memoria. */
export const areaEsperada = ({ figura }: Visita): number =>
  areaDe(
    figura.tipo,
    FIGURAS[figura.tipo].campos.map((_, posicion) => figura.medidas[posicion] ?? 0),
  );
