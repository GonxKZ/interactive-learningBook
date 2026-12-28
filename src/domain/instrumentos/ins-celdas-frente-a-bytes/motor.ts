/** Sumarle 1 a un puntero y leer lo que señala, en un lenguaje de celdas y en uno de bytes con tipos. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { haCambiado } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Motor, PiezaViva, RelacionViva, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import { BYTES, MODOS, esDeB, leidoEn, letraDe, numeroEn } from './memoria.ts';
import type { Manera, Operacion } from './memoria.ts';

export interface Configuracion {
  readonly manera: Manera;
  /** El byte en el que empieza. En B tiene que ser par, porque se empieza en una celda. */
  readonly desde: number;
  /** Cuántos elementos se leen. */
  readonly cuantos: number;
}

export interface Estado extends Configuracion {
  /** Lo que guarda el puntero, en celdas o en bytes. */
  readonly puntero: number;
  /** En B, por qué letra va. */
  readonly letra: number;
  /** La celda en la que está esa letra, cuando ya se ha calculado. */
  readonly celda: number | null;
  /** La dirección en bytes que se le da a la máquina. En C es lo que guarda el puntero. */
  readonly direccion: number | null;
  /** La palabra que se acaba de leer, antes de separar la letra. */
  readonly palabra: number | null;
  readonly leidos: readonly string[];
  /** Las operaciones que se han hecho, de la primera a la última. */
  readonly hechas: readonly Operacion[];
}

export type Accion =
  | { readonly tipo: 'sigue' }
  | { readonly tipo: 'cambia-la-manera'; readonly manera: Manera }
  | { readonly tipo: 'cambia-el-principio'; readonly desde: number };

interface ConPiezas {
  readonly piezas: readonly IdPieza[];
}

export type Suceso =
  | ({ readonly tipo: 'reparte'; readonly letra: number; readonly celda: number } & ConPiezas)
  | ({ readonly tipo: 'escala'; readonly celda: number; readonly direccion: number } & ConPiezas)
  | ({ readonly tipo: 'lee'; readonly que: string; readonly direccion: number } & ConPiezas)
  | ({ readonly tipo: 'separa'; readonly que: string; readonly alta: boolean } & ConPiezas)
  | ({
      readonly tipo: 'avanza';
      readonly antes: number;
      readonly ahora: number;
      readonly deB: boolean;
      readonly letras: boolean;
    } & ConPiezas)
  | ({ readonly tipo: 'vuelve-a-empezar' } & ConPiezas)
  | { readonly tipo: 'ya-esta' };

const entre = (valor: number, minimo: number, maximo: number): number =>
  Number.isFinite(valor) ? Math.min(maximo, Math.max(minimo, Math.trunc(valor))) : minimo;

function empezar({ manera, desde, cuantos }: Configuracion): Estado {
  const { ocupa } = MODOS[manera];
  const libre = entre(desde, 0, BYTES.length - 16);
  // Una celda empieza en un byte par. Lo que mide más, donde pueda ir en x86-64.
  const paso = esDeB(manera) ? 2 : ocupa === 16 ? 2 : ocupa;
  const principio = libre - (libre % paso);
  const puntero = esDeB(manera) ? principio / 2 : principio;
  return {
    manera,
    desde: principio,
    cuantos: entre(cuantos, 1, Math.floor((BYTES.length - principio) / ocupa)),
    puntero,
    letra: 0,
    celda: null,
    direccion: esDeB(manera) ? null : puntero,
    palabra: null,
    leidos: [],
    hechas: [],
  };
}

/** La operación que toca, o nada si ya se ha leído todo y se ha pasado del último. */
export function laQueToca({ manera, cuantos, hechas }: Estado): Operacion | null {
  const { operaciones } = MODOS[manera];
  const vuelta = Math.floor(hechas.length / operaciones.length);
  return vuelta < cuantos ? (operaciones[hechas.length % operaciones.length] ?? null) : null;
}

/** El byte por el que va, lo sepa ya la máquina o no. */
export const byteDe = ({ manera, puntero, letra }: Estado): number =>
  manera === 'b-letra' ? puntero * 2 + letra : esDeB(manera) ? puntero * 2 : puntero;

