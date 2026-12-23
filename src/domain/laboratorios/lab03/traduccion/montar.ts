/**
 * Monta las tablas de unos procesos a partir de una lista legible: «esta dirección lleva a este marco, y se
 * puede escribir». Hace lo que hace un sistema operativo al proyectar páginas: crea las tablas que faltan.
 */
import {
  ARQUITECTURAS,
  indiceEn,
  lineaDePagina,
  lineaDeTabla,
  mirarLinea,
  REGLAS_HABITUALES,
} from './arquitecturas.ts';
import type { BitsDePagina, IdDeArquitectura } from './arquitecturas.ts';
import type { ConfiguracionDeTraduccion, Marco, Proceso } from './tipos.ts';

export interface PaginaDeclarada {
  readonly direccion: bigint;
  readonly marco: number;
  /** Lo que hay escrito dentro. */
  readonly contenido: string;
  /** Por omisión, de 4 KiB. */
  readonly bits?: BitsDePagina;
  /** Por omisión, un programa puede leerla y escribirla, pero no ejecutarla. */
  readonly usuario?: boolean;
  readonly escribir?: boolean;
  readonly ejecutar?: boolean;
  readonly global?: boolean;
}

export interface ProcesoDeclarado {
  readonly nombre: string;
  readonly identificador: number;
  readonly paginas: readonly PaginaDeclarada[];
}

type Montado = Pick<ConfiguracionDeTraduccion, 'arquitectura' | 'procesos' | 'tablas' | 'marcos'>;

/** Las tablas ocupan los marcos seguidos que empiezan en `primeraTabla`, en el orden en que hacen falta. */
export function montar(
  id: IdDeArquitectura,
  declarados: readonly ProcesoDeclarado[],
  primeraTabla = 0x1000,
): Montado {
  const arquitectura = ARQUITECTURAS[id];
  const tablas: Record<string, Record<string, bigint>> = {};
  const marcos: Record<string, Marco> = {};
  let libre = primeraTabla;
  const nuevaTabla = (): number => {
    tablas[libre] = {};
    libre += 1;
    return libre - 1;
  };
  const proyectar = (raiz: number, pagina: PaginaDeclarada): void => {
    const { direccion, marco, bits = 12 } = pagina;
    const { usuario = true, escribir = true, ejecutar = false, global = false } = pagina;
    const ultimo = arquitectura.niveles.findIndex((nivel) => nivel.pagina === bits);
    let tabla = raiz;
    arquitectura.niveles.slice(0, ultimo).forEach(({ bit }, nivel) => {
      const linea = indiceEn(direccion, bit);
      const lectura = mirarLinea(arquitectura, tablas[tabla]?.[linea] ?? 0n, nivel, REGLAS_HABITUALES);
      const siguiente = lectura.clase === 'tabla' ? lectura.marco : nuevaTabla();
      tablas[tabla] = { ...tablas[tabla], [linea]: lineaDeTabla(arquitectura, siguiente) };
      tabla = siguiente;
    });
    tablas[tabla] = {
      ...tablas[tabla],
      [indiceEn(direccion, bits)]: lineaDePagina(arquitectura, ultimo, {
        marco,
        usuario,
        escribir,
        ejecutar,
        global,
      }),
    };
  };
  /** En AArch64 las direcciones altas son del sistema operativo, y todos los procesos usan la misma tabla. */
  const hayAltas = declarados.some(({ paginas }) => paginas.some(({ direccion }) => direccion >> 63n === 1n));
  const raizAlta = id === 'aarch64' && hayAltas ? nuevaTabla() : null;
  const procesos = declarados.map(({ nombre, identificador, paginas }): Proceso => {
    const raiz = nuevaTabla();
    for (const pagina of paginas) {
      proyectar(raizAlta !== null && pagina.direccion >> 63n === 1n ? raizAlta : raiz, pagina);
      const deTodos = pagina.direccion >> 63n === 1n && raizAlta !== null;
      const antes = deTodos ? declarados.map((otro) => otro.nombre) : (marcos[pagina.marco]?.de ?? []);
      marcos[pagina.marco] = {
        de: [...antes.filter((otro) => otro !== nombre), nombre],
        contenido: pagina.contenido,
      };
    }
    return { nombre, identificador, raiz, ...(raizAlta === null ? {} : { raizAlta }) };
  });
  return { arquitectura: id, procesos, tablas, marcos };
}
