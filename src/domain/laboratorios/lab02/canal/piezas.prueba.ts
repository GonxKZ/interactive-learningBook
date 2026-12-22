import { describe, expect, it } from 'vitest';
import type { PiezaViva } from '../../nucleo/motor.ts';
import { avanzar, configurar, correr } from './_pruebas/cuadro.ts';
import {
  cargarYUsar,
  dosBurbujasOTres,
  elSaltoQueVaciaLaTuberia,
  libre,
  nadieVigila,
  unaMemoriaParaDos,
} from './escenarios.ts';
import type { EscenaDeCanal } from './escenarios.ts';
import { examinar } from './piezas.ts';
import type { ConfiguracionDeCanal, EstadoDeCanal } from './tipos.ts';

const LEER_Y_GUARDAR = configurar(['lw t0, 0(s0)', 'add t1, t0, t0', 'sw t1, 4(s0)', 'li t2, 1'], {
  datos: [21, 0],
  registros: [{ banco: 'x', numero: 8, valor: 0x2000 }],
});

function ver(estado: EstadoDeCanal, id: string): PiezaViva {
  const pieza = examinar(estado, id);
  if (pieza === null) throw new Error(`No existe la pieza ${id}`);
  return pieza;
}
const enElCiclo = (configuracion: ConfiguracionDeCanal, ciclo: number, id: string): PiezaViva =>
  ver(avanzar(configuracion, ciclo), id);
const lazos = ({ relaciones }: PiezaViva): readonly string[] =>
  relaciones.map(({ tipo, hacia, explicacion }) => `${tipo} ${hacia}: ${explicacion}`);

describe('las etapas y los registros que las separan', () => {
  const estado = avanzar(LEER_Y_GUARDAR, 3);

  it('cada etapa cuenta lo que hace en este cauce, no en uno cualquiera', () => {
    const hace = (etapa: string, cambios: Partial<ConfiguracionDeCanal>): string =>
      enElCiclo(configurar('nop', cambios), 1, `etapa-${etapa}`).explicacion;
    expect(hace('id', {})).toBe(
      'Averigua qué instrucción es, lee sus registros en el banco y comprueba si alguno está pendiente.',
    );
    expect(hace('id', { detectaRiesgos: false, resolucionDeSalto: 'id' })).toBe(
      'Averigua qué instrucción es y lee sus registros en el banco. Nadie comprueba si alguno está pendiente. Los saltos se deciden aquí.',
    );
    expect(hace('mem', {})).toBe(
      'Las cargas leen aquí su dato y los almacenamientos lo escriben. Las demás instrucciones pasan sin hacer nada.',
    );
    expect(hace('mem', { resolucionDeSalto: 'mem' })).toBe(
      'Las cargas leen aquí su dato y los almacenamientos lo escriben. Los saltos cambian aquí el contador de programa. Las demás instrucciones pasan sin hacer nada.',
    );
  });

  it('se llaman también como en los libros en inglés', () => {
    const enIngles = (id: string): string | undefined => ver(estado, id).ingles;
    expect(['if', 'id', 'ex', 'mem', 'wb'].map((etapa) => enIngles(`etapa-${etapa}`))).toEqual([
      'instruction fetch',
      'instruction decode',
      'execute',
      'memory access',
      'write back',
    ]);
    expect(['cauce', 'entre-id-ex', 'adelantamiento', 'banco', 'burbujas'].map(enIngles)).toEqual([
      'pipeline',
      'pipeline register',
      'forwarding',
      'register file',
      'bubbles',
    ]);
    expect(ver(estado, 'cauce').termino).toBe('segmentacion-de-instrucciones');
    expect(ver(estado, 'adelantamiento').termino).toBe('adelantamiento');
  });

  it('cada una alimenta a la siguiente, e IF sabe además por dónde va el programa', () => {
    expect(lazos(ver(estado, 'cauce'))).toEqual([
      'necesita banco: ID lee los registros y WB los escribe.',
      'necesita memoria: MEM lee y escribe los datos.',
    ]);
    expect(lazos(ver(estado, 'etapa-if'))).toEqual([
      'alimenta entre-if-id: Al acabar el ciclo deja lo que ha hecho en el registro IF/ID.',
      'apunta cauce: El contador de programa dice que la siguiente está en 0x100c.',
    ]);
    expect(lazos(ver(estado, 'etapa-ex'))).toEqual([
      'alimenta entre-ex-mem: Al acabar el ciclo deja lo que ha hecho en el registro EX/MEM.',
    ]);
    expect(lazos(ver(estado, 'etapa-wb'))).toEqual([]);
    expect(lazos(ver(estado, 'entre-mem-wb'))).toEqual([
      'alimenta etapa-wb: WB trabaja con lo que hay aquí.',
    ]);
  });

  it('EX/MEM y MEM/WB guardan el resultado, y nada si la instrucción no escribe', () => {
    const guarda = (ciclo: number, id: string): string => enElCiclo(LEER_Y_GUARDAR, ciclo, id).valor;
    expect(guarda(6, 'entre-ex-mem')).toBe('El resultado, 42');
    expect(guarda(7, 'entre-mem-wb')).toBe('El valor 42');
    expect(guarda(7, 'entre-ex-mem')).toBe('La dirección 0x2004 y el valor 42');
    expect(guarda(8, 'entre-mem-wb')).toBe('Nada que escribir');
    const salto = configurar(['bnez zero, fin', 'fin:', 'nop', 'nop']);
    expect(enElCiclo(salto, 4, 'entre-ex-mem').valor).toBe('Nada que escribir');
  });
});

