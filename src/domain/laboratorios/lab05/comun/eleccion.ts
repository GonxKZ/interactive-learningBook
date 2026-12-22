/**
 * Cuál de varias plantillas se queda con la llamada: entre las que se pueden llamar, la que mejor recibe los
 * argumentos y, si empatan, la más concreta ([over.match.best.general] ¶2).
 *
 * «Más concreta» tiene una prueba: si el molde de una encaja sobre los parámetros de la otra y al revés no,
 * la segunda es la más concreta. `T*` admite menos cosas que `T`, así que gana.
 */
import { comparar } from './conversiones.ts';
import type { Deduccion } from './deduccion.ts';
import { mismoValor, rellenar } from './huecos.ts';
import type { Valor } from './huecos.ts';
import type { Molde } from './moldes.ts';
import { dondeChoca, respuestasDe, superponer } from './superponer.ts';
import { Taller } from './taller.ts';
import { cvDe, escribirTipo, sinCv } from './tipos.ts';
import type { Tipo } from './tipos.ts';

export type EleccionDeMolde =
  | { readonly clase: 'una'; readonly cual: number; readonly porque: string; readonly regla: string }
  | { readonly clase: 'ninguna' }
  | { readonly clase: 'ambigua'; readonly entre: readonly number[] }
  | { readonly clase: 'limite'; readonly mensaje: string };

/** Negativo si gana la primera, positivo si gana la segunda, 0 si empatan. */
interface Duelo {
  readonly quien: number;
  readonly porque: string;
  readonly regla: string;
}

const REGLA = '[over.match.best.general]';

/** La primera regla que distingue a las dos, o `null` si ninguna las distingue. */
function enfrentar(una: Deduccion, otra: Deduccion, dados: number, taller: Taller): Duelo | null {
  const cuentas = una.llegadas.map((suya, posicion) => {
    const rival = otra.llegadas[posicion];
    return rival === undefined ? 0 : comparar(suya, rival);
  });
  const [gana, pierde] = [cuentas.some((cuenta) => cuenta < 0), cuentas.some((cuenta) => cuenta > 0)];
  if (gana && pierde) return null;
  if (gana || pierde)
    return { quien: gana ? -1 : 1, porque: 'Recibe el argumento con menos cambios.', regla: `${REGLA} ¶2.1` };
  const [a, b] = [una.molde, otra.molde];
  if ((a.huecos.length === 0) !== (b.huecos.length === 0))
    return {
      quien: a.huecos.length === 0 ? -1 : 1,
      porque: 'Reciben el argumento igual de bien, y esta no es una plantilla.',
      regla: `${REGLA} ¶2.4`,
    };
  if (a.huecos.length > 0) {
    const suya = esAlMenosTanConcreta(a, b, dados, taller);
    const deLaOtra = esAlMenosTanConcreta(b, a, dados, taller);
    if (suya !== deLaOtra)
      return {
        quien: suya ? -1 : 1,
        porque: 'Reciben el argumento igual de bien, y esta es más concreta: su molde admite menos tipos.',
        regla: `${REGLA} ¶2.5`,
      };
    if (suya && mismosMoldes(a, b, taller)) {
      if (a.exigencias.length === 0 && b.exigencias.length > 0) return masExigente(1);
      if (b.exigencias.length === 0 && a.exigencias.length > 0) return masExigente(-1);
    }
  }
  for (const [origen, porque, parrafo] of ORIGENES) {
    if ((a.origen === origen) !== (b.origen === origen))
      return { quien: a.origen === origen ? -1 : 1, porque, regla: `${REGLA} ${parrafo}` };
  }
  return null;
}

/**
 * ¿Tienen los mismos huecos y los mismos parámetros? Si no, da igual lo que exija cada uno: `T` y `T&&` no se
 * comparan por sus condiciones ([temp.func.order] ¶6.4).
 */
