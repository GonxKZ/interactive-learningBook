/**
 * Las cuentas del dibujo del núcleo, sin nada de pantalla: en qué carril está cada instrucción, qué palabra de su
 * texto es cada operando, qué registros físicos lleva cada nombre y por dónde va el hilo de la que espera.
 */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { motorDeNucleo } from '#dominio/laboratorios/lab02/fuera-de-orden/motor.ts';
import {
  capacidadDelFrente,
  estaEnElBufer,
  idDeFisico,
  idDeInstruccion,
  idDelNombre,
  pendientesDe,
} from '#dominio/laboratorios/lab02/fuera-de-orden/nucleo.ts';
import { nombreDeFisico, nombreDeRegistro } from '#dominio/laboratorios/lab02/fuera-de-orden/relato.ts';
import type {
  ConfiguracionDeNucleo,
  EnVuelo,
  EstadoDeNucleo,
  Fase,
  Fuente,
} from '#dominio/laboratorios/lab02/fuera-de-orden/tipos.ts';
import { conjuntosDe } from '#dominio/laboratorios/lab02/comun/cache.ts';
import type { Registro } from '#dominio/laboratorios/lab02/comun/riscv/instrucciones.ts';
import { aNumero } from '#dominio/laboratorios/lab02/comun/riscv/semantica.ts';
import { escritor } from '#dominio/texto/numeros.ts';

const conPocasCifras = escritor({ maximumSignificantDigits: 4 });

/** Un valor tal como cabe en una casilla: el entero, o el número si el registro es de coma flotante. */
export const escrito = (banco: Registro['banco'], valor: number): string =>
  banco === 'x' ? String(valor) : conPocasCifras(aNumero(valor));

// — Los carriles ————————————————————————————————————————————————————————————————————————————

/** De izquierda a derecha: cuanto más adelantada va una instrucción, más a la derecha está. */
export const CARRIL: Readonly<Record<Fase, number>> = {
  buscada: 0,
  esperando: 1,
  ejecutando: 2,
  terminada: 3,
};

/** Las que pueden estar dentro a la vez. Si el programa no vuelve atrás, no hay más que las que tiene. */
export function cabenDentro({ configuracion, programa }: EstadoDeNucleo): number {
  const caben = configuracion.bufer + capacidadDelFrente(configuracion);
  const recto = programa.instrucciones.every(
    ({ instruccion: { operacion, inmediato } }) => !SALTAN.has(operacion) || inmediato > 0,
  );
  return recto ? Math.min(caben, programa.instrucciones.length) : caben;
}
const SALTAN: ReadonlySet<string> = new Set(['beq', 'bne', 'blt', 'bge', 'bltu', 'bgeu', 'jal', 'jalr']);

/** Qué parte de su trabajo lleva hecha la que se está ejecutando, contando el ciclo que se ve. */
export function hechoDe({ empieza, acaba }: EnVuelo, ciclo: number): number {
  if (empieza === null || acaba === null) return 0;
  return Math.min(1, (ciclo - empieza + 1) / (acaba - empieza + 1));
}

/** Tiene todos sus datos y todavía no ha empezado. */
export const estaLista = (una: EnVuelo, { fisicos }: EstadoDeNucleo): boolean =>
  una.fase === 'esperando' && pendientesDe(una, fisicos).length === 0;

// — Los puertos ————————————————————————————————————————————————————————————————————————————

/** Los de un núcleo pequeño van de dos en dos, con su nombre entero al lado de lo que hacen. */
export const columnasDePuertos = ({ puertos }: ConfiguracionDeNucleo): number => (puertos.length > 6 ? 4 : 2);

/** Cuántos números caben al lado del nombre de un puerto. Si trabajan más, se dice cuántas son. */
export const cabenEnPuerto = (configuracion: ConfiguracionDeNucleo, nombre: string): number =>
  columnasDePuertos(configuracion) === 2 && nombre.length < 10 ? 3 : 1;

// — El texto de una instrucción, con sus operandos ——————————————————————————————————————————

