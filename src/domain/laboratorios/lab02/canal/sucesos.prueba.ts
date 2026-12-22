import { describe, expect, it } from 'vitest';
import { avanzar, configurar, correr } from './_pruebas/cuadro.ts';
import { motorDeCanal } from './motor.ts';
import type { ConfiguracionDeCanal, EstadoDeCanal, SucesoDeCanal } from './tipos.ts';

const { iniciar, reducir } = motorDeCanal;

const LEER_Y_GUARDAR = configurar(['lw t0, 0(s0)', 'add t1, t0, t0', 'sw t1, 4(s0)', 'li t2, 1'], {
  datos: [21, 0],
  registros: [{ banco: 'x', numero: 8, valor: 0x2000 }],
});

const sucesosDel = (configuracion: ConfiguracionDeCanal, ciclo: number): readonly SucesoDeCanal[] =>
  reducir(avanzar(configuracion, ciclo - 1), { tipo: 'ciclo' }).sucesos;
const conSusPiezas = (sucesos: readonly SucesoDeCanal[]): readonly (readonly [string, readonly string[]])[] =>
  sucesos.map(({ tipo, piezas }) => [tipo, piezas]);

describe('cada suceso señala las piezas que ha cambiado, y ninguna más', () => {
  it('en un programa que lee, suma y guarda', () => {
    expect(conSusPiezas(sucesosDel(LEER_Y_GUARDAR, 1))).toEqual([
      ['ciclo', ['cauce', 'cuentas', 'etapa-if']],
    ]);
    expect(conSusPiezas(sucesosDel(LEER_Y_GUARDAR, 4))).toEqual([
      ['ciclo', ['cuentas']],
      ['memoria', ['etapa-mem', 'inst-1']],
      ['burbuja', ['burbujas', 'burbuja-1', 'etapa-ex']],
    ]);
    expect(conSusPiezas(sucesosDel(LEER_Y_GUARDAR, 5))).toEqual([
      ['ciclo', ['cauce', 'cuentas', 'etapa-if']],
      ['retirada', ['etapa-wb', 'inst-1', 'reg-x-5']],
      ['atajo', ['adelantamiento', 'inst-2']],
    ]);
    expect(conSusPiezas(sucesosDel(LEER_Y_GUARDAR, 7))).toContainEqual([
      'memoria',
      ['etapa-mem', 'inst-3', 'mem-2004'],
    ]);
    // El almacenamiento no escribe ningún registro.
    expect(conSusPiezas(sucesosDel(LEER_Y_GUARDAR, 8))).toContainEqual(['retirada', ['etapa-wb', 'inst-3']]);
    expect(conSusPiezas(sucesosDel(LEER_Y_GUARDAR, 9)).at(-1)).toEqual(['parada', ['cauce']]);
  });

  it('en un salto que se toma', () => {
    const salto = configurar(['beq zero, zero, fin', 'li t0, 1', 'li t1, 1', 'fin:', 'li t2, 1']);
    const [, primero] = sucesosDel(salto, 4);
    expect([primero?.tipo, primero?.piezas]).toEqual(['salto', ['etapa-if', 'etapa-ex']]);
  });

  it('en una excepción', () => {
    const roto = configurar(['nop', 'lw t0, 0(zero)', 'li t1, 1', 'li t2, 1']);
    expect(conSusPiezas(sucesosDel(roto, 6))).toEqual([['parada', ['cauce']]]);
  });

  it('en un lote, que además cuenta solo lo suyo', () => {
    const inicio = iniciar(LEER_Y_GUARDAR);
    const una = reducir(inicio, { tipo: 'retirar-una' });
    expect(una.sucesos).toEqual([
      {
        tipo: 'lote',
        ciclos: 5,
        ciclo: 5,
        retiradas: 1,
        parada: null,
        piezas: ['cauce', 'cuentas', 'salida', 'burbujas'],
      },
    ]);
    const otra = reducir(una.estado, { tipo: 'retirar-una' });
    expect(otra.sucesos).toMatchObject([{ ciclos: 2, ciclo: 7, retiradas: 1 }]);
    const sinHuecos = reducir(iniciar(configurar(['nop', 'nop', 'nop'])), { tipo: 'retirar-una' });
    expect(sinHuecos.sucesos[0]?.piezas).toEqual(['cauce', 'cuentas', 'salida']);
  });

  it('en un programa con errores, ninguna', () => {
    const mal = iniciar(configurar('suma'));
    expect(reducir(mal, { tipo: 'ciclo' }).sucesos[0]?.piezas).toEqual([]);
    expect(motorDeCanal.siguiente(mal)).toBeNull();
    // Un programa con errores no se ejecuta aunque su principio esté bien.
    expect(
      motorDeCanal.siguiente({ ...avanzar(configurar(['nop', 'nop']), 1), errores: mal.errores }),
    ).toBeNull();
  });
});

