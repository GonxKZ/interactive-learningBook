import { describe, expect, it } from 'vitest';
import { ensamblar } from '../comun/riscv/ensamblador.ts';
import { crearMaquina, ejecutar } from '../comun/riscv/maquina.ts';
import { avanzar, configurar, correr, cuadro } from './_pruebas/cuadro.ts';
import type { CausaDeBurbuja, EstadoDeCanal } from './tipos.ts';

const perdidos = ({ cuentas }: EstadoDeCanal, causa: CausaDeBurbuja): number => cuentas.perdidos[causa];

const INDEPENDIENTES = ['li t0, 10', 'li t1, 20', 'li t2, 30', 'li t3, 40', 'li t4, 50'];

describe('el cauce sin riesgos', () => {
  it('mete una instrucción por ciclo y desde el quinto saca una por ciclo', () => {
    const fin = correr(INDEPENDIENTES);
    expect(cuadro(fin)).toEqual([
      'F D X M W',
      '. F D X M W',
      '. . F D X M W',
      '. . . F D X M W',
      '. . . . F D X M W',
    ]);
    expect(fin.ciclo).toBe(9);
    expect(fin.cuentas).toMatchObject({ retiradas: 5, arranque: 4, atajos: 0, anuladas: 0 });
    expect([5, 6, 7, 28, 29].map((numero) => fin.x[numero])).toEqual([10, 20, 30, 40, 50]);
  });

  it('sin segmentar, cada instrucción espera a que la anterior salga', () => {
    const fin = correr(INDEPENDIENTES.slice(0, 2), { segmentado: false });
    expect(cuadro(fin)).toEqual(['F D X M W', '. . . . . F D X M W']);
    expect(perdidos(fin, 'sin-segmentar')).toBe(4);
  });

  it('sin segmentar, un bucle que acaba el programa también espera al salto', () => {
    const fin = correr(['li t0, 2', 'bucle:', 'addi t0, t0, -1', 'bnez t0, bucle'], { segmentado: false });
    expect(fin.ciclo).toBe(25);
    expect(fin.cuentas.retiradas).toBe(5);
    expect(perdidos(fin, 'sin-segmentar')).toBe(16);
  });
});

describe('los riesgos de datos', () => {
  const pareja = ['li t0, 7', 'add t1, t0, t0'];

  it('sin adelantamiento, quien usa el resultado anterior espera dos ciclos en ID', () => {
    const fin = correr(pareja, { adelantamiento: false });
    expect(cuadro(fin)).toEqual(['F D X M W', '. F D D D X M W']);
    expect(perdidos(fin, 'datos')).toBe(2);
    expect(fin.x[6]).toBe(14);
  });

  it('si el banco no se escribe y se lee en el mismo ciclo, espera tres', () => {
    const fin = correr(pareja, { adelantamiento: false, bancoEnDosMitades: false });
    expect(cuadro(fin)).toEqual(['F D X M W', '. F D D D D X M W']);
    expect(perdidos(fin, 'datos')).toBe(3);
    expect(fin.x[6]).toBe(14);
  });

  it('con adelantamiento no espera, aunque lea del banco un valor viejo', () => {
    const configuracion = configurar(pareja, { registros: [{ banco: 'x', numero: 5, valor: 99 }] });
    const enEx = avanzar(configuracion, 4);
    expect(cuadro(enEx)).toEqual(['F D X M', '. F D X']);
    expect(enEx.etapas.ex).toMatchObject({
      tipo: 'instruccion',
      entradas: [
        { leido: 99, usado: 7, origen: 'ex-mem', productor: 1 },
        { leido: 99, usado: 7, origen: 'ex-mem', productor: 1 },
      ],
    });
    const fin = avanzar(configuracion, 99);
    expect(fin.ciclo).toBe(6);
    expect(fin.cuentas.atajos).toBe(2);
    expect(fin.x[6]).toBe(14);
  });

  it('toma el valor del registro que hay detrás de MEM cuando la productora va dos por delante', () => {
    const enEx = avanzar(configurar(['li t0, 7', 'li t1, 1', 'add t2, t0, t1']), 5);
    expect(enEx.etapas.ex).toMatchObject({
      entradas: [
        { usado: 7, origen: 'mem-wb', productor: 1 },
        { usado: 1, origen: 'ex-mem', productor: 2 },
      ],
    });
  });

  it('prefiere la productora más reciente cuando dos escriben el mismo registro', () => {
    const fin = correr(['li t0, 7', 'li t0, 8', 'add t1, t0, zero']);
    expect(fin.x[6]).toBe(8);
  });

  it('con el banco lento, el valor que se está escribiendo llega por un atajo', () => {
    const programa = ['li t0, 7', 'nop', 'nop', 'add t1, t0, zero'];
    const conAtajo = avanzar(configurar(programa, { bancoEnDosMitades: false }), 6);
    expect(conAtajo.etapas.ex).toMatchObject({ entradas: [{ leido: 0, usado: 7, origen: 'wb' }, null] });
    const normal = avanzar(configurar(programa), 6);
    expect(normal.etapas.ex).toMatchObject({ entradas: [{ leido: 7, usado: 7, origen: 'banco' }, null] });
  });

  it('una carga detiene un ciclo a quien usa su dato, con adelantamiento y todo', () => {
    const programa = ['li s0, 0x2000', 'lw t0, 0(s0)', 'add t1, t0, t0'];
    const fin = correr(programa, { datos: [21] });
    expect(cuadro(fin).at(-1)).toBe('. . F D D X M W');
    expect(perdidos(fin, 'carga-y-uso')).toBe(1);
    expect(fin.x[6]).toBe(42);
  });

  it('distingue los registros enteros de los de coma flotante con el mismo número', () => {
    const fin = correr(
      ['li x1, 0x2000', 'flw f1, 0(x1)', 'fadd.s f1, f1, f1', 'fsw f1, 4(x1)', 'flw f2, 4(x1)'],
      {
        datos: [0x3f800000, 0],
      },
    );
    expect([fin.f[1], fin.f[2]]).toEqual([0x40000000, 0x40000000]);
  });
});

