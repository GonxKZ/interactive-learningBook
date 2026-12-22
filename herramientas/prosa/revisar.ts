/**
 * Revisión de estilo del texto del libro.
 *
 * Uso:
 *   pnpm prosa                          revisa los textos que cambia esta rama
 *   pnpm prosa --todo                   revisa el libro entero
 *   pnpm prosa contenido/v2/pila.mdx    revisa solo esos archivos o carpetas
 *   pnpm prosa --json …                 da el resultado en JSON, para otras herramientas
 *
 * Termina con código 1 si hay algún error. Los avisos no hacen fallar la orden, pero hay que mirarlos
 * uno a uno: la guía docs/guias/revision-de-estilo.md explica cada regla.
 */
import { ejecutar } from './orden.ts';

const { salida, codigo, nota = '' } = ejecutar(process.argv.slice(2), process.cwd());
process.stdout.write(salida);
process.stderr.write(nota);
process.exitCode = codigo;
