// node progreso.ts cuántos [--si-con-entero]
// Todo programa que acepta el comprobador, ¿puede seguir en cada paso?
import type { Nodo } from './arbol.ts';
import { Azar, programaAlAzar } from './azar.ts';
import { empieza, paso, type Estado } from './pequeno.ts';
import { comoSentencia } from './texto.ts';
import { bienTipado, regla, tipoDe, type Gamma } from './tipos.ts';

regla.siConEntero = process.argv.includes('--si-con-entero');
const cuantos = Number(process.argv[2]);

/** La Γ de lo que queda por hacer sale de lo que hay en las celdas. */
function gamma({ entorno, almacen }: Estado): Gamma {
  const g: Gamma = new Map();
  for (const [nombre, celda] of entorno) {
    const valor = almacen.get(celda);
    const tipo = valor && tipoDe(valor, new Map());
    if (tipo !== undefined) g.set(nombre, tipo);
  }
  return g;
}

// region: prueba
/** Lo que incumple el programa, si incumple algo. */
function prueba(programa: Nodo[]): string | undefined {
  const estado = empieza(programa);
  while (estado.resto.length > 0) {
    const antes = estado.resto[0];
    const dado = paso(estado);
    if (dado === undefined)
      // progreso
      return `se atasca en: ${antes && comoSentencia(antes)}`;
    pasos += 1;
    if (dado.fallo !== undefined) return undefined; // un error de L no es un atasco
    const hastaElBloque = estado.resto.findIndex(
      (s) => s.clase === 'vuelve',
    );
    const visible = estado.resto.slice(
      0,
      hastaElBloque < 0 ? undefined : hastaElBloque,
    );
    if (!bienTipado(visible, gamma(estado)))
      // conservación
      return `pierde el tipo en: ${antes && comoSentencia(antes)}`;
  }
  return undefined;
}
// endregion

const z = new Azar(1994);
let [aceptados, pasos] = [0, 0];
const malos: { largo: number; que: string }[] = [];
for (let i = 0; i < cuantos; i += 1) {
  const programa = programaAlAzar(z);
  if (!bienTipado(programa, new Map())) continue;
  aceptados += 1;
  const que = prueba(programa);
  const texto = programa.slice(3).map(comoSentencia).join('\n  ');
  if (que !== undefined)
    malos.push({ largo: texto.length, que: `  ${texto}\n${que}` });
}
const dice = (que: string, n: number) =>
  console.log(`${que.padEnd(29)}${n}`);
dice('programas al azar', cuantos);
dice('los acepta el comprobador', aceptados);
dice('pasos que dan', pasos);
dice('incumplen algo', malos.length);
const [menor] = malos.toSorted((a, b) => a.largo - b.largo);
if (menor)
  console.log(
    `\nel más corto, después de declarar a, b y c:\n${menor.que}`,
  );
