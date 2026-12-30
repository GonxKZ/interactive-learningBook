import { describe, expect, it } from 'vitest';
import type { Hecho, Resultado } from './hechos.ts';
import { variableDe } from './narrar.ts';
import { VERDAD_INICIAL, juzgar } from './programa.ts';
import type { Ancho, Instruccion } from './programa.ts';
import { crearMemoria, ejecutar } from './protecciones.ts';
import type { EleccionDeProteccion, Memoria } from './protecciones.ts';

const pide = (variable: string, bytes = 16): Instruccion => ({ tipo: 'pedir', variable, bytes });
const libera = (variable: string): Instruccion => ({ tipo: 'liberar', variable });
const copia = (a: string, de: string): Instruccion => ({ tipo: 'copiar', de, a });
const olvida = (variable: string): Instruccion => ({ tipo: 'olvidar', variable });
const texto = (variable: string, suyo: string): Instruccion => ({ tipo: 'texto', variable, texto: suyo });
const lee = (variable: string, desde = 0, ancho: Ancho = 1): Instruccion => ({
  tipo: 'leer',
  variable,
  desde,
  ancho,
});
const escribe = (variable: string, desde = 0, valor = 7, ancho: Ancho = 1): Instruccion => ({
  tipo: 'escribir',
  variable,
  desde,
  ancho,
  valor,
});
const enlaza = (en: string, desde: number, variable: string): Instruccion => ({
  tipo: 'enlazar',
  en,
  desde,
  variable,
});

/** Ejecuta el programa entero y devuelve lo que contesta la última línea. */
function seguir(eleccion: EleccionDeProteccion, ...programa: readonly Instruccion[]): Resultado<Memoria> {
  let resultado: Resultado<Memoria> = {
    estado: crearMemoria(eleccion),
    hechos: [],
    final: { clase: 'sigue' },
  };
  let verdad = VERDAD_INICIAL;
  for (const instruccion of programa) {
    const variable = variableDe(instruccion);
    resultado = ejecutar(resultado.estado, instruccion, {
      bloque: `${variable}${verdad.bloques.length + 1}`,
      propio: verdad.variables[variable] ?? null,
    });
    ({ verdad } = juzgar(verdad, instruccion));
  }
  return resultado;
}
const hechos = (eleccion: EleccionDeProteccion, ...programa: readonly Instruccion[]): readonly Hecho[] =>
  seguir(eleccion, ...programa).hechos;

const NADA: EleccionDeProteccion = { clase: 'nada' };
const MSAN: EleccionDeProteccion = { clase: 'valores' };
const TABLA: EleccionDeProteccion = { clase: 'generaciones', bits: 16, retira: true };
const CHERI: EleccionDeProteccion = { clase: 'capacidades', barrerCon: null };
const REVOCA: EleccionDeProteccion = { clase: 'capacidades', barrerCon: 32 };

