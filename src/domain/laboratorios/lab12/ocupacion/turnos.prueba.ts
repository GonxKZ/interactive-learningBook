import { describe, expect, it } from 'vitest';
import {
  RECUERDA,
  TIEMPOS,
  empezar,
  haAcabado,
  instruccionesDe,
  lecturasDe,
  proxima,
  seguir,
} from './turnos.ts';
import type { EnMarcha, Encargo, Hasta, Tiempos, Trabajo } from './turnos.ts';

const RELOJ: Tiempos = { cuenta: 4, lectura: 10, traer: 2, guardar: 4, cola: 32 };
const cadenas = (columnas: number, pasos: number): Trabajo => ({
  filas: 1,
  columnas,
  lee: false,
  derramados: 0,
  pasos,
});
const tesela = (lado: number, pasos: number, derramados = 0): Trabajo => ({
  filas: lado,
  columnas: lado,
  lee: true,
  derramados,
  pasos,
});
const encargo = (trabajo: Trabajo, bloques: number, caben = 12): Encargo => ({ trabajo, bloques, caben });
const correr = (suyo: Encargo, hasta: Hasta = 'el-final', tiempos = RELOJ): EnMarcha =>
  seguir(empezar(suyo), suyo, tiempos, hasta);
/** Lo que ha hecho la primera parte en cada ciclo: el warp que ha lanzado o lo que esperaba. */
const primera = ({ ultimos }: EnMarcha): readonly string[] =>
  ultimos.map(([turno]) => {
    if (turno === undefined) return '';
    return 'espera' in turno ? turno.espera : `${turno.clase} ${String(turno.warp)}`;
  });

const escrito = (trabajo: Trabajo): string =>
  instruccionesDe(trabajo)
    .map(({ clase, paso, cual }) => `${clase}${String(paso)}.${String(cual)}`)
    .join(' ');

describe('lo que lanza un warp', () => {
  it('unas cadenas son solo cuentas, una de cada cadena por turno', () => {
    expect(escrito(cadenas(2, 2))).toBe('cuenta0.0 cuenta0.1 cuenta1.0 cuenta1.1');
    expect(lecturasDe(cadenas(3, 1))).toBe(0);
  });

  it('en una tesela, los números de un paso se piden entre las cuentas del anterior', () => {
    expect(lecturasDe(tesela(2, 2))).toBe(4);
    expect(escrito(tesela(2, 2))).toBe(
      'lee0.0 lee0.1 lee0.2 lee0.3 cuenta0.0 lee1.0 cuenta0.1 lee1.1 cuenta0.2 lee1.2 cuenta0.3 lee1.3 cuenta1.0 cuenta1.1 cuenta1.2 cuenta1.3',
    );
    expect(escrito(tesela(3, 2)).split(' ').slice(6, 21).join(' ')).toBe(
      'cuenta0.0 cuenta0.1 lee1.0 cuenta0.2 lee1.1 cuenta0.3 cuenta0.4 lee1.2 cuenta0.5 lee1.3 cuenta0.6 cuenta0.7 lee1.4 cuenta0.8 lee1.5',
    );
  });

  it('lo que no cabe en los registros se recupera antes y se guarda después', () => {
    expect(escrito(tesela(2, 1, 1))).toBe(
      'lee0.0 lee0.1 lee0.2 lee0.3 recupera0.3 cuenta0.0 cuenta0.1 cuenta0.2 cuenta0.3 guarda0.3',
    );
  });

  it('dos kernels distintos no se confunden', () => {
    expect(instruccionesDe(cadenas(2, 3))).toHaveLength(6);
    expect(instruccionesDe(cadenas(3, 3))).toHaveLength(9);
    expect(instruccionesDe(tesela(2, 3))).toHaveLength(24);
    expect(instruccionesDe(tesela(2, 3, 1))).toHaveLength(30);
  });
});

describe('las cadenas de cuentas', () => {
  it('un warp con una cadena lanza una cuenta cada cuatro ciclos', () => {
    const final = correr(encargo(cadenas(1, 5), 1));
    expect(final.ciclo).toBe(17);
    expect(final.acaban).toEqual([17]);
    expect(final.lanzadas).toEqual({ lee: 0, recupera: 0, cuenta: 20, guarda: 0 });
    for (const suyos of final.partes)
      expect(suyos).toEqual({ lanza: 5, lectura: 0, cuenta: 12, cola: 0, nadie: 0 });
    expect(primera(final).slice(0, 6)).toEqual([
      'cuenta 0',
      'cuenta',
      'cuenta',
      'cuenta',
      'cuenta 0',
      'cuenta',
    ]);
  });

  it('con 16 cuentas en vuelo no se pierde ningún ciclo, vengan de donde vengan', () => {
    for (const [bloques, columnas] of [
      [4, 1],
      [2, 2],
      [1, 4],
    ] as const) {
      const { ciclo, partes } = correr(encargo(cadenas(columnas, 32), bloques));
      expect(ciclo).toBe(bloques * columnas * 32);
      expect(partes.every(({ lanza }) => lanza === ciclo)).toBe(true);
    }
  });

  it('el quinto warp de cada parte no lanza nada hasta que acaban los de los cuatro bloques que entraron antes', () => {
    const { acaban, partes } = correr(encargo(cadenas(1, 32), 5));
    expect(acaban).toEqual([125, 126, 127, 128, 253]);
    expect(partes[0]).toEqual({ lanza: 160, lectura: 0, cuenta: 93, cola: 0, nadie: 0 });
  });
});

