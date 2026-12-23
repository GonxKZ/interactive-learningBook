// El anfitrión: node particulas.ts reglas.l [x de la partícula 2]
import { readFileSync } from 'node:fs';
import type { Declaracion } from './arbol.ts';
import { Fallo, cargar, cuenta, llamar } from './interprete.ts';
import type { Entorno, Valor } from './interprete.ts';
import { leer } from './leer.ts';

const programa = leer(readFileSync(process.argv[2] ?? '', 'utf8'));
const entorno = cargar(programa, { RADIO: 1, LADO: 100 });
const DT = 0.1;

// region: aplicar
type Particula = Map<string, Valor>;

function aplicar(
  regla: Declaracion,
  particula: Particula,
  dt: number,
): Particula {
  cuenta.gastado = 0;
  const argumentos: Valor[] = [
    { clase: 'estructura', campos: particula },
    dt,
  ];
  const vuelta = llamar(valorDe(regla), argumentos, regla.sitio);
  const campos = camposDe(vuelta);
  if (campos.get('id') !== particula.get('id'))
    throw new Fallo('id-cambiado', regla.sitio);
  return new Map([...campos].map(([campo, v]) => [campo, enFloat(v)]));
}

const enFloat = (valor: Valor): Valor =>
  typeof valor === 'number' ? Math.fround(valor) : valor;
// endregion

function valorDe({ nombre }: Declaracion): Valor {
  let aqui: Entorno | null = entorno;
  while (aqui !== null && aqui.nombre !== nombre) aqui = aqui.fuera;
  return aqui?.celda.valor ?? null;
}

function camposDe(valor: Valor): Map<string, Valor> {
  if (typeof valor === 'object' && valor?.clase === 'estructura')
    return valor.campos;
  throw new Error('una regla devuelve una partícula');
}

// region: paso
const reglas = programa.filter(({ clase }) => clase === 'regla');

function paso(particula: Particula): Particula {
  let p = particula;
  for (const regla of reglas) {
    try {
      p = aplicar(regla, p, DT);
    } catch (fallo) {
      if (!(fallo instanceof Fallo)) throw fallo;
      const { linea } = fallo.sitio;
      console.log(
        `  P${p.get('id')} ${regla.nombre}: ${fallo.clase}, línea ${linea}`,
      );
      return p;
    }
  }
  return p;
}
// endregion

const nueva = (id: bigint, x: number, y: number): Particula =>
  new Map<string, Valor>([
    ['id', id],
    ['x', x],
    ['y', y],
    ['vx', 2],
    ['vy', -3],
    ['edad', 0n],
  ]);

const lejos = Number(process.argv[3] ?? 20);
let particulas = [nueva(1n, 10, 1.5), nueva(2n, lejos, 50)];
for (const numero of [1, 2]) {
  console.log(`paso ${numero}`);
  particulas = particulas.map(paso);
  for (const p of particulas) {
    const [x, y, vy] = ['x', 'y', 'vy'].map((campo) => p.get(campo));
    console.log(`  P${p.get('id')} x ${x}, y ${y}, vy ${vy}`);
  }
}