export type Parte = 'a' | 'b' | 'destino';

/** Un trozo del texto. Si es el nombre de un operando, lleva su pieza y el registro físico que le ha tocado. */
export interface Trozo {
  readonly texto: string;
  readonly operando: Operando | null;
}

export interface Operando {
  readonly pieza: IdPieza;
  readonly parte: Parte;
  readonly fisico: string;
  /** Si ese registro ya tiene su valor. */
  readonly listo: boolean;
}

const PALABRA = /([a-z]+\d*)/u;

/** Lo que va entre paréntesis es siempre la base, que es el primer operando, aunque se escriba el último. */
const vaEntreParentesis = (trozos: readonly string[], lugar: number): boolean =>
  trozos[lugar - 1]?.endsWith('(') === true;

export function trozosDe(una: EnVuelo, { fisicos }: EstadoDeNucleo): readonly Trozo[] {
  const [a, b] = una.fuentes;
  const quedan = new Map<Parte, Fuente>();
  if (una.destino !== null) quedan.set('destino', una.destino);
  if (a !== null) quedan.set('a', a);
  if (b !== null) quedan.set('b', b);
  const operandoDe = (parte: Parte, fuente: Fuente): Operando => ({
    pieza: `${idDeInstruccion(una)}/${parte}`,
    parte,
    fisico: nombreDeFisico(fuente),
    listo: fisicos[fuente.registro.banco][fuente.fisico]?.listo ?? true,
  });
  /** La primera de estas partes que se llama así y aún no tiene sitio. */
  const tomar = (nombre: string, partes: readonly Parte[]): Operando | null => {
    for (const parte of partes) {
      const fuente = quedan.get(parte);
      if (fuente === undefined || nombreDeRegistro(fuente.registro) !== nombre) continue;
      quedan.delete(parte);
      return operandoDe(parte, fuente);
    }
    return null;
  };
  const trozos = una.texto.split(PALABRA);
  const entreParentesis = trozos.map((texto, lugar) =>
    vaEntreParentesis(trozos, lugar) ? tomar(texto, ['a']) : null,
  );
  // La primera palabra es la operación: `or` no es un registro, pero más vale no preguntarlo.
  const escritos = trozos.flatMap((texto, lugar): readonly Trozo[] => {
    if (texto === '') return [];
    const operando = entreParentesis[lugar] ?? (lugar < 2 ? null : tomar(texto, ['destino', 'a', 'b']));
    return [{ texto, operando }];
  });
  // Un registro escrito de otra manera (`x5` por `t0`) no se encuentra en el texto, y va detrás con su nombre.
  const sueltos = [...quedan].flatMap(([parte, fuente]): readonly Trozo[] => [
    { texto: ' ', operando: null },
    { texto: nombreDeRegistro(fuente.registro), operando: operandoDe(parte, fuente) },
  ]);
  return [...escritos, ...sueltos];
}

// — Los nombres y sus registros físicos —————————————————————————————————————————————————————

export interface Casilla {
  readonly pieza: IdPieza;
  readonly fisico: string;
  /** `null` si nadie lo ha calculado todavía. */
  readonly valor: string | null;
  /** Es el que leerá quien entre a partir de ahora. */
  readonly ahora: boolean;
}

export interface Nombre {
  readonly pieza: IdPieza;
  readonly nombre: string;
  /** Todos los valores que tiene a la vez, del más viejo al más nuevo. */
  readonly casillas: readonly Casilla[];
}

