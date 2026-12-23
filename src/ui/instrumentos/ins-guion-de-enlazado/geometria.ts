/**
 * En qué renglón va cada cosa de cada memoria. Todo se mide en renglones, y la hoja de estilos dice cuánto mide uno.
 *
 * Hay tres maneras de colocarlo. A lo alto, cada sección tiene su cabecera en un renglón y lo de dentro debajo. En corto,
 * que es la de un teléfono, lo de dentro va al lado de la cabecera. En estrecho, que es la de dos historias en una página,
 * va también al lado, y lo que no cabe a lo ancho ocupa más renglones. Las tres salen de aquí y la hoja de estilos elige.
 *
 * El sitio de cada sección se calcula con el programa ya enlazado, aunque el enlazador vaya por la mitad: así una
 * sección aparece donde se va a quedar y las demás no se mueven para dejarle hueco.
 */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { FLASH, SRAM } from '#dominio/instrumentos/ins-guion-de-enlazado/arranque.ts';
import {
  deLaFlash,
  deLaSram,
  enOtroSitio,
  memoriaDe,
  sitioDe,
} from '#dominio/instrumentos/ins-guion-de-enlazado/colocadas.ts';
import type { ConId } from '#dominio/instrumentos/ins-guion-de-enlazado/colocadas.ts';
import { enlazar } from '#dominio/instrumentos/ins-guion-de-enlazado/enlace.ts';
import type { Estado } from '#dominio/instrumentos/ins-guion-de-enlazado/estado.ts';
import { examinar, nombresDeCadaSeccion } from '#dominio/instrumentos/ins-guion-de-enlazado/piezas.ts';
import { PROGRAMAS } from '#dominio/instrumentos/ins-guion-de-enlazado/programas.ts';

const MEMORIAS = ['flash', 'sram', 'fuera'] as const;
export type Memoria = (typeof MEMORIAS)[number];

/** Lo que ocupa cada cosa, en renglones. La caja son dos filas de dos partículas. */
interface Medidas {
  readonly cabecera: number;
  readonly marca: number;
  readonly libre: number;
}
const A_LO_ALTO: Medidas = { cabecera: 1, marca: 0.65, libre: 0.8 };
const EN_CORTO: Medidas = { cabecera: 0.75, marca: 0.65, libre: 0.6 };
/** Lo que ocupa de más «huella no se puede saber» en estrecho, que son tres líneas. */
const HUELLA_EN_ESTRECHO = 0.55;
/** Los archivos que caben uno al lado de otro en un renglón. */
const EN_UN_RENGLON = 3;
/** Un hueco menor que este es el que deja la alineación, y las direcciones ya lo cuentan. */
const HUECO = 8;

export interface Sitio {
  /** El renglón en el que empieza, desde arriba de su memoria. */
  readonly y: number;
  readonly alto: number;
}
type Contenido =
  | { readonly clase: 'seccion'; readonly una: ConId }
  /** Los nombres del guion que usa el arranque y valen esa dirección. */
  | { readonly clase: 'marca'; readonly nombres: readonly string[] }
  | { readonly clase: 'libre' | 'sobra'; readonly cuantos: number };
export type Franja = Contenido & Sitio & { readonly corto: Sitio; readonly estrecho: Sitio };

export interface Plano {
  readonly franjas: readonly Franja[];
  readonly alto: number;
  readonly cabecera: number;
  readonly corto: Pick<Plano, 'alto' | 'cabecera'>;
  readonly estrecho: Pick<Plano, 'alto' | 'cabecera'>;
}

/** El mismo estado con todo ya en su sitio, sin encender el chip y encendido. */
function alFinal(estado: Estado): { readonly enlazado: Estado; readonly encendido: Estado } {
  const { programa, guion } = estado.configuracion;
  const { entradas, pide } = PROGRAMAS[programa];
  const enlace = estado.enlace ?? enlazar(guion, entradas, pide);
  return {
    enlazado: { ...estado, enlace, fase: { tipo: 'enlazado' } },
    encendido: { ...estado, enlace, fase: { tipo: 'grabado' } },
  };
}

/** Los renglones que ocupa lo que hay dentro de una sección. */
function renglonesDe(partes: readonly IdPieza[]): number {
  const trozos = partes.filter((id) => id.startsWith('trozo/')).length;
  const variables = partes.reduce(
    (suma, id) => suma + (id === 'caja' ? 2 : id === 'pasos' || id === 'huella' ? 1 : 0),
    0,
  );
  return Math.ceil(trozos / EN_UN_RENGLON) + variables;
}

const DESDE: Readonly<Record<Memoria, { readonly desde: number; readonly cuantos: number } | null>> = {
  flash: FLASH,
  sram: SRAM,
  fuera: null,
};
const SECCIONES: Readonly<Record<Memoria, (estado: Estado) => readonly ConId[]>> = {
  flash: deLaFlash,
  sram: deLaSram,
  fuera: enOtroSitio,
};

/** De qué cuelga un nombre: de una sección, o de donde empieza la memoria, donde acaba o más allá. */
type Lugar = ConId | 'principio' | 'tope' | 'pasado';

interface Marca {
  readonly nombre: string;
  readonly valor: number;
  readonly lugar: Lugar;
  readonly alPrincipio: boolean;
}