const SUELTA = { padre: null, partes: [], relaciones: [] };

/** A un byte de la memoria. Detrás del último no hay nada a lo que apuntar. */
const apuntaA = (byte: number | null, explicacion: string): readonly RelacionViva[] =>
  byte === null || byte >= BYTES.length ? [] : [{ tipo: 'apunta', hacia: `memoria/${byte}`, explicacion }];

const QUE_HACE: Readonly<Record<Operacion, string>> = {
  reparte: 'mirar en qué celda está la letra',
  escala: 'pasar de celda a byte',
  lee: 'leer',
  separa: 'quedarse con media palabra',
  avanza: 'pasar al siguiente',
};

function examinar(estado: Estado, id: string): PiezaViva | null {
  const { manera, puntero, letra, direccion, palabra, leidos, hechas } = estado;
  const modo = MODOS[manera];
  const deB = esDeB(manera);
  const cual = /^memoria\/(0|[1-9]\d*)$/u.exec(id)?.[1];
  if (cual !== undefined) {
    const byte = Number(cual);
    const valor = BYTES[byte];
    if (valor === undefined) return null;
    const aqui = byteDe(estado);
    const suyo = byte >= aqui && byte < aqui + modo.ocupa;
    return {
      ...SUELTA,
      id: `memoria/${byte}`,
      padre: 'memoria',
      nombre: `Byte ${byte}`,
      valor: letraDe(valor),
      explicacion: `${
        deB
          ? `Es ${byte % 2 === 0 ? 'la mitad baja' : 'la mitad alta'} de la celda ${Math.floor(byte / 2)}.`
          : 'Tiene su propia dirección.'
      } ${suyo ? 'Es parte de lo que señala el puntero ahora.' : 'El puntero no lo señala ahora.'}`,
    };
  }
  switch (id) {
    case 'puntero':
      return {
        ...SUELTA,
        id,
        nombre: 'El puntero',
        ingles: 'pointer',
        valor: manera === 'b-letra' ? `\`p\` vale ${puntero}, \`i\` vale ${letra}` : `\`p\` vale ${puntero}`,
        explicacion: deB
          ? `\`${modo.declaracion}\` Guarda el número de una celda. Nadie sabe que es un puntero, y la declaración no lo dice.`
          : `\`${modo.declaracion}\` Guarda el número de un byte, y su declaración dice qué hay allí.`,
        relaciones: [
          ...apuntaA(byteDe(estado), `Al byte ${byteDe(estado)}.`),
          deB
            ? {
                tipo: 'transforma',
                hacia: 'direccion',
                explicacion: 'Hay que multiplicarlo por 2 cada vez que se va a leer.',
              }
            : { tipo: 'equivale', hacia: 'direccion', explicacion: 'Es el mismo número.' },
        ],
      };
    case 'tipo':
      return {
        ...SUELTA,
        id,
        nombre: 'Lo que suma sumar 1',
        valor:
          manera === 'b-letra'
            ? '1 letra'
            : deB
              ? '1 celda'
              : `${modo.salto} ${modo.salto === 1 ? 'byte' : 'bytes'}`,
        explicacion:
          manera === 'b-letra'
            ? 'El 1 se le suma a `i`, que cuenta letras. `p` no se mueve de la celda en la que empieza el nombre.'
            : deB
              ? 'La suma es la de cualquier número. Como las celdas se cuentan de una en una, la siguiente es la buena.'
              : 'El compilador mira el tipo y multiplica el 1 por lo que mide un elemento, antes de que el programa se ejecute.',
        relaciones: [{ tipo: 'controla', hacia: 'puntero', explicacion: 'Decide a dónde va.' }],
      };
    case 'direccion':
      return {
        ...SUELTA,
        id,
        nombre: 'La dirección para la máquina',
        valor: direccion === null ? 'sin calcular' : `byte ${direccion}`,
        explicacion: deB
          ? 'La máquina cuenta en bytes. En cada acceso hay que multiplicar por 2 el número de la celda.'
          : 'Es lo mismo que guarda el puntero. No hay nada que calcular.',
        relaciones: apuntaA(direccion, 'Es el primer byte de lo que se lee.'),
      };
    case 'leido':
      return {
        ...SUELTA,
        id,
        nombre: 'Lo leído',
        valor:
          leidos.length > 0
            ? leidos.join(', ')
            : palabra === null
              ? 'nada todavía'
              : `la palabra ${palabra}, sin separar`,
        explicacion:
          manera === 'int'
            ? 'En estos cuatro bytes hay un número de dos y dos letras. Se leen como un solo número, y nadie se queja.'
            : 'En el orden en que se ha leído.',
      };
    case 'hechas':
      return {
        ...SUELTA,
        id,
        nombre: 'Lo que se ha hecho',
        valor: `${hechas.length} ${hechas.length === 1 ? 'operación' : 'operaciones'}`,
        explicacion: `Para cada elemento, ${modo.operaciones.map((una) => QUE_HACE[una]).join(', ')}.`,
      };
    case 'memoria':
      return {
        ...SUELTA,
        id,
        nombre: 'La memoria',
        valor: `${BYTES.length} bytes`,
        explicacion: deB
          ? 'Para B son 16 celdas de 16 bits, numeradas desde 0.'
          : 'Para C son bytes. De cuántos en cuántos se leen lo dice el tipo.',
        partes: BYTES.map((_, byte) => `memoria/${byte}`),
      };
    default:
      return null;
  }
}

