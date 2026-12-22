import { describe, expect, it } from 'vitest';
import { DEL_NUCLEO, DEL_TEXTO, PILA_DEL_NUCLEO, PILA_DEL_PROGRAMA, dar, iniciar } from './maquina.ts';
import type { Configuracion, Estado, Hecho } from './maquina.ts';

const SALUDO: Configuracion = {
  peticion: 'write',
  descriptor: 1,
  direccion: 'texto',
  cuantos: 5,
  desconfia: true,
};

function correr(cambio: Partial<Configuracion>, pasos = 40): { estado: Estado; tipos: readonly string[] } {
  let estado = iniciar({ ...SALUDO, ...cambio });
  const hechos: Hecho[] = [];
  for (let paso = 0; paso < pasos && !estado.terminado; paso += 1) {
    const siguiente = dar(estado);
    estado = siguiente.estado;
    hechos.push(siguiente.hecho);
  }
  return { estado, tipos: hechos.map(({ tipo }) => tipo) };
}

describe('un saludo', () => {
  it('pasa por estos pasos, en este orden', () => {
    expect(correr({}).tipos).toEqual([
      ...['carga', 'carga', 'carga', 'carga', 'cruza'],
      ...['cambia-de-pila', 'guarda', 'encuentra-la-funcion', 'encuentra-el-archivo', 'copia', 'escribe'],
      ...['restaura', 'vuelve', 'traduce'],
    ]);
  });

  it('acaba con las cinco letras en la pantalla y un 5 en `rax`', () => {
    expect(correr({}).estado).toMatchObject({ pantalla: 'hola\n', resultado: 5, errno: null, nivel: 3 });
  });

  it('deja los argumentos en sus registros antes de cruzar', () => {
    expect(correr({}, 4).estado.registros).toMatchObject({ rax: 1, rdi: 1, rsi: DEL_TEXTO, rdx: 5 });
  });

  it('al cruzar, `rcx` se queda con la vuelta y `r11` con las banderas, y ya no se recuperan', () => {
    const { estado } = correr({}, 5);
    expect(estado).toMatchObject({ nivel: 0, registros: { rcx: 0x401018, r11: 0x202 } });
    expect(correr({}).estado.registros).toMatchObject({
      rdi: 1,
      rsi: DEL_TEXTO,
      rdx: 5,
      rcx: 0x401018,
      r11: 0x202,
    });
  });

  it('entra con la pila del programa, trabaja en la del núcleo y devuelve la del programa', () => {
    const pilas = [4, 5, 6, 7, 11, 12].map((pasos) => correr({}, pasos).estado);
    expect(pilas.map(({ registros }) => registros.rsp)).toEqual([
      ...[PILA_DEL_PROGRAMA, PILA_DEL_PROGRAMA],
      ...[PILA_DEL_NUCLEO, PILA_DEL_NUCLEO, PILA_DEL_NUCLEO],
      PILA_DEL_PROGRAMA,
    ]);
    expect(pilas.map(({ pilaApuntada }) => pilaApuntada)).toEqual([
      ...[null, null, PILA_DEL_PROGRAMA],
      ...[null, null, null],
    ]);
    expect(pilas[3]?.guardados).toMatchObject({ rsp: PILA_DEL_PROGRAMA, rcx: 0x401018, rax: 1 });
  });

  it('si pide de más, salen también los bytes que hay detrás', () => {
    const { estado } = correr({ cuantos: 50 });
    expect(estado.resultado).toBe(50);
    expect(estado.pantalla).toHaveLength(50);
    expect(estado.pantalla).toMatch(/^hola\nclave=/u);
  });

  it('si pide de menos, salen menos y no es un error', () => {
    expect(correr({ cuantos: 3 }).estado).toMatchObject({ pantalla: 'hol', resultado: 3, errno: null });
  });
});

