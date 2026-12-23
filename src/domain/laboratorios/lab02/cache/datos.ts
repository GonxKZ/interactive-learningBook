/**
 * Los datos que hay en cada copia de cada línea, y en la memoria.
 *
 * `comun/cache.ts` dice qué línea está dónde, pero no qué contiene. Aquí se siguen sus sucesos y se mueven
 * los valores con ellos: así se ve que la memoria se queda vieja mientras la caché tiene la última versión, y
 * se comprueba que ninguna lectura recibe un dato pasado.
 */
import type { SucesoDeCache } from '../comun/cache.ts';
import type { ProgramaPreparado } from './programas.ts';

export interface CopiaDeLinea {
  readonly linea: number;
  /** El valor de cada dato de la línea, en orden de dirección. */
  readonly valores: readonly number[];
}

/** Una línea que ha salido de un sitio y aún no ha llegado a otro. */
export interface Viaje {
  readonly linea: number;
  /** El nivel del que sale. */
  readonly desde: number;
  readonly sentido: 'sube' | 'baja';
  /** `null` en los datos que no viajan: una escritura que pasa de largo lleva solo lo que se escribe. */
  readonly valores: readonly (number | null)[];
}

export interface Datos {
  readonly memoria: readonly number[];
  /** Las copias de cada nivel, por número de línea. */
  readonly copias: readonly (readonly CopiaDeLinea[])[];
  readonly viajes: readonly Viaje[];
}

/** Lo que el núcleo escribe: qué dato y qué valor. */
export interface Escrito {
  readonly celda: number;
  readonly valor: number;
}

/** Los datos del programa que caen en cada línea, por su posición en `celdas`. */
export type DatosPorLinea = ReadonlyMap<number, readonly number[]>;

const repartos = new WeakMap<ProgramaPreparado, Map<number, DatosPorLinea>>();

export function datosPorLinea(programa: ProgramaPreparado, bytesPorLinea: number): DatosPorLinea {
  const delPrograma = repartos.get(programa) ?? new Map<number, DatosPorLinea>();
  repartos.set(programa, delPrograma);
  const conocido = delPrograma.get(bytesPorLinea);
  if (conocido !== undefined) return conocido;
  const reparto = new Map<number, number[]>();
  programa.celdas.forEach(({ direccion }, celda) => {
    const linea = Math.floor(direccion / bytesPorLinea);
    const deLaLinea = reparto.get(linea) ?? [];
    deLaLinea.push(celda);
    reparto.set(linea, deLaLinea);
  });
  delPrograma.set(bytesPorLinea, reparto);
  return reparto;
}

export function datosIniciales({ celdas }: ProgramaPreparado, niveles: number): Datos {
  return {
    memoria: celdas.map(({ valor }) => valor),
    copias: Array.from({ length: niveles }, () => []),
    viajes: [],
  };
}

export function copiaDe({ copias }: Datos, nivel: number, linea: number): CopiaDeLinea | null {
  return copias[nivel]?.find((copia) => copia.linea === linea) ?? null;
}

const esElMismo =
  (linea: number, desde: number, sentido: Viaje['sentido']) =>
  (viaje: Viaje): boolean =>
    viaje.linea === linea && viaje.desde === desde && viaje.sentido === sentido;

const ponerCopia = (datos: Datos, nivel: number, copia: CopiaDeLinea): Datos => ({
  ...datos,
  copias: datos.copias.map((delNivel, indice) =>
    indice === nivel
      ? [...delNivel.filter(({ linea }) => linea !== copia.linea), copia].sort((a, b) => a.linea - b.linea)
      : delNivel,
  ),
});

const quitarCopia = (datos: Datos, nivel: number, linea: number): Datos => ({
  ...datos,
  copias: datos.copias.map((delNivel, indice) =>
    indice === nivel ? delNivel.filter((copia) => copia.linea !== linea) : delNivel,
  ),
});

const salir = (datos: Datos, viaje: Viaje): Datos => ({
  ...datos,
  viajes: [
    ...datos.viajes.filter((otro) => !esElMismo(viaje.linea, viaje.desde, viaje.sentido)(otro)),
    viaje,
  ],
});

/** Quita un viaje que ha llegado y dice qué llevaba. */
function llegar(
  datos: Datos,
  linea: number,
  desde: number,
  sentido: Viaje['sentido'],
): { readonly datos: Datos; readonly valores: readonly (number | null)[] } {
  const buscado = esElMismo(linea, desde, sentido);
  return {
    datos: { ...datos, viajes: datos.viajes.filter((viaje) => !buscado(viaje)) },
    valores: datos.viajes.find(buscado)?.valores ?? [],
  };
}

