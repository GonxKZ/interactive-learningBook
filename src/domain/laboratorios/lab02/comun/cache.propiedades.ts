import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { crearAzar, tirarEntero } from '#dominio/azar/azar.ts';
import { acceder, aplicar, crearCache, recorrer, ubicar } from './cache.ts';
import type {
  Acceso,
  ConfiguracionDeCache,
  Consulta,
  Escritura,
  EstadoDeCache,
  Inclusion,
  Nivel,
  NivelDeAbajo,
  Ocurrido,
  Reemplazo,
  SucesoDeCache,
  TipoDeAcceso,
} from './cache.ts';

// ---------------------------------------------------------------------------------------------------
// Configuraciones y accesos al azar: cachés diminutas, para que haya aciertos, conflictos y expulsiones.

interface Forma {
  readonly conjuntos: number;
  readonly vias: number;
  readonly reemplazo: Reemplazo;
  readonly escritura: Escritura;
  readonly reservaEnEscritura: boolean;
  readonly inclusion: Inclusion;
}

const formas = fc.record({
  conjuntos: fc.constantFrom(1, 2, 4),
  vias: fc.constantFrom(1, 2, 3, 4),
  reemplazo: fc.constantFrom<Reemplazo>('lru', 'arbol', 'fifo', 'azar'),
  escritura: fc.constantFrom<Escritura>('diferida', 'inmediata'),
  reservaEnEscritura: fc.boolean(),
  inclusion: fc.constantFrom<Inclusion>('inclusiva', 'exclusiva', 'no-inclusiva'),
});

function nivelCon(forma: Forma, bytesPorLinea: number, indice: number): Nivel {
  // El árbol necesita un número de vías que sea potencia de dos.
  const vias = forma.reemplazo === 'arbol' && forma.vias === 3 ? 2 : forma.vias;
  return {
    nombre: `L${indice + 1}`,
    bytes: forma.conjuntos * vias * bytesPorLinea,
    vias,
    bytesPorLinea,
    reemplazo: forma.reemplazo,
    escritura: forma.escritura,
    reservaEnEscritura: forma.reservaEnEscritura,
  };
}

function configuracionCon(
  [primera, ...resto]: readonly [Forma, ...Forma[]],
  bytesPorLinea: number,
  semilla: number,
): ConfiguracionDeCache {
  const primero = nivelCon(primera, bytesPorLinea, 0);
  let arriba: Nivel = primero;
  const abajo = resto.map((forma, posicion): NivelDeAbajo => {
    const nivel = nivelCon(forma, bytesPorLinea, posicion + 1);
    // Un nivel exclusivo solo vale si él y el de encima escriben de forma diferida.
    const exclusivoValido = nivel.escritura === 'diferida' && arriba.escritura === 'diferida';
    const inclusion = forma.inclusion === 'exclusiva' && !exclusivoValido ? 'no-inclusiva' : forma.inclusion;
    arriba = nivel;
    return { ...nivel, inclusion };
  });
  return { niveles: [primero, ...abajo], semilla };
}

const configuraciones = (maximoDeNiveles: number): fc.Arbitrary<ConfiguracionDeCache> =>
  fc
    .record({
      formas: fc.array(formas, { minLength: 1, maxLength: maximoDeNiveles }),
      bytesPorLinea: fc.constantFrom(4, 8, 16),
      semilla: fc.integer({ min: 0, max: 2 ** 32 - 1 }),
    })
    .map(({ formas: [primera, ...resto], bytesPorLinea, semilla }) =>
      configuracionCon([primera ?? resto[0] ?? FORMA_MINIMA, ...resto], bytesPorLinea, semilla),
    );

const FORMA_MINIMA: Forma = {
  conjuntos: 1,
  vias: 1,
  reemplazo: 'lru',
  escritura: 'diferida',
  reservaEnEscritura: true,
  inclusion: 'inclusiva',
};

const unNivel = configuraciones(1);
const variosNiveles = configuraciones(3);

const accesos = fc.array(
  fc.record({
    tipo: fc.constantFrom<TipoDeAcceso>('lectura', 'escritura', 'modificacion'),
    // Pocas direcciones, para que se repitan líneas; y a veces un acceso que cruza una línea.
    direccion: fc.integer({ min: 0, max: 255 }),
    bytes: fc.constantFrom(1, 4, 8, 20),
  }),
  { maxLength: 60 },
);