describe('los atajos', () => {
  it('dicen qué llevan, de dónde y a quién, sin contar lo que se lee del banco', () => {
    const estado = avanzar(
      configurar(['li t0, 7', 'add t1, t0, s0'], { registros: [{ banco: 'x', numero: 8, valor: 3 }] }),
      4,
    );
    const atajos = ver(estado, 'adelantamiento');
    expect(atajos.valor).toBe('t0 = 7');
    expect(atajos.relaciones).toHaveLength(1);
    expect(atajos.relaciones[0]).toMatchObject({ tipo: 'alimenta', hacia: 'inst-2' });
    expect(atajos.relaciones[0]?.explicacion).toMatch(/^Le da `t0`, que sale \S/u);
    expect(enElCiclo(estado.configuracion, 2, 'adelantamiento').valor).toBe('Sin usar en este ciclo');
  });
});

describe('una instrucción dentro del cauce', () => {
  it('no enseña operandos ni resultado hasta que opera', () => {
    expect(enElCiclo(LEER_Y_GUARDAR, 3, 'inst-2').partes).toEqual([]);
    expect(examinar(avanzar(LEER_Y_GUARDAR, 3), 'inst-2/a')).toBeNull();
    expect(examinar(avanzar(LEER_Y_GUARDAR, 3), 'inst-2/resultado')).toBeNull();
    expect(enElCiclo(LEER_Y_GUARDAR, 5, 'inst-2').partes).toEqual([
      'inst-2/a',
      'inst-2/b',
      'inst-2/resultado',
    ]);
  });

  it('un almacenamiento no tiene resultado, y un salto condicional sí', () => {
    expect(enElCiclo(LEER_Y_GUARDAR, 6, 'inst-3').partes).toEqual(['inst-3/a', 'inst-3/b']);
    expect(examinar(avanzar(LEER_Y_GUARDAR, 6), 'inst-3/resultado')).toBeNull();
    const salta = configurar(['beq zero, zero, fin', 'nop', 'fin:', 'nop']);
    expect(enElCiclo(salta, 3, 'inst-1/resultado')).toMatchObject({
      valor: 'Salta a 0x1008',
      explicacion: 'La comparación ya está hecha. Si salta, lo que ha entrado detrás se tira.',
      relaciones: [],
    });
    const sigue = configurar(['bne zero, zero, fin', 'nop', 'fin:', 'nop']);
    expect(enElCiclo(sigue, 3, 'inst-1/resultado').valor).toBe('No salta');
  });

  it('su resultado dice si ya se conoce y dónde acabará', () => {
    expect(enElCiclo(LEER_Y_GUARDAR, 3, 'inst-1/resultado')).toMatchObject({
      valor: 'Aún en la memoria',
      explicacion: 'La dirección ya está calculada. El dato llega cuando la carga pasa por MEM.',
    });
    const calculado = enElCiclo(LEER_Y_GUARDAR, 5, 'inst-2/resultado');
    expect(calculado).toMatchObject({
      valor: '42',
      explicacion:
        'El valor existe desde que se calculó, pero no se escribe en `t1` hasta que la instrucción pasa por WB.',
    });
    expect(lazos(calculado)).toEqual(['copia reg-x-6: Su sitio definitivo es `t1`.']);
    const perdido = enElCiclo(configurar(['addi zero, zero, 5', 'nop']), 3, 'inst-1/resultado');
    expect(perdido).toMatchObject({
      explicacion: 'El valor existe, pero se escribe en `zero`, que siempre vale 0.',
      relaciones: [],
    });
  });

  it('cada operando dice qué leyó, con qué ha operado y quién se lo dio', () => {
    const configuracion = configurar(['li t0, 7', 'add t1, t0, s0'], {
      registros: [{ banco: 'x', numero: 8, valor: 3 }],
    });
    const delAtajo = enElCiclo(configuracion, 4, 'inst-2/a');
    expect(delAtajo).toMatchObject({ valor: '7', padre: 'inst-2' });
    expect(delAtajo.explicacion).toBe(
      'Al pasar por ID, en `t0` ponía 0. Ha operado con 7, que llegó por un atajo.',
    );
    expect(delAtajo.relaciones).toMatchObject([{ tipo: 'necesita', hacia: 'adelantamiento' }]);
    expect(delAtajo.relaciones[0]?.explicacion).toMatch(/y lo calculó la instrucción 1\.$/u);
    const delBanco = enElCiclo(configuracion, 4, 'inst-2/b');
    expect(delBanco.explicacion).toBe('Al pasar por ID, en `s0` ponía 3, y con eso ha operado.');
    expect(lazos(delBanco)).toEqual(['copia reg-x-8: Se leyó de `s0` en el banco de registros.']);
    expect(examinar(avanzar(configurar(['li t0, 7', 'nop']), 3), 'inst-1/b')).toBeNull();
  });

  it('la que espera señala a la que espera, y las demás no señalan a nadie', () => {
    const estado = avanzar(LEER_Y_GUARDAR, 4);
    expect(ver(estado, 'inst-2')).toMatchObject({
      valor: 'En ID, esperando',
      relaciones: [{ tipo: 'espera', hacia: 'inst-1' }],
    });
    expect(ver(estado, 'inst-1')).toMatchObject({ valor: 'En MEM', relaciones: [] });
    expect(ver(estado, 'inst-3')).toMatchObject({ valor: 'En IF', relaciones: [] });
  });

  it('un salto que tira lo que había detrás no lo deja esperando', () => {
    const salto = configurar(['beq zero, zero, fin', 'nop', 'nop', 'fin:', 'nop', 'nop']);
    for (let ciclo = 1; ciclo < 9; ciclo += 1) {
      const estado = avanzar(salto, ciclo);
      for (const { id } of estado.filas) {
        expect(ver(estado, `inst-${String(id)}`).valor).not.toContain('esperando');
        expect(ver(estado, `inst-${String(id)}`).relaciones).toEqual([]);
      }
    }
  });
});

