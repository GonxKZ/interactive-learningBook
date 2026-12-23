import { describe, expect, it } from 'vitest';
import type { Final } from './arranque.ts';
import type { Queja, SeccionColocada } from './enlace.ts';
import type { Accion, Estado, Hecho } from './estado.ts';
import { DEL_CAPITULO } from './guiones.ts';
import { motor } from './motor.ts';

const AVANZAR: Accion = { tipo: 'avanzar' };
const contar = (hecho: Hecho): string => motor.narrar({ hecho, piezas: [] }).texto;

const INICIAL = motor.iniciar({ programa: 'caja', guion: DEL_CAPITULO });

function estadosDe(inicial: Estado): readonly Estado[] {
  const estados = [inicial];
  for (let actual = inicial; motor.siguiente(actual) !== null;) {
    actual = motor.reducir(actual, AVANZAR).estado;
    estados.push(actual);
  }
  return estados;
}

describe('lo que se dice antes de cada paso', () => {
  it('del guion a `main`', () => {
    expect(estadosDe(INICIAL).map((estado) => motor.describir(AVANZAR, estado))).toEqual([
      'El enlazador lee el guion y coloca la primera sección',
      'El enlazador coloca la sección siguiente',
      'El enlazador coloca la sección siguiente',
      'El enlazador coloca la sección siguiente',
      'El enlazador coloca la sección siguiente',
      'Se graba la flash, se apaga el chip y se vuelve a encender',
      'El procesador sale del reinicio y lee dos palabras',
      '`arrancar` copia las variables con valor',
      '`arrancar` pone a cero las demás',
      '`arrancar` llama a `main`',
      'No pasa nada más hasta el siguiente reinicio',
    ]);
  });

  it('si no enlaza', () => {
    const final = estadosDe(motor.iniciar({ programa: 'recorrido', guion: DEL_CAPITULO })).at(-1) ?? INICIAL;
    expect(motor.describir(AVANZAR, final)).toBe('No hay programa que grabar');
  });

  it.each<[Accion, string]>([
    [{ tipo: 'cambiar-guion', guion: '' }, 'Cambiar el guion y empezar de nuevo'],
    [{ tipo: 'cambiar-programa', programa: 'caja' }, 'Enlazar el programa del capítulo'],
    [{ tipo: 'cambiar-programa', programa: 'con-paredes' }, 'Enlazar el programa con la tabla `paredes`'],
    [{ tipo: 'cambiar-programa', programa: 'recorrido' }, 'Enlazar el programa que guarda el recorrido'],
  ])('%j', (accion, texto) => {
    expect(motor.describir(accion, INICIAL)).toBe(texto);
  });
});

describe('de qué se queja el enlazador', () => {
  it.each<[Queja, string]>([
    [
      { clase: 'no-se-entiende', linea: 3, que: '%%' },
      'En la línea 3 hay algo que este enlazador no entiende: `%%`.',
    ],
    [
      { clase: 'no-se-entiende', linea: 1, que: '`' },
      'En la línea 1 hay algo que este enlazador no entiende: «\\`».',
    ],
    [
      { clase: 'sin-region', linea: 4, region: 'ROM' },
      'La línea 4 habla de la memoria `ROM`, que no está en `MEMORY`.',
    ],
    [
      { clase: 'fuera-de-las-regiones', linea: 5, seccion: '.text' },
      'A la sección `.text`, de la línea 5, le falta decir en qué memoria va, con `>`.',
    ],
    [
      { clase: 'sin-valor', linea: 6, nombre: 'tope' },
      'En la línea 6, el enlazador todavía no sabe cuánto vale `tope`.',
    ],
    [
      { clase: 'punto-atras', linea: 7, seccion: '.data' },
      'La línea 7 manda el punto hacia atrás dentro de `.data`, y ahí ya hay algo.',
    ],
    [
      { clase: 'no-cabe', seccion: '.bss', region: 'SRAM', sobran: 248 },
      'La sección `.bss` no cabe en `SRAM`: sobran 248 bytes.',
    ],
    [
      { clase: 'no-cabe', seccion: '.bss', region: 'SRAM', sobran: 1 },
      'La sección `.bss` no cabe en `SRAM`: sobran 1 byte.',
    ],
    [
      { clase: 'se-pisan', una: '.text', otra: '.data', cual: 'vma' },
      '`.text` y `.data` comparten direcciones.',
    ],
    [
      { clase: 'se-pisan', una: '.text', otra: '.data', cual: 'lma' },
      '`.text` y `.data` comparten direcciones al cargarse.',
    ],
    [
      { clase: 'sin-recoger', archivo: 'caja.o', seccion: '.bss' },
      'Ninguna línea recoge la sección `.bss` de `caja.o`.',
    ],
    [{ clase: 'sin-definir', nombre: 'datos_fin' }, 'El programa usa `datos_fin` y nadie lo ha definido.'],
  ])('%j', (queja, texto) => {
    expect(contar({ tipo: 'se-queja', quejas: [queja] })).toBe(texto);
  });

  it('si son varias, van seguidas', () => {
    const quejas: readonly Queja[] = [
      { clase: 'sin-definir', nombre: 'uno' },
      { clase: 'sin-definir', nombre: 'dos' },
    ];
    expect(contar({ tipo: 'se-queja', quejas })).toBe(
      'El programa usa `uno` y nadie lo ha definido. El programa usa `dos` y nadie lo ha definido.',
    );
  });
});

