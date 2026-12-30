import { describe, expect, it } from 'vitest';
import { comprobar } from '../_pruebas/implementaciones.ts';
import { ejecutar } from '../anfitrion.ts';
import { interpretar } from '../interprete.ts';
import { bajar } from './bajar.ts';
import { ejecutarIr } from './ejecutar-ir.ts';
import type { FuncionIr, ProgramaIr } from './ir.ts';
import { enSsa, optimizar, type NombreDePase } from './pases.ts';
import { CON_HUECOS, IMPORTA_EL_ORDEN, PHI_DE_SOBRA } from './programas-de-ejemplo.ts';
import { derramesDe, repartir, type OpcionesDeReparto } from './registros.ts';
import { quitarPhis } from './sin-ssa.ts';
import { construirSsaDeBraun } from './ssa-de-braun.ts';
import { construirSsa } from './ssa.ts';

function funcionDe({ funciones }: ProgramaIr, nombre: string): FuncionIr {
  const suya = Array.from(funciones.values()).find((funcion) => funcion.nombre === nombre);
  if (suya === undefined) throw new Error(`No hay ninguna función \`${nombre}\``);
  return suya;
}
const cuantas = ({ bloques }: FuncionIr, operacion: string): number =>
  bloques.flatMap(({ instrucciones }) => instrucciones).filter((una) => una.operacion === operacion).length;

describe('los programas de ejemplo', () => {
  it('escriben lo que dicen', () => {
    const salidas = [PHI_DE_SOBRA, IMPORTA_EL_ORDEN, CON_HUECOS].map(
      (fuente) => ejecutar(interpretar, comprobar(fuente)).salida,
    );
    expect(salidas).toEqual([['6'], ['5'], ['66']]);
  });

  it('la forma mínima de `reparte` tiene el doble de phi que la podada', () => {
    const funcion = funcionDe(bajar(comprobar(PHI_DE_SOBRA)), 'reparte');
    const phis = [construirSsa(funcion, 'minima'), construirSsa(funcion), construirSsaDeBraun(funcion)];
    expect(phis.map((una) => cuantas(una, 'phi'))).toEqual([6, 3, 3]);
  });

  it('`distancia` sale peor si se buscan cuentas repetidas antes de copiar `cuadrado`', () => {
    const programa = enSsa(bajar(comprobar(IMPORTA_EL_ORDEN)));
    const productos = (...pases: readonly NombreDePase[]): number =>
      cuantas(funcionDe(optimizar(programa, pases), 'distancia'), 'MUL_N');
    expect(productos('copiar', 'repetidas', 'muertas')).toBe(2);
    expect(productos('repetidas', 'copiar', 'muertas')).toBe(4);
  });

  it('en `elige` y con cuatro registros, solo el barrido sin huecos necesita la pila', () => {
    const programa = optimizar(enSsa(bajar(comprobar(CON_HUECOS))), ['copias']);
    const funcion = quitarPhis(funcionDe(programa, 'elige'));
    const derrama = (metodo: OpcionesDeReparto['metodo']): boolean => {
      const { cargas, guardas } = derramesDe(repartir(funcion, { metodo, registros: 4 }).funcion);
      return cargas + guardas > 0;
    };
    expect(derrama('barrido')).toBe(true);
    expect(derrama('barrido-con-huecos')).toBe(false);
    expect(derrama('coloreado')).toBe(false);
  });
});

describe('buscar cuentas repetidas', () => {
  it('no confunde dos textos muy largos que solo se diferencian al final', () => {
    const largo = 'a'.repeat(400);
    const fuente = `fn une(a: Texto) { escribe(a ++ "${largo}1"); escribe(a ++ "${largo}2"); }
fn principal() { une("b"); }`;
    const programa = optimizar(enSsa(bajar(comprobar(fuente))), ['repetidas']);
    expect(cuantas(funcionDe(programa, 'une'), 'UNE')).toBe(2);
  });

  it('ni dos funciones con el nombre igual de largo', () => {
    const [uno, dos] = [`${'f'.repeat(210)}uno`, `${'f'.repeat(210)}dos`];
    const comprobado = comprobar(`estructura S { h: fn(Ent) -> Ent }
fn ${uno}(x: Ent) -> Ent { devuelve x + 1; }
fn ${dos}(x: Ent) -> Ent { devuelve x + 2; }
fn principal() {
  sea a = S { h: ${uno} };
  sea b = S { h: ${dos} };
  escribe(texto(a.h(0)) ++ texto(b.h(0)));
}`);
    const programa = optimizar(enSsa(bajar(comprobado)), ['repetidas']);
    expect(ejecutar(ejecutarIr(programa), comprobado).salida).toEqual(['12']);
  });
});
