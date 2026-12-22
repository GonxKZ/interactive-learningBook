/**
 * Dice qué hilos quedan sueltos en el texto del libro (ADR 0013).
 *
 *   pnpm contenido:comprobar                      el libro entero
 *   pnpm contenido:comprobar ambito-y-vida        un capítulo; vale también su archivo, o «v2»
 *   pnpm contenido:comprobar --publicar           además, que no quede nada por hacer ni por escribir
 *   pnpm contenido:comprobar --dependencias       qué hay que haber leído antes de cada capítulo, en JSON
 *   pnpm contenido:comprobar --raiz ../otro-arbol  el libro que hay en otra carpeta
 *
 * Lo que otros no han escrito todavía es un aviso. Los mensajes, uno a uno y con ejemplos, están en
 * docs/guias/comprobar-el-contenido.md
 */
import { globSync } from 'node:fs';
import { resolve } from 'node:path';
import { parseArgs } from 'node:util';
import type { Biblioteca } from '#aplicacion/libro/libro.ts';
import { capitulosDe } from '#dominio/curriculo/capitulo.ts';
import { cargarBiblioteca } from '#infra/biblioteca/biblioteca.ts';
import { leerContenido } from '#infra/contenido/contenido.ts';
import { mapaDeDependencias, porSitio, revisarContenido } from '#infra/contenido/revision.ts';
import { abrirEvidencia } from '#infra/evidencia/evidencia.ts';
import { abrirAnalizadores, cuantosHilos } from './analizadores.ts';
import { informar } from './informe.ts';
import { revisarPaginas } from './pagina.ts';
import { seleccionar } from './seleccion.ts';

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    publicar: { type: 'boolean', default: false },
    dependencias: { type: 'boolean', default: false },
    /** El repositorio que se comprueba, si no es la carpeta desde la que se ejecuta. */
    raiz: { type: 'string', default: process.cwd() },
  },
});
const raiz = resolve(values.raiz);

async function abrir(): Promise<Biblioteca | null> {
  try {
    return await cargarBiblioteca(raiz);
  } catch (error) {
    // Un dato roto en datos/: el mensaje ya dice cuáles, y la traza no añade nada.
    console.error(`✗ ${error instanceof Error ? error.message : String(error)}`);
    return null;
  }
}

const biblioteca = await abrir();
if (biblioteca === null) process.exit(1);
const hilos = cuantosHilos(globSync('contenido/v*/*.mdx', { cwd: raiz }).length);
const analizadores = hilos === 0 ? null : abrirAnalizadores(hilos);
const lectura = await leerContenido(biblioteca, {
  raiz,
  ...(analizadores === null ? {} : { analizar: analizadores.analizar }),
});
await analizadores?.cerrar();

const candidatos = [
  ...lectura.contenido.plan.flatMap(({ numero, capitulos }) =>
    capitulos.map(({ id }) => ({ id, volumen: numero })),
  ),
  ...lectura.capitulos.map(({ id, volumen }) => ({ id, volumen })),
];
const seleccion = positionals.length === 0 ? null : seleccionar(positionals, candidatos);
if (seleccion !== null && 'desconocido' in seleccion) {
  console.error(`✗ Ningún capítulo se llama «${seleccion.desconocido}». ${seleccion.consejo}`);
  process.exit(1);
}
const elegidos = seleccion?.elegidos ?? null;

if (values.dependencias) {
  const mapa = mapaDeDependencias(lectura).filter(({ capitulo }) => elegidos?.has(capitulo) ?? true);
  console.log(JSON.stringify(mapa, null, 2));
} else {
  const revision = revisarContenido(lectura, biblioteca);
  const deLasPaginas = await revisarPaginas({
    lectura,
    biblioteca,
    evidencia: abrirEvidencia({ raiz }),
    elegidos,
    yaDicho: revision.hallazgos,
  });
  const { texto, errores } = informar(
    { ...revision, hallazgos: [...revision.hallazgos, ...deLasPaginas].sort(porSitio) },
    { elegidos, publicar: values.publicar },
  );
  if (elegidos === null) {
    const previstos = capitulosDe(lectura.contenido.plan).length;
    console.log(`Capítulos con texto: ${lectura.capitulos.length} de ${previstos}\n`);
  }
  console.log(texto);
  if (errores > 0) process.exitCode = 1;
}
