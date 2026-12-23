import { describe, expect, it } from 'vitest';
import { dar, iniciar } from '#dominio/instrumentos/ins-anatomia-de-una-llamada/maquina.ts';
import type { Configuracion, Estado } from '#dominio/instrumentos/ins-anatomia-de-una-llamada/maquina.ts';
import {
  BYTES_A_LA_VISTA,
  comoVaElPrograma,
  comprobacionesDe,
  enLaCasilla,
  legible,
  loQueHaceElNucleo,
  memoriaPartida,
} from './lectura.ts';

const SALUDO: Configuracion = {
  peticion: 'write',
  descriptor: 1,
  direccion: 'texto',
  cuantos: 5,
  desconfia: true,
};

/** Los estados por los que pasa una petición, del primero al último. */
function historia(cambios: Partial<Configuracion> = {}): readonly Estado[] {
  const estados = [iniciar({ ...SALUDO, ...cambios })];
  for (let ultimo = estados[0]; ultimo !== undefined && !ultimo.terminado;) {
    ultimo = dar(ultimo).estado;
    estados.push(ultimo);
  }
  return estados;
}

const alFinal = (cambios: Partial<Configuracion> = {}): Estado => historia(cambios).at(-1) ?? iniciar(SALUDO);

/** Las marcas de cada paso, en tres letras: bien, mal o sin mirar. */
const marcas = (cambios?: Partial<Configuracion>): readonly string[] => {
  const letra = { bien: 'b', mal: 'm' };
  const vistas = historia(cambios).map((estado) => {
    const { numero, descriptor, direccion } = comprobacionesDe(estado);
    return [numero, descriptor, direccion].map((marca) => (marca === null ? '·' : letra[marca])).join('');
  });
  return vistas.filter((una, lugar) => una !== vistas[lugar - 1]);
};

describe('lo que mira el núcleo', () => {
  it.for([
    ['todo bien', {}, ['···', 'b··', 'bb·', 'bbb']],
    ['un número que no existe', { peticion: 'inventada', descriptor: 7 }, ['···', 'm··']],
    ['un descriptor cerrado', { descriptor: 7, direccion: 'ocho' }, ['···', 'b··', 'bm·']],
    ['una dirección del núcleo', { direccion: 'nucleo' }, ['···', 'b··', 'bb·', 'bbm']],
    ['una dirección de nadie', { direccion: 'ocho' }, ['···', 'b··', 'bb·', 'bbm']],
    [
      'si se fía, la dirección se queda sin mirar',
      { direccion: 'nucleo', desconfia: false },
      ['···', 'b··', 'bb·'],
    ],
    ['si se fía y se estrella', { direccion: 'ocho', desconfia: false }, ['···', 'b··', 'bb·']],
    ['una petición sin argumentos', { peticion: 'getpid' }, ['···', 'b··']],
    ['una petición de la que no se vuelve', { peticion: 'exit' }, ['···', 'b··']],
  ] satisfies readonly (readonly [string, Partial<Configuracion>, readonly string[]])[])(
    '%s',
    ([, cambios, esperadas]) => {
      expect(marcas(cambios)).toEqual(esperadas);
    },
  );
});

describe('la memoria del programa', () => {
  it('no señala nada hasta que `rsi` y `rdx` dicen de dónde y cuánto', () => {
    const senalados = historia().map((estado) => memoriaPartida(estado).senalados);
    expect(senalados.slice(0, 4)).toEqual(['', '', '', 'hola⏎']);
  });

  it('lo señalado puede pasar de lo escrito, y entonces coge ceros', () => {
    const { senalados, escritos, ceros } = memoriaPartida(alFinal({ cuantos: 50 }));
    expect(senalados).toBe(`hola⏎clave=tortilla⏎${'0'.repeat(50 - 20)}`);
    expect(escritos).toBe('');
    expect(ceros).toBe('0'.repeat(BYTES_A_LA_VISTA - 50));
  });

  it.for([0, 5, 19, 20, 50, 5000])('con %i pedidos se dibujan siempre los mismos bytes', (cuantos) => {
    const { senalados, escritos, ceros } = memoriaPartida(alFinal({ cuantos }));
    expect(senalados + escritos + ceros).toHaveLength(BYTES_A_LA_VISTA);
    expect(senalados).toHaveLength(Math.min(cuantos, BYTES_A_LA_VISTA));
  });

  it('una dirección de otro sitio no señala nada de aquí', () => {
    expect(memoriaPartida(alFinal({ direccion: 'nucleo' })).senalados).toBe('');
  });
});

describe('lo que se lee', () => {
  it('los bytes que han viajado enseñan el salto de línea y cuentan los ceros', () => {
    expect(legible('hola\n')).toEqual({ texto: 'hola⏎', ceros: 0 });
    expect(legible('a\n\0\0\0')).toEqual({ texto: 'a⏎', ceros: 3 });
    expect(legible('')).toEqual({ texto: '', ceros: 0 });
  });

  it('las direcciones van en hexadecimal; los números, no', () => {
    const estado = alFinal({ descriptor: 7 });
    expect(enLaCasilla(estado, 'rsi')).toBe('0x402000');
    expect(enLaCasilla(estado, 'rax')).toBe('−9');
    expect(enLaCasilla(iniciar(SALUDO), 'rcx')).toBe('0');
  });

  it('en `rsp` se dice de quién es la pila cuando es la del núcleo', () => {
    expect(new Set(historia().map((estado) => enLaCasilla(estado, 'rsp')))).toEqual(
      new Set(['0x7fffffffd6e0', 'la pila del núcleo']),
    );
  });

  it('el programa corre, espera, mira la respuesta y la recibe', () => {
    const seguidos = historia().map(comoVaElPrograma);
    expect([...new Set(seguidos)]).toEqual(['corre', 'espera', 'mira', 'recibe']);
    expect(comoVaElPrograma(alFinal({ peticion: 'exit' }))).toBe('acaba');
    expect(comoVaElPrograma(alFinal({ direccion: 'ocho', desconfia: false }))).toBe('nadie');
  });

  it('del núcleo se dice qué hace, sin repetir quién es', () => {
    const dicho = historia().map(loQueHaceElNucleo);
    expect(dicho[0]).toBe('parado');
    expect(dicho).toContain('cambia de pila');
    expect(dicho).toContain('ejecuta sysret');
    expect(loQueHaceElNucleo(alFinal({ direccion: 'ocho', desconfia: false }))).toBe('estrellado');
  });
});