describe('los bloques que no caben', () => {
  it('entran, por orden, cuando acaba otro', () => {
    const suyo = encargo(cadenas(1, 8), 5, 2);
    const inicio = empezar(suyo);
    expect(inicio.entrados).toBe(2);
    expect(inicio.warps).toHaveLength(20);
    const uno = seguir(inicio, suyo, RELOJ, 'un-bloque');
    expect(uno.acaban).toEqual([29, null, null, null, null]);
    expect(uno.entrados).toBe(3);
    expect(uno.warps[8]?.lanzadas).toBe(0);
    expect(uno.warps[4]?.lanzadas).toBe(7);
    expect(haAcabado(uno)).toBe(false);
    const otro = seguir(uno, suyo, RELOJ, 'un-bloque');
    expect(otro.acaban).toEqual([29, 30, null, null, null]);
    expect(otro.entrados).toBe(4);
    const final = seguir(otro, suyo, RELOJ, 'el-final');
    expect(final.entrados).toBe(5);
    expect(final.acaban.at(-1)).toBe(final.ciclo);
  });

  it('si caben todos, entran todos', () => {
    expect(empezar(encargo(cadenas(1, 8), 3, 12)).entrados).toBe(3);
  });
});

describe('las teselas', () => {
  it('la primera cuenta espera a que llegue el dato', () => {
    const final = correr(encargo(tesela(1, 1), 1));
    // Las cuatro partes piden a la vez su primer número, y la memoria los atiende en los ciclos 0, 2, 4 y 6.
    // El segundo de la primera parte se atiende en el 8 y llega en el 18.
    expect(primera(final).slice(0, 3)).toEqual(['lee 0', 'lee 0', 'lectura']);
    expect(primera(final)[17]).toBe('lectura');
    expect(primera(final)[18]).toBe('cuenta 0');
    expect(final.ciclo).toBe(25);
    expect(final.partes.map(({ nadie }) => nadie)).toEqual([6, 4, 2, 0]);
  });

  it('la memoria la van pidiendo las cuatro partes por turnos', () => {
    const suyo = encargo(tesela(1, 1), 1);
    const uno = seguir(empezar(suyo), suyo, RELOJ, 1);
    expect(uno.warps.map(({ leidos }) => leidos[0])).toEqual([10, 12, 14, 16]);
    expect(uno.memoriaLibre).toBe(8);
    expect(uno.preferente).toBe(0);
    const corta = { ...RELOJ, cola: 2 };
    const con = seguir(empezar(suyo), suyo, corta, 1);
    // Con sitio para poco más de una petición, las dos últimas partes se quedan sin pedir.
    expect(con.warps.map(({ lanzadas }) => lanzadas)).toEqual([1, 1, 0, 0]);
    expect(con.preferente).toBe(2);
    expect(con.ultimos[0]?.[3]).toEqual({ espera: 'cola' });
    const despues = seguir(con, suyo, corta, 4);
    expect(despues.warps.map(({ lanzadas }) => lanzadas)).toEqual([1, 1, 1, 1]);
  });

  it('con muchos warps manda la memoria: dos ciclos por lectura', () => {
    const { ciclo, lanzadas } = correr(encargo(tesela(4, 16), 8));
    expect(lanzadas.lee).toBe(32 * 16 * 8);
    expect(ciclo / (2 * lanzadas.lee)).toBeCloseTo(1, 1);
  });

  it('con el doble de lado, el doble de cuentas por lectura', () => {
    const ritmo = (lado: number): number => {
      const { ciclo, lanzadas } = correr(encargo(tesela(lado, 16), 4));
      return lanzadas.cuenta / ciclo;
    };
    expect(ritmo(4)).toBeCloseTo(1, 1);
    expect(ritmo(8)).toBeCloseTo(2, 1);
  });

  it('los bloques acaban de uno en uno, en el orden en que entraron', () => {
    const { acaban, ciclo } = correr(encargo(tesela(4, 32), 4), 'el-final', TIEMPOS);
    const partes = acaban.map((suyo) => (suyo ?? 0) / ciclo);
    expect(partes[0]).toBeLessThan(0.45);
    expect(partes[1]).toBeLessThan(0.7);
    expect(partes[2]).toBeLessThan(0.9);
  });

  it('lo que va y viene de la memoria ocupa el sitio de las lecturas', () => {
    const { ciclo, lanzadas } = correr(encargo(tesela(4, 16, 4), 8));
    expect(lanzadas).toEqual({ lee: 4096, recupera: 2048, cuenta: 8192, guarda: 2048 });
    expect(ciclo / (2 * (4096 + 2048) + 4 * 2048)).toBeCloseTo(1, 1);
  });

  it('traer un resultado cuesta lo mismo que leer, y guardarlo cuesta más', () => {
    const suyo = encargo(tesela(1, 1, 1), 1);
    const caro = correr(suyo, 'el-final', { ...RELOJ, guardar: 50, cola: 500 });
    // La primera cuenta se hace en el mismo ciclo, y las cuatro partes empiezan a guardar cuando acaba la suya.
    expect(primera(caro).indexOf('cuenta 0')).toBe(primera(correr(suyo)).indexOf('cuenta 0'));
    expect(caro.memoriaLibre).toBe(30 + 4 * 50);
  });

  it('un resultado recuperado se espera como un número leído', () => {
    const suyo = encargo(tesela(1, 1, 1), 1);
    const final = correr(suyo);
    // La primera parte recupera su resultado en el ciclo 2. Antes se atienden ocho lecturas, así que le toca en el 16.
    expect(primera(final).slice(0, 4)).toEqual(['lee 0', 'lee 0', 'recupera 0', 'lectura']);
    expect(primera(final)[25]).toBe('lectura');
    expect(primera(final)[26]).toBe('cuenta 0');
    // Y no se puede guardar hasta que esté hecho.
    expect(primera(final).slice(27, 31)).toEqual(['cuenta', 'cuenta', 'cuenta', 'guarda 0']);
  });
});