const lineasQueToca = (bytesPorLinea: number, { direccion, bytes }: Acceso): number[] => {
  const lineas: number[] = [];
  for (let byte = direccion; byte < direccion + bytes; byte += 1) {
    const linea = Math.floor(byte / bytesPorLinea);
    if (!lineas.includes(linea)) lineas.push(linea);
  }
  return lineas;
};

// ---------------------------------------------------------------------------------------------------
// Un simulador de referencia de un solo nivel, escrito de otra forma: marcas de tiempo en vez de listas
// de orden y un árbol que se recorre con recursión.

interface LineaDeReferencia {
  etiqueta: number;
  sucia: boolean;
}

interface Referencia {
  readonly fallos: readonly boolean[];
  readonly lineasDeMemoria: number;
  readonly escriturasEnMemoria: number;
  readonly contenido: readonly (readonly (LineaDeReferencia | null)[])[];
}

/** Bits del pseudo-LRU: 0 manda a buscar la víctima a la izquierda. Tocar una vía aleja de ella. */
function tocarArbol(bits: number[], nodo: number, desde: number, hasta: number, via: number): void {
  if (hasta - desde <= 1) return;
  const mitad = (desde + hasta) / 2;
  const izquierda = via < mitad;
  bits[nodo] = izquierda ? 1 : 0;
  if (izquierda) tocarArbol(bits, 2 * nodo + 1, desde, mitad, via);
  else tocarArbol(bits, 2 * nodo + 2, mitad, hasta, via);
}

function victimaDeArbol(bits: readonly number[], nodo: number, desde: number, hasta: number): number {
  if (hasta - desde <= 1) return desde;
  const mitad = (desde + hasta) / 2;
  return bits[nodo] === 1
    ? victimaDeArbol(bits, 2 * nodo + 2, mitad, hasta)
    : victimaDeArbol(bits, 2 * nodo + 1, desde, mitad);
}

function indiceDelMinimo(valores: readonly number[]): number {
  let mejor = 0;
  valores.forEach((valor, indice) => {
    if (valor < (valores[mejor] ?? Infinity)) mejor = indice;
  });
  return mejor;
}

function simularReferencia(nivel: Nivel, semilla: number, lista: readonly Acceso[]): Referencia {
  const conjuntos = nivel.bytes / (nivel.vias * nivel.bytesPorLinea);
  const crear = <T>(valor: () => T): T[][] =>
    Array.from({ length: conjuntos }, () => Array.from({ length: nivel.vias }, valor));
  const contenido = crear<LineaDeReferencia | null>(() => null);
  const ultimoUso = crear(() => 0);
  const llegada = crear(() => 0);
  const arboles = Array.from({ length: conjuntos }, () => Array.from({ length: nivel.vias - 1 }, () => 0));
  let azar = crearAzar(semilla);
  let reloj = 0;
  let lineasDeMemoria = 0;
  let escriturasEnMemoria = 0;
  const fallos = lista.map((acceso) => {
    let fallo = false;
    for (const linea of lineasQueToca(nivel.bytesPorLinea, acceso)) {
      const conjunto = linea % conjuntos;
      const etiqueta = Math.floor(linea / conjuntos);
      const fila = contenido[conjunto] ?? [];
      const usos = ultimoUso[conjunto] ?? [];
      const llegadas = llegada[conjunto] ?? [];
      const bits = arboles[conjunto] ?? [];
      let via = fila.findIndex((ocupada) => ocupada?.etiqueta === etiqueta);
      if (via === -1) {
        fallo = true;
        if (acceso.tipo === 'escritura' && !nivel.reservaEnEscritura) {
          escriturasEnMemoria += 1;
          continue;
        }
        via = fila.indexOf(null);
        if (via === -1) {
          if (nivel.reemplazo === 'lru') via = indiceDelMinimo(usos);
          else if (nivel.reemplazo === 'fifo') via = indiceDelMinimo(llegadas);
          else if (nivel.reemplazo === 'arbol') via = victimaDeArbol(bits, 0, 0, nivel.vias);
          else {
            const tirada = tirarEntero(azar, 0, nivel.vias - 1);
            via = tirada.valor;
            azar = tirada.azar;
          }
          if (fila[via]?.sucia === true) escriturasEnMemoria += 1;
        }
        fila[via] = { etiqueta, sucia: false };
        lineasDeMemoria += 1;
        reloj += 1;
        llegadas[via] = reloj;
      }
      reloj += 1;
      usos[via] = reloj;
      tocarArbol(bits, 0, 0, nivel.vias, via);
      const ocupada = fila[via];
      if (acceso.tipo !== 'lectura' && ocupada !== null && ocupada !== undefined) {
        if (nivel.escritura === 'diferida') ocupada.sucia = true;
        else escriturasEnMemoria += 1;
      }
    }
    return fallo;
  });
  return { fallos, lineasDeMemoria, escriturasEnMemoria, contenido };
}