const RAICES: readonly IdPieza[] = ['puntero', 'tipo', 'direccion', 'memoria', 'leido', 'hechas'];

const todas = (estado: Estado): readonly IdPieza[] =>
  RAICES.flatMap((id) => [id, ...(examinar(estado, id)?.partes ?? [])]);

const cambiadas = (antes: Estado, ahora: Estado): readonly IdPieza[] =>
  todas(ahora).filter((id) => haCambiado(examinar(antes, id), examinar(ahora, id)));

function hacer(estado: Estado, operacion: Operacion): Estado {
  const { manera, puntero, letra, celda, direccion, palabra, leidos } = estado;
  const hechas = [...estado.hechas, operacion];
  const donde = direccion ?? byteDe(estado);
  switch (operacion) {
    case 'reparte':
      return { ...estado, hechas, celda: puntero + Math.floor(letra / 2) };
    case 'escala':
      return { ...estado, hechas, direccion: (celda ?? puntero) * 2 };
    case 'lee':
      return manera === 'b-letra'
        ? { ...estado, hechas, palabra: numeroEn(donde, 2) }
        : { ...estado, hechas, leidos: [...leidos, leidoEn(manera, donde)] };
    case 'separa': {
      const media = letra % 2 === 0 ? (palabra ?? 0) % 256 : Math.floor((palabra ?? 0) / 256);
      return { ...estado, hechas, palabra: null, leidos: [...leidos, letraDe(media)] };
    }
    case 'avanza': {
      if (manera === 'b-letra') return { ...estado, hechas, letra: letra + 1, celda: null, direccion: null };
      const siguiente = puntero + MODOS[manera].salto;
      return { ...estado, hechas, puntero: siguiente, direccion: esDeB(manera) ? null : siguiente };
    }
  }
}

function contar(antes: Estado, ahora: Estado, operacion: Operacion): Suceso {
  const piezas = cambiadas(antes, ahora);
  const direccion = antes.direccion ?? byteDe(antes);
  switch (operacion) {
    case 'reparte':
      return { tipo: 'reparte', letra: antes.letra, celda: ahora.celda ?? 0, piezas };
    case 'escala':
      return {
        tipo: 'escala',
        celda: antes.celda ?? antes.puntero,
        direccion: ahora.direccion ?? 0,
        piezas,
      };
    case 'lee':
      return {
        tipo: 'lee',
        que: antes.manera === 'b-letra' ? `la palabra ${ahora.palabra ?? 0}` : (ahora.leidos.at(-1) ?? ''),
        direccion,
        piezas,
      };
    case 'separa':
      return { tipo: 'separa', que: ahora.leidos.at(-1) ?? '', alta: antes.letra % 2 === 1, piezas };
    case 'avanza': {
      const letras = antes.manera === 'b-letra';
      return {
        tipo: 'avanza',
        antes: letras ? antes.letra : antes.puntero,
        ahora: letras ? ahora.letra : ahora.puntero,
        deB: esDeB(antes.manera),
        letras,
        piezas,
      };
    }
  }
}

