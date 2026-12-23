import { describe, expect, it } from 'vitest';
import { caben, clavesDe, meter } from './estado.ts';
import { POR_DELANTE } from './escenarios.ts';
import { motor } from './motor.ts';
import type { Estado } from './motor.ts';

function trasMeter(huecos: boolean, claves: readonly number[]) {
  let estado = motor.iniciar({ huecos, claves });
  const textos: string[] = [];
  for (;;) {
    const accion = motor.siguiente(estado);
    if (accion === null) return { estado, textos };
    const tras = motor.reducir(estado, accion);
    estado = tras.estado;
    textos.push(...tras.sucesos.map((suceso) => motor.narrar(suceso).texto));
  }
}

const dibuja = ({ casillas }: Estado): string => casillas.map((casilla) => casilla ?? '·').join(' ');

describe('cuántas admite una ventana', () => {
  it('la pequeña se llena, y cuanto mayor es, más sitio deja', () => {
    expect([0, 1, 2, 3].map(caben)).toEqual([4, 7, 11, 16]);
  });
});

describe('sin huecos', () => {
  it('por delante corre a todas cada vez', () => {
    const { estado, textos } = trasMeter(false, POR_DELANTE);
    expect(estado.movidas).toBe((16 * 17) / 2);
    expect(dibuja(estado)).toMatch(/^4 8 12 16 20 24 28 32 36 40 44 48 52 56 60 64 ·/u);
    expect(textos[3]).toBe(
      'Entra el 52. Para hacerle sitio se corren todos los que van detrás. Con él son 4 elementos.',
    );
  });

  it('por detrás no mueve a nadie', () => {
    const { estado, textos } = trasMeter(false, POR_DELANTE.toReversed());
    expect(estado.movidas).toBe(16);
    expect(textos.at(-1)).toBe('Entra el 64. Va al final, y no hay que mover a nadie.');
  });

  it('se llena con 32', () => {
    const { estado, textos } = trasMeter(
      false,
      Array.from({ length: 33 }, (_, i) => i),
    );
    expect(estado.metidas).toBe(32);
    expect(textos.at(-1)).toContain('El 32 no cabe. Con él, el array tendría 33 elementos');
  });
});

describe('con huecos', () => {
  it('reparte la primera ventana con sitio', () => {
    const { estado, textos } = trasMeter(true, POR_DELANTE);
    expect(estado.movidas).toBe(77);
    expect(textos[0]).toBe('Entra el 64. En su trozo no había nadie.');
    expect(textos[3]).toBe('Entra el 52. Cabe en su trozo de 4, y se reparten 4 elementos.');
    expect(textos[4]).toBe(
      'Entra el 48. Su trozo está lleno. La primera ventana con sitio es de 8 casillas, y se reparten 5 elementos.',
    );
    expect(textos[11]).toBe(
      'Entra el 20. Ninguna ventana menor tiene sitio. Se reparte el array entero, 12 elementos.',
    );
    expect(dibuja(estado)).toBe(
      '4 8 12 16 20 24 28 · 32 · 36 · · 40 · · 44 · 48 · · 52 · · 56 · 60 · · 64 · ·',
    );
  });

  it('al repartir no queda más hueco en un sitio que en otro', () => {
    expect(meter(motor.iniciar({ huecos: true, claves: [] }), 7)).toMatchObject({
      entra: true,
      ventana: { desde: 0, cuantas: 4 },
      movidas: 1,
    });
    const { estado } = trasMeter(true, [1, 2, 3, 4, 5]);
    expect(dibuja(estado)).toMatch(/^1 2 · 3 4 · 5 · · /u);
  });

  it('entero solo se reparte hasta la mitad', () => {
    const seguidas = Array.from({ length: 20 }, (_, i) => 90 - i);
    const { estado, textos } = trasMeter(true, seguidas);
    const primera = textos.findIndex((texto) => texto.includes('no cabe'));
    expect(primera).toBeGreaterThanOrEqual(16);
    expect(textos[primera]).toMatch(/tendría (?:1[7-9]|20) elementos, más de los que admite/u);
    expect(clavesDe(estado.casillas).length).toBeLessThan(20);
    expect(estado.pendientes).toEqual([]);
  });
});

describe('lo que hace el lector', () => {
  it('meter una que ya está no cambia nada', () => {
    const { estado } = trasMeter(true, [5, 9]);
    const tras = motor.reducir(estado, { tipo: 'meter', clave: 9 });
    expect(tras.estado).toEqual(estado);
    expect(tras.sucesos.map((suceso) => motor.narrar(suceso))).toEqual([
      { texto: 'El 9 ya está.', piezas: ['array'] },
    ]);
  });

  it('meter una de las que esperan la quita de la espera', () => {
    const tras = motor.reducir(motor.iniciar({ huecos: true, claves: [5, 9] }), { tipo: 'meter', clave: 9 });
    expect(tras.estado.pendientes).toEqual([5]);
  });

  it('vaciar empieza de cero, y sin nada en espera se dice', () => {
    const { estado } = trasMeter(true, [5, 9]);
    const vacio = motor.reducir(estado, { tipo: 'vaciar' });
    expect(vacio.estado).toEqual(motor.iniciar({ huecos: true, claves: [] }));
    expect(vacio.sucesos.flatMap((suceso) => motor.narrar(suceso).piezas ?? [])).toContain('cuenta');
    const nada = motor.reducir(vacio.estado, { tipo: 'seguir' });
    expect(nada.sucesos.map((suceso) => motor.narrar(suceso).texto)).toEqual([
      'Ya han entrado todos los que había. Mete tú otro.',
    ]);
  });

  it('cada pieza dice lo suyo', () => {
    const { estado } = trasMeter(true, [5, 9, 1, 7, 3]);
    expect(motor.examinar(estado, 'array')?.valor).toBe('5 elementos en 32 casillas');
    expect(motor.examinar(estado, 'array/trozo-0')?.valor).toBe('1, 3, hueco, 5');
    expect(motor.examinar(estado, 'ventana')?.valor).toBe('8 casillas, desde la 0');
    expect(motor.examinar(estado, 'cuenta')?.valor).toBe('15 elementos para meter 5');
    expect(motor.examinar(estado, 'array/trozo-8')).toBeNull();
    expect(motor.examinar(estado, 'nada')).toBeNull();
    expect(motor.examinar(motor.iniciar({ huecos: false, claves: [] }), 'ventana')?.valor).toBe(
      'todavía nada',
    );
  });
});
