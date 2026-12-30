/**
 * La tabla del colapso. En C++ no hay referencias a referencias, y sin embargo al poner `T = int&` en `T&&`
 * salen dos seguidas. La norma dice en qué se quedan: si alguna de las dos es `&`, en `&` ([dcl.ref] ¶6).
 */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { codigo } from '../comun/citas.ts';
import { deTipo, rellenar } from '../comun/huecos.ts';
import type { Biblioteca } from '../comun/huecos.ts';
import { entender } from '../comun/significado.ts';
import { analizar } from '../comun/analizador.ts';
import { escribirTipo, referenciaA } from '../comun/tipos.ts';
import type { Tipo } from '../comun/tipos.ts';
import { noProcede } from './modelo.ts';
import type { Colapsando, Maquina } from './modelo.ts';

const T: Tipo = { clase: 'parametro', nombre: 'T', deClase: false, cv: [] };
const ref = (valor: 'lvalue' | 'rvalue', a: Tipo): Tipo => ({ clase: 'referencia', valor, a });

/** Los parámetros de la tabla, una columna por cada uno. */
const COLUMNAS: readonly Tipo[] = [T, ref('lvalue', T), ref('rvalue', T)];
/** Lo que puede valer `T`, una fila por cada cosa. */
const filasDe = (tipo: Tipo): readonly Tipo[] => [tipo, ref('lvalue', tipo), ref('rvalue', tipo)];

/** Aquí no hay nombres que buscar: solo se pone un tipo dentro de otro. */
const SIN_NOMBRES: Biblioteca = { leerArgumento: () => null, resolver: () => null };

export interface Casilla {
  readonly vale: Tipo;
  readonly parametro: Tipo;
  readonly queda: Tipo;
}

const INT: Tipo = { clase: 'fundamental', nombre: 'int', cv: [] };

/** El tipo que escribió el lector, si se le puede hacer una referencia; o `null`. */
export function tipoDeLaTabla(texto: string): Tipo | null {
  const { declarados, errores } = entender(analizar(`using Suyo = ${texto};`, 'cpp'));
  const suyo = declarados.at(-1)?.lectura.tipo ?? null;
  if (errores.length > 0 || suyo === null) return null;
  const directo = suyo.clase === 'referencia' ? suyo.a : suyo;
  return referenciaA(directo, 'lvalue', 'cpp').ok ? directo : null;
}

export function casillasDe({ tipo }: Pick<Colapsando, 'tipo'>): readonly Casilla[] {
  // Si lo escrito no vale, la tabla se hace con `int`, y ella misma lo dice.
  return filasDe(tipoDeLaTabla(tipo) ?? INT).flatMap((vale) =>
    COLUMNAS.map((parametro) => {
      const puesto = rellenar(parametro, new Map([['T', deTipo(vale)]]), SIN_NOMBRES);
      if (!puesto.ok) throw new RangeError(`No se puede poner ${escribirTipo(vale)} en un parámetro`);
      return { vale, parametro, queda: puesto.tipo };
    }),
  );
}

const tipoEscrito = (tipo: Tipo): string => codigo(escribirTipo(tipo));
const signo = (tipo: Tipo): string =>
  tipo.clase === 'referencia' ? (tipo.valor === 'lvalue' ? '&' : '&&') : '';

/** ¿Se juntan aquí dos referencias? */
export const juntaDos = ({ vale, parametro }: Casilla): boolean =>
  vale.clase === 'referencia' && parametro.clase === 'referencia';

function contarCasilla(casilla: Casilla): string {
  const { vale, parametro, queda } = casilla;
  const inicio = `Con ${codigo(`T = ${escribirTipo(vale)}`)}, el parámetro ${tipoEscrito(parametro)} queda en ${tipoEscrito(queda)}.`;
  if (!juntaDos(casilla)) {
    if (parametro.clase !== 'referencia')
      return `${inicio} El parámetro no añade nada: es lo que valga \`T\`.`;
    return `${inicio} Solo hay una referencia, y se queda como está.`;
  }
  const [dentro, fuera] = [signo(vale), signo(parametro)];
  return signo(queda) === '&&'
    ? `${inicio} Se juntan dos \`&&\`, y es la única pareja que da \`&&\`.`
    : `${inicio} Se juntan \`${dentro}\` y \`${fuera}\`. Basta con que una sea \`&\` para que quede \`&\`.`;
}

function contarTabla(casillas: readonly Casilla[]): string {
  const dobles = casillas.filter(juntaDos);
  const conDos = dobles.filter(({ queda }) => signo(queda) === '&&').length;
  return `De las ${dobles.length} casillas en las que se juntan dos referencias, ${conDos === 1 ? 'solo una se queda' : `${conDos} se quedan`} en \`&&\`. Por eso un \`T&&\` puede acabar siendo un \`&\`, y un \`T&\` no puede acabar siendo un \`&&\`.`;
}