describe('lo que se enseña al empezar', () => {
  const registros = (configuracion: ConfiguracionDeCanal): readonly string[] =>
    iniciar(configuracion).registros.map(({ banco, numero }) => `${banco}${String(numero)}`);

  it('los registros que nombra el programa, primero los enteros y todos por número, sin `zero`', () => {
    expect(
      registros(configurar(['add t2, t0, zero', 'fadd.s f3, f0, f3', 'fmv.w.x f1, a0', 'add ra, t2, t0'])),
    ).toEqual(['x1', 'x5', 'x7', 'x10', 'f0', 'f1', 'f3']);
    expect(
      registros(
        configurar('nop', {
          registros: [
            { banco: 'f', numero: 0, valor: 1 },
            { banco: 'x', numero: 9, valor: 1 },
            { banco: 'x', numero: 0, valor: 1 },
          ],
        }),
      ),
    ).toEqual(['x9', 'f0']);
  });

  it('las ocho primeras palabras con datos, y luego hasta dieciséis de las que se tocan', () => {
    const doce = Array.from({ length: 12 }, (_, orden) => orden);
    expect(iniciar(configurar('nop', { datos: doce })).palabras).toEqual(
      Array.from({ length: 8 }, (_, orden) => 0x2000 + 4 * orden),
    );
    expect(iniciar(configurar('nop', { datos: [1, 2] })).palabras).toEqual([0x2000, 0x2004]);
    expect(iniciar(configurar('nop', { datos: doce, bytesDeDatos: 8 })).palabras).toEqual([0x2000, 0x2004]);
    const guardar = Array.from({ length: 20 }, (_, orden) => `sw zero, ${String(256 - 8 * orden)}(s0)`);
    const { palabras } = correr(['li s0, 0x2000', ...guardar]);
    expect(palabras).toEqual(Array.from({ length: 16 }, (_, orden) => 0x2000 + 256 - 8 * (15 - orden)));
    // Una carga también enseña su palabra, y repetir una dirección no la repite.
    expect(correr(['li s0, 0x2000', 'lw t0, 12(s0)', 'lb t0, 13(s0)']).palabras).toEqual([0x200c]);
  });

  it('la memoria tiene el tamaño que se pide', () => {
    expect(iniciar(configurar('nop', { bytesDeDatos: 64 })).memoria.bytes).toBe(64);
    expect(iniciar(configurar('nop')).memoria.bytes).toBe(4096);
  });
});

describe('lo que se guarda de lo que ya ha pasado', () => {
  const largo = correr(['li t0, 40', 'bucle:', 'addi t0, t0, -1', 'bnez t0, bucle']);

  it('las últimas 64 instrucciones y las últimas 48 burbujas', () => {
    expect(largo.filas).toHaveLength(64);
    expect(largo.filas.at(-1)?.id).toBe(largo.entradas);
    expect(largo.burbujas).toHaveLength(48);
    expect(largo.burbujas.at(-1)?.numero).toBe(largo.cuentas.burbujas);
  });

  it('cada burbuja termina fuera, salvo las que se taparon', () => {
    const { burbujas } = avanzar(LEER_Y_GUARDAR, 50);
    expect(burbujas.map(({ situacion }) => situacion)).toEqual(['fuera']);
    const dentro = avanzar(LEER_Y_GUARDAR, 5).burbujas;
    expect(dentro.map(({ situacion }) => situacion)).toEqual(['dentro']);
    const dos = avanzar(configurar(['li t0, 1', 'add t1, t0, t0'], { adelantamiento: false }), 5);
    expect(dos.burbujas.map(({ numero, situacion }) => [numero, situacion])).toEqual([
      [1, 'dentro'],
      [2, 'dentro'],
    ]);
    const una = avanzar(dos.configuracion, 6);
    expect(una.burbujas.map(({ situacion }) => situacion)).toEqual(['fuera', 'dentro']);
  });
});