// ---------------------------------------------------------------------------------------------------
// Un seguidor de datos: cada escritura del programa crea una versión nueva de su línea, y los sucesos
// dicen por dónde viaja. Si la caché perdiera una escritura o entregara una copia vieja, se vería.

interface Fantasma {
  readonly copias: Map<number, number>[];
  readonly memoria: Map<number, number>;
  readonly ultima: Map<number, number>;
}

const fantasmaVacio = (niveles: number): Fantasma => ({
  copias: Array.from({ length: niveles }, () => new Map<number, number>()),
  memoria: new Map(),
  ultima: new Map(),
});

function seguir(fantasma: Fantasma, bytesPorLinea: number, acceso: Acceso, ocurrido: Ocurrido): void {
  const delPrograma = new Map<number, number>();
  if (acceso.tipo !== 'lectura') {
    for (const linea of lineasQueToca(bytesPorLinea, acceso)) {
      const version = (fantasma.ultima.get(linea) ?? 0) + 1;
      fantasma.ultima.set(linea, version);
      delPrograma.set(linea, version);
    }
  }
  const copias = (nivel: number): Map<number, number> => {
    const delNivel = fantasma.copias[nivel];
    if (delNivel === undefined) throw new Error(`No hay nivel ${nivel}.`);
    return delNivel;
  };
  const tiene = (nivel: number, linea: number): number => {
    const version = copias(nivel).get(linea);
    if (version === undefined) throw new Error(`El nivel ${nivel} no tiene la línea ${linea}.`);
    return version;
  };
  // Una misma línea puede viajar a la vez en dos sitios con datos distintos (la copia nueva que baja de
  // arriba y una vieja que echa un nivel no inclusivo), así que lo que viaja se apunta por línea y por
  // el nivel del que sale.
  const clave = (linea: number, nivel: number): string => `${linea}@${nivel}`;
  const conocida = (mapa: ReadonlyMap<string, number>, linea: number, nivel: number): number => {
    const version = mapa.get(clave(linea, nivel));
    if (version === undefined) throw new Error(`No se sabe qué lleva la línea ${linea} desde ${nivel}.`);
    return version;
  };
  const programa = (linea: number): number => {
    const version = delPrograma.get(linea);
    if (version === undefined) throw new Error(`El programa no escribe en la línea ${linea}.`);
    return version;
  };
  // Lo que sale de cada nivel hacia abajo, lo que recogen las invalidaciones y lo que entrega cada nivel
  // hacia arriba.
  const bajando = new Map<string, number>();
  const rescatada = new Map<number, number>();
  const subiendo = new Map<string, number>();
  for (const suceso of ocurrido.sucesos) {
    switch (suceso.tipo) {
      case 'consulta':
        if (suceso.via !== null && suceso.para === 'leer') {
          subiendo.set(clave(suceso.linea, suceso.nivel), tiene(suceso.nivel, suceso.linea));
        }
        break;
      case 'invalidacion':
        rescatada.set(
          suceso.linea,
          Math.max(rescatada.get(suceso.linea) ?? 0, tiene(suceso.nivel, suceso.linea)),
        );
        copias(suceso.nivel).delete(suceso.linea);
        break;
      case 'expulsion':
        bajando.set(
          clave(suceso.linea, suceso.nivel),
          Math.max(tiene(suceso.nivel, suceso.linea), rescatada.get(suceso.linea) ?? 0),
        );
        rescatada.delete(suceso.linea);
        copias(suceso.nivel).delete(suceso.linea);
        break;
      case 'subida':
        subiendo.set(clave(suceso.linea, suceso.nivel), tiene(suceso.nivel, suceso.linea));
        copias(suceso.nivel).delete(suceso.linea);
        break;
      case 'relleno': {
        const { desde, linea, nivel } = suceso;
        let version: number;
        if (desde === 'memoria') version = fantasma.memoria.get(linea) ?? 0;
        else if (desde < nivel) version = conocida(bajando, linea, desde);
        else version = conocida(subiendo, linea, desde);
        copias(nivel).set(linea, version);
        subiendo.set(clave(linea, nivel), version);
        break;
      }
      case 'escritura':
        copias(suceso.nivel).set(
          suceso.linea,
          suceso.nivel === 0 ? programa(suceso.linea) : conocida(bajando, suceso.linea, suceso.nivel - 1),
        );
        break;
      case 'envio': {
        const { linea, nivel, motivo, hacia } = suceso;
        let version: number;
        if (motivo === 'inmediata') version = tiene(nivel, linea);
        else if (motivo === 'expulsion') version = conocida(bajando, linea, nivel);
        else if (nivel === 0) version = programa(linea);
        else version = conocida(bajando, linea, nivel - 1);
        bajando.set(clave(linea, nivel), version);
        if (hacia === 'memoria') fantasma.memoria.set(linea, version);
        break;
      }
      case 'eleccion':
      case 'fin':
        break;
    }
  }
}