describe('lo próximo de cada warp', () => {
  it('dice qué lanza, desde cuándo y a qué espera', () => {
    const suyo = encargo(cadenas(1, 2), 1);
    const inicio = empezar(suyo);
    expect(proxima(inicio, suyo.trabajo, RELOJ, 0)).toEqual({
      instruccion: { clase: 'cuenta', paso: 0, cual: 0 },
      en: 0,
      por: 'cuenta',
    });
    const uno = seguir(inicio, suyo, RELOJ, 1);
    expect(proxima(uno, suyo.trabajo, RELOJ, 0)).toMatchObject({ en: 4, por: 'cuenta' });
    expect(proxima(correr(suyo), suyo.trabajo, RELOJ, 0)).toBeNull();
    expect(proxima(uno, suyo.trabajo, RELOJ, 4)).toBeNull();
  });

  it('una petición espera a que haya sitio en la cola', () => {
    const suyo = encargo(tesela(2, 1), 1);
    const uno = seguir(empezar(suyo), suyo, { ...RELOJ, cola: 3 }, 1);
    expect(proxima(uno, suyo.trabajo, { ...RELOJ, cola: 3 }, 0)).toMatchObject({
      instruccion: { clase: 'lee', paso: 0, cual: 1 },
      en: uno.memoriaLibre - 3,
      por: 'cola',
    });
  });
});

describe('seguir', () => {
  it('parar en medio y seguir después da lo mismo que ir de una vez', () => {
    const suyo = encargo(tesela(3, 4, 2), 3, 2);
    let parado = empezar(suyo);
    for (const cuantos of [1, 6, 1, 33, 20]) parado = seguir(parado, suyo, RELOJ, cuantos);
    expect(parado.ciclo).toBe(61);
    expect(haAcabado(parado)).toBe(false);
    const final = seguir(parado, suyo, RELOJ, 'el-final');
    expect(final).toEqual(correr(suyo));
    expect(haAcabado(final)).toBe(true);
    expect(seguir(final, suyo, RELOJ, 'el-final')).toEqual(final);
  });

  it('de ciclo en ciclo da lo mismo que saltando los ciclos perdidos', () => {
    const suyo = encargo(tesela(2, 3), 2);
    let paso = empezar(suyo);
    while (!haAcabado(paso)) paso = seguir(paso, suyo, TIEMPOS, 1);
    expect(paso).toEqual(correr(suyo, 'el-final', TIEMPOS));
  });

  it('recuerda solo los últimos ciclos', () => {
    expect(correr(encargo(cadenas(1, 100), 1)).ultimos).toHaveLength(RECUERDA);
  });

  it('no toca lo que se le da', () => {
    const suyo = encargo(cadenas(2, 3), 1);
    const inicio = empezar(suyo);
    const copia = structuredClone(inicio);
    seguir(inicio, suyo, RELOJ, 10);
    expect(inicio).toEqual(copia);
  });
});