describe('una excepción', () => {
  const roto = correr(['li t1, 5', 'lw t0, 0(zero)', 'li t2, 1', 'li t3, 1', 'li t4, 1', 'li t5, 1']);

  it('tira las que habían entrado detrás y las cuenta', () => {
    expect(roto.cuentas).toMatchObject({ retiradas: 1, anuladas: 3 });
    expect(roto.filas.map(({ salida }) => salida)).toEqual([
      'retirada',
      'detenida',
      'anulada-por-fallo',
      'anulada-por-fallo',
      'anulada-por-fallo',
    ]);
    expect(roto.filas[1]?.etapas).toEqual(['if', 'id', 'ex', 'mem', 'wb']);
  });

  it('una instrucción que falla no escribe, ni cuenta que ha leído nada', () => {
    const sucesos = sucesosDel(roto.configuracion, 5);
    expect(sucesos.some(({ tipo }) => tipo === 'memoria')).toBe(false);
    expect(roto.palabras).toEqual([]);
    const { retiradas, arranque, perdidos } = roto.cuentas;
    expect(roto.ciclo).toBe(retiradas + arranque + perdidos.datos + 1);
    const [, , cuentaLosCiclos] = motorDeCanal.invariantes;
    expect(cuentaLosCiclos?.seCumple(roto)).toBe(true);
    expect(cuentaLosCiclos?.seCumple({ ...roto, ciclo: roto.ciclo - 1 })).toBe(false);
  });
});

describe('los invariantes notan lo que no cuadra', () => {
  const [comoEnOrden, sinAdelantar, cadaCiclo] = motorDeCanal.invariantes;
  const enMarcha = avanzar(LEER_Y_GUARDAR, 7);
  const cumple = (cual: typeof comoEnOrden, estado: EstadoDeCanal): boolean | undefined =>
    cual?.seCumple(estado);

  it('una instrucción retirada de más, una memoria distinta y una parada inventada', () => {
    expect(cumple(comoEnOrden, enMarcha)).toBe(true);
    const fin = correr(LEER_Y_GUARDAR.programa, {
      datos: [21, 0],
      registros: LEER_Y_GUARDAR.registros ?? [],
    });
    expect(cumple(comoEnOrden, fin)).toBe(true);
    expect(cumple(comoEnOrden, { ...fin, cuentas: { ...fin.cuentas, retiradas: 9 } })).toBe(false);
    expect(cumple(comoEnOrden, { ...fin, parada: { causa: 'carga-desalineada', pc: 0, direccion: 0 } })).toBe(
      false,
    );
    expect(cumple(comoEnOrden, { ...enMarcha, memoria: iniciar(LEER_Y_GUARDAR).memoria })).toBe(false);
  });

  it('la misma instrucción en dos etapas', () => {
    const { etapas } = enMarcha;
    expect(cumple(sinAdelantar, enMarcha)).toBe(true);
    expect(cumple(sinAdelantar, { ...enMarcha, etapas: { ...etapas, ex: etapas.mem } })).toBe(false);
  });

  it('un programa que acaba fuera del código no tiene ningún ciclo sin explicar', () => {
    const fuera = correr(['nop', 'jr zero']);
    expect(fuera.parada?.causa).toBe('fuera-del-codigo');
    expect(cumple(cadaCiclo, fuera)).toBe(true);
    expect(cumple(cadaCiclo, { ...fuera, ciclo: fuera.ciclo + 1 })).toBe(false);
  });
});

describe('decidir un salto en ID', () => {
  it('cuenta el atajo que le da el valor', () => {
    const enId = configurar(['li t0, 1', 'nop', 'bnez t0, fin', 'nop', 'fin:'], { resolucionDeSalto: 'id' });
    expect(correr(enId.programa, { resolucionDeSalto: 'id' }).cuentas.atajos).toBe(1);
    expect(sucesosDel(enId, 4).map(({ tipo }) => tipo)).toContain('atajo');
  });

  it('una instrucción que no salta no opera hasta EX', () => {
    const sinSaltos = configurar(['li t0, 1', 'li t1, 2'], { resolucionDeSalto: 'id' });
    expect(avanzar(sinSaltos, 2).etapas.id).toMatchObject({ efecto: null });
    expect(avanzar(configurar(['beq zero, zero, fin', 'fin:']), 2).etapas.id).toMatchObject({ efecto: null });
  });
});