describe('un cauce sin nadie que vigile', () => {
  it('sin detector de riesgos, la instrucción sigue con el valor viejo y el resultado está mal', () => {
    const programa = ['li t0, 7', 'li t1, 5', 'add t2, t0, t1'];
    const fin = correr(programa, { adelantamiento: false, detectaRiesgos: false });
    expect(cuadro(fin).at(-1)).toBe('. . F D X M W');
    expect(fin.x[7]).toBe(0);
    const conNops = correr([...programa.slice(0, 2), 'nop', 'nop', 'add t2, t0, t1'], {
      adelantamiento: false,
      detectaRiesgos: false,
    });
    expect(conNops.x[7]).toBe(12);
  });

  it('con atajos solo se equivoca quien usa una carga justo detrás', () => {
    const programa = ['li s0, 0x2000', 'lw t0, 0(s0)', 'add t1, t0, t0', 'add t2, t0, t0'];
    const fin = correr(programa, { datos: [21], detectaRiesgos: false });
    expect([fin.x[6], fin.x[7]]).toEqual([0, 42]);
  });

  it('un salto decidido en ID también compara con lo que haya', () => {
    const programa = ['li t0, 1', 'bnez t0, fin', 'li t1, 9', 'fin:', 'li t2, 3'];
    const fin = correr(programa, { resolucionDeSalto: 'id', detectaRiesgos: false });
    expect(fin.x[6]).toBe(9);
  });
});