describe('una instrucción que ya ha salido', () => {
  it('cuenta cómo salió', () => {
    const salto = correr(['beq zero, zero, fin', 'nop', 'nop', 'fin:', 'nop']);
    expect(ver(salto, 'inst-1')).toMatchObject({
      padre: 'salida',
      valor: 'Terminada en el ciclo 5',
      explicacion: 'Está en la dirección 0x1000. Entró en el ciclo 1 y ha pasado 5 ciclos dentro.',
    });
    expect(ver(salto, 'inst-2')).toMatchObject({
      valor: 'Tirada en el ciclo 4',
      explicacion: 'Entró en el ciclo 2 detrás de un salto, no tocaba ejecutarla y no ha escrito nada.',
    });
    const roto = correr(['nop', 'lw t0, 0(zero)', 'nop']);
    expect(ver(roto, 'inst-2')).toMatchObject({ padre: 'etapa-wb', valor: 'En WB, detenida' });
    expect(ver(roto, 'inst-3')).toMatchObject({
      valor: 'Tirada en el ciclo 6',
      explicacion: 'Entró en el ciclo 3 detrás de una instrucción que ha fallado y no ha escrito nada.',
    });
    expect(ver(roto, 'inst-1').valor).toBe('Terminada en el ciclo 5');
  });
});