/** Los nombres que usa el arranque y caen en esta memoria, cada uno con lo que tiene al lado. */
function marcasDe(
  enlazado: Estado,
  memoria: Memoria,
  suyas: readonly ConId[],
): ReadonlyMap<Lugar, readonly Marca[]> {
  const { enlace, configuracion } = enlazado;
  const { pide } = PROGRAMAS[configuracion.programa];
  const duenas = nombresDeCadaSeccion(enlazado);
  const region = DESDE[memoria];
  const fin = region === null ? null : region.desde + region.cuantos;

  const marcas = (enlace?.simbolos ?? [])
    .filter(({ nombre }) => pide.includes(nombre))
    .toSorted((uno, otro) => uno.valor - otro.valor)
    .flatMap(({ nombre, valor }): readonly Marca[] => {
      const esSuya = (una: ConId): boolean =>
        una.seccion.nombre === duenas.get(nombre) &&
        valor >= sitioDe(una) &&
        valor <= sitioDe(una) + una.seccion.tamano;
      const duena = suyas.find(esSuya);
      const deOtra = MEMORIAS.some((otra) => otra !== memoria && SECCIONES[otra](enlazado).some(esSuya));
      if (duena === undefined && (deOtra || (memoriaDe(valor) ?? 'fuera') !== memoria)) return [];
      if (fin !== null && valor >= fin) {
        const seAcabaAhi = duena !== undefined && valor === fin;
        return [
          {
            nombre,
            valor,
            lugar: seAcabaAhi ? duena : valor === fin ? 'tope' : 'pasado',
            alPrincipio: false,
          },
        ];
      }
      const lugar = duena ?? suyas.findLast((una) => sitioDe(una) <= valor) ?? 'principio';
      return [{ nombre, valor, lugar, alPrincipio: lugar !== 'principio' && valor === sitioDe(lugar) }];
    });
  return Map.groupBy(marcas, ({ lugar }) => lugar);
}

/** Los que valen lo mismo van juntos, y cada dirección se marca una vez. */
const juntas = (marcas: readonly Marca[]): readonly (readonly string[])[] =>
  [...Map.groupBy(marcas, ({ valor }) => valor).values()].map((iguales) =>
    iguales.map(({ nombre }) => nombre),
  );

/** Cómo se reparte una memoria. Las direcciones bajas van arriba, y nada está a escala. */
export function plano(estado: Estado, memoria: Memoria): Plano {
  const { enlazado, encendido } = alFinal(estado);
  const secciones = SECCIONES[memoria](enlazado).toSorted((una, otra) => sitioDe(una) - sitioDe(otra));
  const marcas = marcasDe(enlazado, memoria, secciones);
  const franjas: Franja[] = [];
  let y = A_LO_ALTO.cabecera;
  let yEnCorto = EN_CORTO.cabecera;
  let yEnEstrecho = EN_CORTO.cabecera;
  const poner = (contenido: Contenido, alto: number, enCorto: number, enEstrecho = enCorto): void => {
    franjas.push({
      ...contenido,
      y,
      alto,
      corto: { y: yEnCorto, alto: enCorto },
      estrecho: { y: yEnEstrecho, alto: enEstrecho },
    });
    y += alto;
    yEnCorto += enCorto;
    yEnEstrecho += enEstrecho;
  };
  /** Lo que se queda esperando a la siguiente: si vale lo mismo, comparten marca. */
  let pendientes: readonly Marca[] = [];
  const marcar = (de: Lugar, alPrincipio = false): void => {
    pendientes = [...pendientes, ...(marcas.get(de) ?? []).filter((una) => una.alPrincipio === alPrincipio)];
  };
  const soltarMarcas = (): void => {
    for (const nombres of juntas(pendientes)) {
      const unoDebajoDeOtro = A_LO_ALTO.marca * nombres.length;
      poner({ clase: 'marca', nombres }, unoDebajoDeOtro, EN_CORTO.marca, unoDebajoDeOtro);
    }
    pendientes = [];
  };
  const ponerHueco = (clase: 'libre' | 'sobra', cuantos: number): void => {
    soltarMarcas();
    poner({ clase, cuantos }, A_LO_ALTO.libre, EN_CORTO.libre);
  };
  const region = DESDE[memoria];
  let cursor = region?.desde ?? null;

  marcar('principio');
  for (const una of secciones) {
    const sitio = sitioDe(una);
    const hueco = sitio - (cursor ?? sitio);
    if (hueco >= HUECO) ponerHueco('libre', hueco);
    marcar(una, true);
    soltarMarcas();
    const partes = [enlazado, encendido].map((suyo) => examinar(suyo, una.id)?.partes ?? []);
    const dentro = Math.max(1, ...partes.map(renglonesDe));
    const conHuella = partes.some((suyas) => suyas.includes('huella'));
    poner({ clase: 'seccion', una }, 1 + dentro, dentro, conHuella ? dentro + HUELLA_EN_ESTRECHO : dentro);
    marcar(una);
    cursor = cursor === null ? null : Math.max(cursor, sitio + una.seccion.tamano);
  }
  const quedan = region === null || cursor === null ? 0 : region.desde + region.cuantos - cursor;
  if (quedan > 0) ponerHueco('libre', quedan);
  marcar('tope');
  soltarMarcas();
  if (quedan < 0) ponerHueco('sobra', -quedan);
  marcar('pasado');
  soltarMarcas();
  return {
    franjas,
    alto: y,
    cabecera: A_LO_ALTO.cabecera,
    corto: { alto: yEnCorto, cabecera: EN_CORTO.cabecera },
    estrecho: { alto: yEnEstrecho, cabecera: EN_CORTO.cabecera },
  };
}