/** Lo que vería una lectura: la copia del nivel más cercano que tenga la línea, o la memoria. */
function visible(fantasma: Fantasma, linea: number): number {
  for (const copias of fantasma.copias) {
    const version = copias.get(linea);
    if (version !== undefined) return version;
  }
  return fantasma.memoria.get(linea) ?? 0;
}

// ---------------------------------------------------------------------------------------------------
// Ayudas

function ejecutarUnoAUno(
  configuracion: ConfiguracionDeCache,
  lista: readonly Acceso[],
  despues: (estado: EstadoDeCache, acceso: Acceso, ocurrido: Ocurrido) => void = () => undefined,
): { readonly estado: EstadoDeCache; readonly ocurridos: readonly Ocurrido[] } {
  let estado = crearCache(configuracion);
  const ocurridos = lista.map((acceso) => {
    const tras = acceder(configuracion, estado, acceso);
    estado = tras.estado;
    despues(estado, acceso, tras.ocurrido);
    return tras.ocurrido;
  });
  return { estado, ocurridos };
}

function congelarHondo<T>(valor: T): T {
  if (typeof valor === 'object' && valor !== null && !Object.isFrozen(valor)) {
    Object.freeze(valor);
    for (const hijo of Object.values(valor)) congelarHondo(hijo);
  }
  return valor;
}

/** Las líneas que guarda cada nivel según el estado. */
function lineasGuardadas(configuracion: ConfiguracionDeCache, estado: EstadoDeCache): number[][] {
  return estado.niveles.map((nivel, indice) => {
    const conjuntos = nivel.conjuntos.length;
    const geometria = configuracion.niveles[indice];
    if (geometria === undefined) return [];
    return nivel.conjuntos
      .flatMap((conjunto, numero) =>
        conjunto.vias.flatMap((via) => (via === null ? [] : [via.etiqueta * conjuntos + numero])),
      )
      .sort((una, otra) => una - otra);
  });
}

const sinClase = (sucesos: readonly SucesoDeCache[]): SucesoDeCache[] =>
  sucesos.map((suceso) => (suceso.tipo === 'consulta' ? { ...suceso, clase: null } : suceso));

// ---------------------------------------------------------------------------------------------------

describe('un nivel contra el simulador de referencia', () => {
  test.prop([unNivel, accesos])(
    'falla en los mismos accesos y mueve las mismas líneas',
    (configuracion, lista) => {
      const [nivel] = configuracion.niveles;
      const referencia = simularReferencia(nivel, configuracion.semilla, lista);
      const { estado, ocurridos } = recorrer(configuracion, crearCache(configuracion), lista);
      expect(ocurridos.map(({ fallo }) => fallo)).toEqual(referencia.fallos);
      expect(estado.cuentas).toEqual({
        accesos: lista.length,
        fallos: referencia.fallos.filter(Boolean).length,
        lineasDeMemoria: referencia.lineasDeMemoria,
        escriturasEnMemoria: referencia.escriturasEnMemoria,
      });
      expect(estado.niveles[0].conjuntos.map(({ vias }) => vias)).toEqual(referencia.contenido);
    },
  );
});

