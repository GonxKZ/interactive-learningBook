import { fc, test as propiedad } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { lineasDeTodos, saltosDe } from './funcion.ts';
import { mesaDeLaDisposicion } from './instrumento.ts';
import type { Configuracion, Estado } from './motor.ts';
import { CORRIENTE, VECES } from './perfil.ts';
import { ejecutados, piezas, ZONAS } from './piezas.ts';
import { compilada } from './funcion.ts';

const { motor, escenarios } = mesaDeLaDisposicion;

function historia(configuracion: Configuracion) {
  const dichos: string[] = [];
  let estado: Estado = motor.iniciar(configuracion);
  while (motor.siguiente(estado) !== null) {
    const paso = motor.reducir(estado, { tipo: 'seguir' });
    estado = paso.estado;
    dichos.push(...paso.sucesos.map((suceso) => motor.narrar(suceso).texto));
  }
  return { estado, dichos };
}

const VEZ = fc.constantFrom(...VECES);
const PERFIL = fc.option(fc.record({ falta: VEZ, vale: VEZ, fuera: VEZ }));
const PEDIDO = fc.record({ falta: fc.boolean(), vale: fc.boolean(), fuera: fc.boolean() });

const valor = (estado: Estado, id: string): string | undefined => motor.examinar(estado, id)?.valor;

describe('un pedido corriente', () => {
  it('sin perfil salta por encima de las tres cosas', () => {
    const { dichos, estado } = historia({ perfil: null, pedido: CORRIENTE });
    expect(dichos).toEqual([
      'Se ejecutan 19 bytes seguidos. Quedan bastantes unidades, y hay que saltar 31 bytes hacia delante.',
      'Se ejecutan 10 bytes seguidos. El pedido no trae vale, y hay que saltar 24 bytes hacia delante.',
      'Se ejecutan 8 bytes seguidos. El pedido no va fuera, y hay que saltar 76 bytes hacia delante.',
      'Se ejecuta 1 byte, y ya está lo que hay que cobrar. Ha dado 3 saltos y ha tocado 3 líneas de la caché.',
    ]);
    expect([valor(estado, 'saltos'), valor(estado, 'lineas')]).toEqual(['3 saltos', '3 líneas']);
  });

  it('con su perfil va todo seguido', () => {
    expect(historia({ perfil: { falta: 1, vale: 0, fuera: 0 }, pedido: CORRIENTE }).dichos).toEqual([
      'Se ejecutan 47 bytes seguidos, y ya está lo que hay que cobrar. No ha dado ningún salto y ha tocado 1 línea de la caché.',
    ]);
  });
});

describe('un pedido que el perfil no esperaba', () => {
  const { dichos, estado } = historia({
    perfil: { falta: 0, vale: 0, fuera: 0 },
    pedido: { falta: false, vale: true, fuera: true },
  });

  it('va y vuelve con cada cosa', () => {
    expect(dichos).toEqual([
      'Se ejecutan 35 bytes seguidos. El pedido trae un vale, y hay que saltar 15 bytes hacia delante.',
      'Ahí solo hay otro salto, que lleva a la parte que está aparte.',
      'Ahí solo hay otro salto, que lleva 65 bytes hacia atrás.',
      'Se ejecutan 21 bytes seguidos. Acabado eso, hay que saltar de vuelta a la parte principal.',
      'Se ejecutan 12 bytes seguidos. El pedido va fuera, y hay que saltar a la parte que está aparte.',
      'Se ejecutan 39 bytes seguidos. Acabado eso, hay que saltar de vuelta a la parte principal.',
      'Se ejecutan 3 bytes seguidos, y ya está lo que hay que cobrar. Ha dado 6 saltos y ha tocado 3 líneas de la caché.',
    ]);
  });

  it('y cuando acaba, acaba', () => {
    const { estado: igual, sucesos } = motor.reducir(estado, { tipo: 'seguir' });
    expect(igual).toBe(estado);
    expect(sucesos.map((suceso) => motor.narrar(suceso).texto)).toEqual(['La función ya ha acabado.']);
    expect(motor.describir({ tipo: 'seguir' }, estado)).toBe('Seguir ejecutando');
  });
});