describe('sin protección', () => {
  it('cuenta de quién era y de quién es cada sitio', () => {
    expect(hechos(NADA, pide('a'))).toEqual([
      {
        tipo: 'entrega',
        variable: 'a',
        bloque: 'a1',
        bytes: 16,
        direccion: 8,
        antesDe: [],
        alMismoTiempoQue: null,
      },
    ]);
    expect(hechos(NADA, pide('a'), libera('a'), pide('b'))).toMatchObject([
      { bloque: 'b2', direccion: 8, antesDe: ['a1'], alMismoTiempoQue: null },
    ]);
    expect(hechos(NADA, pide('a'), libera('a'), libera('a'), pide('b'), pide('c'))).toMatchObject([
      { bloque: 'c3', direccion: 8, antesDe: ['a1'], alMismoTiempoQue: 'b2' },
    ]);
  });

  it('una escritura dice a quién pisa, sin repetir', () => {
    const dos = [pide('a', 8), pide('b')];
    expect(hechos(NADA, ...dos, escribe('a', 7))).toMatchObject([{ tipo: 'escribe', pisa: [] }]);
    expect(hechos(NADA, ...dos, escribe('a', 8, 1, 4))).toMatchObject([
      { pisa: [{ clase: 'cabecera', bloque: 'b2' }] },
    ]);
    expect(hechos(NADA, ...dos, escribe('a', 16))).toMatchObject([
      { pisa: [{ clase: 'datos', bloque: 'b2' }] },
    ]);
    expect(hechos(NADA, ...dos, texto('a', 'dieciocho letras!'))).toMatchObject([
      {
        bytes: 18,
        pisa: [
          { clase: 'cabecera', bloque: 'b2' },
          { clase: 'datos', bloque: 'b2' },
        ],
      },
    ]);
    expect(hechos(NADA, ...dos, libera('b'), escribe('a', 16))).toMatchObject([
      { pisa: [{ clase: 'libre', bloque: 'b2' }] },
    ]);
    expect(hechos(NADA, ...dos, escribe('b', 16))).toMatchObject([{ pisa: [{ clase: 'nada' }] }]);
    expect(hechos(NADA, pide('a', 5), escribe('a', 6))).toMatchObject([{ pisa: [{ clase: 'nada' }] }]);
  });

  it('leer por un puntero viejo da los datos del dueño nuevo', () => {
    const historia = [pide('a'), copia('v', 'a'), libera('a'), pide('b'), texto('b', 'Benito')];
    expect(hechos(NADA, ...historia, lee('v'))).toEqual([
      { tipo: 'lee', variable: 'v', desde: 0, ancho: 1, valor: 66, de: [{ clase: 'datos', bloque: 'b2' }] },
    ]);
    expect(hechos(NADA, ...historia, libera('v'))).toEqual([
      { tipo: 'libera-de-otro', variable: 'v', bloque: 'b2' },
    ]);
  });

  it('liberar lo que ya no es de nadie, un puntero nulo o un bloque con la cabecera pisada', () => {
    expect(hechos(NADA, pide('a'), libera('a'))).toEqual([{ tipo: 'libera', variable: 'a', bloque: 'a1' }]);
    expect(hechos(NADA, pide('a'), libera('a'), libera('a'))).toEqual([
      { tipo: 'libera-de-otro', variable: 'a', bloque: null },
    ]);
    expect(hechos(NADA, pide('a'), olvida('a'), libera('a'))).toEqual([
      { tipo: 'libera-nulo', variable: 'a' },
    ]);
    expect(hechos(NADA, pide('a'), escribe('a', -8, 0), libera('a'))).toEqual([
      { tipo: 'cabecera-pisada', variable: 'a' },
    ]);
  });

  it('con dos dueños a la vez, cada uno libera el suyo', () => {
    const doble = [pide('a'), libera('a'), libera('a'), pide('b'), pide('c')];
    const { estado } = seguir(NADA, ...doble, libera('b'));
    const reparto = estado.clase === 'nada' ? estado.estado.reparto : [];
    expect(reparto.map(({ bloque, vivo }) => [bloque, vivo])).toEqual([
      ['a1', false],
      ['b2', false],
      ['c3', true],
    ]);
  });

  it('muere al tocar lo que no existe', () => {
    expect(seguir(NADA, pide('a'), olvida('a'), lee('a', 3)).final).toEqual({ clase: 'muere', direccion: 3 });
    expect(seguir(NADA, pide('a'), olvida('a'), escribe('a', 3)).final).toEqual({
      clase: 'muere',
      direccion: 3,
    });
    expect(seguir(NADA, pide('a'), escribe('a', -9)).final).toEqual({ clase: 'muere', direccion: -1 });
    expect(seguir(NADA, pide('a'), lee('a', -9)).final).toEqual({ clase: 'muere', direccion: -1 });
    expect(seguir(NADA, pide('a'), escribe('a', 248)).final).toEqual({ clase: 'muere', direccion: 256 });
    expect(seguir(NADA, pide('a'), escribe('a', 247)).final).toEqual({ clase: 'sigue' });
  });

  it('una lista rota lleva a una dirección que no existe, al pedir y al liberar', () => {
    const rota = [pide('a'), libera('a'), escribe('a', 0, 2 ** 32 - 1, 4), pide('b')];
    expect(seguir(NADA, ...rota).final.clase).toBe('sigue');
    expect(seguir(NADA, ...rota, pide('c')).final).toEqual({ clase: 'muere', direccion: 2 ** 32 - 1 });
    const baja = [pide('a'), libera('a'), escribe('a', 0, 4), pide('b'), pide('c')];
    expect(seguir(NADA, ...baja, libera('c')).final).toEqual({ clase: 'muere', direccion: -4 });
  });

  it('cuando no queda sitio, la variable recibe `NULL`', () => {
    const llena = [pide('a', 96), pide('b', 96), pide('c', 96)];
    expect(hechos(NADA, ...llena)).toEqual([{ tipo: 'sin-sitio', variable: 'c', bytes: 96 }]);
    expect(seguir(NADA, ...llena, escribe('c', 1)).final).toEqual({ clase: 'muere', direccion: 1 });
  });

  it('un enlace guarda la dirección en ocho bytes', () => {
    const { estado, hechos: contados } = seguir(NADA, pide('a'), pide('b'), enlaza('a', 8, 'b'));
    const memoria = estado.clase === 'nada' ? estado.estado.asignador.memoria : [];
    expect(memoria.slice(16, 24)).toEqual([32, 0, 0, 0, 0, 0, 0, 0]);
    expect(contados.map(({ tipo }) => tipo)).toEqual(['escribe', 'enlaza']);
    expect(seguir(NADA, pide('a'), olvida('a'), enlaza('a', 8, 'a'))).toMatchObject({
      hechos: [],
      final: { clase: 'muere', direccion: 8 },
    });
  });
});

