/**
 * Lo que toca cada operación, comprobado contra direcciones calculadas a mano.
 *
 * Con un universo de 16 y líneas de 64 bytes, el conjunto disperso ocupa: `n` en 0x1000, `denso` en
 * 0x1040 (16 casillas de 4 bytes, una línea), `disperso` en 0x1080 y `generaciones` en 0x10c0.
 */
import { describe, expect, it } from 'vitest';
import { contar } from '../comun/memoria.ts';
import { accesosDe, disposicionDe, iniciarConjunto, normalizar } from './modelo.ts';
import type { Forma, EstadoDelConjunto, Operacion } from './modelo.ts';
import { aplicarPlan, motivoParaNoHacer, planear } from './planes.ts';

const base: Forma = {
  estructura: 'disperso',
  universo: 16,
  sinLimpiar: false,
  semilla: 1,
  handles: false,
  generacion: 0,
  casillas: 16,
};

function tras(configuracion: Forma, operaciones: readonly Operacion[]): EstadoDelConjunto {
  return operaciones.reduce(
    (estado, operacion) => aplicarPlan(estado, planear(estado, operacion)),
    iniciarConjunto(normalizar(configuracion)),
  );
}

function traza(estado: EstadoDelConjunto, operacion: Operacion) {
  const plan = planear(estado, operacion);
  const disposicion = disposicionDe(estado.configuracion);
  const accesos = accesosDe(
    disposicion,
    plan.pasos.flatMap(({ toques }) => toques),
  );
  const comparaciones = plan.pasos.reduce((suma, paso) => suma + paso.comparaciones, 0);
  return { plan, accesos, cuentas: contar(accesos, { comparaciones, fallos: 0 }, 64) };
}

const direcciones = (accesos: readonly { readonly tipo: string; readonly direccion: number }[]) =>
  accesos.map(({ tipo, direccion }) => `${tipo === 'lectura' ? 'L' : 'E'} ${direccion.toString(16)}`);

describe('el conjunto disperso', () => {
  it('meter en un conjunto vacío lee disperso y n, y escribe denso, disperso y n', () => {
    const { plan, accesos, cuentas } = traza(tras(base, []), { tipo: 'meter', valor: 5 });
    expect(direcciones(accesos)).toEqual(['L 1094', 'L 1000', 'E 1040', 'E 1094', 'E 1000']);
    expect(plan.resultado).toEqual({ tipo: 'metido' });
    expect(cuentas).toMatchObject({ comparaciones: 1, saltos: 0, lineas: 3 });
  });

  it('con 5, 1 y 4 dentro, denso y disperso se apuntan', () => {
    const estado = tras(base, [
      { tipo: 'meter', valor: 5 },
      { tipo: 'meter', valor: 1 },
      { tipo: 'meter', valor: 4 },
    ]);
    expect(estado.memoria.n).toBe(3);
    expect([0, 1, 2].map((indice) => estado.memoria.denso[indice])).toEqual([5, 1, 4]);
    expect([5, 1, 4].map((valor) => estado.memoria.disperso[valor])).toEqual([0, 1, 2]);
  });

  it('preguntar por uno que está sigue el índice hasta denso: un salto de puntero', () => {
    const estado = tras(base, [
      { tipo: 'meter', valor: 5 },
      { tipo: 'meter', valor: 1 },
    ]);
    const { plan, accesos, cuentas } = traza(estado, { tipo: 'contiene', valor: 1 });
    expect(direcciones(accesos)).toEqual(['L 1084', 'L 1000', 'L 1044']);
    expect(accesos.map(({ salto }) => salto)).toEqual([false, false, true]);
    expect(plan.resultado).toEqual({ tipo: 'esta' });
    expect(cuentas).toMatchObject({ comparaciones: 2, saltos: 1, lineas: 3 });
  });

  it('meter uno que ya está no escribe nada', () => {
    const estado = tras(base, [{ tipo: 'meter', valor: 5 }]);
    const { plan, accesos } = traza(estado, { tipo: 'meter', valor: 5 });
    expect(direcciones(accesos)).toEqual(['L 1094', 'L 1000', 'L 1040']);
    expect(plan.resultado).toEqual({ tipo: 'ya-estaba' });
  });

  it('al quitar, el último ocupa el hueco y n baja', () => {
    const estado = tras(base, [
      { tipo: 'meter', valor: 5 },
      { tipo: 'meter', valor: 1 },
      { tipo: 'meter', valor: 4 },
    ]);
    const { accesos } = traza(estado, { tipo: 'quitar', valor: 5 });
    expect(direcciones(accesos)).toEqual([
      'L 1094', // disperso[5] = 0
      'L 1000', // n = 3
      'L 1040', // denso[0] = 5: está
      'L 1048', // denso[2] = 4, el último
      'E 1040', // denso[0] = 4
      'E 1090', // disperso[4] = 0
      'E 1000', // n = 2
    ]);
    const despues = tras(base, [
      { tipo: 'meter', valor: 5 },
      { tipo: 'meter', valor: 1 },
      { tipo: 'meter', valor: 4 },
      { tipo: 'quitar', valor: 5 },
    ]);
    expect(despues.memoria.n).toBe(2);
    expect([despues.memoria.denso[0], despues.memoria.denso[1]]).toEqual([4, 1]);
    expect(despues.memoria.disperso[4]).toBe(0);
  });

  it('quitar uno que no está solo lo busca', () => {
    // Con la memoria a cero, disperso[9] vale 0, que es menor que n: hay que mirar denso[0].
    const { plan, accesos } = traza(tras(base, [{ tipo: 'meter', valor: 5 }]), { tipo: 'quitar', valor: 9 });
    expect(direcciones(accesos)).toEqual(['L 10a4', 'L 1000', 'L 1040']);
    expect(plan.resultado).toEqual({ tipo: 'no-estaba' });
  });

  it('vaciar escribe solo n', () => {
    const estado = tras(base, [
      { tipo: 'meter', valor: 5 },
      { tipo: 'meter', valor: 1 },
    ]);
    const { accesos } = traza(estado, { tipo: 'vaciar' });
    expect(direcciones(accesos)).toEqual(['E 1000']);
    expect(tras(base, [{ tipo: 'meter', valor: 5 }, { tipo: 'vaciar' }]).memoria.n).toBe(0);
  });

  it('recorrer lee n y luego solo las casillas de denso que cuentan, en el orden en que entraron', () => {
    const estado = tras(base, [
      { tipo: 'meter', valor: 5 },
      { tipo: 'meter', valor: 1 },
      { tipo: 'meter', valor: 4 },
    ]);
    const { plan, accesos, cuentas } = traza(estado, { tipo: 'recorrer' });
    expect(direcciones(accesos)).toEqual(['L 1000', 'L 1040', 'L 1044', 'L 1048']);
    expect(plan.resultado).toEqual({ tipo: 'recorrido', elementos: [5, 1, 4] });
    expect(cuentas).toMatchObject({ lineas: 2, comparaciones: 0 });
  });

  it('la basura no engaña: un índice que cae dentro pero no le devuelven el apunte', () => {
    // Con la semilla 1 y un universo de 16, disperso[3] empieza valiendo 0, y denso[0] lo ocupará el 5.
    const sucia: Forma = { ...base, sinLimpiar: true };
    const estado = tras(sucia, [{ tipo: 'meter', valor: 5 }]);
    expect(estado.memoria.disperso[3]).toBeUndefined();
    const { plan, accesos } = traza(estado, { tipo: 'contiene', valor: 3 });
    expect(direcciones(accesos)).toEqual(['L 108c', 'L 1000', 'L 1040']);
    expect(plan.resultado).toEqual({ tipo: 'no-esta' });
  });
});

