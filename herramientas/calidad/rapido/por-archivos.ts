/** Formato y estilo: se comprueban archivo a archivo, así que solo se repiten los que hagan falta. */
import { existsSync, readFileSync, rmSync } from 'node:fs';
import { join, relative } from 'node:path';
import { z } from 'zod';
import { ejecutar, ESLINT, PRETTIER, RAIZ, TEMPORAL } from './ejecutar.ts';
import type { Memoria } from './memoria.ts';
import { clavesDeEstilo, clavesDeFormato } from './proyecto.ts';
import type { Proyecto } from './proyecto.ts';
import { contar, nada } from './tarea.ts';
import type { Tarea } from './tarea.ts';

type Pendientes = readonly (readonly [ruta: string, clave: string])[];

const rutasDe = (pendientes: Pendientes): readonly string[] => pendientes.map(([ruta]) => ruta);

export function formato(proyecto: Proyecto, memoria: Memoria): Tarea {
  const todos = [...clavesDeFormato(proyecto)];
  const pendientes = todos.filter(([, clave]) => !memoria.vale(clave));
  return {
    nombre: 'formato:comprobar',
    detalle: contar(pendientes.length, 'archivo', 'archivos'),
    hecha: pendientes.length === 0,
    hacer: async () => {
      const opciones = ['--check', '--ignore-unknown', '--no-error-on-unmatched-pattern'];
      // Buscar miles de rutas de una en una le cuesta a Prettier más que revisarlas.
      const cuales = pendientes.length === todos.length ? ['.'] : rutasDe(pendientes);
      const { bien, texto } = await ejecutar([PRETTIER, ...opciones, '--', ...cuales]);
      return {
        bien,
        texto,
        anotar: (memoriaDeAhora) => {
          if (bien) for (const [, clave] of pendientes) memoriaDeAhora.anotar(clave);
        },
      };
    },
  };
}

const esquemaDeEslint = z.array(
  z.object({
    filePath: z.string(),
    messages: z.array(
      z.object({
        line: z.number().optional(),
        column: z.number().optional(),
        ruleId: z.string().nullable(),
        message: z.string(),
      }),
    ),
  }),
);

export function estilo(proyecto: Proyecto, memoria: Memoria): Tarea {
  const pendientes = [...clavesDeEstilo(proyecto)].filter(([, clave]) => !memoria.vale(clave));
  return {
    nombre: 'lint',
    detalle: contar(pendientes.length, 'archivo', 'archivos'),
    hecha: pendientes.length === 0,
    hacer: async () => {
      const informe = join(TEMPORAL, 'eslint.json');
      rmSync(informe, { force: true });
      const opciones = ['--max-warnings=0', '--no-warn-ignored', '--format=json', `--output-file=${informe}`];
      const { bien, texto } = await ejecutar([ESLINT, ...opciones, '--', ...rutasDe(pendientes)]);
      if (!existsSync(informe)) return { bien: false, texto, anotar: nada };
      const faltas = esquemaDeEslint
        .parse(JSON.parse(readFileSync(informe, 'utf8')))
        .filter(({ messages }) => messages.length > 0);
      const conFaltas = new Set(faltas.map(({ filePath }) => relative(RAIZ, filePath)));
      const lineas = faltas.flatMap(({ filePath, messages }) =>
        messages.map(
          ({ line = 0, column = 0, ruleId, message }) =>
            `${relative(RAIZ, filePath)}:${line}:${column} ${message} ${ruleId ?? ''}`,
        ),
      );
      return {
        bien,
        texto: [...lineas, texto].join('\n'),
        anotar: (memoriaDeAhora) => {
          // Lo que ESLint se salta con esta configuración también vale: la completa se lo saltaría igual.
          for (const [ruta, clave] of pendientes) if (!conFaltas.has(ruta)) memoriaDeAhora.anotar(clave);
        },
      };
    },
  };
}