describe('AddressSanitizer y un puntero nulo', () => {
  it('recoge la señal del sistema operativo, y dice qué dirección era', () => {
    const asan: EleccionDeProteccion = { clase: 'sombra', cuarentena: true };
    for (const una of [lee('a', 3), escribe('a', 3)]) {
      expect(seguir(asan, pide('a'), olvida('a'), una).final).toEqual({
        clase: 'avisa',
        aviso: { por: 'no-existe', direccion: 3 },
      });
    }
  });
});

describe('los bytes con valor de MemorySanitizer', () => {
  it('avisa de los que faltan, y solo si deciden algo', () => {
    expect(seguir(MSAN, pide('a'), lee('a', 4, 4)).final).toEqual({
      clase: 'avisa',
      aviso: { por: 'sin-valor', bytes: [4, 5, 6, 7] },
    });
    // Con el primer byte distinto de cero, el entero no es cero valgan lo que valgan los demás.
    expect(seguir(MSAN, pide('a'), escribe('a', 0, 1), lee('a', 0, 4)).final.clase).toBe('sigue');
    expect(seguir(MSAN, pide('a'), escribe('a', 0, 0), lee('a', 0, 4)).final).toMatchObject({
      aviso: { bytes: [1, 2, 3] },
    });
  });

  it('un resto distinto de cero que nadie ha vuelto a escribir no cuenta como valor', () => {
    const restos = [pide('a'), escribe('a', 0, 255, 4), libera('a'), pide('b')];
    expect(seguir(MSAN, ...restos, lee('b', 0, 4)).final).toMatchObject({ aviso: { por: 'sin-valor' } });
  });

  it('liberar deja el bloque sin valores, y vuelve a salir el primero', () => {
    expect(seguir(MSAN, pide('a'), escribe('a'), libera('a'), lee('a')).final).toMatchObject({
      aviso: { por: 'sin-valor' },
    });
    expect(hechos(MSAN, pide('a'), libera('a'), pide('b'))).toMatchObject([
      { direccion: 0x7010_0000_0000, antesDe: ['a1'], alMismoTiempoQue: null },
    ]);
  });

  it('no ve una doble liberación, y entrega el sitio dos veces', () => {
    const doble = [pide('a'), libera('a'), libera('a')];
    expect(hechos(MSAN, ...doble)).toEqual([{ tipo: 'libera-de-otro', variable: 'a', bloque: null }]);
    expect(hechos(MSAN, ...doble, pide('b'), pide('c'))).toMatchObject([{ alMismoTiempoQue: 'b2' }]);
  });

  it('no ve un acceso fuera, y dice a quién pisa', () => {
    expect(hechos(MSAN, pide('a'), pide('b'), escribe('a', 16))).toMatchObject([
      { tipo: 'escribe', pisa: [{ clase: 'datos', bloque: 'b2' }] },
    ]);
    expect(hechos(MSAN, pide('a'), pide('b'), escribe('b', 16), lee('b', 16))).toMatchObject([
      { tipo: 'lee', valor: 7, de: [{ clase: 'nada' }] },
    ]);
  });

  it('delante del primer bloque de una región no hay memoria', () => {
    expect(seguir(MSAN, pide('a'), escribe('a', -1)).final).toEqual({
      clase: 'avisa',
      aviso: { por: 'no-existe', direccion: 0x7010_0000_0000 - 1 },
    });
    expect(seguir(MSAN, pide('a'), pide('b'), escribe('b', -1)).final.clase).toBe('sigue');
    for (const una of [lee('a', 0), escribe('a', 0), enlaza('a', 0, 'a')]) {
      expect(seguir(MSAN, pide('a'), olvida('a'), una).final).toEqual({
        clase: 'avisa',
        aviso: { por: 'no-existe', direccion: 0 },
      });
    }
  });

  it('copiar un puntero lleva sus ocho bytes, y liberar `NULL` no hace nada', () => {
    const { estado } = seguir(MSAN, pide('a'), enlaza('a', 0, 'a'));
    const regiones = estado.clase === 'valores' ? estado.estado.regiones : {};
    expect(regiones[1]?.memoria.slice(0, 8)).toEqual([0, 0, 0, 0, 0x10, 0x70, 0, 0]);
    expect(hechos(MSAN, pide('a'), olvida('a'), libera('a'))).toEqual([
      { tipo: 'libera-nulo', variable: 'a' },
    ]);
  });
});

