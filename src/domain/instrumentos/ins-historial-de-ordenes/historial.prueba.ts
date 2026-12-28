import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { iniciar, MODOS, ocupanTodas, reducir } from './historial.ts';
import type { Accion, Configuracion, Estado } from './historial.ts';
import { EN_BLANCO, LLENAR, PINTURAS, PIXELES } from './lienzo.ts';

const con = (resto: Partial<Configuracion> = {}): Estado =>
  iniciar({ modo: 'cambios', tope: null, guion: [], ...resto });
const tras = (estado: Estado, ...tipos: readonly Accion['tipo'][]): Estado =>
  tipos.reduce((actual, tipo) => reducir(actual, { tipo }).estado, estado);

describe('lo que ocupa cada manera', () => {
  const alLlenar = (modo: Configuracion['modo']): number => ocupanTodas(tras(con({ modo }), 'llena').ordenes);
  it('con el cubo, lo que cambia ocupa el doble que la copia, y las baldosas lo mismo', () => {
    expect([alLlenar('cambios'), alLlenar('copia'), alLlenar('baldosas')]).toEqual([1024, 512, 512]);
  });
  it('se cruzan en la mitad del lienzo, como en la fórmula', () => {
    // Ocho bytes por píxel tocado, contra cuatro por cada uno del lienzo.
    expect(8 * (PIXELES / 2)).toBe(alLlenar('copia'));
  });
  it('con una raya, las baldosas quedan entre las otras dos', () => {
    const [cambios = 0, copia = 0, baldosas = 0] = MODOS.map((modo) =>
      ocupanTodas(tras(con({ modo }), 'pinta').ordenes),
    );
    expect(cambios).toBe(8 * PINTURAS[0].sitios.length);
    expect(baldosas).toBeGreaterThan(cambios);
    expect(baldosas).toBeLessThan(copia);
  });
});

describe('la lista y el número de hechas', () => {
  it('pintar después de deshacer tira lo que se podía rehacer', () => {
    const estado = tras(con(), 'pinta', 'pinta', 'pinta', 'deshaz', 'deshaz');
    expect([estado.ordenes.length, estado.hechas]).toEqual([3, 1]);
    const { estado: despues, sucesos } = reducir(estado, { tipo: 'pinta' });
    expect(despues.ordenes.map(({ numero }) => numero)).toEqual([1, 4]);
    expect(sucesos).toMatchObject([{ tipo: 'pinta', sinRehacer: 2, quedaban: [2, 3] }]);
    expect(reducir(despues, { tipo: 'rehaz' }).sucesos).toEqual([{ tipo: 'nada-que-rehacer' }]);
  });

  it('con un tope se tiran las más viejas, y la última se queda aunque no quepa', () => {
    const estado = tras(con({ modo: 'copia', tope: 1100 }), 'pinta', 'pinta', 'pinta', 'pinta');
    expect(estado.ordenes.map(({ numero }) => numero)).toEqual([3, 4]);
    expect(estado.tiradas).toBe(2);
    const abajo = tras(estado, 'deshaz', 'deshaz');
    expect(reducir(abajo, { tipo: 'deshaz' })).toEqual({
      estado: abajo,
      sucesos: [{ tipo: 'nada-que-deshacer', tiradas: 2 }],
    });
    expect(tras(con({ modo: 'copia', tope: 100 }), 'pinta', 'pinta').ordenes).toHaveLength(1);
  });

  it('las pinturas se pisan, y por eso hace falta guardar qué había', () => {
    const tapados = PINTURAS.some((una, i) =>
      PINTURAS.slice(0, i).some((otra) => otra.sitios.some((sitio) => una.sitios.includes(sitio))),
    );
    expect(tapados).toBe(true);
    expect(LLENAR.sitios).toHaveLength(PIXELES);
  });
});

/** Como en `probar.cpp`: cosas al azar, comparando cada vez con una foto del lienzo. */
test.prop([
  fc.constantFrom(...MODOS),
  fc.option(fc.integer({ min: 100, max: 3000 })),
  fc.array(fc.constantFrom('pinta', 'llena', 'deshaz', 'rehaz'), { maxLength: 80 }),
])('deshacer deja siempre el lienzo como estaba, y rehacer también', (modo, tope, tipos) => {
  let estado = con({ modo, tope });
  // Las fotos de después de cada orden de la lista, con la de antes de la primera delante.
  let fotos = [EN_BLANCO];
  for (const tipo of tipos) {
    const antes = estado;
    estado = reducir(estado, { tipo }).estado;
    if (tipo === 'pinta' || tipo === 'llena') {
      fotos = [...fotos.slice(0, antes.hechas + 1), estado.lienzo];
      fotos = fotos.slice(fotos.length - estado.ordenes.length - 1);
    }
    expect(estado.lienzo).toEqual(fotos[estado.hechas]);
    expect(estado.hechas).toBeLessThanOrEqual(estado.ordenes.length);
    if (tope !== null && estado.ordenes.length > 1)
      expect(ocupanTodas(estado.ordenes)).toBeLessThanOrEqual(tope);
  }
});
