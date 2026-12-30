import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { comprobar } from '../_pruebas/implementaciones.ts';
import { programaDe } from '../_pruebas/programas-al-azar.ts';
import { CONDICIONES, ejecutar, moverParticulas, type Condiciones, type Particula } from '../anfitrion.ts';
import { indexarArbol } from '../arbol.ts';
import { interpretar } from '../interprete.ts';
import { escribirTipoDeL } from '../tipos.ts';
import type { Valor } from '../valores.ts';
import { seguirParticula, seguirPrincipal, type Seguimiento } from './seguir.ts';

const cinta = fc.array(fc.nat({ max: 0xffff }), { minLength: 1, maxLength: 300, size: 'max' });
const condiciones: fc.Arbitrary<Condiciones> = fc
  .nat({ max: 400 })
  .map((presupuesto) => ({ ...CONDICIONES, limites: { presupuesto, niveles: 200 } }));

const CLASE_DE_VALOR = { Ent: 'bigint', Num: 'number', Bool: 'boolean', Texto: 'string' } as const;
const claseDe = (valor: Valor): string => (valor === null ? 'null' : typeof valor);

/** Cada expresión que tiene valor lo tiene de su tipo. */
function defectosDe(fuente: string, { valores, pasados }: Seguimiento): readonly string[] {
  const comprobado = comprobar(fuente);
  const arbol = indexarArbol(comprobado.programa);
  const defectos: string[] = [];
  for (const [nodo, { valor }] of valores) {
    if (!pasados.has(nodo)) defectos.push(`${nodo} tiene valor y no se ha pasado por él`);
    const tipo = comprobado.tipos.tipos.get(nodo);
    if (tipo === undefined) continue;
    const debe = Object.entries(CLASE_DE_VALOR).find(([nombre]) => nombre === escribirTipoDeL(tipo));
    if (debe !== undefined && claseDe(valor) !== debe[1])
      defectos.push(`${String(arbol.get(nodo)?.nodo.clase)} vale un ${claseDe(valor)} y es ${debe[0]}`);
  }
  return defectos;
}

describe('seguir una ejecución', () => {
  test.prop([cinta, condiciones])('no cambia lo que hace `principal`', (decisiones, limites) => {
    const fuente = programaDe(decisiones);
    const comprobado = comprobar(fuente);
    const { valores, pasados, ...resultado } = seguirPrincipal(comprobado, limites);
    expect(resultado).toEqual(ejecutar(interpretar, comprobado, limites));
    expect(defectosDe(fuente, { valores, pasados })).toEqual([]);
  });

  test.prop([cinta, condiciones])('no cambia cómo se mueve una partícula', (decisiones, limites) => {
    const fuente = programaDe(decisiones);
    const comprobado = comprobar(fuente);
    const inicial: Particula = { id: 3n, x: 4, y: 0.5, vx: -1, vy: 2, edad: 8n };
    const seguir = seguirParticula(comprobado, limites);
    const { valores, pasados, ...paso } = seguir(inicial, 0.5);
    expect(paso).toEqual(moverParticulas(interpretar(comprobado, limites), [inicial], 0.5));
    expect(defectosDe(fuente, { valores, pasados })).toEqual([]);
  });
});