describe('las negativas', () => {
  it.each([
    ['un número que no existe', { peticion: 'inventada' }, -38, 'no-hay-funcion', 38],
    ['un descriptor cerrado', { descriptor: 7 }, -9, 'no-hay-archivo', 9],
    ['la dirección 8', { direccion: 'ocho' }, -14, 'falla-la-copia', 14],
    ['una dirección del núcleo', { direccion: 'nucleo' }, -14, 'es-del-nucleo', 14],
  ] as const)('%s', (_, cambio, respuesta, tipo, errno) => {
    const { estado, tipos } = correr(cambio);
    expect(tipos).toContain(tipo);
    expect(estado).toMatchObject({ respuesta, resultado: -1, errno, pantalla: '' });
  });

  it('si fallan a la vez el descriptor y la dirección, gana el descriptor', () => {
    expect(correr({ descriptor: 7, direccion: 'ocho' }).estado.respuesta).toBe(-9);
  });

  // Comparadas con Linux 7.0: las mismas peticiones sobre una tubería contestan lo mismo.
  it.each([
    ['justo una página', { cuantos: 4096 }, 4096],
    ['un byte más que la página', { cuantos: 4097 }, 4096],
    ['cero bytes', { cuantos: 0 }, 0],
    ['cero bytes de la dirección 8', { cuantos: 0, direccion: 'ocho' }, 0],
    ['cero bytes de una dirección del núcleo', { cuantos: 0, direccion: 'nucleo' }, -14],
    ['un byte de la dirección 8', { cuantos: 1, direccion: 'ocho' }, -14],
  ] as const)('%s', (_, cambio, respuesta) => {
    const { estado } = correr(cambio);
    expect(estado.respuesta).toBe(respuesta);
    expect(estado.pantalla).toHaveLength(Math.max(respuesta, 0));
  });

  it('por el descriptor 2 también se escribe en la pantalla', () => {
    expect(correr({ descriptor: 2 }).estado.pantalla).toBe('hola\n');
  });
});

describe('las otras dos peticiones', () => {
  it('`getpid` no lleva argumentos y contesta con un número', () => {
    const { estado, tipos } = correr({ peticion: 'getpid' });
    expect(tipos).toEqual([
      'carga',
      'cruza',
      'cambia-de-pila',
      'guarda',
      'encuentra-la-funcion',
      'apunta-el-numero',
      'restaura',
      'vuelve',
      'traduce',
    ]);
    expect(estado).toMatchObject({ resultado: 4137, registros: { rcx: 0x401007, rax: 4137 } });
  });

  it('`exit` no vuelve', () => {
    const { estado, tipos } = correr({ peticion: 'exit' });
    expect(tipos.at(-1)).toBe('acaba');
    expect(estado).toMatchObject({ terminado: true, resultado: null, nivel: 0 });
  });
});

describe('un núcleo que se fía', () => {
  it('escribe en la pantalla lo que hay en su propia memoria', () => {
    const { estado } = correr({ desconfia: false, direccion: 'nucleo', cuantos: 20 });
    expect(estado.pantalla).toMatch(/^datos de otro/u);
    expect(estado.resultado).toBe(20);
  });

  it('se estrella con una dirección en la que no hay nada', () => {
    const { estado, tipos } = correr({ desconfia: false, direccion: 'ocho' });
    expect(tipos.at(-1)).toBe('se-estrella');
    expect(estado).toMatchObject({ terminado: true, estrellado: true });
  });

  it('se estrella al pasar de la página, en el primer byte que no hay', () => {
    const paso = dar(correr({ desconfia: false, cuantos: 4097 }, 9).estado);
    expect(paso.hecho).toEqual({ tipo: 'se-estrella', direccion: DEL_TEXTO + 4096 });
    expect(paso.estado).toMatchObject({ estrellado: true, pantalla: '' });
  });

  it('no se estrella si no tiene que leer nada', () => {
    expect(correr({ desconfia: false, direccion: 'ocho', cuantos: 0 }).estado.resultado).toBe(0);
  });

  it('las dos direcciones están lejos la una de la otra', () => {
    expect(DEL_NUCLEO).toBeGreaterThan(DEL_TEXTO);
  });
});

it('después de terminar no cambia nada', () => {
  const { estado } = correr({});
  const despues = dar(estado);
  expect(despues.estado).toBe(estado);
  expect(despues.hecho).toEqual({ tipo: 'ya-ha-terminado', como: 'vuelto' });
});
