/** Las pruebas de Vitest y las de Chrome. De cada archivo se sabe qué leyó la última vez que pasó. */
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { z } from 'zod';
import { TODO } from './arbol.ts';
import { archivoDeAcabadas, archivoDeCobertura } from './cobertura.ts';
import { ejecutar, LUGAR, PLAYWRIGHT, RAIZ, TEMPORAL, vigilancia, VITEST } from './ejecutar.ts';
import { esquemaDeInforme } from './informe.ts';
import { entradasDe, entradasDesdeElPrimero, leerDiario, leidasEn, NOMBRES } from './lecturas.ts';
import type { Anotacion } from './lecturas.ts';
import { claveDeTraza } from './memoria.ts';
import type { Memoria, Traza } from './memoria.ts';
import {
  buscaArchivos,
  claveDeCobertura,
  configuracionDeNavegador,
  configuracionDeVitest,
  pruebasDeNavegador,
  pruebasDeVitest,
} from './proyecto.ts';
import type { Proyecto } from './proyecto.ts';
import { contar, nada, trazaQueVale, trazar } from './tarea.ts';
import type { Resultado, Tarea } from './tarea.ts';
import { OPCIONES_DE_NODE, VARIABLE_SIN_HIJOS } from './testigo.ts';

/** Hasta cuántos procesos de Vitest a la vez: la máquina se comparte. */
const A_LA_VEZ = 3;

interface Pasada {
  readonly prueba: string;
  readonly traza: Traza;
}

const esquemaDeDependencias = z.object({
  version: z.literal(2),
  projects: z.record(
    z.string(),
    z.object({
      modules: z.array(z.string()),
      files: z.record(z.string(), z.object({ at: z.number(), deps: z.array(z.number()) })),
    }),
  ),
});

/** Los módulos que cargó cada prueba, como los apunta Vitest, si los apuntó en esta pasada. */
function modulosCargados(desde: number): ReadonlyMap<string, readonly string[]> {
  const cargados = new Map<string, readonly string[]>();
  const carpeta = join(TEMPORAL, 'vite/vitest');
  if (!existsSync(carpeta)) return cargados;
  for (const nombre of readdirSync(carpeta)) {
    const archivo = join(carpeta, nombre, 'dependencies.json');
    if (!existsSync(archivo)) continue;
    const leido = esquemaDeDependencias.safeParse(JSON.parse(readFileSync(archivo, 'utf8')));
    if (!leido.success) continue;
    for (const { modules, files } of Object.values(leido.data.projects)) {
      for (const [prueba, { at, deps }] of Object.entries(files)) {
        if (at < desde) continue;
        const suyos = deps
          // Un `import './x.css?raw'` se apunta con su «?raw».
          .map((i) => modules[i]?.split('?', 1)[0] ?? TODO)
          .filter((modulo) => !modulo.includes('node_modules/'));
        cargados.set(prueba, suyos);
      }
    }
  }
  return cargados;
}

function leerDiarios(carpeta: string): ReadonlyMap<string, readonly Anotacion[]> {
  const diarios = new Map<string, readonly Anotacion[]>();
  for (const nombre of readdirSync(carpeta)) {
    const diario = leerDiario(readFileSync(join(carpeta, nombre), 'utf8'));
    const [, prueba] = diario.find(([clase]) => clase === 'prueba') ?? [];
    if (prueba !== undefined) diarios.set(relative(RAIZ, prueba), diario);
  }
  return diarios;
}

/** Lo que deja una ejecución de Vitest. */
interface Rastro {
  /** Una carpeta con el diario de cada archivo de pruebas. */
  readonly diarios: string;
  /** El diario del proceso que las reparte. */
  readonly principal: string;
  /** Una carpeta con la cobertura de cada una. */
  readonly nuevas: string;
  readonly desde: number;
}