function mismosMoldes(uno: Molde, otro: Molde, taller: Taller): boolean {
  if (uno.huecos.length !== otro.huecos.length || uno.parametros.length !== otro.parametros.length)
    return false;
  const comunes = (molde: Molde): readonly string[] => {
    const valores = new Map(
      molde.huecos.map(({ nombre, forma }, posicion): [string, Valor] => [
        nombre,
        forma === 'valor'
          ? { clase: 'numero', numero: NUMERO_INVENTADO + posicion }
          : {
              clase: 'tipo',
              tipo: { clase: 'nombrado', nombre: unico(posicion), clave: null, completo: true, cv: [] },
            },
      ]),
    );
    const biblioteca = { leerArgumento: taller.leerCon(molde.huecos), resolver: taller.resolver };
    return molde.parametros.map(({ tipo, paquete }) => {
      const relleno = rellenar(tipo, valores, biblioteca);
      return `${escribirTipo(relleno.ok ? relleno.tipo : tipo)}${paquete ? '...' : ''}`;
    });
  };
  const [suyos, deLaOtra] = [comunes(uno), comunes(otro)];
  return suyos.every((tipo, posicion) => tipo === deLaOtra[posicion]);
}

const masExigente = (quien: number): Duelo => ({
  quien,
  porque: 'Los dos moldes son iguales, y este además exige algo.',
  regla: '[temp.func.order] ¶6',
});

const ORIGENES = [
  ['guia', 'Empata con otra, y a esta la ha escrito alguien a mano: es una guía de deducción.', '¶2.10'],
  ['copia', 'Empata con otra, y esta es la que copia lo que ya es una caja.', '¶2.11'],
] as const;

export function elegirMolde(
  candidatas: readonly Deduccion[],
  dados: number,
  taller: Taller,
): EleccionDeMolde {
  const limite = candidatas.find(({ fallo }) => fallo?.clase === 'limite');
  if (limite?.fallo !== undefined && limite.fallo !== null)
    return { clase: 'limite', mensaje: limite.fallo.mensaje };
  const viables = candidatas.flatMap(({ fallo }, cual) => (fallo === null ? [cual] : []));
  const [sola, ...otras] = viables;
  if (sola === undefined) return { clase: 'ninguna' };
  if (otras.length === 0)
    return {
      clase: 'una',
      cual: sola,
      porque: candidatas.length === 1 ? 'Es la única.' : 'Es la única que se puede llamar.',
      regla: '[over.match.viable] ¶1',
    };
  const duelo = (i: number, j: number): Duelo | null => {
    const [una, otra] = [candidatas[i], candidatas[j]];
    return una === undefined || otra === undefined ? null : enfrentar(una, otra, dados, taller);
  };
  for (const una of viables) {
    const duelos = viables.filter((otra) => otra !== una).map((otra) => duelo(una, otra));
    const decide = duelos.at(-1);
    if (duelos.every((uno) => uno !== null && uno.quien < 0) && decide !== undefined && decide !== null)
      return { clase: 'una', cual: una, porque: decide.porque, regla: decide.regla };
  }
  const conCondiciones = viables.filter((cual) => (candidatas[cual]?.molde.exigencias.length ?? 0) > 0);
  if (conCondiciones.length > 1)
    return {
      clase: 'limite',
      mensaje: 'Esta mesa no compara las condiciones de dos plantillas para ver cuál pide más.',
    };
  return { clase: 'ambigua', entre: viables };
}

// ─── Cuál es más concreta ───────────────────────────────────────────────────────────────────────

/** Un tipo que no se parece a ningún otro, para ponerlo en el hueco de una plantilla ([temp.func.order] ¶3). */
const unico = (posicion: number): string => `tipo_inventado_${posicion + 1}`;
const NUMERO_INVENTADO = 918_273;

type Respuestas = ReturnType<typeof respuestasDe>;

/**
 * Pone el molde de `otra` encima de los parámetros de `una`, con un tipo inventado en cada hueco de esta. De
 * cada parámetro da lo que contesta cada hueco, o `null` si no encaja.
 */
