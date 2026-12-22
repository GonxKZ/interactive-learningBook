import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { leerX86 } from '#dominio/instrumentos/ins-decodificador/x86-leer.ts';
import type { InstruccionX86 } from '#dominio/instrumentos/ins-decodificador/x86-tipos.ts';
import { ensamblar } from '#dominio/instrumentos/ins-paso-a-paso/ensamblar.ts';
import { ejecutar, encender, enRflags } from '#dominio/instrumentos/ins-paso-a-paso/maquina.ts';
import { aHex, deHex } from '#dominio/instrumentos/ins-paso-a-paso/numeros.ts';

const lineasDe = (archivo: string, variable: string): readonly string[] =>
  readFileSync(process.env[variable] ?? new URL(archivo, import.meta.url), 'utf8')
    .trim()
    .split('\n');
const deTexto = (texto: string): readonly number[] =>
  (texto.match(/../gu) ?? []).map((par) => Number.parseInt(par, 16));
const enTexto = (bytes: readonly number[]): string =>
  bytes.map((byte) => byte.toString(16).padStart(2, '0')).join('');

describe('el ensamblador contra el de GNU', () => {
  it('da los mismos bytes en miles de instrucciones', () => {
    const casos = lineasDe('gnu.txt', 'GNU');
    expect(casos.length).toBeGreaterThan(1000);
    const distintas = casos.flatMap((caso) => {
      const espacio = caso.indexOf(' ');
      const texto = caso.slice(espacio + 1);
      const ensamblado = ensamblar(texto, 0);
      const suyos =
        ensamblado.tipo === 'listo'
          ? enTexto(ensamblado.lineas.flatMap(({ bytes }) => bytes))
          : ensamblado.errores.map(({ motivo }) => motivo).join(' ');
      return suyos === caso.slice(0, espacio) ? [] : [`${texto}: ${suyos}, y GNU ${caso.slice(0, espacio)}`];
    });
    expect(distintas).toEqual([]);
  });
});

/** Lo que GNU admite y aquí no: lo que el motor no sabe hacer. Los números que GNU recorta van aparte. */
const FUERA = [
  ...['%ax', '%bx'].flatMap((registro) => [`push ${registro}`, `pop ${registro}`]),
  ...['pop (%rcx)', 'popq (%rcx)', 'nop %rax'],
  ...['movsx %al, %ebx', 'movzb %al, %ebx', 'movabs $5, %rbx', 'movabs $1099511627776, %rbx'],
  ...['movabs $-1, %rbx', 'cbtw', 'cwtd'],
];