describe('los handles con generación', () => {
  const variablesDe = ({ estado }: Resultado<Memoria>): unknown =>
    estado.clase === 'generaciones' ? estado.estado.variables : null;

  it('entregan el primer hueco libre con su generación', () => {
    const resultado = seguir(TABLA, pide('a'), pide('b'), libera('a'), pide('c'), pide('d'));
    expect(variablesDe(resultado)).toEqual({
      a: { hueco: 0, generacion: 0 },
      b: { hueco: 1, generacion: 0 },
      c: { hueco: 0, generacion: 1 },
      d: { hueco: 2, generacion: 0 },
    });
  });

  it('se niegan a usar o liberar uno caducado, y el programa sigue', () => {
    const viejo = [pide('a'), libera('a')];
    for (const una of [lee('a'), escribe('a'), libera('a'), texto('a', 'x'), enlaza('a', 0, 'a')]) {
      expect(seguir(TABLA, ...viejo, una)).toMatchObject({
        hechos: [],
        final: { clase: 'niega', porque: 'caducado' },
      });
    }
    expect(seguir(TABLA, ...viejo, pide('b'), lee('a')).final).toEqual({
      clase: 'niega',
      porque: 'caducado',
    });
    expect(seguir(TABLA, pide('a'), olvida('a'), lee('a')).final).toEqual({ clase: 'niega', porque: 'nulo' });
    expect(hechos(TABLA, pide('a'), olvida('a'), libera('a'))).toEqual([
      { tipo: 'libera-nulo', variable: 'a' },
    ]);
  });

  it('cuatro huecos de 16 bytes, y ni uno más', () => {
    const cuatro = [pide('a'), pide('b'), pide('c'), pide('d')];
    expect(seguir(TABLA, ...cuatro).final.clase).toBe('sigue');
    const quinto = seguir(TABLA, ...cuatro, pide('e'));
    expect(quinto.final).toEqual({ clase: 'niega', porque: 'sin-huecos' });
    expect(variablesDe(quinto)).toMatchObject({ e: null });
    expect(seguir(TABLA, pide('a', 17)).final).toEqual({ clase: 'niega', porque: 'no-cabe-en-la-casilla' });
  });

  it('no miran si un acceso se sale de su casilla', () => {
    expect(hechos(TABLA, pide('a'), pide('b'), escribe('a', 16))).toMatchObject([
      { pisa: [{ clase: 'datos', bloque: 'b2' }] },
    ]);
    expect(hechos(TABLA, pide('a'), escribe('a', 15))).toMatchObject([{ pisa: [] }]);
    expect(hechos(TABLA, pide('a'), escribe('a', 16))).toMatchObject([{ pisa: [{ clase: 'nada' }] }]);
    expect(seguir(TABLA, pide('a'), escribe('a', -1)).final).toEqual({ clase: 'muere', direccion: -1 });
    expect(seguir(TABLA, pide('a'), escribe('a', 64)).final).toEqual({ clase: 'muere', direccion: 64 });
    expect(seguir(TABLA, pide('a'), escribe('a', 63)).final.clase).toBe('sigue');
  });

  it('al agotar el contador, el hueco se retira o vuelve a empezar', () => {
    const dosVeces = [pide('a'), copia('v', 'a'), libera('a'), pide('b'), libera('b')];
    const retira: EleccionDeProteccion = { clase: 'generaciones', bits: 1, retira: true };
    const vuelve: EleccionDeProteccion = { clase: 'generaciones', bits: 1, retira: false };
    expect(hechos(retira, ...dosVeces)).toEqual([
      { tipo: 'libera', variable: 'b', bloque: 'b2' },
      { tipo: 'retira-el-hueco', hueco: 0 },
    ]);
    expect(hechos(vuelve, ...dosVeces)).toEqual([
      { tipo: 'libera', variable: 'b', bloque: 'b2' },
      { tipo: 'cambia-de-generacion', hueco: 0, generacion: 0 },
    ]);
    expect(hechos(retira, ...dosVeces, pide('c'))).toMatchObject([{ direccion: 16 }]);
    expect(seguir(retira, ...dosVeces, pide('c'), lee('v')).final.clase).toBe('niega');
    expect(hechos(vuelve, ...dosVeces, pide('c'), escribe('c', 0, 9), lee('v'))).toMatchObject([
      { valor: 9, de: [{ clase: 'datos', bloque: 'c3' }] },
    ]);
  });

  it('un handle guardado ocupa la mitad que un puntero', () => {
    const { estado, hechos: contados } = seguir(
      TABLA,
      pide('a'),
      pide('b'),
      libera('b'),
      pide('b'),
      enlaza('a', 8, 'b'),
    );
    expect(contados[0]).toMatchObject({ tipo: 'escribe', desde: 4, bytes: 4 });
    const memoria = estado.clase === 'generaciones' ? estado.estado.memoria : [];
    expect(memoria.slice(4, 8)).toEqual([1, 0, 1, 0]);
  });
});