function ponerEncima(una: Molde, otra: Molde, taller: Taller): (posicion: number) => Respuestas | null {
  const inventados = una.huecos.map((_, posicion) => `struct ${unico(posicion)};`).join(' ');
  const suTaller = new Taller(`${taller.analisis.texto}\n${inventados}`);
  const inventado = new Map(
    una.huecos.map(({ nombre, forma }, posicion): [string, Valor] => {
      const propio: Valor =
        forma === 'valor'
          ? { clase: 'numero', numero: NUMERO_INVENTADO + posicion }
          : {
              clase: 'tipo',
              tipo: { clase: 'nombrado', nombre: unico(posicion), clave: 'struct', completo: false, cv: [] },
            };
      return [nombre, propio];
    }),
  );
  /** En `std::tuple<Ts...>` el paquete va entero. En `Ts... xs`, cada parámetro lleva uno de los suyos. */
  const enteros = new Map(
    una.huecos.flatMap(({ nombre, paquete }): [string, Valor][] => {
      const propio = inventado.get(nombre);
      if (propio === undefined) return [];
      return [[nombre, paquete ? { clase: 'lista', valores: [propio] } : propio]];
    }),
  );
  const tablero = {
    huecos: new Map(otra.huecos.map((hueco) => [hueco.nombre, hueco])),
    leerArgumento: suTaller.leerCon(otra.huecos),
  };
  const biblioteca = { leerArgumento: suTaller.leerCon(una.huecos), resolver: suTaller.resolver };
  return (posicion) => {
    const [suyo, molde] = [elDe(una, posicion), elDe(otra, posicion)];
    if (suyo === undefined || molde === undefined) return null;
    // Un paquete puede traer cualquier número de cosas: sobre un parámetro suelto no encaja.
    if (suyo.paquete && !molde.paquete) return null;
    const relleno = rellenar(suyo.tipo, suyo.paquete ? inventado : enteros, biblioteca);
    if (!relleno.ok) return null;
    const puesta = superponer(sinAdornos(molde.tipo), sinAdornos(relleno.tipo), tablero, true);
    return dondeChoca(puesta) === null ? respuestasDe(puesta) : null;
  };
}

/**
 * ¿Encaja el molde de `otra` sobre los parámetros de `una`? Entonces todo lo que admite `una` lo admite `otra`,
 * y `una` es al menos tan concreta ([temp.deduct.partial] ¶10).
 */
function esAlMenosTanConcreta(una: Molde, otra: Molde, dados: number, taller: Taller): boolean {
  const [encima, alReves] = [ponerEncima(una, otra, taller), ponerEncima(otra, una, taller)];
  const dichos = new Map<string, Valor>();
  for (let posicion = 0; posicion < dados; posicion += 1) {
    const respuestas = encima(posicion);
    if (respuestas === null) return false;
    for (const { hueco, valor } of respuestas) {
      const sitio = elDe(otra, posicion)?.paquete === true ? `${hueco} ${posicion}` : hueco;
      const anterior = dichos.get(sitio);
      if (anterior !== undefined && !mismoValor(anterior, valor)) return false;
      dichos.set(sitio, valor);
    }
    // Solo si encajan los dos, uno sobre otro, se mira en qué se distinguen por fuera (¶9).
    if (alReves(posicion) !== null && pierdePorLaReferencia(elDe(una, posicion), elDe(otra, posicion)))
      return false;
  }
  // Con un paquete de más, y siendo iguales en lo demás, es menos concreta (¶11).
  const conPaquete = ({ parametros }: Molde): boolean => parametros.at(-1)?.paquete === true;
  return !(conPaquete(una) && !conPaquete(otra));
}

type Parametro = Molde['parametros'][number];

const elDe = ({ parametros }: Molde, posicion: number): Parametro | undefined => {
  const ultimo = parametros.at(-1);
  return parametros[posicion] ?? (ultimo?.paquete === true ? ultimo : undefined);
};

/** Sin la referencia ni los calificadores de fuera ([temp.deduct.partial] ¶5 y ¶7). */
const sinAdornos = (tipo: Tipo): Tipo => sinCv(tipo.clase === 'referencia' ? tipo.a : tipo);

/**
 * Entre dos referencias que por dentro piden lo mismo, `&` es más concreta que `&&`, y la que lleva más `const`,
 * más que la otra ([temp.deduct.partial] ¶9). Aquí se pregunta si la que pierde es la primera.
 */
function pierdePorLaReferencia(una: Parametro | undefined, otra: Parametro | undefined): boolean {
  const [suyo, molde] = [una?.tipo, otra?.tipo];
  if (suyo?.clase !== 'referencia' || molde?.clase !== 'referencia') return false;
  if (molde.valor !== suyo.valor) return molde.valor === 'lvalue';
  const [deAqui, deAlla] = [cvDe(suyo.a), cvDe(molde.a)];
  return deAlla.length > deAqui.length && deAqui.every((cual) => deAlla.includes(cual));
}