describe('la clase de cada fallo', () => {
  test.prop([unNivel, accesos])(
    'un fallo es de conflicto justo cuando la caché totalmente asociativa con LRU acierta',
    (configuracion, lista) => {
      const [nivel] = configuracion.niveles;
      const asociativa: ConfiguracionDeCache = {
        ...configuracion,
        niveles: [{ ...nivel, vias: nivel.bytes / nivel.bytesPorLinea, reemplazo: 'lru' }],
      };
      const consultas = (configuracionDeLaPrueba: ConfiguracionDeCache): Consulta[] =>
        recorrer(configuracionDeLaPrueba, crearCache(configuracionDeLaPrueba), lista).ocurridos.flatMap(
          ({ sucesos }) => sucesos.flatMap((suceso) => (suceso.tipo === 'consulta' ? [suceso] : [])),
        );
      const reales = consultas(configuracion);
      const equivalentes = consultas(asociativa);
      expect(equivalentes.map(({ linea }) => linea)).toEqual(reales.map(({ linea }) => linea));
      reales.forEach((real, posicion) => {
        const equivalente = equivalentes[posicion];
        if (real.via !== null || equivalente === undefined) return;
        if (equivalente.via !== null) expect(real.clase).toBe('conflicto');
        else expect(real.clase).toBe(equivalente.clase);
      });
      // La totalmente asociativa con LRU es su propia equivalente: no tiene fallos de conflicto.
      expect(equivalentes.filter(({ clase }) => clase === 'conflicto')).toEqual([]);
      expect(equivalentes.filter(({ clase }) => clase === 'primera-vez').length).toBe(
        reales.filter(({ clase }) => clase === 'primera-vez').length,
      );
    },
  );

  test.prop([variosNiveles, accesos])('cada fallo tiene una clase y solo una', (configuracion, lista) => {
    const { estado } = recorrer(configuracion, crearCache(configuracion), lista);
    for (const { cuentas } of estado.niveles) {
      expect(cuentas.consultas).toBe(cuentas.aciertos + cuentas.fallos);
      expect(Object.values(cuentas.porClase).reduce((suma, cuantos) => suma + cuantos, 0)).toBe(
        cuentas.fallos,
      );
    }
  });

  test.prop([variosNiveles, accesos])(
    'clasificar no cambia lo que hace la caché, solo lo que cuenta',
    (configuracion, lista) => {
      const conClase = recorrer(configuracion, crearCache(configuracion), lista);
      const sinClasificar = { ...configuracion, clasificar: false };
      const sinElla = recorrer(sinClasificar, crearCache(sinClasificar), lista);
      expect(sinElla.ocurridos.map(({ sucesos }) => sucesos)).toEqual(
        conClase.ocurridos.map(({ sucesos }) => sinClase(sucesos)),
      );
      expect(lineasGuardadas(sinClasificar, sinElla.estado)).toEqual(
        lineasGuardadas(configuracion, conClase.estado),
      );
      expect(sinElla.estado.cuentas).toEqual(conClase.estado.cuentas);
    },
  );
});