describe('las capacidades', () => {
  const variable = (cual: string, ...programa: readonly Instruccion[]): unknown => {
    const { estado } = seguir(REVOCA, ...programa);
    return estado.clase === 'capacidades' ? estado.estado.variables[cual] : null;
  };

  it('no dejan salir ni un byte, por ningún lado', () => {
    expect(seguir(CHERI, pide('a', 13), escribe('a', 12)).final.clase).toBe('sigue');
    expect(seguir(CHERI, pide('a', 13), escribe('a', 13)).final).toEqual({
      clase: 'avisa',
      aviso: { por: 'limites', desde: 13, bytes: 1 },
    });
    expect(seguir(CHERI, pide('a', 13), lee('a', 12, 4)).final).toEqual({
      clase: 'avisa',
      aviso: { por: 'limites', desde: 12, bytes: 4 },
    });
    expect(seguir(CHERI, pide('a', 13), lee('a', -1)).final).toMatchObject({ aviso: { desde: -1 } });
  });

  it('`strcpy` escribe los bytes que caben y para en el primero que no', () => {
    const { estado, final } = seguir(CHERI, pide('a', 5), texto('a', 'estratos'));
    expect(final).toEqual({ clase: 'avisa', aviso: { por: 'limites', desde: 5, bytes: 1 } });
    const memoria = estado.clase === 'capacidades' ? estado.estado.asignador.memoria : [];
    expect(String.fromCharCode(...memoria.slice(16, 21))).toBe('estra');
    expect(memoria[21]).toBe(0);
  });

  it('sin revocación, el puntero viejo sigue valiendo', () => {
    const historia = [pide('a'), copia('v', 'a'), libera('a'), pide('b'), escribe('b', 0, 9)];
    expect(hechos(CHERI, ...historia, lee('v'))).toMatchObject([
      { valor: 9, de: [{ clase: 'datos', bloque: 'b2' }] },
    ]);
    expect(hechos(CHERI, ...historia, libera('v'))).toEqual([
      { tipo: 'libera-de-otro', variable: 'v', bloque: 'b2' },
    ]);
  });

  it('con revocación, lo liberado espera hasta que hay bastante para barrer', () => {
    expect(hechos(REVOCA, pide('a'), libera('a'))).toEqual([
      { tipo: 'libera', variable: 'a', bloque: 'a1' },
      { tipo: 'cuarentena', variable: 'a', bloque: 'a1' },
    ]);
    expect(hechos(REVOCA, pide('a'), libera('a'), pide('b'))).toMatchObject([{ direccion: 48 }]);
    expect(hechos(REVOCA, pide('a'), pide('b', 9), copia('v', 'a'), libera('a'), libera('b'))).toEqual([
      { tipo: 'libera', variable: 'b', bloque: 'b2' },
      { tipo: 'cuarentena', variable: 'b', bloque: 'b2' },
      { tipo: 'barrido', bloques: ['a1', 'b2'], anuladas: ['a', 'b', 'v'], copiasEn: [] },
    ]);
  });

  it('después del barrido, las que llevaban allí no sirven para nada y el sitio se reutiliza', () => {
    const barrido = [pide('a'), pide('b'), pide('c'), libera('a'), libera('b')];
    expect(variable('a', ...barrido)).toEqual({ direccion: 16, bytes: 16, valida: false });
    expect(variable('c', ...barrido)).toEqual({ direccion: 80, bytes: 16, valida: true });
    for (const una of [lee('a'), escribe('a'), libera('a')]) {
      expect(seguir(REVOCA, ...barrido, una).final).toEqual({
        clase: 'avisa',
        aviso: { por: 'sin-etiqueta' },
      });
    }
    expect(hechos(REVOCA, ...barrido, pide('d'))).toMatchObject([{ direccion: 48, antesDe: ['b2'] }]);
  });

  /** Lo que sigue guardado en memoria con su etiqueta, y sin ella. */
  const guardadas = (...programa: readonly Instruccion[]): unknown => {
    const { estado } = seguir(REVOCA, ...programa);
    return estado.clase === 'capacidades'
      ? estado.estado.guardadas.map(({ en, capacidad }) => [en, capacidad.direccion, capacidad.valida])
      : null;
  };

  it('el barrido anula también las copias guardadas en otros bloques', () => {
    const copiada = [pide('a', 32), pide('b', 32), enlaza('a', 0, 'b'), enlaza('a', 8, 'a')];
    expect(guardadas(...copiada)).toEqual([
      [16, 64, true],
      [32, 16, true],
    ]);
    expect(hechos(REVOCA, ...copiada, libera('b')).at(-1)).toEqual({
      tipo: 'barrido',
      bloques: ['b2'],
      anuladas: ['b'],
      copiasEn: ['a1'],
    });
    expect(guardadas(...copiada, libera('b'))).toEqual([
      [16, 64, false],
      [32, 16, true],
    ]);
  });

  it('escribir encima de una capacidad guardada le quita la etiqueta, aunque sea un byte', () => {
    const copiada = [pide('a', 48), enlaza('a', 8, 'a')];
    expect(guardadas(...copiada, escribe('a', 15))).toEqual([[32, 16, true]]);
    expect(guardadas(...copiada, escribe('a', 16))).toEqual([]);
    expect(guardadas(...copiada, escribe('a', 31))).toEqual([]);
    expect(guardadas(...copiada, escribe('a', 32))).toEqual([[32, 16, true]]);
    expect(guardadas(...copiada, pide('b'), olvida('b'), enlaza('a', 8, 'b'))).toEqual([]);
  });

  it('el asignador también escribe encima cuando apunta su enlace en un bloque libre', () => {
    const copiada = [pide('a', 32), enlaza('a', 0, 'a'), enlaza('a', 8, 'a')];
    expect(guardadas(...copiada, libera('a'))).toEqual([[32, 16, false]]);
  });

  it('una doble liberación antes del barrido se ve en la cuarentena', () => {
    expect(seguir(REVOCA, pide('a'), libera('a'), libera('a')).final).toEqual({
      clase: 'avisa',
      aviso: { por: 'doble-liberacion', direccion: 16 },
    });
  });

  it('una capacidad guardada ocupa 16 bytes, y una nula no lleva a ninguna parte', () => {
    expect(hechos(CHERI, pide('a', 32), pide('b', 5), enlaza('a', 8, 'b'))[0]).toMatchObject({
      desde: 16,
      bytes: 16,
    });
    const { estado } = seguir(CHERI, pide('a', 16), pide('b', 5), enlaza('a', 0, 'b'));
    const memoria = estado.clase === 'capacidades' ? estado.estado.asignador.memoria : [];
    expect(memoria.slice(16, 32)).toEqual([48, 0, 0, 0, 0, 0, 0, 0, 5, 0, 0, 0, 0, 0, 0, 0]);
    expect(seguir(CHERI, pide('a', 16), enlaza('a', 8, 'a')).final).toMatchObject({
      aviso: { por: 'limites' },
    });
    expect(seguir(CHERI, pide('a'), olvida('a'), lee('a', 2)).final).toEqual({
      clase: 'avisa',
      aviso: { por: 'sin-etiqueta' },
    });
    expect(hechos(CHERI, pide('a'), olvida('a'), libera('a'))).toEqual([
      { tipo: 'libera-nulo', variable: 'a' },
    ]);
  });
});

