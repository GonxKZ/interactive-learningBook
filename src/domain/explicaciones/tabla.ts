/**
 * Una tabla del libro, por dentro. Lo impreso está en el capítulo, como siempre. Aquí está lo que se lee al
 * tocar cada celda: por qué dice lo que dice, cuándo pasa, con qué se relaciona y en qué casos cambia. El
 * papel de la primera es el de la fila, y cada una de las demás tiene el suyo.
 *
 * Las dos partes se casan por el texto impreso: una fila por el de su primera celda y una celda por el de la
 * cabecera de su columna. Si alguien corrige la tabla y no su explicación, la construcción se detiene.
 */
import { analizarMarcado } from '../texto/marcado.ts';
import type { Cita, IdEjemplo } from '../compartido/identificadores.ts';

export type IdTabla = `tab-${string}`;

/** La línea de una ejecución guardada en la que se ve lo que se cuenta. */
export interface Visto {
  readonly ejemplo: IdEjemplo;
  readonly linea: string;
}

export interface CasoDeTabla {
  readonly cuando: string;
  readonly pasa: string;
  /** `null` si no se ha ejecutado. Entonces lo dice el texto, o lo respalda una de las citas. */
  readonly visto: Visto | null;
}

export interface RelacionDeTabla {
  /** Otra fila, «cli», o una celda, «cli/Lo que ve el programa». */
  readonly con: string;
  readonly explicacion: string;
}

export interface Explicacion {
  /** Qué es, qué lo provoca o de dónde sale el valor. Lo demás, solo si añade algo. */
  readonly causa: string;
  readonly cuando?: string;
  /** Lo que ocurre a partir de ahí, en orden, si es que ocurre algo. */
  readonly despues?: readonly [string, ...string[]];
  readonly sinEllo?: string;
  readonly casos?: readonly [CasoDeTabla, ...CasoDeTabla[]];
  readonly relaciones?: readonly [RelacionDeTabla, ...RelacionDeTabla[]];
  readonly citas?: readonly Cita[];
}

export interface CeldaExplicada extends Explicacion {
  /** Lo que está impreso en la cabecera de su columna. */
  readonly columna: string;
}

export interface FilaExplicada extends Explicacion {
  readonly id: string;
  /** Lo que está impreso en su primera celda. */
  readonly rotulo: string;
  /** Cómo se llama en los papeles, si lo impreso no basta: «Excepción 0, división imposible» por «0». */
  readonly nombre?: string;
  /** Las demás celdas de la fila, todas. */
  readonly celdas: readonly CeldaExplicada[];
}

export interface TablaExplicada {
  readonly id: IdTabla;
  readonly filas: readonly [FilaExplicada, ...FilaExplicada[]];
}

/** Una tabla tal como está en la página, sin marcas. */
export interface TablaImpresa {
  readonly cabeceras: readonly string[];
  /** La primera celda de cada fila. */
  readonly rotulos: readonly string[];
}

/** Un texto con el marcado de los datos, como se lee: «Abrir /etc/shadow». */
export const comoSeLee = (texto: string): string =>
  analizarMarcado(texto)
    .fragmentos.map((fragmento) => fragmento.texto ?? '')
    .join('')
    .replace(/\s+/gu, ' ')
    .trim();

/** El nombre de lo que se toca, igual en las relaciones y en la página: «cli» o «cli/Quién lo impide». */
export const claveDeCelda = (fila: FilaExplicada, celda: CeldaExplicada): string =>
  `${fila.id}/${comoSeLee(celda.columna)}`;

export interface Papel {
  readonly clave: string;
  readonly fila: FilaExplicada;
  readonly celda: CeldaExplicada | null;
}

/** Todo lo que se puede tocar en la tabla, en el orden en que se lee: cada fila y después sus celdas. */
export const papelesDe = ({ filas }: TablaExplicada): readonly Papel[] =>
  filas.flatMap((fila) => [
    { clave: fila.id, fila, celda: null },
    ...fila.celdas.map((celda) => ({ clave: claveDeCelda(fila, celda), fila, celda })),
  ]);

/** El título de un papel, con el marcado de los datos. */
export const nombreDePapel = ({ fila, celda }: Papel): string => {
  const nombre = fila.nombre ?? fila.rotulo.replaceAll('**', '');
  return celda === null ? nombre : `${nombre}: ${celda.columna}`;
};

const repetidos = (nombres: readonly string[]): readonly string[] => [
  ...new Set(nombres.filter((nombre, lugar) => nombres.indexOf(nombre) !== lugar)),
];

/** Lo que no casa entre la explicación y la tabla impresa, dicho para quien la escribe. */
export function defectosDeTabla(tabla: TablaExplicada, impresa: TablaImpresa): readonly string[] {
  const papeles = papelesDe(tabla);
  const claves = papeles.map(({ clave }) => clave);
  const explicadas = tabla.filas.map(({ rotulo }) => comoSeLee(rotulo));
  return [
    ...repetidos(claves).map((clave) => `«${clave}» está explicada dos veces`),
    ...impresa.rotulos
      .filter((rotulo) => !explicadas.includes(rotulo))
      .map((rotulo) => `la fila «${rotulo}» está impresa y no se explica`),
    ...explicadas
      .filter((rotulo) => !impresa.rotulos.includes(rotulo))
      .map((rotulo) => `se explica la fila «${rotulo}», que no está impresa`),
    ...tabla.filas.flatMap((fila) => {
      const suyas = fila.celdas.map(({ columna }) => comoSeLee(columna));
      return impresa.cabeceras
        .slice(1)
        .filter((columna) => !suyas.includes(columna))
        .map((columna) => `la fila «${comoSeLee(fila.rotulo)}» no explica la columna «${columna}»`);
    }),
    ...tabla.filas.flatMap((fila) => {
      const suyos = [fila, ...fila.celdas];
      return [
        ...(suyos.some(({ casos }) => casos !== undefined) ? [] : [`«${fila.id}» no cuenta ningún caso`]),
        ...(suyos.some(({ relaciones }) => relaciones !== undefined)
          ? []
          : [`«${fila.id}» no se relaciona con nada`]),
      ];
    }),
    ...papeles.flatMap(({ fila, celda }) => {
      if (celda === null) return [];
      const columna = comoSeLee(celda.columna);
      return impresa.cabeceras.slice(1).includes(columna)
        ? []
        : [`la fila «${comoSeLee(fila.rotulo)}» explica la columna «${columna}», que no está impresa`];
    }),
    ...papeles.flatMap(({ clave, fila, celda }) =>
      ((celda ?? fila).relaciones ?? [])
        .filter(({ con }) => con === clave || !claves.includes(con))
        .map(({ con }) =>
          con === clave
            ? `«${clave}» se relaciona consigo misma`
            : `«${clave}» se relaciona con «${con}», que no se explica`,
        ),
    ),
  ];
}
