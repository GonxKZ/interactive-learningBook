import { describe, expect, it } from 'vitest';
import {
  ESPACIO,
  KIB,
  MEMORIA,
  SISTEMA,
  colocar,
  cuentas,
  huecos,
  tramosDe,
  traducir,
  trozosDe,
} from './reparto.ts';
import type { Esquema, Operacion, Programa, Zona } from './reparto.ts';

const A: Programa = { id: 'a', codigo: 10, monton: 6, pila: 3 };
const B: Programa = { id: 'b', codigo: 14, monton: 12, pila: 5 };

/** Mete los programas uno detrás de otro y exige que quepan. */
function cargados(esquema: Esquema, ...programas: readonly Programa[]): readonly Zona[] {
  let zonas: readonly Zona[] = [];
  for (const programa of programas) {
    for (const trozo of trozosDe(esquema, programa)) {
      const nuevas = colocar(zonas, trozo);
      if (nuevas === null) throw new Error(`No cabe ${programa.id}`);
      zonas = nuevas;
    }
  }
  return zonas;
}

const bases = (zonas: readonly Zona[]): string[] =>
  zonas.map(({ programa, tramo, pagina, base }) => `${programa} ${tramo} ${pagina ?? '-'} ${base / KIB}`);

describe('el espacio de un programa', () => {
  it('pone el código abajo, el montón a los 16 KiB y la pila colgada del final', () => {
    expect(tramosDe(A)).toEqual([
      { nombre: 'codigo', desde: 0, tamano: 10 * KIB },
      { nombre: 'monton', desde: 16 * KIB, tamano: 6 * KIB },
      { nombre: 'pila', desde: 45 * KIB, tamano: 3 * KIB },
    ]);
  });
});

describe('colocar un programa en la RAM', () => {
  it('con base y límite ocupa su espacio entero, con el hueco de en medio', () => {
    expect(bases(cargados('entero', A, B))).toEqual(['a espacio - 64', 'b espacio - 112']);
    expect(cargados('entero', A)[0]).toMatchObject({ tamano: ESPACIO, usados: 19 * KIB });
  });

  it('con segmentos ocupa solo lo que usa, un trozo detrás de otro', () => {
    expect(bases(cargados('segmentos', A, B))).toEqual([
      'a codigo - 64',
      'a monton - 74',
      'a pila - 80',
      'b codigo - 83',
      'b monton - 97',
      'b pila - 109',
    ]);
  });

  it('con páginas redondea cada tramo hasta el siguiente marco entero', () => {
    const zonas = cargados('paginas', A);
    expect(bases(zonas)).toEqual([
      'a codigo 0 64',
      'a codigo 1 68',
      'a codigo 2 72',
      'a monton 4 76',
      'a monton 5 80',
      'a pila 11 84',
    ]);
    expect(zonas.map(({ usados }) => usados / KIB)).toEqual([4, 4, 2, 4, 2, 3]);
  });

  it('usa el primer hueco en el que cabe', () => {
    const zonas = cargados('segmentos', A, B).filter(({ programa }) => programa !== 'a');
    const [codigo, monton] = trozosDe('segmentos', { id: 'c', codigo: 7, monton: 13, pila: 2 });
    if (codigo === undefined || monton === undefined) throw new Error('Faltan trozos');
    const conCodigo = colocar(zonas, codigo);
    expect(conCodigo?.at(-1)?.base).toBe(64 * KIB);
    expect(colocar(conCodigo ?? [], monton)?.at(-1)?.base).toBe(114 * KIB);
  });

  it('devuelve null cuando ningún hueco es bastante grande', () => {
    const zonas = cargados('entero', A, B, { ...A, id: 'c' }, { ...A, id: 'd' });
    const [trozo] = trozosDe('entero', { ...A, id: 'e' });
    if (trozo === undefined) throw new Error('Falta el trozo');
    expect(huecos(zonas)).toEqual([]);
    expect(colocar(zonas, trozo)).toBeNull();
  });

  it('las páginas de un tramo se reparten entre marcos separados', () => {
    const zonas = cargados('paginas', A, B).filter(({ programa }) => programa === 'b');
    const [codigo] = trozosDe('paginas', { id: 'c', codigo: 16, monton: 4, pila: 4 });
    if (codigo === undefined) throw new Error('Falta el trozo');
    expect(
      colocar([...zonas.slice(0, 2), ...zonas.slice(3)], codigo)
        ?.slice(-4)
        .map(({ base }) => base / KIB),
    ).toEqual([64, 68, 72, 76]);
  });
});

describe('los huecos y las cuentas', () => {
  it('junta lo libre que va seguido', () => {
    expect(huecos([])).toEqual([{ base: SISTEMA, tamano: MEMORIA - SISTEMA }]);
    const zonas = cargados('entero', A, B).filter(({ programa }) => programa === 'b');
    expect(huecos(zonas)).toEqual([
      { base: 64 * KIB, tamano: 48 * KIB },
      { base: 160 * KIB, tamano: 96 * KIB },
    ]);
  });

  it('separa lo libre de lo que está reservado y nadie usa', () => {
    expect(cuentas(cargados('entero', A, B))).toEqual({
      libre: 96 * KIB,
      mayorHueco: 96 * KIB,
      huecos: 1,
      sinUsar: (96 - 19 - 31) * KIB,
    });
    expect(cuentas(cargados('segmentos', A, B)).sinUsar).toBe(0);
    expect(cuentas(cargados('paginas', A)).sinUsar).toBe(5 * KIB);
    expect(cuentas(cargados('entero', A, B, { ...A, id: 'c' }, { ...A, id: 'd' }))).toMatchObject({
      libre: 0,
      mayorHueco: 0,
      huecos: 0,
    });
  });
});