describe('una burbuja', () => {
  it('dice por qué se abrió, dónde está y quién tuvo la culpa', () => {
    const dentro = enElCiclo(LEER_Y_GUARDAR, 4, 'burbuja-1');
    expect(dentro).toMatchObject({ padre: 'etapa-ex', ingles: 'bubble', termino: 'burbuja' });
    expect(dentro.valor).toMatch(/, ahora en EX$/u);
    expect(lazos(dentro)).toEqual(['necesita inst-1: Es la instrucción por la que se abrió este hueco.']);
    const fuera = ver(correr(LEER_Y_GUARDAR.programa, LEER_Y_GUARDAR), 'burbuja-1');
    expect(fuera.padre).toBe('burbujas');
    expect(fuera.valor).not.toContain('ahora en');
  });

  it('si la causante ya no está en la lista, no la señala', () => {
    const estado = avanzar(LEER_Y_GUARDAR, 4);
    expect(ver({ ...estado, filas: estado.filas.slice(1) }, 'burbuja-1').relaciones).toEqual([]);
    expect(
      ver({ ...estado, burbujas: estado.burbujas.map((una) => ({ ...una, causante: null })) }, 'burbuja-1')
        .relaciones,
    ).toEqual([]);
  });

  it('la que no llegó a avanzar lo dice', () => {
    const estado = correr(LEER_Y_GUARDAR.programa, LEER_Y_GUARDAR);
    const tapada = {
      ...estado,
      burbujas: estado.burbujas.map((una) => ({ ...una, situacion: 'tapada' as const })),
    };
    expect(ver(tapada, 'burbuja-1').valor).toBe('No llegó a avanzar y no costó nada');
  });
});