function seguir(estado: Estado): Transicion<Estado, Suceso> {
  const operacion = laQueToca(estado);
  if (operacion === null) return { estado, sucesos: [{ tipo: 'ya-esta' }] };
  const siguiente = hacer(estado, operacion);
  return { estado: siguiente, sucesos: [contar(estado, siguiente, operacion)] };
}

function volverAEmpezar(estado: Estado, nueva: Partial<Configuracion>): Transicion<Estado, Suceso> {
  const siguiente = empezar({ ...estado, ...nueva });
  return {
    estado: siguiente,
    sucesos: [{ tipo: 'vuelve-a-empezar', piezas: cambiadas(estado, siguiente) }],
  };
}

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-celdas-frente-a-bytes',
  iniciar: empezar,
  reducir: (estado, accion) => {
    switch (accion.tipo) {
      case 'sigue':
        return seguir(estado);
      case 'cambia-la-manera':
        return volverAEmpezar(estado, { manera: accion.manera });
      case 'cambia-el-principio':
        return volverAEmpezar(estado, { desde: accion.desde });
    }
  },
  siguiente: (estado) => (laQueToca(estado) === null ? null : { tipo: 'sigue' }),
  describir: (accion, estado) => {
    switch (accion.tipo) {
      case 'cambia-la-manera':
        return `Pasa a ${MODOS[accion.manera].titulo}`;
      case 'cambia-el-principio':
        return `Empieza en el byte ${empezar({ ...estado, desde: accion.desde }).desde}`;
      case 'sigue': {
        const operacion = laQueToca(estado);
        return operacion === null ? 'No queda nada que leer' : `Toca ${QUE_HACE[operacion]}`;
      }
    }
  },
  narrar: (suceso) => {
    switch (suceso.tipo) {
      case 'reparte':
        return {
          texto: `La letra ${suceso.letra} está en la celda ${suceso.celda}, porque en cada una caben dos.`,
          piezas: suceso.piezas,
        };
      case 'escala':
        return {
          texto: `La celda ${suceso.celda} empieza en el byte ${suceso.direccion}. Hay que calcularlo para poder leer.`,
          piezas: suceso.piezas,
        };
      case 'lee':
        return { texto: `En el byte ${suceso.direccion} se lee ${suceso.que}.`, piezas: suceso.piezas };
      case 'separa':
        return {
          texto: `De la palabra se toma la mitad ${suceso.alta ? 'alta' : 'baja'}, que es ${suceso.que}.`,
          piezas: suceso.piezas,
        };
      case 'avanza':
        return {
          texto: suceso.letras
            ? `\`i\` pasa de ${suceso.antes} a ${suceso.ahora}.`
            : suceso.deB
              ? `\`p + 1\` es la celda ${suceso.ahora}.`
              : `\`p + 1\` pasa del byte ${suceso.antes} al ${suceso.ahora}.`,
          piezas: suceso.piezas,
        };
      case 'vuelve-a-empezar':
        return { texto: 'El puntero vuelve al principio.', piezas: suceso.piezas };
      case 'ya-esta':
        return { texto: 'Ya se ha leído todo lo que se pedía.' };
    }
  },
  piezas: () => RAICES,
  examinar,
  invariantes: [
    {
      nombre: 'el puntero no se sale de la memoria más que para quedarse justo detrás',
      seCumple: (estado) => byteDe(estado) <= BYTES.length,
    },
    {
      nombre: 'lo que guarda el puntero es lo que usa la máquina',
      seCumple: ({ puntero, direccion }) => direccion === puntero,
      exigible: ({ manera }) => !esDeB(manera),
    },
  ],
};