describe('cada nombre con cada clase de operandos, contra el ensamblador de GNU', () => {
  const [version = '', ...renglones] = lineasDe('rejilla.txt', 'REJILLA');
  const casos = renglones.map((renglon) => {
    const espacio = renglon.indexOf(' ');
    const texto = renglon.slice(espacio + 1);
    return { gnu: renglon.slice(0, espacio), texto, aqui: ensamblar(texto.replaceAll(' ; ', '\n'), 0) };
  });

  it('la muestra dice qué versión ha contestado', () => {
    expect(version).toMatch(/^# GNU assembler .*\d\.\d+.*, as -march=/u);
    expect(casos.length).toBeGreaterThan(5000);
  });
  it('lo que se admite aquí también lo admite GNU, y con los mismos bytes', () => {
    const distintas = casos.flatMap(({ gnu, texto, aqui }) => {
      if (aqui.tipo !== 'listo') return [];
      const bytes = enTexto(aqui.lineas[0]?.bytes ?? []);
      return bytes === gnu ? [] : [`${texto}: ${bytes}, y GNU ${gnu}`];
    });
    expect(distintas).toEqual([]);
  });
  it('lo que GNU admite y aquí no es un número recortado o algo de una lista corta', () => {
    const fuera = casos.flatMap(({ gnu, texto, aqui }) =>
      gnu === '-' || aqui.tipo === 'listo' || aqui.errores.some(({ motivo }) => motivo.includes('no cabe'))
        ? []
        : [texto],
    );
    expect(fuera.toSorted()).toEqual(FUERA.toSorted());
  });
  it('cada rechazo explica qué pasa con una frase entera', () => {
    const mudos = casos.flatMap(({ texto, aqui }) =>
      aqui.tipo === 'listo' || aqui.errores.every(({ motivo }) => /^\S+ .*\S\.$/u.test(motivo))
        ? []
        : [texto],
    );
    expect(mudos).toEqual([]);
  });
});

const DATOS = 0x1000_0000;
const CODIGO = 0x6800_0000;
const relleno = Array.from({ length: 4096 }, (_, lugar) => (lugar * 37 + (lugar >> 3) + 11) & 0xff);

/** Qué banderas define el manual de Intel en cada caso. Las demás dependen del procesador. */
function definidas({ operacion, ancho, operandos }: InstruccionX86, cuantos: bigint): bigint {
  const [CF, PF, ZF, SF, OF] = [1n, 4n, 0x40n, 0x80n, 0x800n];
  if (operacion === 'div' || operacion === 'idiv') return 0n;
  if (operacion === 'mul' || operacion === 'imul') return CF | OF;
  const gira = operacion === 'rol' || operacion === 'ror';
  if (!gira && operacion !== 'shl' && operacion !== 'shr' && operacion !== 'sar')
    return CF | PF | ZF | SF | OF;
  const bits = operandos.length === 1 ? 1n : cuantos & (ancho === 8 ? 63n : 31n);
  if (bits === 0n) return CF | PF | ZF | SF | OF;
  if (gira) return CF | PF | ZF | SF | (bits === 1n ? OF : 0n);
  const deCf = operacion !== 'sar' && bits >= BigInt(8 * ancho) ? 0n : CF;
  return deCf | PF | ZF | SF | (bits === 1n ? OF : 0n);
}

describe('la máquina contra el procesador de verdad', () => {
  it('deja los registros, las banderas y la memoria como él', () => {
    const casos = lineasDe('cpu.txt', 'CPU');
    expect(casos.length).toBeGreaterThan(1000);
    let sinSaber = 0;
    const distintas = casos.flatMap((caso) => {
      const [entrada = '', salida = ''] = caso.split(' > ');
      const [codigo = '', banderas = '0', ...registros] = entrada.split(' ');
      const bytes = deTexto(codigo);
      const { instruccion } = leerX86(bytes, BigInt(CODIGO));
      const f = deHex(banderas);
      const inicial = encender(
        [
          { id: 'datos', nombre: 'Datos', base: DATOS, bytes: relleno, escribir: true, ejecutar: false },
          { id: 'codigo', nombre: 'Código', base: CODIGO, bytes, escribir: false, ejecutar: true },
        ],
        CODIGO,
      );
      const { maquina } = ejecutar({
        ...inicial,
        registros: registros.map((uno) => aHex(deHex(uno))),
        banderas: {
          cf: (f & 1n) !== 0n,
          pf: (f & 4n) !== 0n,
          zf: (f & 0x40n) !== 0n,
          sf: (f & 0x80n) !== 0n,
          of: (f & 0x800n) !== 0n,
        },
      });
      const { final } = maquina;
      if (final?.tipo === 'no-sabe' || instruccion === null) {
        sinSaber += 1;
        return [];
      }
      if (salida.startsWith('SIG') || final !== null) {
        const suya = final?.tipo === 'muere' ? final.senal : 'nada';
        return suya === salida ? [] : [`${codigo}: ${suya}, y el procesador ${salida}`];
      }
      const [suBandera = '0', ...resto] = salida.split(' ');
      const cl = deHex(registros[1] ?? '0') & 0xffn;
      const [, ultimo] = instruccion.operandos;
      const mascara = definidas(instruccion, ultimo?.tipo === 'inmediato' ? ultimo.valor : cl);
      const memoria = (maquina.zonas[0]?.bytes ?? []).flatMap((byte, lugar) =>
        byte === relleno[lugar] ? [] : [`${lugar.toString(16)}=${byte.toString(16).padStart(2, '0')}`],
      );
      const mio = [
        (enRflags(maquina.banderas) & mascara).toString(16),
        ...maquina.registros.map((uno) => deHex(uno).toString(16)),
        ...memoria,
      ].join(' ');
      const suyo = [(deHex(suBandera) & mascara).toString(16), ...resto].join(' ');
      return mio === suyo ? [] : [`${caso}\n  aquí ${mio}`];
    });
    expect(distintas.slice(0, 10)).toEqual([]);
    expect(sinSaber / casos.length).toBeLessThan(0.01);
  });
});