const encima = (valores: readonly number[], nuevos: readonly (number | null)[]): number[] =>
  valores.map((valor, posicion) => nuevos[posicion] ?? valor);

/** Mueve los valores que mueve un suceso de la caché. `escrito` es lo que el núcleo quiere escribir. */
export function seguirDatos(
  datos: Datos,
  suceso: SucesoDeCache,
  reparto: DatosPorLinea,
  escrito: Escrito | null,
): Datos {
  const celdasDe = (linea: number): readonly number[] => reparto.get(linea) ?? [];
  const enMemoria = (linea: number): number[] => celdasDe(linea).map((celda) => datos.memoria[celda] ?? 0);
  const valoresDe = (nivel: number, linea: number): readonly number[] =>
    copiaDe(datos, nivel, linea)?.valores ?? enMemoria(linea);
  const delNucleo = (linea: number): (number | null)[] =>
    celdasDe(linea).map((celda) => (celda === escrito?.celda ? escrito.valor : null));

  switch (suceso.tipo) {
    case 'consulta': {
      const { nivel, linea, via, para } = suceso;
      if (via === null || para !== 'leer') return datos;
      return salir(datos, { linea, desde: nivel, sentido: 'sube', valores: valoresDe(nivel, linea) });
    }
    case 'subida': {
      const { nivel, linea } = suceso;
      const valores = valoresDe(nivel, linea);
      return salir(quitarCopia(datos, nivel, linea), { linea, desde: nivel, sentido: 'sube', valores });
    }
    case 'invalidacion': {
      // Lo que haya escrito el nivel de encima se va con la línea que echa el de abajo.
      const { nivel, linea, por, sucia } = suceso;
      const sinLaCopia = quitarCopia(datos, nivel, linea);
      if (!sucia) return sinLaCopia;
      return salir(sinLaCopia, { linea, desde: por, sentido: 'baja', valores: valoresDe(nivel, linea) });
    }
    case 'expulsion': {
      const { nivel, linea } = suceso;
      const rescatado = datos.viajes.find(esElMismo(linea, nivel, 'baja'));
      const valores = rescatado?.valores ?? valoresDe(nivel, linea);
      return salir(quitarCopia(datos, nivel, linea), { linea, desde: nivel, sentido: 'baja', valores });
    }
    case 'relleno': {
      const { nivel, linea, desde } = suceso;
      const llegada =
        desde === 'memoria'
          ? { datos, valores: enMemoria(linea) }
          : llegar(datos, linea, desde, desde < nivel ? 'baja' : 'sube');
      const valores = encima(enMemoria(linea), llegada.valores);
      const guardada = ponerCopia(llegada.datos, nivel, { linea, valores });
      // Sigue hacia arriba si venía de abajo, salvo que ya esté en el primer nivel y sea para escribir en ella.
      const sigue = (desde === 'memoria' || desde > nivel) && (nivel > 0 || escrito === null);
      return sigue ? salir(guardada, { linea, desde: nivel, sentido: 'sube', valores }) : guardada;
    }
    case 'escritura': {
      const { nivel, linea } = suceso;
      const llegada =
        nivel === 0 ? { datos, valores: delNucleo(linea) } : llegar(datos, linea, nivel - 1, 'baja');
      return ponerCopia(llegada.datos, nivel, {
        linea,
        valores: encima(valoresDe(nivel, linea), llegada.valores),
      });
    }
    case 'envio': {
      const { nivel, linea, hacia, motivo } = suceso;
      const carga = (): { readonly datos: Datos; readonly valores: readonly (number | null)[] } => {
        if (motivo === 'inmediata') return { datos, valores: valoresDe(nivel, linea) };
        if (motivo === 'expulsion') return llegar(datos, linea, nivel, 'baja');
        return nivel === 0 ? { datos, valores: delNucleo(linea) } : llegar(datos, linea, nivel - 1, 'baja');
      };
      const { datos: sinCarga, valores } = carga();
      if (hacia !== 'memoria') return salir(sinCarga, { linea, desde: nivel, sentido: 'baja', valores });
      const celdas = celdasDe(linea);
      return {
        ...sinCarga,
        memoria: datos.memoria.map((valor, celda) => valores[celdas.indexOf(celda)] ?? valor),
      };
    }
    case 'eleccion':
      return datos;
    case 'fin':
      return datos.viajes.length === 0 ? datos : { ...datos, viajes: [] };
  }
}