describe('cómo se cuenta cada paso', () => {
  const seccion: SeccionColocada = {
    nombre: '.x',
    vma: 0x20000000,
    lma: 0x20000000,
    tamano: 1,
    region: 'SRAM',
    carga: null,
    conBytes: true,
    entradas: [],
  };
  const caja = (cuantasConRuido: number): Final['caja'] =>
    [0, 1, 2, 3].map((i) => (i < cuantasConRuido ? { x: null, v: 1 } : { x: 0, v: 1 }));
  const NO_LLEGA = 'Es un fallo, y `main` no llega a empezar.';

  it.each<[string, Hecho, string]>([
    [
      'una sección con bytes',
      { tipo: 'coloca', seccion },
      '`.x` va en 0x20000000, en `SRAM`, y mide 1 byte.',
    ],
    [
      'una sección sin bytes',
      { tipo: 'coloca', seccion: { ...seccion, conBytes: false } },
      '`.x` va en 0x20000000, en `SRAM`, y mide 1 byte. No tiene bytes en el archivo, solo el tamaño.',
    ],
    [
      'una copia que no es la caja',
      { tipo: 'copia', tramo: { desde: 0x20000000, hasta: 0x20000004, origen: 0x080000e4 }, esLaCaja: false },
      '`arrancar` copia 4 bytes desde 0x080000E4 hasta 0x20000000. La caja no ha quedado como la espera `main`.',
    ],
    [
      'unos ceros que se dejan algo',
      { tipo: 'borra', tramo: { desde: 0x20000020, hasta: 0x20000024 }, faltaAlgo: true },
      '`arrancar` pone a cero 4 bytes desde 0x20000020. `pasos` no estaba entre ellos, y sigue con lo que tuviera.',
    ],
    [
      'parte de la caja con ruido',
      { tipo: 'corre', final: { caja: caja(1), pasos: 10, huella: null } },
      '`main` llega a 10 pasos, pero parte de la caja era ruido, así que la huella también lo es.',
    ],
    [
      'toda la caja con ruido',
      { tipo: 'corre', final: { caja: caja(4), pasos: 10, huella: null } },
      '`main` llega a 10 pasos, pero la caja era ruido, así que la huella también lo es.',
    ],
    [
      'nada donde va la tabla',
      { tipo: 'falla', fallo: { clase: 'sin-tabla', hay: null } },
      'En la dirección 0x08000000 no hay nada grabado. El procesador lee dos palabras cualesquiera, salta a un sitio cualquiera y acaba en un fallo.',
    ],
    [
      'otra cosa donde va la tabla',
      { tipo: 'falla', fallo: { clase: 'sin-tabla', hay: '.text' } },
      'En la dirección 0x08000000 no está la tabla, sino `.text`. El procesador lee esos bytes como si fueran dos direcciones, salta a la segunda y acaba en un fallo.',
    ],
    [
      'las instrucciones, en otro sitio',
      { tipo: 'falla', fallo: { clase: 'sin-instrucciones', seccion: '.text' } },
      'Las instrucciones tendrían que estar en la dirección en la que se ejecutan, y `.text` está en otra. El procesador salta a un sitio donde hay ruido.',
    ],
    [
      'la copia, fuera',
      { tipo: 'falla', fallo: { clase: 'copia', direccion: 0x20002000 } },
      `Al copiar las variables, \`arrancar\` escribe en 0x20002000, donde no hay SRAM. ${NO_LLEGA}`,
    ],
    [
      'los ceros, fuera',
      { tipo: 'falla', fallo: { clase: 'ceros', direccion: 0x20002000 } },
      `Al poner a cero, \`arrancar\` escribe en 0x20002000, donde no hay SRAM. ${NO_LLEGA}`,
    ],
    [
      'la pila, fuera',
      { tipo: 'falla', fallo: { clase: 'pila', direccion: 0x20003ffc } },
      'La pila empieza donde no hay memoria. La primera función que guarda algo en ella, `paso`, escribe en 0x20003FFC y es un fallo.',
    ],
    ['un guion nuevo', { tipo: 'guion-nuevo' }, 'El guion ha cambiado, y hay que volver a enlazar.'],
    ['nada más', { tipo: 'no-queda-nada' }, 'No queda nada por hacer.'],
  ])('%s', (_, hecho, texto) => {
    expect(contar(hecho)).toBe(texto);
  });

  it('es algo que se ha observado, y dice en qué piezas se nota', () => {
    expect(motor.narrar({ hecho: { tipo: 'guion-nuevo' }, piezas: ['guion'] })).toMatchObject({
      categoria: 'observacion',
      piezas: ['guion'],
    });
  });
});