describe('los handles con generación', () => {
  const conHandles: Forma = { ...base, handles: true, generacion: 8 };

  it('crear lee la generación de la ranura y n, y mete el handle al final del conjunto', () => {
    const { plan, accesos } = traza(tras(conHandles, []), { tipo: 'crear', ranura: 3 });
    expect(direcciones(accesos)).toEqual(['L 10c3', 'L 1000', 'E 1040', 'E 108c', 'E 1000']);
    expect(plan.resultado).toEqual({ tipo: 'creado', handle: { ranura: 3, generacion: 0 } });
  });

  it('destruir sube la generación de su ranura, y el handle viejo deja de valer', () => {
    const despues = tras(conHandles, [
      { tipo: 'crear', ranura: 3 },
      { tipo: 'destruir', handle: { ranura: 3, generacion: 0 } },
      { tipo: 'crear', ranura: 3 },
    ]);
    const { plan } = traza(despues, { tipo: 'usar', handle: { ranura: 3, generacion: 0 } });
    expect(plan.resultado).toEqual({ tipo: 'no-vale' });
    const nuevo = traza(despues, { tipo: 'usar', handle: { ranura: 3, generacion: 1 } });
    expect(nuevo.plan.resultado).toEqual({ tipo: 'vale' });
  });

  it('sin bits de generación, el handle viejo vale para el objeto nuevo', () => {
    const despues = tras({ ...conHandles, generacion: 0 }, [
      { tipo: 'crear', ranura: 3 },
      { tipo: 'destruir', handle: { ranura: 3, generacion: 0 } },
      { tipo: 'crear', ranura: 3 },
    ]);
    expect(traza(despues, { tipo: 'usar', handle: { ranura: 3, generacion: 0 } }).plan.resultado).toEqual({
      tipo: 'vale',
    });
  });
});

describe('el mapa de bits', () => {
  const mapa: Forma = { ...base, estructura: 'bits', universo: 1024 };

  it('meter lee y escribe la palabra del bit', () => {
    const { accesos } = traza(tras(mapa, []), { tipo: 'meter', valor: 40 });
    expect(direcciones(accesos)).toEqual(['L 1004', 'E 1004']);
  });

  it('recorrer lee todas las palabras, aunque el conjunto tenga uno solo', () => {
    const estado = tras(mapa, [{ tipo: 'meter', valor: 40 }]);
    const { plan, cuentas } = traza(estado, { tipo: 'recorrer' });
    expect(plan.resultado).toEqual({ tipo: 'recorrido', elementos: [40] });
    // 1024 bits son 128 bytes: dos líneas.
    expect(cuentas).toMatchObject({ lineas: 2, lecturas: 32 });
  });

  it('vaciar escribe todas las palabras', () => {
    const { cuentas } = traza(tras(mapa, [{ tipo: 'meter', valor: 40 }]), { tipo: 'vaciar' });
    expect(cuentas).toMatchObject({ lineas: 2, escrituras: 32 });
  });
});

