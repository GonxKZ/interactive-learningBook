/** El final de cada contraste: comparar, decir en qué se distinguen y guardar las huellas. */
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { diferencias, huella } from './huella.ts';
import type { OperacionObservada } from './huella.ts';
import { OPCIONES, versiones } from './lackey.ts';

type Observadas = readonly (readonly OperacionObservada[])[];

export interface Contraste {
  readonly carpeta: string;
  readonly semilla: number;
  readonly motor: Observadas;
  readonly programa: Observadas;
  /** Cómo se cuenta una operación de un caso cuando no coincide. */
  readonly contar: (caso: number, operacion: number) => string;
}

export function cerrarContraste({ carpeta, semilla, motor, programa, contar }: Contraste): void {
  const distintas = diferencias(motor, programa);
  for (const { caso, operacion, motor: suya, programa: otra } of distintas.slice(0, 5)) {
    process.stderr.write(
      `Caso ${caso}, operación ${operacion}, ${contar(caso, operacion)}:\n  motor    ${suya}\n  programa ${otra}\n`,
    );
  }
  const operaciones = programa.flat();
  const resumen = {
    ...versiones(),
    opciones: OPCIONES.join(' '),
    semilla,
    casos: programa.length,
    operaciones: operaciones.length,
    accesos: operaciones.reduce((suma, { accesos }) => suma + accesos.length, 0),
    distintas: distintas.length,
    huellas: programa.map(huella),
  };
  process.stdout.write(
    `${resumen.casos} casos, ${resumen.operaciones} operaciones, ${resumen.accesos} accesos, ${resumen.distintas} casos distintos\n`,
  );
  if (distintas.length > 0) process.exitCode = 1;
  else writeFileSync(join(carpeta, 'resultados.json'), `${JSON.stringify(resumen, null, 2)}\n`);
}
