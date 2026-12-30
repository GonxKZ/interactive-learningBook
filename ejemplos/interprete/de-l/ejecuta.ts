// node ejecuta.ts programa.l [--gasto] [otro-interprete.ts]
import { readFileSync } from 'node:fs';
import { leer } from './leer.ts';

const [archivo = '', ...ajustes] = process.argv.slice(2);
const otro = ajustes.find((ajuste) => ajuste.endsWith('.ts'));
const interprete: typeof import('./interprete.ts') = await import(
  `./${otro ?? 'interprete.ts'}`
);
const { Fallo, cargar, cuenta, evaluar, llamar } = interprete;

const programa = leer(readFileSync(archivo, 'utf8'));
try {
  const entorno = cargar(programa, { RADIO: 1, LADO: 100 });
  const principal = programa.find(({ nombre }) => nombre === 'principal');
  if (principal !== undefined) {
    const quien = evaluar(
      { clase: 'nombre', nombre: 'principal' },
      entorno,
    );
    cuenta.gastado = 0;
    llamar(quien, [], principal.sitio);
  }
} catch (fallo) {
  if (!(fallo instanceof Fallo)) throw fallo;
  const { linea, columna } = fallo.sitio;
  console.log(`${fallo.clase} (línea ${linea}, columna ${columna})`);
}
if (ajustes.includes('--gasto')) console.log(`gastado: ${cuenta.gastado}`);
if (ajustes.includes('--visitas')) console.log(cuenta);