describe('la tabla hash con sondeo lineal', () => {
  // Con 16 casillas, la casilla ideal de x es (x · 0x9e3779b1 mod 2³²) >> 28.
  const tabla: Forma = { ...base, estructura: 'hash', universo: 64, casillas: 16 };

  it('el 1 y el 22 caen en la casilla 9: el segundo sigue hasta la 10', () => {
    const estado = tras(tabla, [{ tipo: 'meter', valor: 1 }]);
    const { accesos, plan } = traza(estado, { tipo: 'meter', valor: 22 });
    // n en 0x1000; las casillas desde 0x1040. Primero busca y solo si no está mira si cabe.
    expect(direcciones(accesos)).toEqual(['L 1064', 'L 1068', 'L 1000', 'E 1068', 'E 1000']);
    expect(plan.resultado).toEqual({ tipo: 'metido' });
  });

  it('con quince elementos no cabe otro, pero meter uno que ya está sigue diciendo que está', () => {
    const quince = Array.from({ length: 15 }, (_, valor): Operacion => ({ tipo: 'meter', valor }));
    const llena = tras(tabla, quince);
    expect(traza(llena, { tipo: 'meter', valor: 15 }).plan.resultado).toEqual({ tipo: 'llena' });
    for (const repetido of quince)
      expect(traza(llena, repetido).plan.resultado).toEqual({ tipo: 'ya-estaba' });
    expect(tras(tabla, [...quince, { tipo: 'meter', valor: 15 }]).memoria.n).toBe(15);
  });

  it('quitar el 1 sube el 22 al hueco para que se siga encontrando', () => {
    const estado = tras(tabla, [
      { tipo: 'meter', valor: 1 },
      { tipo: 'meter', valor: 22 },
      { tipo: 'quitar', valor: 1 },
    ]);
    expect(estado.memoria.casillas[9]).toBe(22);
    expect(estado.memoria.casillas[10]).toBe(0xffff_ffff);
    expect(traza(estado, { tipo: 'contiene', valor: 22 }).plan.resultado).toEqual({ tipo: 'esta' });
  });

  it('recorrer lee todas las casillas, y vaciar las escribe todas y pone n a cero', () => {
    const estado = tras(tabla, [{ tipo: 'meter', valor: 1 }]);
    expect(traza(estado, { tipo: 'recorrer' }).cuentas).toMatchObject({ lineas: 1, lecturas: 16 });
    expect(traza(estado, { tipo: 'vaciar' }).cuentas).toMatchObject({ lineas: 2, escrituras: 17 });
  });
});

describe('quitar los pares mientras se recorre', () => {
  const conDosPares = tras(base, [
    { tipo: 'meter', valor: 4 },
    { tipo: 'meter', valor: 8 },
  ]);

  it('hacia delante, el que tapa el hueco no se vuelve a mirar y se escapa', () => {
    const { plan, accesos } = traza(conDosPares, { tipo: 'quitar-pares', sentido: 'adelante' });
    expect(direcciones(accesos)).toEqual([
      'L 1000',
      'L 1040', // denso[0] = 4, par
      'L 1044', // el último es el 8
      'E 1040',
      'E 10a0', // disperso[8] = 0
      'E 1000',
      'L 1000', // índice 1, y ya solo queda uno
    ]);
    expect(plan.resultado).toEqual({ tipo: 'sin-pares', quitados: [4], escapados: [8] });
  });

  it('hacia atrás, el que tapa el hueco ya se había mirado y no se escapa ninguno', () => {
    const { plan, accesos } = traza(conDosPares, { tipo: 'quitar-pares', sentido: 'atras' });
    expect(direcciones(accesos)).toEqual([
      'L 1000',
      'L 1044', // denso[1] = 8, par, y es también el último
      'L 1044',
      'E 1044',
      'E 10a0',
      'E 1000',
      'L 1040', // denso[0] = 4
      'L 1040',
      'E 1040',
      'E 1090', // disperso[4] = 0
      'E 1000',
    ]);
    expect(plan.resultado).toEqual({ tipo: 'sin-pares', quitados: [8, 4], escapados: [] });
  });

  it('solo se puede pedir con el conjunto disperso', () => {
    const conBits = tras({ ...base, estructura: 'bits' }, []);
    expect(motivoParaNoHacer(conBits, { tipo: 'quitar-pares', sentido: 'atras' })).toBe('solo-disperso');
    expect(motivoParaNoHacer(conDosPares, { tipo: 'quitar-pares', sentido: 'atras' })).toBeNull();
  });
});
