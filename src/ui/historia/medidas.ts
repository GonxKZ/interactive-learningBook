/**
 * Las medidas del corte de la portada, en rem. El modelo calcula con ellas y el CSS las recibe como
 * propiedades, así que dibujo y cuentas no se pueden separar.
 */
import type { MedidasDelCorte, ModeloDelCorte } from '#aplicacion/historia/portada.ts';
import { ANCHOS_EN_EM } from './anchos.ts';

export interface DisposicionDeLaPortada {
  readonly separacion: number;
  readonly nombres: number;
  /** Si la columna de los estratos tiene sitio para el nombre o solo para el número. */
  readonly palabra: boolean;
}

/** Con sitio, un año entre hitos de una fila; en un móvil, tres y más filas. */
export const DISPOSICIONES: readonly DisposicionDeLaPortada[] = [
  { separacion: 1, nombres: 7.5, palabra: true },
  { separacion: 2, nombres: 7.5, palabra: true },
  { separacion: 3, nombres: 2.25, palabra: false },
];

/** El alto de una fila y el relleno de arriba y abajo de cada estrato. */
export const FILA = { paso: 1.625, relleno: 0.375, centro: 1.25, rotulo: 0.1 } as const;

export const MEDIDAS: MedidasDelCorte = {
  disposiciones: DISPOSICIONES.map(({ separacion, nombres }) => ({ separacion, nombres })),
  margen: 0.75,
  radio: 0.1875,
  hueco: 0.1,
  /** `--cuerpo-nota`. */
  letra: 0.8125,
  relleno: 0.15,
  separacion: -0.15,
  holgura: 0.5,
  paso: 0.25,
};

export function medir(texto: string): number {
  const ancho = ANCHOS_EN_EM[texto];
  if (ancho === undefined) throw new RangeError(`Falta medir «${texto}» en src/ui/historia/anchos.ts`);
  return ancho;
}

/** Un número para una propiedad de CSS, sin más decimales de los que importan. */
export const cifra = (valor: number): string => String(Math.round(valor * 1e6) / 1e6);

/** El nombre de la clase que enciende algo en la disposición `indice` desde un marco de `desde` rem. */
export const claseDeUmbral = (indice: number, desde: number): string =>
  `u${indice}-${cifra(desde).replace('.', '_')}`;

/**
 * Las reglas que dependen del modelo: qué disposición se usa en cada ancho del marco y desde qué
 * ancho se ve cada rótulo y cada año. Por defecto, sin consultas de contenedor, vale la última.
 */
export function reglasDelCorte(modelo: ModeloDelCorte): string {
  const reglas: string[] = [];
  const ultima = modelo.tramos.length - 1;
  const condicion = (indice: number, desde: number): string => {
    const tramo = modelo.tramos[indice];
    const partes = [
      desde > 0 ? `(width >= ${cifra(desde)}rem)` : null,
      tramo?.hasta === null || tramo === undefined ? null : `(width < ${cifra(tramo.hasta)}rem)`,
    ].filter((parte) => parte !== null);
    return partes.join(' and ');
  };
  const envolver = (consulta: string, cuerpo: string): string =>
    consulta === '' ? cuerpo : `@container corte ${consulta} { ${cuerpo} }`;

  // La última disposición va primero y sin condición: las demás, que vienen después, la sustituyen
  // en sus anchos con reglas de la misma especificidad.
  const orden = [ultima, ...modelo.tramos.keys()].filter(
    (indice, posicion) => posicion === 0 || indice !== ultima,
  );
  for (const indice of orden) {
    const tramo = modelo.tramos[indice];
    const disposicion = DISPOSICIONES[indice];
    if (tramo === undefined || disposicion === undefined) continue;
    const cuerpo = [
      `.corte__rejilla { --nombres: ${cifra(disposicion.nombres)}rem; }`,
      `.corte .hito, .corte .veta { --f: var(--f${indice}); --d: var(--d${indice}); }`,
      `.corte .estrato, .corte .nombre { --n: var(--n${indice}); }`,
      `.corte .veta[data-disposicion] { display: none; }`,
      `.corte .veta[data-disposicion='${indice}'] { display: block; }`,
      `.corte .nombre__palabra { display: ${disposicion.palabra ? 'inline' : 'none'}; }`,
    ].join(' ');
    reglas.push(indice === ultima ? cuerpo : envolver(condicion(indice, tramo.desde), cuerpo));
  }
  const vistas = new Set<string>();
  const umbrales = [
    ...modelo.hitos.map(({ rotulo }) => rotulo.desde),
    ...modelo.eje.map(({ desde }) => desde),
  ];
  for (const porDisposicion of umbrales) {
    porDisposicion.forEach((desde, indice) => {
      if (desde === null) return;
      const clase = claseDeUmbral(indice, desde);
      if (vistas.has(clase)) return;
      vistas.add(clase);
      reglas.push(envolver(condicion(indice, desde), `.corte .${clase} { visibility: visible; }`));
    });
  }
  return reglas.join('\n');
}