describe('varios niveles', () => {
  test.prop([variosNiveles, accesos])(
    'recorrer da lo mismo que acceder uno a uno',
    (configuracion, lista) => {
      expect(recorrer(configuracion, crearCache(configuracion), lista)).toEqual(
        ejecutarUnoAUno(configuracion, lista),
      );
    },
  );

  test.prop([variosNiveles, accesos])(
    'aplicar los sucesos de cada acceso, uno a uno, lleva al mismo estado',
    (configuracion, lista) => {
      let estado = crearCache(configuracion);
      for (const acceso of lista) {
        const tras = acceder(configuracion, estado, acceso);
        const rehecho = tras.ocurrido.sucesos.reduce(
          (parcial, suceso) => aplicar(configuracion, parcial, suceso),
          estado,
        );
        expect(rehecho).toEqual(tras.estado);
        estado = tras.estado;
      }
    },
  );

  test.prop([variosNiveles, accesos])('no cambia nunca el estado que recibe', (configuracion, lista) => {
    let estado = congelarHondo(crearCache(configuracion));
    for (const acceso of lista) {
      const copia = structuredClone(estado);
      const tras = acceder(configuracion, estado, acceso);
      expect(estado).toEqual(copia);
      estado = congelarHondo(tras.estado);
    }
  });

  test.prop([variosNiveles, accesos])(
    'una lectura ve siempre la última escritura, y las líneas están donde dicen los sucesos',
    (configuracion, lista) => {
      const { bytesPorLinea } = configuracion.niveles[0];
      const fantasma = fantasmaVacio(configuracion.niveles.length);
      ejecutarUnoAUno(configuracion, lista, (estado, acceso, ocurrido) => {
        seguir(fantasma, bytesPorLinea, acceso, ocurrido);
        for (const linea of fantasma.ultima.keys())
          expect(visible(fantasma, linea)).toBe(fantasma.ultima.get(linea));
        expect(lineasGuardadas(configuracion, estado)).toEqual(
          fantasma.copias.map((copias) => [...copias.keys()].sort((una, otra) => una - otra)),
        );
      });
    },
  );

  test.prop([variosNiveles, accesos])(
    'un nivel inclusivo tiene todo lo de encima y uno exclusivo nada de lo de justo encima',
    (configuracion, lista) => {
      ejecutarUnoAUno(configuracion, lista, (estado) => {
        const guardadas = lineasGuardadas(configuracion, estado);
        configuracion.niveles.forEach((nivel, indice) => {
          const propias = new Set(guardadas[indice]);
          if (!('inclusion' in nivel)) return;
          if (nivel.inclusion === 'inclusiva') {
            for (const encima of guardadas.slice(0, indice)) {
              for (const linea of encima) expect(propias.has(linea)).toBe(true);
            }
          }
          if (nivel.inclusion === 'exclusiva') {
            for (const linea of guardadas[indice - 1] ?? []) expect(propias.has(linea)).toBe(false);
          }
        });
      });
    },
  );

  test.prop([variosNiveles, accesos])(
    'cada conjunto guarda cada línea una vez y lleva bien su orden',
    (configuracion, lista) => {
      const { estado } = recorrer(configuracion, crearCache(configuracion), lista);
      estado.niveles.forEach((nivel, indice) => {
        const politica = configuracion.niveles[indice]?.reemplazo;
        for (const conjunto of nivel.conjuntos) {
          const etiquetas = conjunto.vias.flatMap((via) => (via === null ? [] : [via.etiqueta]));
          expect(new Set(etiquetas).size).toBe(etiquetas.length);
          const ocupadas = conjunto.vias.flatMap((via, numero) => (via === null ? [] : [numero]));
          if (politica === 'lru' || politica === 'fifo') {
            expect([...conjunto.orden].sort((una, otra) => una - otra)).toEqual(ocupadas);
          } else {
            expect(conjunto.orden).toEqual([]);
          }
          expect(conjunto.arbol.length).toBe(politica === 'arbol' ? conjunto.vias.length - 1 : 0);
        }
      });
    },
  );

  test.prop([variosNiveles, accesos])('las cuentas salen de los sucesos', (configuracion, lista) => {
    const { estado, ocurridos } = recorrer(configuracion, crearCache(configuracion), lista);
    const sucesos = ocurridos.flatMap((ocurrido) => ocurrido.sucesos);
    expect(estado.cuentas).toEqual({
      accesos: lista.length,
      fallos: ocurridos.filter(({ fallo }) => fallo).length,
      lineasDeMemoria: sucesos.filter((suceso) => suceso.tipo === 'relleno' && suceso.desde === 'memoria')
        .length,
      escriturasEnMemoria: sucesos.filter((suceso) => suceso.tipo === 'envio' && suceso.hacia === 'memoria')
        .length,
    });
    for (const ocurrido of ocurridos) {
      expect(ocurrido.sucesos.at(-1)).toEqual({ tipo: 'fin', fallo: ocurrido.fallo });
      const fallaArriba = ocurrido.sucesos.some(
        (suceso) => suceso.tipo === 'consulta' && suceso.nivel === 0 && suceso.via === null,
      );
      expect(ocurrido.fallo).toBe(fallaArriba);
    }
  });

  test.prop([variosNiveles, accesos])('ubicar encuentra lo que guarda cada nivel', (configuracion, lista) => {
    const { estado } = recorrer(configuracion, crearCache(configuracion), lista);
    const guardadas = lineasGuardadas(configuracion, estado);
    guardadas.forEach((lineas, nivel) => {
      for (const linea of lineas) expect(ubicar(configuracion, estado, nivel, linea)).not.toBeNull();
    });
    for (let linea = 0; linea < 80; linea += 1) {
      guardadas.forEach((lineas, nivel) => {
        if (!lineas.includes(linea)) expect(ubicar(configuracion, estado, nivel, linea)).toBeNull();
      });
    }
  });
});