const TABLA = 'tabla';
const idDeCasilla = (cual: number): IdPieza => `casilla-${Math.floor(cual / 3) + 1}-${(cual % 3) + 1}`;
const numeroDeCasilla = (id: IdPieza): number => {
  const [, fila, columna] = /^casilla-([1-3])-([1-3])$/u.exec(id) ?? [];
  return fila === undefined || columna === undefined ? NaN : (Number(fila) - 1) * 3 + Number(columna) - 1;
};

const primeraTapada = ({ destapadas }: Colapsando): number | null => {
  const cual = Array.from({ length: 9 }, (_, numero) => numero).find(
    (numero) => !destapadas.includes(numero),
  );
  return cual ?? null;
};

const YA_ESTA = 'La tabla ya está entera. Cambia el tipo para empezar otra vez.';

function destapar(estado: Colapsando, cual: number) {
  const casillas = casillasDe(estado);
  const casilla = casillas[cual];
  if (casilla === undefined) return noProcede('Ahí no hay ninguna casilla.');
  if (estado.destapadas.includes(cual)) return noProcede(`Esa ya está: ${contarCasilla(casilla)}`);
  const destapadas = [...estado.destapadas, cual];
  const todas = destapadas.length === casillas.length;
  return {
    procede: true,
    estado: { ...estado, destapadas },
    texto: `${contarCasilla(casilla)}${todas ? ` ${contarTabla(casillas)}` : ''}`,
    tocadas: [idDeCasilla(cual), TABLA],
  } as const;
}

export const colapsando: Maquina<Colapsando> = {
  aplicar: (estado, accion) => {
    if (accion.tipo === 'elegir') return destapar(estado, numeroDeCasilla(accion.pieza));
    const siguiente = primeraTapada(estado);
    if (siguiente === null) return noProcede(YA_ESTA);
    if (accion.tipo === 'seguir') return destapar(estado, siguiente);
    const casillas = casillasDe(estado);
    const faltan = casillas.flatMap((_, cual) => (estado.destapadas.includes(cual) ? [] : [cual]));
    return {
      procede: true,
      estado: { ...estado, destapadas: [...estado.destapadas, ...faltan] },
      texto: contarTabla(casillas),
      tocadas: [TABLA, ...faltan.map(idDeCasilla)],
    };
  },
  siguiente: (estado) => {
    const cual = primeraTapada(estado);
    return cual === null ? null : { tipo: 'elegir', pieza: idDeCasilla(cual) };
  },
  describir: (accion, estado) => {
    if (accion.tipo === 'terminar') return 'Destapar toda la tabla';
    const cual = accion.tipo === 'elegir' ? numeroDeCasilla(accion.pieza) : primeraTapada(estado);
    const casilla = cual === null ? undefined : casillasDe(estado)[cual];
    return casilla === undefined
      ? 'Seguir con la tabla'
      : `Poner ${codigo(`T = ${escribirTipo(casilla.vale)}`)} en ${tipoEscrito(casilla.parametro)}`;
  },
  piezas: () => [TABLA],
  examinar: (estado, id) => {
    const casillas = casillasDe(estado);
    if (id === TABLA) return laTabla(estado, casillas);
    const cual = numeroDeCasilla(id);
    const casilla = casillas[cual];
    return casilla === undefined ? null : unaCasilla(estado, casilla, cual);
  },
};

function laTabla({ tipo, destapadas }: Colapsando, casillas: readonly Casilla[]): PiezaViva {
  return {
    id: TABLA,
    padre: null,
    nombre: 'La tabla de las referencias',
    valor: `${destapadas.length} de ${casillas.length} casillas destapadas`,
    explicacion: `Cada fila es lo que vale \`T\`, y cada columna, cómo se escribe el parámetro. En la casilla está el tipo que sale al poner una cosa dentro de la otra.${tipoDeLaTabla(tipo) === null ? ` A ${codigo(tipo)} no se le puede hacer una referencia, así que la tabla está hecha con \`int\`.` : ''}${destapadas.length === casillas.length ? ` ${contarTabla(casillas)}` : ''}`,
    categoria: 'norma',
    partes: casillas.map((_, cual) => idDeCasilla(cual)),
    relaciones: [],
  };
}

function unaCasilla({ destapadas }: Colapsando, casilla: Casilla, cual: number): PiezaViva {
  const destapada = destapadas.includes(cual);
  return {
    id: idDeCasilla(cual),
    padre: TABLA,
    nombre: `${tipoEscrito(casilla.parametro)} con ${codigo(`T = ${escribirTipo(casilla.vale)}`)}`,
    valor: destapada ? tipoEscrito(casilla.queda) : 'Tapada',
    explicacion: destapada
      ? `${contarCasilla(casilla)} Lo dice \`[dcl.ref]\` ¶6.`
      : 'Todavía no se ha puesto un tipo dentro del otro.',
    categoria: 'norma',
    partes: [],
    relaciones: [],
  };
}
