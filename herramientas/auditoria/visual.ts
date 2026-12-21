/**
 * pnpm visual [filtro…] [opciones]
 *
 * Abre cada página del sitio construido en Chrome, en todos los anchos, temas y condiciones, y busca
 * defectos visuales midiendo: textos que se pisan o se cortan, desbordes, contraste sobre el fondo
 * real, letra pequeña, rótulos de dibujos atravesados por líneas, zonas táctiles pequeñas y más.
 * Deja un informe con la imagen de cada defecto en reports/visual/ y termina con código 1 si encuentra
 * alguno (2 si no ha podido auditar).
 *
 *   pnpm visual                          todo el sitio
 *   pnpm visual laminas/lam-proceso      solo las páginas cuya dirección contiene eso
 *   pnpm visual --rapido …               cuatro condiciones, para el bucle de trabajo
 *   pnpm visual --completo               contraste en todas las condiciones y excepciones sobrantes
 *
 * Opciones: --anchos 320,1440  --temas claro,oscuro  --condiciones 320-claro,impresion-claro
 *           --raiz dist  --informe reports/visual  --concurrencia 3  --json
 */
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, readdir, rm, writeFile } from 'node:fs/promises';
import { join, relative } from 'node:path';
import { parseArgs } from 'node:util';
import { EXCEPCIONES } from './excepciones.ts';
import { auditarCondicion, lanzarNavegador } from './navegador/auditar.ts';
import type { ResultadoDeCondicion } from './navegador/auditar.ts';
import { servirCarpeta } from './navegador/servidor.ts';
import { condiciones, leerAnchos, nombresDeCondicion } from './nucleo/condiciones.ts';
import type { Condicion, Modo, Tema } from './nucleo/condiciones.ts';
import { paginaCoincide, validarArchivo } from './nucleo/excepciones.ts';
import { agruparHallazgos, excepcionesSobrantes, informeHtml, resumen } from './nucleo/informe.ts';
import type { DefectosDeCondicion } from './nucleo/informe.ts';
import { direccionDeArchivo, elegirPaginas } from './nucleo/paginas.ts';

class ErrorDeUso extends Error {}

function leerOpciones() {
  const { values: v, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      rapido: { type: 'boolean', default: false },
      completo: { type: 'boolean', default: false },
      anchos: { type: 'string' },
      temas: { type: 'string' },
      condiciones: { type: 'string' },
      raiz: { type: 'string', default: 'dist' },
      informe: { type: 'string', default: 'reports/visual' },
      concurrencia: { type: 'string', default: '3' },
      json: { type: 'boolean', default: false },
    },
  });
  if (v.rapido && v.completo) throw new ErrorDeUso('--rapido y --completo no van juntos');
  const modo: Modo = v.rapido ? 'rapido' : v.completo ? 'completo' : 'normal';
  const temas = v.temas?.split(',').map((t) => t.trim());
  const temasValidos = temas?.filter((t): t is Tema => t === 'claro' || t === 'oscuro');
  if (temas !== undefined && temasValidos?.length !== temas.length)
    throw new ErrorDeUso('Los temas son «claro» y «oscuro»');
  const solo = v.condiciones?.split(',').map((c) => c.trim());
  const desconocidas = solo?.filter((c) => !nombresDeCondicion().includes(c)) ?? [];
  if (desconocidas.length > 0) {
    throw new ErrorDeUso(
      `No existe la condición «${desconocidas.join('», «')}». Las que hay: ${nombresDeCondicion().join(', ')}`,
    );
  }
  const concurrencia = Number(v.concurrencia);
  if (!Number.isInteger(concurrencia) || concurrencia < 1 || concurrencia > 8)
    throw new ErrorDeUso('--concurrencia va de 1 a 8');
  let anchos: readonly number[] | undefined;
  try {
    anchos = v.anchos === undefined ? undefined : leerAnchos(v.anchos);
  } catch (error) {
    throw new ErrorDeUso(error instanceof Error ? error.message : String(error));
  }
  return {
    filtros: positionals,
    modo,
    condiciones: condiciones({
      modo,
      ...(anchos === undefined ? {} : { anchos }),
      ...(temasValidos === undefined ? {} : { temas: temasValidos }),
      ...(solo === undefined ? {} : { solo }),
    }),
    raiz: v.raiz,
    informe: v.informe,
    concurrencia,
    json: v.json,
  };
}

async function paginasDelSitio(raiz: string): Promise<readonly string[]> {
  const archivos = await readdir(raiz, { recursive: true });
  return archivos
    .filter((archivo) => archivo.endsWith('.html'))
    .map((archivo) => direccionDeArchivo(archivo));
}

/** Reparte el trabajo entre unas pocas pestañas a la vez: la máquina es compartida. */
async function enParalelo<T, R>(
  tareas: readonly T[],
  cuantas: number,
  hacer: (tarea: T) => Promise<R>,
): Promise<R[]> {
  const resultados: R[] = [];
  let siguiente = 0;
  const trabajador = async (): Promise<void> => {
    while (siguiente < tareas.length) {
      const i = siguiente;
      siguiente += 1;
      const tarea = tareas[i];
      if (tarea !== undefined) resultados[i] = await hacer(tarea);
    }
  };
  await Promise.all(Array.from({ length: Math.min(cuantas, tareas.length) }, trabajador));
  return resultados;
}