describe('la cuenta de punteros, con cualquier protección', () => {
  const contado = [pide('a'), escribe('a', 0, 2, 4), { tipo: 'soltar', variable: 'a' }] as const;

  it.each<EleccionDeProteccion>([NADA, { clase: 'sombra', cuarentena: true }, MSAN, TABLA, CHERI])(
    'baja, y al llegar a cero libera ($clase)',
    (eleccion) => {
      expect(hechos(eleccion, ...contado)).toEqual([
        { tipo: 'cuenta', variable: 'a', antes: 2, ahora: 1, de: [] },
      ]);
      expect(hechos(eleccion, ...contado, { tipo: 'soltar', variable: 'a' }).slice(0, 2)).toEqual([
        { tipo: 'cuenta', variable: 'a', antes: 1, ahora: 0, de: [] },
        { tipo: 'libera', variable: 'a', bloque: 'a1' },
      ]);
    },
  );

  it.each<EleccionDeProteccion>([NADA, MSAN, TABLA, CHERI])(
    'si al tomar da la vuelta y se queda a cero, no libera nada ($clase)',
    (eleccion) => {
      const llena = [pide('a'), escribe('a', 0, 2 ** 32 - 1, 4), { tipo: 'tomar', variable: 'a' }] as const;
      expect(hechos(eleccion, ...llena)).toEqual([
        { tipo: 'cuenta', variable: 'a', antes: 2 ** 32 - 1, ahora: 0, de: [] },
      ]);
    },
  );

  it('si la lectura no se puede hacer, no pasa nada más', () => {
    expect(seguir(TABLA, ...contado, libera('a'), { tipo: 'soltar', variable: 'a' })).toMatchObject({
      hechos: [],
      final: { clase: 'niega', porque: 'caducado' },
    });
  });
});