describe('traducir con una base y un límite', () => {
  const zonas = cargados('entero', A, B);
  const con = (direccion: number, operacion: Operacion = 'leer', conLimite = true) =>
    traducir({ esquema: 'entero', conLimite }, zonas, 'a', direccion, operacion);

  it('suma la base', () => {
    expect(con(100)).toEqual({
      trozo: 'espacio',
      desplazamiento: 100,
      base: 65536,
      limite: 49152,
      fisica: 65636,
      fallo: null,
    });
  });

  it('acepta el último byte y rechaza el siguiente', () => {
    expect(con(49151)).toMatchObject({ fisica: 114687, fallo: null });
    expect(con(49152)).toMatchObject({ fisica: null, fallo: 'limite' });
  });

  it('sin límite llega a la memoria del programa de al lado', () => {
    expect(con(49252, 'escribir', false)).toMatchObject({ fisica: 114788, fallo: null });
  });

  it('sin límite, una suma puede salirse de la RAM', () => {
    const alta = cargados('entero', A, B, { ...A, id: 'c' }, { ...A, id: 'd' });
    expect(traducir({ esquema: 'entero', conLimite: false }, alta, 'd', 49152, 'leer')).toMatchObject({
      fisica: null,
      fallo: 'fuera-de-la-ram',
    });
  });

  it('no distingue el código de los datos, así que deja escribir encima de las instrucciones', () => {
    expect(con(0, 'escribir')).toMatchObject({ fisica: 65536, fallo: null });
  });

  it('un programa que no está cargado no tiene traducción', () => {
    expect(traducir({ esquema: 'entero', conLimite: true }, zonas, 'c', 0, 'leer')).toMatchObject({
      fisica: null,
      fallo: 'sin-cargar',
    });
  });
});

describe('traducir con segmentos', () => {
  const zonas = cargados('segmentos', A, B);
  const con = (direccion: number, operacion: Operacion = 'leer') =>
    traducir({ esquema: 'segmentos', conLimite: true }, zonas, 'a', direccion, operacion);

  it('los dos bits altos eligen el segmento y los otros 14 son el desplazamiento', () => {
    expect(con(100)).toMatchObject({ trozo: 'codigo', desplazamiento: 100, base: 64 * KIB, fisica: 65636 });
    expect(con(16484)).toMatchObject({ trozo: 'monton', desplazamiento: 100, base: 74 * KIB, fisica: 75876 });
  });

  it('la pila se mide desde su final', () => {
    expect(con(49151)).toMatchObject({ trozo: 'pila', desplazamiento: 1, fisica: 83 * KIB - 1, fallo: null });
    expect(con(45 * KIB)).toMatchObject({
      trozo: 'pila',
      desplazamiento: 3 * KIB,
      fisica: 80 * KIB,
      fallo: null,
    });
    expect(con(45 * KIB - 1)).toMatchObject({ trozo: 'pila', fisica: null, fallo: 'limite' });
  });

  it('se niega a pasar del límite de cada segmento', () => {
    expect(con(10 * KIB - 1)).toMatchObject({ fallo: null });
    expect(con(10 * KIB)).toMatchObject({ trozo: 'codigo', fisica: null, fallo: 'limite' });
    expect(con(22 * KIB)).toMatchObject({ trozo: 'monton', fisica: null, fallo: 'limite' });
  });

  it('las direcciones que empiezan por 11 no tienen segmento', () => {
    expect(con(48 * KIB)).toMatchObject({ trozo: null, fisica: null, fallo: 'sin-trozo' });
  });

  it('el código no se escribe y los datos no se ejecutan', () => {
    expect(con(0, 'escribir')).toMatchObject({ fisica: null, fallo: 'permiso' });
    expect(con(0, 'ejecutar')).toMatchObject({ fisica: 65536, fallo: null });
    expect(con(16384, 'ejecutar')).toMatchObject({ fisica: null, fallo: 'permiso' });
    expect(con(16384, 'escribir')).toMatchObject({ fallo: null });
    expect(con(49151, 'ejecutar')).toMatchObject({ fallo: 'permiso' });
  });
});

describe('traducir con páginas', () => {
  const zonas = cargados('paginas', A, B);
  const con = (direccion: number, operacion: Operacion = 'leer') =>
    traducir({ esquema: 'paginas', conLimite: true }, zonas, 'a', direccion, operacion);

  it('divide entre 4096: el cociente es la página y el resto, el desplazamiento', () => {
    expect(con(17000)).toEqual({
      trozo: 4,
      desplazamiento: 616,
      base: 76 * KIB,
      limite: 4096,
      fisica: 78440,
      fallo: null,
    });
  });

  it('una página sin entrada no tiene traducción', () => {
    expect(con(12288)).toMatchObject({ trozo: 3, fisica: null, fallo: 'sin-pagina' });
    expect(con(65535)).toMatchObject({ trozo: 15, fisica: null, fallo: 'sin-pagina' });
  });

  it('deja tocar los bytes que sobran en el último marco de un tramo', () => {
    expect(con(10 * KIB)).toMatchObject({ trozo: 2, fallo: null });
  });

  it('mira los permisos de la página', () => {
    expect(con(0, 'escribir')).toMatchObject({ fallo: 'permiso' });
    expect(con(17000, 'ejecutar')).toMatchObject({ fallo: 'permiso' });
  });
});