describe('los riesgos de control', () => {
  const programa = ['beq zero, zero, destino', 'li t0, 99', 'li t1, 88', 'li t3, 77', 'destino:', 'li t2, 7'];

  it('cuanto más tarde se resuelve el salto, más instrucciones sobran', () => {
    const casos = [
      ['id', 1, ['F D X M W', '. F x', '. . F D X M W']],
      ['ex', 2, ['F D X M W', '. F D x', '. . F x', '. . . F D X M W']],
      ['mem', 3, ['F D X M W', '. F D X x', '. . F D x', '. . . F x', '. . . . F D X M W']],
    ] as const;
    for (const [resolucionDeSalto, sobran, filas] of casos) {
      const fin = correr(programa, { resolucionDeSalto });
      expect(cuadro(fin)).toEqual(filas);
      expect(fin.cuentas.anuladas).toBe(sobran);
      expect(perdidos(fin, 'control')).toBe(sobran);
      expect([fin.x[5], fin.x[6], fin.x[7], fin.x[28]]).toEqual([0, 0, 7, 0]);
    }
  });

  it('un salto que no se toma no cuesta nada', () => {
    const fin = correr(['bne zero, zero, destino', 'li t0, 1', 'destino:', 'li t2, 7']);
    expect(fin.ciclo).toBe(7);
    expect(fin.cuentas.anuladas).toBe(0);
  });

  it('para decidir en ID espera un ciclo a una suma y dos a una carga', () => {
    const suma = correr(['li t0, 1', 'bnez t0, fin', 'li t1, 9', 'fin:', 'li t2, 3'], {
      resolucionDeSalto: 'id',
    });
    expect(cuadro(suma)[1]).toBe('. F D D X M W');
    expect([perdidos(suma, 'datos'), perdidos(suma, 'control')]).toEqual([1, 1]);
    const carga = correr(['li s0, 0x2000', 'lw t0, 0(s0)', 'bnez t0, fin', 'li t1, 9', 'fin:', 'li t2, 4'], {
      datos: [1],
      resolucionDeSalto: 'id',
    });
    expect(perdidos(carga, 'carga-y-uso')).toBe(2);
    expect([carga.x[6], carga.x[7]]).toEqual([0, 4]);
  });

  it('en ID el valor llega por el atajo de EX/MEM, y sin adelantamiento, del banco', () => {
    const saltos = ['li t0, 1', 'nop', 'bnez t0, fin', 'li t1, 9', 'fin:', 'li t2, 3'];
    const conAtajo = avanzar(configurar(saltos, { resolucionDeSalto: 'id' }), 4);
    expect(conAtajo.etapas.id).toMatchObject({ entradas: [{ usado: 1, origen: 'ex-mem' }, null] });
    const sinAtajo = correr(saltos, { resolucionDeSalto: 'id', adelantamiento: false });
    expect(cuadro(sinAtajo)[2]).toBe('. . F D D X M W');
    const lento = correr(saltos, {
      resolucionDeSalto: 'id',
      adelantamiento: false,
      bancoEnDosMitades: false,
    });
    expect(cuadro(lento)[2]).toBe('. . F D D D X M W');
    const bancoLento = correr(['li t0, 1', 'nop', 'nop', 'bnez t0, fin', 'li t1, 9', 'fin:', 'li t2, 3'], {
      resolucionDeSalto: 'id',
      bancoEnDosMitades: false,
    });
    expect(cuadro(bancoLento)[3]).toBe('. . . F D X M W');
    expect(bancoLento.x[6]).toBe(0);
  });

  it('si detrás del salto ya no hay código, IF espera y también se pierden ciclos', () => {
    const fin = correr(['li t0, 2', 'bucle:', 'addi t0, t0, -1', 'bnez t0, bucle']);
    expect(fin.cuentas.anuladas).toBe(0);
    expect(perdidos(fin, 'control')).toBe(2);
    expect(fin.ciclo).toBe(5 + 4 + 2);
  });
});

describe('el riesgo estructural', () => {
  it('con un solo puerto, IF cede el turno a la carga que está en MEM', () => {
    const programa = ['li s0, 0x2000', 'lw t0, 0(s0)', 'li t1, 1', 'li t2, 2', 'li t3, 3'];
    const uno = correr(programa, { puertoUnicoDeMemoria: true, datos: [15] });
    const dos = correr(programa, { datos: [15] });
    expect(cuadro(uno).at(-1)).toBe('. . . . . F D X M W');
    expect(perdidos(uno, 'estructural')).toBe(1);
    expect(uno.ciclo).toBe(dos.ciclo + 1);
    expect(uno.x).toEqual(dos.x);
  });

  it('una espera de IF no cuesta nada si ID ya estaba parada', () => {
    const programa = ['lw t0, 0(s0)', 'li t1, 1', 'add t2, t1, t1', 'li t3, 3'];
    const opciones = {
      adelantamiento: false,
      registros: [{ banco: 'x', numero: 8, valor: 0x2000 }],
    } as const;
    const uno = correr(programa, { ...opciones, puertoUnicoDeMemoria: true });
    expect(cuadro(uno)).toEqual(['F D X M W', '. F D X M W', '. . F D D D X M W', '. . . . F F D X M W']);
    expect(perdidos(uno, 'estructural')).toBe(0);
    expect(uno.ciclo).toBe(correr(programa, opciones).ciclo);
  });
});

