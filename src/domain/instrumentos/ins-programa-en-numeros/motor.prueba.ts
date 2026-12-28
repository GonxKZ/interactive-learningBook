import { describe, expect, it } from 'vitest';
import { desensamblar } from '#dominio/instrumentos/ins-cpu-minima/maquina.ts';
import { motor } from './instrumento.ts';
import { DOBLA_DOS_VECES, OTRA_CUENTA, RENUMERADO, SE_LLAMA, SIN_RENUMERAR } from './programas.ts';

function correr(memoria: readonly number[], tope = 100) {
  let estado = motor.iniciar({ memoria });
  let ordenes = 0;
  for (
    let accion = motor.siguiente(estado);
    accion !== null && ordenes < tope;
    accion = motor.siguiente(estado)
  ) {
    estado = motor.reducir(estado, accion).estado;
    ordenes++;
  }
  return { ...estado.maquina, ordenes };
}

describe('la cuenta que sale mal la segunda vez', () => {
  it('suma encima de lo que había', () => {
    expect(correr(OTRA_CUENTA).memoria[13]).toBe(41);
  });

  it('con las dos órdenes por delante y sin tocar nada más, no se para', () => {
    const { fase, contador, memoria } = correr(SIN_RENUMERAR, 500);
    expect(fase).not.toBe('parada');
    expect(contador).toBe(8);
    expect(memoria[13]).toBe(5);
  });

  it('basta con cambiar dos números, y vale para cualquier cuenta que quepa', () => {
    expect(SIN_RENUMERAR.filter((numero, celda) => numero !== RENUMERADO[celda])).toEqual([104, 80]);
    for (const [a, b] of [
      [5, 4],
      [7, 3],
      [12, 11],
    ] as const)
      expect(correr(RENUMERADO.with(14, a).with(15, b).with(13, 99), 200).memoria[13]).toBe(a * b);
  });

  it('cada uno de los dos números hace falta', () => {
    expect(correr(RENUMERADO.with(8, 104), 500).fase).not.toBe('parada');
    expect(correr(RENUMERADO.with(9, 80), 500).memoria[13]).toBe(5);
  });
});

describe('una subrutina que lleva la vuelta escrita', () => {
  it('dobla dos veces y vuelve cada vez a un sitio', () => {
    const { memoria, fase, ordenes } = correr(DOBLA_DOS_VECES);
    expect([memoria[10], fase, ordenes]).toEqual([20, 'parada', 15]);
    expect(desensamblar(memoria[9] ?? 0)).toBe('JUMP 4');
  });

  it('si se llama a sí misma pierde la primera vuelta', () => {
    expect(correr(SE_LLAMA(0)).fase).toBe('parada');
    for (const veces of [1, 2, 5]) {
      const { memoria, fase, contador } = correr(SE_LLAMA(veces), 500);
      expect([memoria[14], fase, contador]).toEqual([0, 'buscar', 10]);
      expect(desensamblar(memoria[10] ?? 0)).toBe('JUMP 10');
    }
  });
});

describe('lo que se enseña de la máquina', () => {
  /** Los estados por los que pasa un programa, con lo que se cuenta de cada paso. */
  const vivir = (memoria: readonly number[]) => {
    let estado = motor.iniciar({ memoria });
    const estados = [estado];
    const nombradas = new Set<string>();
    for (let paso = 0; paso < 20; paso++) {
      const { estado: despues, sucesos } = motor.reducir(estado, { tipo: 'orden' });
      for (const suceso of sucesos) for (const id of motor.narrar(suceso).piezas ?? []) nombradas.add(id);
      estado = despues;
      estados.push(estado);
    }
    return { estados, nombradas };
  };

  it('es la memoria, el contador, la orden y el acumulador', () => {
    const [estado] = vivir(OTRA_CUENTA).estados;
    if (estado === undefined) throw new Error('No hay ningún estado');
    expect(motor.piezas(estado)).toEqual(['memoria', 'contador', 'instruccion', 'acumulador']);
    for (const id of ['alu', 'alu/cifra-0', 'control', 'dato', 'cero'] as const)
      expect(motor.examinar(estado, id)).toBeNull();
  });

  it('ni las flechas ni lo que se cuenta hablan de otra pieza', () => {
    const { estados, nombradas } = vivir(DOBLA_DOS_VECES);
    for (const estado of estados) {
      const vivas = motor.piezas(estado).flatMap((id) => [id, ...(motor.examinar(estado, id)?.partes ?? [])]);
      for (const id of vivas)
        for (const { hacia } of motor.examinar(estado, id)?.relaciones ?? []) expect(vivas).toContain(hacia);
      for (const id of nombradas) expect(vivas).toContain(id);
    }
    expect(nombradas).toContain('memoria/celda-9');
  });
});

describe('lo que se cuenta de cada orden', () => {
  /** Lo que se cuenta de cada una de las primeras órdenes de un programa. */
  const contadas = (memoria: readonly number[], ordenes: number): readonly (readonly string[])[] => {
    let estado = motor.iniciar({ memoria });
    return Array.from({ length: ordenes }, () => {
      const { estado: despues, sucesos } = motor.reducir(estado, { tipo: 'orden' });
      estado = despues;
      return sucesos.map((suceso) => motor.narrar(suceso).texto);
    });
  };

  it('es lo que se ve moverse', () => {
    const [carga, suma, guarda, , , , salta] = contadas(OTRA_CUENTA, 7);
    expect(carga).toEqual([
      'En la celda 0 hay un 29, que se lee «LOAD 13». El contador pasa a 1.',
      'En la celda 13 hay un 21.',
      'El acumulador pasa a valer 21.',
    ]);
    expect(suma?.at(-1)).toBe('Suma 21 y 5, y el acumulador pasa a valer 26.');
    expect(guarda).toEqual([
      'En la celda 2 hay un 45, que se lee «STORE 13». El contador pasa a 3.',
      'La celda 13 pasa a valer 26.',
    ]);
    expect(salta?.at(-1)).toBe('El acumulador no es 0, así que se sigue por la orden siguiente.');
  });

  it('la máquina se para con un HALT y con un número que no es ninguna orden', () => {
    expect(contadas([0], 1)).toEqual([
      ['En la celda 0 hay un 0, que se lee «HALT». El contador pasa a 1.', 'La máquina se para.'],
    ]);
    expect(contadas([255], 1)).toEqual([
      ['En la celda 0 hay un 255, que no es ninguna orden. El contador pasa a 1.', 'La máquina se para.'],
    ]);
  });

  it('no nombra nada de lo que aquí no se enseña', () => {
    for (const memoria of [OTRA_CUENTA, SIN_RENUMERAR, DOBLA_DOS_VECES, SE_LLAMA(1)])
      expect(contadas(memoria, 25).flat().join(' ')).not.toMatch(/ALU|registro|dato|mandos?/u);
  });
});

it('la acción de cada paso dice qué número va a obedecer', () => {
  const estado = motor.iniciar({ memoria: OTRA_CUENTA });
  expect(motor.describir({ tipo: 'orden' }, estado)).toBe('La orden 29, en la celda 0');
  expect(motor.describir({ tipo: 'escribe', celda: 3, valor: 9 }, estado)).toBe('Pon un 9 en la celda 3');
});