async function principal(): Promise<number> {
  const opciones = leerOpciones();
  const erroresDelArchivo = validarArchivo(EXCEPCIONES);
  if (erroresDelArchivo.length > 0)
    throw new ErrorDeUso(`herramientas/auditoria/excepciones.ts:\n  ${erroresDelArchivo.join('\n  ')}`);
  if (!existsSync(join(opciones.raiz, 'index.html'))) {
    throw new ErrorDeUso(`No hay sitio construido en ${opciones.raiz}/: ejecuta antes «pnpm build»`);
  }
  const paginas = elegirPaginas(await paginasDelSitio(opciones.raiz), opciones.filtros);
  if (opciones.condiciones.length === 0)
    throw new ErrorDeUso('Con esos anchos, temas y condiciones no queda ninguna condición');

  const inicio = Date.now();
  await rm(opciones.informe, { recursive: true, force: true });
  await mkdir(join(opciones.informe, 'recortes'), { recursive: true });
  const servidor = await servirCarpeta(opciones.raiz);
  const navegador = await lanzarNavegador();
  const resultados: ResultadoDeCondicion[] = [];
  try {
    const tareas = paginas.flatMap((pagina) =>
      opciones.condiciones.map((condicion): [string, Condicion] => [pagina, condicion]),
    );
    const pendientesPorPagina = new Map(paginas.map((p) => [p, opciones.condiciones.length]));
    await enParalelo(tareas, opciones.concurrencia, async ([pagina, condicion]) => {
      const excepciones = EXCEPCIONES.flatMap((excepcion, indice) =>
        paginaCoincide(excepcion.pagina, pagina) &&
        (excepcion.condiciones === undefined || excepcion.condiciones.includes(condicion.nombre))
          ? [{ indice, excepcion }]
          : [],
      );
      const resultado = await auditarCondicion(navegador, pagina, condicion, {
        origen: servidor.origen,
        excepciones,
        maximoDeRecortes: 30,
      });
      resultados.push(resultado);
      const quedan = (pendientesPorPagina.get(pagina) ?? 1) - 1;
      pendientesPorPagina.set(pagina, quedan);
      if (quedan === 0 && !opciones.json) {
        const propios = resultados.filter((r) => r.pagina === pagina);
        const cuantos = propios.reduce((suma, r) => suma + r.defectos.length, 0);
        const segundos = propios.reduce((suma, r) => suma + r.milisegundos, 0) / 1000;
        console.log(
          `· ${pagina}: ${cuantos === 0 ? 'sin defectos' : `${cuantos} defectos sumando condiciones`} (${segundos.toFixed(1).replace('.', ',')} s de navegador)`,
        );
      }
      return resultado;
    });
  } finally {
    await navegador.close();
    await servidor.cerrar();
  }

  // Cada recorte, a su archivo; el informe los enlaza por su ruta relativa.
  const conRecortes: DefectosDeCondicion[] = [];
  for (const resultado of resultados) {
    const defectos = [];
    for (const [i, defecto] of resultado.defectos.entries()) {
      let recorte: string | null = null;
      if (defecto.recorte !== null) {
        const nombre = createHash('sha256')
          .update(
            [
              resultado.pagina,
              resultado.condicion,
              defecto.clase,
              i,
              ...defecto.implicados.map(({ selector }) => selector),
            ].join('\u0000'),
          )
          .digest('hex')
          .slice(0, 16);
        recorte = `recortes/${nombre}.png`;
        await writeFile(join(opciones.informe, recorte), defecto.recorte);
      }
      defectos.push({
        clase: defecto.clase,
        mensaje: defecto.mensaje,
        implicados: defecto.implicados,
        recorte,
      });
    }
    conRecortes.push({ pagina: resultado.pagina, condicion: resultado.condicion, defectos });
  }
  const orden = new Map(opciones.condiciones.map(({ nombre }, i) => [nombre, i]));
  conRecortes.sort(
    (a, b) =>
      a.pagina.localeCompare(b.pagina) || (orden.get(a.condicion) ?? 0) - (orden.get(b.condicion) ?? 0),
  );
  const hallazgos = [
    ...agruparHallazgos(conRecortes),
    ...(opciones.modo === 'completo' && opciones.filtros.length === 0
      ? excepcionesSobrantes(
          resultados,
          EXCEPCIONES,
          new Set(resultados.flatMap(({ archivoUsado }) => archivoUsado)),
        )
      : []),
  ];
  const totales = {
    paginas: paginas.length,
    condiciones: opciones.condiciones.length,
    segundos: (Date.now() - inicio) / 1000,
    carpeta: relative(process.cwd(), opciones.informe) || '.',
  };
  await writeFile(
    join(opciones.informe, 'informe.json'),
    `${JSON.stringify({ totales, condiciones: opciones.condiciones.map(({ nombre }) => nombre), hallazgos }, null, 2)}\n`,
  );
  await writeFile(join(opciones.informe, 'index.html'), informeHtml(hallazgos, totales));
  console.log(opciones.json ? JSON.stringify(hallazgos, null, 2) : `\n${resumen(hallazgos, totales)}`);
  return hallazgos.length === 0 ? 0 : 1;
}

try {
  process.exitCode = await principal();
} catch (error) {
  if (error instanceof ErrorDeUso) {
    console.error(error.message);
  } else {
    console.error('La auditoría no ha podido terminar:', error);
  }
  process.exitCode = 2;
}