/** De qué depende cada una de las que han pasado. Falta la que no dejó dicho todo lo que hizo. */
function trazarPasadas(
  proyecto: Proyecto,
  configuracion: string,
  pasan: readonly string[],
  { diarios, principal, nuevas, desde }: Rastro,
): readonly Pasada[] {
  const modulos = modulosCargados(desde);
  const anotado = leerDiarios(diarios);
  // El proceso que reparte las pruebas también lee: los módulos, que ya se sabe de quién son, y a veces lo
  // que un módulo incluye por su cuenta. Eso último se apunta a todas.
  const deAlguna = new Set([...modulos.values()].flat());
  const diarioPrincipal = leerDiario(readFileSync(principal, 'utf8'));
  const acabadas = archivoDeAcabadas(nuevas);
  const mientras = diarioPrincipal.slice(
    0,
    diarioPrincipal.findIndex(([clase, recurso]) => clase === 'escribe' && recurso === acabadas),
  );
  const deTodas = [...leidasEn(mientras, LUGAR)].filter(
    (ruta) => !deAlguna.has(ruta) && !proyecto.arbol.carpetas.has(ruta === '' ? '.' : ruta),
  );
  return pasan.flatMap((prueba) => {
    const suyos = modulos.get(prueba);
    const diario = anotado.get(prueba);
    if (suyos === undefined || diario === undefined) return [];
    const encontradas = buscaArchivos(proyecto, suyos) ? [NOMBRES] : [];
    const entradas = [prueba, ...suyos, ...encontradas, ...deTodas, ...entradasDe(diario, LUGAR)];
    const traza = trazar(proyecto, configuracion, entradas.includes(TODO) ? [TODO] : entradas, desde);
    return traza === null ? [] : [{ prueba, traza }];
  });
}

export function pruebas(proyecto: Proyecto, memoria: Memoria): Tarea {
  const configuracion = configuracionDeVitest(proyecto);
  const todas = pruebasDeVitest(proyecto);
  const validas = todas.flatMap((prueba) => {
    const traza = trazaQueVale(proyecto, memoria, prueba, configuracion);
    return traza === null ? [] : [{ prueba, traza }];
  });
  const cobertura = (pasadas: readonly Pasada[]): string =>
    claveDeCobertura(
      proyecto,
      pasadas.map(({ prueba, traza }) => claveDeTraza(prueba, traza)),
    );
  const cubierta = validas.length === todas.length && memoria.vale(cobertura(validas));
  const guardada = ({ prueba, traza }: Pasada): string => memoria.cobertura(prueba, traza);
  const completas = validas.filter((pasada) => existsSync(guardada(pasada)));
  const listas = new Set((cubierta ? validas : completas).map(({ prueba }) => prueba));
  const pendientes = todas.filter((prueba) => !listas.has(prueba));

  const hacer = async (): Promise<Resultado> => {
    const diarios = join(TEMPORAL, 'diarios');
    const nuevas = join(TEMPORAL, 'cobertura-nueva');
    for (const carpeta of [diarios, nuevas]) {
      rmSync(carpeta, { recursive: true, force: true });
      mkdirSync(carpeta, { recursive: true });
    }
    const encargo = join(TEMPORAL, 'encargo-de-cobertura.json');
    const informe = join(TEMPORAL, 'pruebas.json');
    const principal = join(TEMPORAL, 'diario-de-vitest.jsonl');
    rmSync(informe, { force: true });
    writeFileSync(principal, '');
    const guardadas = completas.map((pasada) => ({ prueba: pasada.prueba, archivo: guardada(pasada) }));
    writeFileSync(encargo, JSON.stringify({ carpeta: nuevas, guardadas }));
    // Si solo hay que volver a juntar la cobertura, hace falta alguna prueba para que Vitest arranque.
    const elegidas = pendientes.length > 0 ? pendientes : todas.slice(0, 1);
    const desde = Date.now();
    const { bien, texto } = await ejecutar(
      [
        ...OPCIONES_DE_NODE,
        VITEST,
        'run',
        '--config=herramientas/calidad/rapido/vitest.config.ts',
        `--maxWorkers=${A_LA_VEZ}`,
        ...elegidas,
      ],
      {
        ESTRATOS_DIARIOS: diarios,
        ESTRATOS_COBERTURA: encargo,
        ESTRATOS_INFORME: informe,
        [VARIABLE_SIN_HIJOS]: principal,
      },
    );
    if (!existsSync(informe)) return { bien: false, texto, anotar: nada };
    const { ejecutadas, pasan, erroresSueltos } = esquemaDeInforme.parse(
      JSON.parse(readFileSync(informe, 'utf8')),
    );
    if (erroresSueltos > 0) return { bien: false, texto, anotar: nada };
    const olvidadas = elegidas.filter((prueba) => !ejecutadas.includes(prueba));
    if (olvidadas.length > 0) {
      const aviso = `Vitest no ha ejecutado ${olvidadas.join(', ')}. ¿Ha cambiado qué archivos son pruebas?`;
      return { bien: false, texto: `${texto}\n${aviso}`, anotar: nada };
    }

    const trazas = trazarPasadas(proyecto, configuracion, pasan, { diarios, principal, nuevas, desde });
    return {
      bien,
      texto,
      anotar: (memoriaDeAhora) => {
        for (const pasada of trazas) {
          memoriaDeAhora.anotarTraza(pasada.prueba, pasada.traza);
          const destino = memoriaDeAhora.cobertura(pasada.prueba, pasada.traza);
          mkdirSync(dirname(destino), { recursive: true });
          copyFileSync(archivoDeCobertura(nuevas, pasada.prueba), destino);
        }
        const ultimas = new Map([...completas, ...trazas].map((pasada) => [pasada.prueba, pasada]));
        if (bien && ultimas.size === todas.length) memoriaDeAhora.anotar(cobertura([...ultimas.values()]));
      },
    };
  };
  return {
    nombre: 'pruebas:cobertura',
    detalle:
      pendientes.length > 0
        ? `${pendientes.length} de ${contar(todas.length, 'archivo', 'archivos')}`
        : 'solo la cobertura',
    hecha: cubierta,
    hacer,
  };
}