describe('las burbujas viajan', () => {
  it('nace en EX, pasa por MEM y sale por WB sin perder su nombre', () => {
    const programa = ['li s0, 0x2000', 'lw t0, 0(s0)', 'add t1, t0, t0'];
    const donde = [5, 6, 7].map((ciclo) => {
      const { etapas } = avanzar(configurar(programa), ciclo);
      return (['ex', 'mem', 'wb'] as const).find((etapa) => etapas[etapa]?.tipo === 'burbuja');
    });
    expect(donde).toEqual(['ex', 'mem', 'wb']);
    expect(avanzar(configurar(programa), 7).etapas.wb).toEqual({ tipo: 'burbuja', numero: 1 });
  });
});

describe('la memoria y las excepciones', () => {
  it('escribe en la memoria cuando el almacenamiento está en MEM', () => {
    const programa = ['li s0, 0x2000', 'li t0, 5', 'sw t0, 0(s0)'];
    expect(avanzar(configurar(programa), 6).memoria.paginas[0]?.[0]).toBe(5);
    expect(avanzar(configurar(programa), 5).memoria.paginas[0]?.[0]).toBe(0);
  });

  it('una excepción se queda con lo que hicieron las anteriores y nada de las siguientes', () => {
    const casos = [
      ['li s0, 0x2000\nlw t0, 1(s0)\nli t1, 77\nsw t1, 0(s0)', 'carga-desalineada'],
      ['li s0, 0x100\nlw t0, 0(s0)\nsw s0, 0(sp)\nli t1, 77', 'carga-fuera-de-memoria'],
      ['li s0, 0x2000\nsw t0, 2(s0)\nsw s0, 0(s0)', 'almacenamiento-desalineado'],
      ['li s0, 0x100\nsw t0, 0(s0)\nli t1, 77', 'almacenamiento-fuera-de-memoria'],
      ['auipc t0, 0\naddi t0, t0, 6\njalr ra, 0(t0)\nli t1, 77', 'salto-desalineado'],
      ['li s0, 0x100\nlw t0, 0(s0)\nj lejos\nlejos:\nli t1, 77', 'carga-fuera-de-memoria'],
      ['li t0, 0x3000\njr t0\nli t1, 77', 'fuera-del-codigo'],
    ] as const;
    for (const [programa, causa] of casos) {
      const ensamblado = ensamblar(programa);
      if (!ensamblado.correcto) throw new Error(programa);
      const referencia = ejecutar(ensamblado.programa, crearMaquina(ensamblado.programa), 50);
      for (const resolucionDeSalto of ['id', 'ex', 'mem'] as const) {
        const fin = correr(programa, { resolucionDeSalto });
        expect(fin.parada).toEqual(referencia.parada);
        expect(fin.parada?.causa).toBe(causa);
        expect(fin.x).toEqual(referencia.x);
        expect(fin.memoria).toEqual(referencia.memoria);
        expect(fin.cuentas.retiradas).toBe(referencia.retiradas);
      }
    }
  });
});

describe('la cuenta de los ciclos', () => {
  it('cada ciclo sale una instrucción, sale una burbuja o el cauce se está llenando', () => {
    const programa = [
      'li s0, 0x2000',
      'li t0, 4',
      'li a0, 0',
      'bucle:',
      'lw t1, 0(s0)',
      'add a0, a0, t1',
      'addi s0, s0, 4',
      'addi t0, t0, -1',
      'bnez t0, bucle',
      'sw a0, 0(s0)',
    ];
    for (const segmentado of [true, false])
      for (const adelantamiento of [true, false])
        for (const resolucionDeSalto of ['id', 'ex', 'mem'] as const)
          for (const puertoUnicoDeMemoria of [true, false])
            for (const bancoEnDosMitades of [true, false]) {
              const fin = correr(programa, {
                datos: [3, 5, 8, 13, 0],
                segmentado,
                adelantamiento,
                resolucionDeSalto,
                puertoUnicoDeMemoria,
                bancoEnDosMitades,
              });
              const { retiradas, arranque, perdidos: p } = fin.cuentas;
              expect(fin.ciclo).toBe(retiradas + arranque + Object.values(p).reduce((a, b) => a + b, 0));
              expect(retiradas).toBe(24);
              expect(fin.x[10]).toBe(29);
              expect(fin.memoria.paginas[0]?.[4]).toBe(29);
            }
  });
});