/** Los registros físicos que siguen siendo de un nombre: el que ya es definitivo y uno por cada una que lo escribe. */
export function nombresDe({
  registros,
  mapa,
  mapaRetirado,
  enVuelo,
  fisicos,
}: EstadoDeNucleo): readonly Nombre[] {
  return registros.map((registro) => {
    const { banco, numero } = registro;
    const escritos = enVuelo.flatMap(({ destino }) =>
      destino !== null && idDelNombre(destino.registro) === idDelNombre(registro)
        ? [destino.anterior, destino.fisico]
        : [],
    );
    const suyos = [...new Set([mapaRetirado[banco][numero] ?? 0, ...escritos, mapa[banco][numero] ?? 0])];
    return {
      pieza: idDelNombre(registro),
      nombre: nombreDeRegistro(registro),
      casillas: suyos.map((fisico) => {
        const { valor, listo } = fisicos[banco][fisico] ?? { valor: 0, listo: true };
        return {
          pieza: idDeFisico({ registro, fisico }),
          fisico: nombreDeFisico({ registro, fisico }),
          valor: listo ? escrito(banco, valor) : null,
          ahora: fisico === mapa[banco][numero],
        };
      }),
    };
  });
}

/** De qué bancos hay registros en el programa: de esos se cuentan los que quedan libres. */
export const bancosUsados = ({ registros }: EstadoDeNucleo): readonly Registro['banco'][] =>
  (['x', 'f'] as const).filter((banco) => registros.some((registro) => registro.banco === banco));

// — Los hilos de las que esperan ————————————————————————————————————————————————————————————

export interface Hilo {
  /** La que espera y la que tiene lo que le falta. */
  readonly de: IdPieza;
  readonly a: IdPieza;
  readonly camino: string;
}

/** Alto de un renglón, en las unidades del dibujo de los hilos. */
export const RENGLON = 100;

/** Un hilo que sube por el margen, de un renglón a otro. Cuanto más lejos, más se separa. */
export function hilo(desde: number, hasta: number): string {
  const [abajo, arriba] = [(desde + 0.5) * RENGLON, (hasta + 0.5) * RENGLON];
  const vuelo = Math.max(0, 7 - 2 * Math.abs(desde - hasta));
  return `M10 ${abajo}C${vuelo} ${abajo} ${vuelo} ${arriba} 10 ${arriba}`;
}

/** Lo que espera cada instrucción, según el motor, si está en otro renglón de la lista. */
export function hilosDe(estado: EstadoDeNucleo): readonly Hilo[] {
  const lugar = new Map(estado.enVuelo.map((una, renglon) => [idDeInstruccion(una), renglon]));
  return estado.enVuelo.flatMap((una) => {
    if (una.fase !== 'esperando') return [];
    const de = idDeInstruccion(una);
    return (motorDeNucleo.examinar(estado, de)?.relaciones ?? []).flatMap(({ tipo, hacia }) => {
      const [suyo, otro] = [lugar.get(de), lugar.get(hacia)];
      return tipo !== 'espera' || suyo === undefined || otro === undefined
        ? []
        : [{ de, a: hacia, camino: hilo(suyo, otro) }];
    });
  });
}

/** Las que tienen sitio en el búfer. */
export const enElBufer = ({ enVuelo }: EstadoDeNucleo): readonly EnVuelo[] => enVuelo.filter(estaEnElBufer);

// — La caché ————————————————————————————————————————————————————————————————————————————————

export interface Linea {
  readonly linea: number;
  readonly direccion: number;
  /** Ya se ha pedido y todavía no ha llegado. */
  readonly deCamino: boolean;
  /** La pidió una instrucción que después se tiró. */
  readonly huella: boolean;
}

/** Las líneas que hay en el primer nivel, de la dirección más baja a la más alta. */
export function lineasDe({
  cache,
  configuracion,
  pedidas,
  huellas,
  ciclo,
}: EstadoDeNucleo): readonly Linea[] {
  if (cache === null || configuracion.cache === null) return [];
  const [nivel] = configuracion.cache.niveles;
  const conjuntos = conjuntosDe(nivel);
  return cache.niveles[0].conjuntos
    .flatMap(({ vias }, conjunto) =>
      vias.flatMap((via) => (via === null ? [] : [via.etiqueta * conjuntos + conjunto])),
    )
    .toSorted((una, otra) => una - otra)
    .map((linea) => ({
      linea,
      direccion: linea * nivel.bytesPorLinea,
      deCamino: pedidas.some((una) => una.linea === linea && una.llega > ciclo),
      huella: huellas.includes(linea),
    }));
}