describe('el banco, la memoria y las cuentas', () => {
  it('un registro dice cuántas instrucciones lo van a cambiar', () => {
    const dos = configurar(['li t0, 1', 'li t0, 2', 'nop', 'nop', 'nop']);
    const alEmpezar = 'En hexadecimal, 0x0. ';
    const unaDentro = enElCiclo(dos, 1, 'reg-x-5');
    expect(unaDentro.explicacion).toBe(
      `${alEmpezar}Hay una instrucción dentro del cauce que lo escribirá si llega a WB.`,
    );
    expect(lazos(unaDentro)).toEqual(['espera inst-1: `li t0, 1` lo escribirá si llega a WB.']);
    expect(enElCiclo(dos, 2, 'reg-x-5').explicacion).toBe(
      `${alEmpezar}Hay 2 instrucciones dentro del cauce que lo escribirán si llegan a WB.`,
    );
    expect(enElCiclo(dos, 6, 'reg-x-5')).toMatchObject({
      explicacion: 'En hexadecimal, 0x2. Ninguna instrucción de las que están dentro lo va a cambiar.',
      relaciones: [],
    });
    expect(enElCiclo(configurar('li t0, 1'), 1, 'banco').valor).toBe('1 registro en uso');
    expect(enElCiclo(LEER_Y_GUARDAR, 1, 'banco').valor).toBe('4 registros en uso');
  });

  it('la memoria compite con IF solo si comparten el puerto', () => {
    const una = configurar('nop', { puertoUnicoDeMemoria: true });
    expect(lazos(enElCiclo(una, 1, 'memoria'))).toEqual([
      'compite etapa-if: IF y MEM se disputan el único puerto.',
    ]);
    expect(enElCiclo(LEER_Y_GUARDAR, 1, 'memoria').relaciones).toEqual([]);
  });

  it('las cuentas llegan a ciclos por instrucción con dos decimales', () => {
    expect(enElCiclo(LEER_Y_GUARDAR, 1, 'cuentas').valor).toBe('1 ciclo, ninguna instrucción terminada');
    const tirado = configurar(['li t0, 1', 'beq zero, zero, fin', 'add t1, t0, t0', 'fin:', 'nop'], {
      resolucionDeSalto: 'mem',
    });
    const aviso = 'Un valor que llegó por un atajo se cuenta aunque la instrucción se tirase después.';
    expect(avanzar(tirado, 5).cuentas).toMatchObject({ atajos: 2, anuladas: 0 });
    expect(enElCiclo(tirado, 5, 'cuentas').explicacion).not.toContain(aviso);
    expect(enElCiclo(tirado, 6, 'cuentas').explicacion).toContain(aviso);
    expect(enElCiclo(LEER_Y_GUARDAR, 3, 'cuentas').valor).toBe('3 ciclos, ninguna instrucción terminada');
    expect(enElCiclo(LEER_Y_GUARDAR, 5, 'cuentas').valor).toBe(
      '5 ciclos entre 1 instrucción: 5 por instrucción',
    );
    const tres = avanzar(LEER_Y_GUARDAR, 8);
    expect(ver(tres, 'cuentas').valor).toBe('8 ciclos entre 3 instrucciones: 2,67 por instrucción');
  });

  it('un nombre con algo delante o detrás no es una pieza', () => {
    const estado = avanzar(LEER_Y_GUARDAR, 5);
    for (const id of ['x-inst-1', 'inst-1x', 'inst-0', 'inst-2/c', 'mi burbuja-1', 'inst-2/a/a'])
      expect(examinar(estado, id)).toBeNull();
  });
});

describe('las escenas', () => {
  const alFinal = ({ configuracion }: EscenaDeCanal): EstadoDeCanal => avanzar(configuracion, 500);

  it('ejecutan el programa que se ve, con los datos que se ven', () => {
    const carga = alFinal(cargarYUsar);
    expect(carga.cuentas).toMatchObject({ retiradas: 4, perdidos: { 'carga-y-uso': 1 } });
    expect([carga.x[5], carga.x[6], carga.x[7], carga.x[28]]).toEqual([21, 42, 9, 1]);
    const dos = alFinal(unaMemoriaParaDos);
    expect(dos.cuentas.perdidos.estructural).toBe(2);
    expect(dos.x).toEqual(expect.arrayContaining([12, 30]));
    const tuberia = alFinal(elSaltoQueVaciaLaTuberia);
    expect(tuberia.cuentas.anuladas).toBeGreaterThan(0);
    expect(alFinal(libre).x).toContain(29);
  });

  it('«Nadie vigila» compara un programa con huecos escritos a mano y otro sin ellos, ambos sin ayuda', () => {
    expect(nadieVigila.configuracion).toMatchObject({ adelantamiento: false, detectaRiesgos: false });
    expect(nadieVigila.comparar?.configuracion).toMatchObject({
      adelantamiento: false,
      detectaRiesgos: false,
    });
    expect(alFinal(nadieVigila).cuentas.burbujas).toBe(0);
  });

  it('«Dos burbujas o tres» no usa los atajos', () => {
    expect(alFinal(dosBurbujasOTres).cuentas.atajos).toBe(0);
    expect(dosBurbujasOTres.configuracion.adelantamiento).toBe(false);
    expect(dosBurbujasOTres.comparar?.configuracion.adelantamiento).toBe(false);
  });
});
