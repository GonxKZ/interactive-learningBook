import { describe, expect, it } from 'vitest';
import { comprobar } from '../_pruebas/implementaciones.ts';
import type { Particula } from '../anfitrion.ts';
import { indexarArbol } from '../arbol.ts';
import { trozoDe } from '../posicion.ts';
import * as PROGRAMAS from '../programas.ts';
import { mostrarValor } from '../valores.ts';
import { seguirParticula, seguirPrincipal, type Seguimiento } from './seguir.ts';

/** Lo que ha valido cada trozo, escrito como en el programa. */
function escribir(fuente: string, { valores }: Seguimiento): readonly string[] {
  const comprobado = comprobar(fuente);
  const arbol = indexarArbol(comprobado.programa);
  return Array.from(valores).map(([nodo, { valor, veces }]) => {
    const tramo = arbol.get(nodo)?.nodo.tramo;
    const trozo = tramo === undefined ? '' : trozoDe(fuente, tramo);
    return `${trozo} → ${mostrarValor(valor)}${veces === 1 ? '' : ` (${veces} veces)`}`;
  });
}

describe('lo que vale cada trozo', () => {
  it('en `principal`, también lo que devuelven las funciones y lo que se guarda', () => {
    const fuente = `fn doble(n: Ent) -> Ent { devuelve n * 2; }
fn principal() {
  var suma = 0;
  para i en 0..3 { suma = suma + doble(i); }
  escribe(texto(suma));
}`;
    expect(escribir(fuente, seguirPrincipal(comprobar(fuente)))).toMatchInlineSnapshot(`
      [
        "0 → 0",
        "var suma = 0; → 0",
        "0 → 0",
        "3 → 3",
        "suma → 2 (3 veces)",
        "doble → fn doble (3 veces)",
        "i → 2 (3 veces)",
        "n → 2 (3 veces)",
        "2 → 2 (3 veces)",
        "n * 2 → 4 (3 veces)",
        "devuelve n * 2; → 4 (3 veces)",
        "doble(i) → 4 (3 veces)",
        "suma + doble(i) → 6 (3 veces)",
        "suma = suma + doble(i); → 6 (3 veces)",
        "suma → 6",
        "texto(suma) → "6"",
        "escribe(texto(suma)) → nada",
      ]
    `);
  });

  it('de un `y` y de un `o`, tanto si hace falta la derecha como si no', () => {
    const fuente = `fn principal() {
  sea a = cierto y falso;
  sea b = falso y cierto;
  sea c = falso o cierto y cierto;
}`;
    expect(escribir(fuente, seguirPrincipal(comprobar(fuente)))).toMatchInlineSnapshot(`
      [
        "cierto → cierto",
        "falso → falso",
        "cierto y falso → falso",
        "sea a = cierto y falso; → falso",
        "falso → falso",
        "falso y cierto → falso",
        "sea b = falso y cierto; → falso",
        "falso → falso",
        "cierto → cierto",
        "cierto → cierto",
        "cierto y cierto → cierto",
        "falso o cierto y cierto → cierto",
        "sea c = falso o cierto y cierto; → cierto",
      ]
    `);
  });

  it('de una partícula que rebota, y por dónde no ha pasado', () => {
    const comprobado = comprobar(PROGRAMAS.REGLAS);
    const seguir = seguirParticula(comprobado);
    const cae: Particula = { id: 7n, x: 10, y: 1.5, vx: 2, vy: -30, edad: 0n };
    const visto = seguir(cae, 0.1);
    expect(escribir(PROGRAMAS.REGLAS, visto)).toMatchInlineSnapshot(`
      [
        "9.8 → 9.8",
        "0.9 → 0.9",
        "p → Particula { 7, 10.0, 1.5, 2.0, -30.0, 0 }",
        "p → Particula { 7, 10.0, 1.5, 2.0, -30.0, 0 }",
        "p.vy → -30.0",
        "G → 9.8",
        "dt → 0.1",
        "G * dt → 0.9800000000000001",
        "p.vy - G * dt → -30.98",
        "p con { vy: p.vy - G * dt } → Particula { 7, 10.0, 1.5, 2.0, -30.98, 0 }",
        "devuelve p con { vy: p.vy - G * dt }; → Particula { 7, 10.0, 1.5, 2.0, -30.98, 0 }",
        "p → Particula { 7, 10.0, 1.5, 2.0, -30.979999542236328, 0 }",
        "p → Particula { 7, 10.0, 1.5, 2.0, -30.979999542236328, 0 }",
        "p.x → 10.0",
        "p → Particula { 7, 10.0, 1.5, 2.0, -30.979999542236328, 0 }",
        "p.vx → 2.0",
        "dt → 0.1",
        "p.vx * dt → 0.2",
        "p.x + p.vx * dt → 10.2",
        "p → Particula { 7, 10.0, 1.5, 2.0, -30.979999542236328, 0 }",
        "p.y → 1.5",
        "p → Particula { 7, 10.0, 1.5, 2.0, -30.979999542236328, 0 }",
        "p.vy → -30.979999542236328",
        "dt → 0.1",
        "p.vy * dt → -3.097999954223633",
        "p.y + p.vy * dt → -1.5979999542236332",
        "p → Particula { 7, 10.0, 1.5, 2.0, -30.979999542236328, 0 }",
        "p.edad → 0",
        "1 → 1",
        "p.edad + 1 → 1",
        "p con {
              x: p.x + p.vx * dt,
              y: p.y + p.vy * dt,
              edad: p.edad + 1,
          } → Particula { 7, 10.2, -1.5979999542236332, 2.0, -30.979999542236328, 1 }",
        "devuelve p con {
              x: p.x + p.vx * dt,
              y: p.y + p.vy * dt,
              edad: p.edad + 1,
          }; → Particula { 7, 10.2, -1.5979999542236332, 2.0, -30.979999542236328, 1 }",
        "p → Particula { 7, 10.199999809265137, -1.597999930381775, 2.0, -30.979999542236328, 1 }",
        "p.y → -1.597999930381775",
        "RADIO → 1.0",
        "p.y < RADIO → cierto",
        "p → Particula { 7, 10.199999809265137, -1.597999930381775, 2.0, -30.979999542236328, 1 }",
        "RADIO → 1.0",
        "p → Particula { 7, 10.199999809265137, -1.597999930381775, 2.0, -30.979999542236328, 1 }",
        "p.vy → -30.979999542236328",
        "-p.vy → 30.979999542236328",
        "REBOTE → 0.9",
        "-p.vy * REBOTE → 27.881999588012697",
        "p con { y: RADIO, vy: -p.vy * REBOTE } → Particula { 7, 10.199999809265137, 1.0, 2.0, 27.881999588012697, 1 }",
        "devuelve p con { y: RADIO, vy: -p.vy * REBOTE }; → Particula { 7, 10.199999809265137, 1.0, 2.0, 27.881999588012697, 1 }",
      ]
    `);
    const alta = seguir({ ...cae, y: 50 }, 0.1);
    const { programa } = comprobado;
    const sinPasar = Array.from(indexarArbol(programa).values())
      .filter(({ nodo }) => nodo.clase === 'devuelve' && !alta.pasados.has(nodo.id))
      .map(({ nodo }) => trozoDe(PROGRAMAS.REGLAS, nodo.tramo));
    expect(sinPasar).toEqual(['devuelve p con { y: RADIO, vy: -p.vy * REBOTE };']);
  });
});
