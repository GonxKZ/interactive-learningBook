import { describe, expect, it } from 'vitest';
import { probarMesa } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDeLaMismaSuma } from './instrumento.ts';
import { cotaDe, empezar, enHexadecimal, errorDe, resultadoDe, sumasDelMasHondo } from './lectura.ts';
import { motor } from './motor.ts';
import type { Estado, Manera } from './motor.ts';

function acabar(manera: Manera, potencia: number): Estado {
  let ahora = motor.iniciar({ manera, potencia });
  for (let toca = motor.siguiente(ahora); toca !== null; toca = motor.siguiente(ahora))
    ahora = motor.reducir(ahora, toca).estado;
  return ahora;
}

/** Junta de dos en dos, y al acabar, del grupo más pequeño al más grande. Cada grupo lleva las sumas del suyo que más. */
function lasDelQueMasPasa(cuantos: number): number {
  const grupos: { tamano: number; sumas: number }[] = [];
  for (let i = 0; i < cuantos; i += 1) {
    let nuevo = { tamano: 1, sumas: 0 };
    for (let ultimo = grupos.at(-1); ultimo?.tamano === nuevo.tamano; ultimo = grupos.at(-1)) {
      nuevo = { tamano: 2 * nuevo.tamano, sumas: Math.max(ultimo.sumas, nuevo.sumas) + 1 };
      grupos.pop();
    }
    grupos.push(nuevo);
  }
  return grupos.reduceRight((van, { sumas }) => (van < 0 ? sumas : Math.max(van, sumas) + 1), -1);
}

describe('la lista entera', () => {
  // Los mismos bits que escriben `cuatro/suma.c` y `ordenes/ordenes.c`.
  it.each<[Manera, string, number]>([
    ['en-orden', '4b000ea6', 1223.4],
    ['carriles', '4b0009f0', 17.4],
    ['trozos', '4b0009ca', -20.6],
    ['parejas', '4b0009df', 0.4],
  ])('sumada %s acaba en los bits del programa', (manera, bits, error) => {
    const final = acabar(manera, 24);
    expect(enHexadecimal(resultadoDe(final))).toBe(bits);
    expect(errorDe(final)).toBeCloseTo(error, 0);
    expect(final.exacta).toBe(8_391_134.582_031_25);
  });
});

describe('la cota', () => {
  it('no promete nada con dieciséis millones de sumas seguidas', () => {
    expect(cotaDe(acabar('en-orden', 24))).toBeNull();
    expect(motor.examinar(acabar('en-orden', 24), 'error')?.cifras?.[0]?.valor).toBe('cualquier cosa');
  });

  // Es la cuenta que hace `reduccion` para el mismo árbol y la misma lista.
  it('por parejas es de 12, porque cada número pasa por 24 sumas', () => {
    const final = acabar('parejas', 24);
    expect(sumasDelMasHondo(final)).toBe(24);
    expect(cotaDe(final)).toBeCloseTo(12, 1);
  });

  it('por parejas cuenta las sumas del que más pasa, vaya por donde vaya la lista', () => {
    const cuantos = 1024;
    const cortas = Array.from({ length: cuantos }, (_, i) => ({
      ...empezar('parejas', cuantos),
      sumados: i + 1,
    }));
    expect(cortas.map(sumasDelMasHondo)).toEqual(cortas.map(({ sumados }) => lasDelQueMasPasa(sumados)));
  });
});

describe('las piezas', () => {
  it('por parejas, al acabar solo queda un grupo con todo', () => {
    const final = acabar('parejas', 10);
    const totales = motor.examinar(final, 'totales')?.partes ?? [];
    const llenos = totales.filter((id) => motor.examinar(final, id)?.valor !== 'vacío');
    expect(llenos).toEqual(['total-10']);
    expect(motor.examinar(final, 'total-10')?.nombre).toBe('Un grupo de 1024');
  });

  it('no existen las que no son', () => {
    const estado = motor.iniciar({ manera: 'trozos', potencia: 10 });
    expect(motor.examinar(estado, 'total-8')).toBeNull();
    expect(motor.examinar(estado, 'otra')).toBeNull();
    expect(motor.examinar(estado, 'total-7')?.nombre).toBe('El total del trozo 8');
  });
});

describe('lo que se cuenta', () => {
  it('avisa cuando la lista se ha acabado', () => {
    const final = acabar('carriles', 6);
    const { estado, sucesos } = motor.reducir(final, { tipo: 'avanzar' });
    expect(estado).toBe(final);
    expect(sucesos.map(({ tipo }) => tipo)).toEqual(['no-procede']);
  });

  it('vuelve a empezar al cambiar de orden', () => {
    const { estado } = motor.reducir(acabar('carriles', 6), { tipo: 'manera', cual: 'parejas' });
    expect(estado).toEqual(motor.iniciar({ manera: 'parejas', potencia: 6 }));
  });

  it('no deja la lista más corta que las tandas ni más larga que la del capítulo', () => {
    expect(motor.iniciar({ manera: 'parejas', potencia: 1 }).cuantos).toBe(32);
    expect(motor.iniciar({ manera: 'parejas', potencia: 60 }).cuantos).toBe(2 ** 24);
  });
});

probarMesa(mesaDeLaMismaSuma);