describe('las piezas', () => {
  const inicio = motor.iniciar({
    perfil: { falta: 1, vale: 99, fuera: 0 },
    pedido: { ...CORRIENTE, vale: true },
  });

  it('cada parte dice cuánto ocupa y por qué está donde está', () => {
    expect(ZONAS.map((zona) => valor(inicio, zona))).toEqual([
      '68 bytes en 3 trozos, sin ejecutar',
      '31 bytes en un trozo, sin ejecutar',
      '24 bytes en un trozo, sin ejecutar',
      '39 bytes en un trozo, sin ejecutar',
    ]);
    expect(['falta', 'vale', 'fuera'].map((id) => motor.examinar(inicio, id)?.explicacion)).toEqual([
      'En el perfil pasaba una vez de cada cien, y GCC lo ha quitado de en medio.',
      'En el perfil pasaba casi siempre, y va seguido con lo demás.',
      'En el perfil no pasó nunca, y GCC lo ha llevado a otra zona del programa.',
    ]);
    const sinPerfil = motor.iniciar({ perfil: null, pedido: CORRIENTE });
    expect(motor.examinar(sinPerfil, 'vale')?.explicacion).toBe(
      'Sin perfil, está donde se escribió en el programa.',
    );
    expect(motor.examinar(sinPerfil, 'todos')?.explicacion).toBe('Mirar cada cosa, multiplicar y volver.');
    // Aquí GCC adelanta trabajo, y tres bytes de lo que falta se quedan con el vale, que no salió nunca.
    const adelanta = motor.iniciar({ perfil: { falta: 99, vale: 0, fuera: 0 }, pedido: CORRIENTE });
    expect(motor.examinar(adelanta, 'falta')?.explicacion).toBe(
      'En el perfil pasaba casi siempre, y casi todo va seguido con lo demás.',
    );
    expect(motor.describir({ tipo: 'seguir' }, sinPerfil)).toBe(
      'Ejecutar desde el principio hasta que toque saltar',
    );
  });

  it('el perfil y el pedido se leen', () => {
    expect(valor(inicio, 'perfil')).toBe(
      'faltan unidades, 1 de cada 100; trae vale, 99 de cada 100; va fuera, nunca',
    );
    expect(valor(inicio, 'pedido')).toBe('trae vale');
    const otro = motor.iniciar({ perfil: null, pedido: { falta: true, vale: false, fuera: true } });
    expect([valor(otro, 'perfil'), valor(otro, 'pedido')]).toEqual(['ninguno', 'faltan unidades y va fuera']);
    expect(valor(motor.iniciar({ perfil: null, pedido: CORRIENTE }), 'pedido')).toBe('corriente');
    expect(motor.examinar(inicio, 'nada')).toBeNull();
  });
});

describe('con cualquier perfil y cualquier pedido', () => {
  propiedad.prop([PERFIL, PEDIDO])(
    'se acaba, y las cuentas del final son las del camino',
    (perfil, pedido) => {
      const { estado, dichos } = historia({ perfil, pedido });
      expect(estado.sitio).toBeNull();
      expect(dichos).toHaveLength(saltosDe(estado.tramos) + 1);
      expect(dichos.length).toBeLessThanOrEqual(7);
      expect(valor(estado, 'lineas')).toMatch(new RegExp(`^${lineasDeTodos(estado.tramos).length} `, 'u'));
    },
  );

  propiedad.prop([PERFIL, PEDIDO])('no se ejecuta nada de lo que al pedido no le pasa', (perfil, pedido) => {
    const { estado } = historia({ perfil, pedido });
    for (const trozo of compilada(perfil).trozos) {
      if (trozo.zona !== 'todos' && !pedido[trozo.zona]) expect(ejecutados(trozo, estado.tramos)).toBe(0);
    }
  });

  propiedad.prop([PERFIL, PEDIDO])('todas las piezas existen siempre', (perfil, pedido) => {
    const { estado } = historia({ perfil, pedido });
    for (const id of piezas()) expect(motor.examinar(estado, id)?.id).toBe(id);
  });
});

it('las escenas son tres', () => {
  expect(escenarios.map(({ id }) => id)).toEqual([
    ...['un-error-que-casi-no-pasa', 'el-perfil-de-otra-tienda', 'pon-tu-el-perfil'],
  ]);
});
