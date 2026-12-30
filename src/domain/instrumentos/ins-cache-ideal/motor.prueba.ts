import { describe, expect, it } from 'vitest';
import { dentro, total } from './estado.ts';
import { motor } from './motor.ts';
import type { Estado } from './motor.ts';
import { CABIDAS, matrizDe, MULTIPLICACIONES, ordenDe, sitiosDe, TESELAS } from './producto.ts';
import type { Cabida, Tesela } from './producto.ts';

const alFinal = (tesela: Tesela, cabida: Cabida): Estado => {
  let estado = motor.iniciar({ tesela, cabida });
  for (;;) {
    const accion = motor.siguiente(estado);
    if (accion === null) return estado;
    estado = motor.reducir(estado, accion).estado;
  }
};

/** La misma cuenta hecha aparte, con un array que hace de cola. */
function aMano(tesela: Tesela, cabida: Cabida): number {
  const cola: number[] = [];
  let fallos = 0;
  for (const una of ordenDe(tesela))
    for (const sitio of sitiosDe(una)) {
      const linea = Math.floor(sitio / 64);
      const donde = cola.indexOf(linea);
      if (donde >= 0) cola.splice(donde, 1);
      else {
        fallos += 1;
        if (cola.length === cabida) cola.shift();
      }
      cola.push(linea);
    }
  return fallos;
}

describe('las líneas que se traen', () => {
  it.each([
    [16, 16, 4160],
    [8, 16, 192],
    [8, 8, 4224],
    [4, 8, 768],
    [8, 32, 160],
    [16, 64, 96],
  ] as const)('con teselas de %i y %i líneas son %i', (tesela, cabida, lineas) => {
    expect(total(alFinal(tesela, cabida).traidas)).toBe(lineas);
  });

  it('salen las mismas contándolas de otra manera', () => {
    for (const tesela of TESELAS)
      for (const cabida of CABIDAS)
        expect(total(alFinal(tesela, cabida).traidas), `${tesela}, ${cabida}`).toBe(aMano(tesela, cabida));
  });
});

describe('el producto', () => {
  it.each(TESELAS)('con teselas de %i se hacen todas, y cada una una vez', (tesela) => {
    const orden = ordenDe(tesela);
    expect(orden).toHaveLength(MULTIPLICACIONES);
    expect(new Set(orden.map(({ i, j, k }) => `${i},${j},${k}`)).size).toBe(MULTIPLICACIONES);
  });

  it('cada número está en su matriz', () => {
    expect(sitiosDe({ i: 1, j: 2, k: 3 })).toEqual([19 * 8, (256 + 50) * 8, (512 + 18) * 8]);
    expect(sitiosDe({ i: 15, j: 15, k: 15 }).map((sitio) => matrizDe(Math.floor(sitio / 64)))).toEqual([
      'a',
      'b',
      'c',
    ]);
  });
});

describe('lo que se cuenta y lo que hace el lector', () => {
  it('el primer tramo sin teselas trae una fila de a, b muchas veces y una fila de c', () => {
    const { estado, sucesos } = motor.reducir(motor.iniciar({ tesela: 16, cabida: 16 }), { tipo: 'seguir' });
    expect(estado.traidas).toEqual({ a: 2, b: 256, c: 2 });
    expect(total(dentro(estado))).toBe(16);
    expect(sucesos.map((suceso) => motor.narrar(suceso))).toEqual([
      {
        texto:
          'Van 256 de las 4096 multiplicaciones. En este tramo se han traído 2 líneas de a, 256 líneas de b y 2 líneas de c.',
        piezas: ['cache', 'a', 'b', 'c', 'cuenta'],
      },
    ]);
  });

  it('si cabe todo, llega un momento en que no hace falta traer nada', () => {
    let estado = motor.iniciar({ tesela: 16, cabida: 64 });
    const textos: string[] = [];
    for (let paso = 0; paso < 17; paso += 1) {
      const tras = motor.reducir(estado, { tipo: 'seguir' });
      estado = tras.estado;
      textos.push(...tras.sucesos.map((suceso) => motor.narrar(suceso).texto));
    }
    expect(textos[1]).toContain('2 líneas de a y 2 líneas de c.');
    expect(textos[16]).toContain('Se han traído 96 líneas.');
  });

  it('cambiar la tesela o la caché empieza de cero', () => {
    const otra = motor.reducir(alFinal(16, 16), { tipo: 'partir', tesela: 4 });
    expect(otra.estado).toEqual(motor.iniciar({ tesela: 4, cabida: 16 }));
    expect(otra.sucesos.map((suceso) => motor.narrar(suceso).texto).join('')).toContain('teselas de 4 por 4');
    const mayor = motor.reducir(otra.estado, { tipo: 'agrandar', cabida: 64 }).estado;
    expect(mayor).toEqual(motor.iniciar({ tesela: 4, cabida: 64 }));
  });

  it('cada pieza dice lo suyo', () => {
    const estado = alFinal(8, 16);
    expect(motor.examinar(estado, 'b')?.valor).toBe('64 líneas de la memoria, 8 ahora en la caché');
    expect(motor.examinar(estado, 'cuenta')?.valor).toBe('192 líneas para 4096 multiplicaciones');
    expect(motor.examinar(estado, 'cache')?.valor).toMatch(/^16 de 16 líneas: \d+ de a, 8 de b y \d+ de c$/u);
    expect(motor.examinar(estado, 'd')).toBeNull();
  });
});
