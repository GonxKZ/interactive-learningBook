/**
 * Pregunta a `rustc` por miles de programas y guarda lo que dice de cada uno.
 *
 *   node pruebas/lab07/prestamos/contrastar.ts [familia]
 *
 * Con el nombre de una familia (`casos`, `sueltos`, `cuidadosos`, `firmas`, `anidados`, `caminos` o `negados`) repite esa
 * y deja las demás como están. Los `casos` y los `caminos` se preguntan dos veces: la segunda, con Polonius.
 *
 * El resultado queda en `realidad.json`, y `contraste.prueba.ts` comprueba el motor contra él sin necesitar Rust.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { z } from 'zod';
import { CASOS, NEGADOS } from './casos.ts';
import { antesDe, FAMILIAS, programaDe, resumir, segunElMotor } from './resumen.ts';
import type { Familia } from './resumen.ts';
import { preguntarARustc, preguntarPorUno, versionDeRustc } from './rustc.ts';
import type { Cuenta } from './rustc.ts';

const TANDA = 250;
const decir = (linea: string): boolean => process.stdout.write(`${linea}\n`);
const TOTALES: Readonly<Record<Familia, number>> = {
  casos: CASOS.length,
  sueltos: 3000,
  cuidadosos: 3000,
  firmas: 1500,
  anidados: 2000,
  caminos: 1000,
};

function preguntar(familia: Familia, cuenta: Cuenta): readonly string[] {
  const total = TOTALES[familia];
  const dice = Array.from({ length: total }, () => '');
  for (let desde = 0; desde < total; desde += TANDA) {
    const numeros = Array.from({ length: Math.min(TANDA, total - desde) }, (_, lugar) => desde + lugar);
    const errores = preguntarARustc(
      numeros.map((numero) => programaDe(familia, numero)),
      cuenta,
    );

    numeros.forEach((numero, lugar) => {
      dice[numero] = resumir(errores[lugar] ?? [], antesDe(familia));
    });
    decir(`${familia}: ${desde + numeros.length} de ${total}`);
  }
  return dice;
}

const archivo = new URL('realidad.json', import.meta.url);
const guardada = z
  .record(z.string(), z.unknown())
  .parse(existsSync(archivo) ? JSON.parse(readFileSync(archivo, 'utf8')) : {});
const [pedida] = process.argv.slice(2);
const pedidas = FAMILIAS.filter((familia) => pedida === undefined || pedida === familia);
const conNegados = pedida === undefined || pedida === 'negados';
if (pedidas.length === 0 && !conNegados)
  throw new Error(`No hay ninguna familia «${pedida}»: ${FAMILIAS.join(', ')}, negados`);

const preguntas = pedidas.flatMap((familia): readonly { familia: Familia; cuenta: Cuenta }[] => [
  { familia, cuenta: 'usos' },
  ...(familia === 'casos' || familia === 'caminos' ? [{ familia, cuenta: 'polonius' as const }] : []),
]);
for (const { familia, cuenta } of preguntas) {
  const dice = preguntar(familia, cuenta);
  guardada[cuenta === 'usos' ? familia : `${familia}ConPolonius`] = dice;
  const motor = dice.map((_, numero) => segunElMotor(familia, numero, cuenta));
  const distintos = dice.flatMap((suyo, numero) => (motor[numero] === suyo ? [] : [numero]));
  const compilan = dice.filter((uno) => uno === '').length;
  decir(
    `${familia} (${cuenta}): ${dice.length} programas, ${compilan} compilan, ${distintos.length} distintos`,
  );
  for (const numero of distintos)
    decir(`  ${numero}\n    motor ${motor[numero] ?? ''}\n    rustc ${dice[numero] ?? ''}`);
}

// Estos van de uno en uno: con un error así, `rustc` no llega a mirar los préstamos de ninguno.
if (conNegados) guardada['negados'] = NEGADOS.map((programa) => resumir(preguntarPorUno(programa)));
writeFileSync(archivo, `${JSON.stringify({ ...guardada, version: versionDeRustc() }, null, 2)}\n`);