export function navegador(proyecto: Proyecto, memoria: Memoria): Tarea {
  const configuracion = configuracionDeNavegador(proyecto);
  const pendientes = pruebasDeNavegador(proyecto).filter(
    (prueba) => trazaQueVale(proyecto, memoria, prueba, configuracion) === null,
  );
  /** Una página abierta con `file:` la lee Chrome, y de Chrome no se sabe qué lee. */
  const abreDelDisco = (rutas: ReadonlySet<string>): boolean =>
    [...rutas].some(
      (ruta) =>
        /^(?:pruebas|herramientas)\//u.test(ruta) && /\bfile:\/\//u.test(proyecto.textos.get(ruta) ?? ''),
    );

  const hacer = async (): Promise<Resultado> => {
    const textos: string[] = [];
    const pasadas: Pasada[] = [];
    let bien = true;
    // De uno en uno: cada archivo, con todos sus procesos, tiene su diario.
    for (const prueba of pendientes) {
      const diario = join(TEMPORAL, 'diario-del-navegador.jsonl');
      writeFileSync(diario, '');
      const desde = Date.now();
      const salida = await ejecutar([PLAYWRIGHT, 'test', '--forbid-only', prueba], vigilancia(diario));
      textos.push(salida.texto);
      if (!salida.bien) {
        bien = false;
        continue;
      }
      const leidas = entradasDesdeElPrimero(leerDiario(readFileSync(diario, 'utf8')), LUGAR);
      const entradas = abreDelDisco(leidas) ? [TODO] : [prueba, ...leidas];
      const traza = trazar(proyecto, configuracion, entradas, desde);
      if (traza !== null) pasadas.push({ prueba, traza });
    }
    return {
      bien,
      texto: textos.join('\n'),
      anotar: (memoriaDeAhora) => {
        for (const { prueba, traza } of pasadas) memoriaDeAhora.anotarTraza(prueba, traza);
      },
    };
  };
  return {
    nombre: 'navegador',
    detalle: contar(pendientes.length, 'archivo', 'archivos'),
    hecha: pendientes.length === 0,
    hacer,
  };
}
