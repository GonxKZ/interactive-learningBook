import { describe, expect, it } from 'vitest';
import { revisarMesa } from '#aplicacion/laboratorio/revision.ts';
import { responderEscena } from '#aplicacion/laboratorio/respuestas.ts';
import type { PiezaViva } from '../../nucleo/motor.ts';
import { avanzar, configurar, correr } from './_pruebas/cuadro.ts';
import {
  cargarYUsar,
  cincoALaVez,
  elAtajo,
  elDatoAunNoEsta,
  elSaltoQueVaciaLaTuberia,
  escenas,
  nadieVigila,
  unaMemoriaParaDos,
} from './escenarios.ts';
import type { EscenaDeCanal } from './escenarios.ts';
import { mesaDeCanal } from './mesa.ts';
import { motorDeCanal } from './motor.ts';
import type { EstadoDeCanal } from './tipos.ts';

const { examinar, narrar, reducir } = motorDeCanal;

const ver = (estado: EstadoDeCanal, id: string): PiezaViva => {
  const pieza = examinar(estado, id);
  if (pieza === null) throw new Error(`No existe «${id}»`);
  return pieza;
};

/** Lo que se cuenta en el ciclo número `ciclo` de un programa. */
const relatoDel = (configuracion: Parameters<typeof avanzar>[0], ciclo: number): readonly string[] =>
  reducir(avanzar(configuracion, ciclo - 1), { tipo: 'ciclo' }).sucesos.map((suceso) => narrar(suceso).texto);

describe('lo que se cuenta de cada ciclo', () => {
  it('dice quién entra y cuántas hay dentro', () => {
    const configuracion = configurar(['li t0, 1', 'li t1, 2', 'li t2, 3', 'li t3, 4', 'li t4, 5']);
    expect(relatoDel(configuracion, 1)).toEqual(['Ciclo 1. Entra `li t0, 1` y hay 1 instrucción dentro.']);
    expect(relatoDel(configuracion, 5)).toEqual([
      'Ciclo 5. Entra `li t4, 5` y las cinco etapas tienen trabajo.',
      '`li t0, 1` llega a WB, escribe 1 en `t0` y termina.',
    ]);
    expect(relatoDel(configuracion, 7)[0]).toBe(
      'Ciclo 7. No entra ninguna nueva y quedan 3 instrucciones dentro.',
    );
    expect(relatoDel(configuracion, 9)).toEqual([
      'Ciclo 9. No entra ninguna nueva y queda 1 instrucción dentro.',
      '`li t4, 5` llega a WB, escribe 5 en `t4` y termina.',
      'El programa ha terminado. Ha tardado 9 ciclos.',
    ]);
  });

  it('explica una espera por el último dato que falta, un atajo por el valor viejo y una carga por su dirección', () => {
    const cadena = ['li t0, 7', 'li t1, 5', 'add t2, t0, t1'];
    expect(relatoDel(configurar(cadena, { adelantamiento: false }), 5).at(-1)).toBe(
      'Cuando `add t2, t0, t1` leyó sus registros, `li t1, 5` aún no había escrito `t1`. Repite ID y por EX pasa un hueco.',
    );
    expect(relatoDel(configurar(cadena), 5)).toContain(
      '`add t2, t0, t1` recibe `t1` = 5 por un atajo que sale del registro EX/MEM, a la salida de la ALU. En el banco todavía ponía 0.',
    );
    const ceros = configurar(['li t0, 0', 'add t1, t0, t0']);
    expect(relatoDel(ceros, 4)).toContain(
      '`add t1, t0, t0` recibe `t0` = 0 en sus dos entradas por un atajo que sale del registro EX/MEM, a la salida de la ALU. En el banco ya ponía lo mismo.',
    );
    const carga = configurar(['lw t0, 4(s0)', 'add t1, t0, t0', 'sw t1, 0(s0)'], {
      datos: [1, 21],
      registros: [{ banco: 'x', numero: 8, valor: 0x2000 }],
    });
    expect(relatoDel(carga, 4)).toEqual([
      'Ciclo 4. No entra ninguna nueva y quedan 3 instrucciones dentro.',
      '`lw t0, 4(s0)` está en MEM y lee 21 en la dirección 0x2004.',
      '`add t1, t0, t0` necesita `t0`, y `lw t0, 4(s0)` todavía lo estaba trayendo de la memoria. Repite ID y por EX pasa un hueco.',
    ]);
    expect(relatoDel(carga, 7)).toContain('`sw t1, 0(s0)` está en MEM y escribe 42 en la dirección 0x2000.');
    expect(relatoDel(carga, 8)).toContain('`sw t1, 0(s0)` llega a WB sin nada que escribir y termina.');
  });

  it('cuenta un salto con lo que sobra detrás, si es que sobra algo', () => {
    const salto = ['beq zero, zero, fin', 'li t0, 1', 'li t1, 1', 'fin:', 'li t2, 1'];
    expect(relatoDel(configurar(salto), 4)).toContain(
      '`beq zero, zero, fin` salta a 0x100c, y no se ha sabido hasta que ha pasado por EX. 2 instrucciones que habían entrado detrás sobran.',
    );
    expect(relatoDel(configurar(salto, { resolucionDeSalto: 'id' }), 3)).toContain(
      '`beq zero, zero, fin` salta a 0x100c, y no se ha sabido hasta que ha pasado por ID. 1 instrucción que había entrado detrás sobra.',
    );
    const bucle = configurar(['li t0, 2', 'bucle:', 'addi t0, t0, -1', 'bnez t0, bucle']);
    expect(relatoDel(bucle, 6).some((frase) => frase.endsWith('No había entrado ninguna detrás.'))).toBe(
      true,
    );
    const compara = configurar(['li t0, 1', 'bnez t0, fin', 'fin:', 'nop'], { resolucionDeSalto: 'id' });
    expect(relatoDel(compara, 4)).toContain(
      '`bnez t0, fin` compara en ID y necesita `t0`, que `li t0, 1` todavía estaba calculando. Repite ID y por EX pasa un hueco.',
    );
  });

  it('un salto que compara en ID no dice que se está calculando lo que solo falta escribir', () => {
    const sinAtajos = { resolucionDeSalto: 'id', adelantamiento: false } as const;
    const suma = configurar(['li t0, 1', 'addi t1, t0, 1', 'beq t1, t0, fin', 'fin:', 'nop'], sinAtajos);
    const espera = (como: string): string =>
      `\`beq t1, t0, fin\` compara en ID y necesita \`t1\`, que \`addi t1, t0, 1\` ${como}. Repite ID y por EX pasa un hueco.`;
    expect(relatoDel(suma, 7)).toContain(espera('todavía estaba calculando'));
    expect(relatoDel(suma, 8)).toContain(espera('aún no había escrito'));
    const carga = configurar(['lw t0, 0(s0)', 'bnez t0, fin', 'fin:', 'nop'], {
      ...sinAtajos,
      registros: [{ banco: 'x', numero: 8, valor: 0x2000 }],
    });
    expect(relatoDel(carga, 4)).toContain(
      '`bnez t0, fin` compara en ID y necesita `t0`, que `lw t0, 0(s0)` aún no había escrito. Repite ID y por EX pasa un hueco.',
    );
  });

  it('primero cuenta el salto y luego lo que se tira por su culpa', () => {
    const relato = relatoDel(configurar(['beq zero, zero, fin', 'li t0, 1', 'fin:', 'li t2, 1']), 4);
    const salta = relato.findIndex((frase) => frase.includes('salta a'));
    const seTira = relato.findIndex((frase) => frase.includes('se tira'));
    expect(salta).toBeGreaterThan(-1);
    expect(seTira).toBeGreaterThan(salta);
  });

  it('un mismo atajo que llega a los dos operandos se cuenta una vez', () => {
    const doble = configurar(['li t0, 4', 'add t1, t0, t0']);
    const atajos = relatoDel(doble, 4).filter((frase) => frase.includes('atajo'));
    expect(atajos).toEqual([
      '`add t1, t0, t0` recibe `t0` = 4 en sus dos entradas por un atajo que sale del registro EX/MEM, a la salida de la ALU. En el banco todavía ponía 0.',
    ]);
    expect(avanzar(doble, 4).cuentas.atajos).toBe(2);
  });

  it('dice por qué se detiene el programa', () => {
    const pararse = (programa: string): string => {
      const fin = reducir(motorDeCanal.iniciar(configurar(programa)), { tipo: 'ejecutar-todo' });
      return fin.sucesos.map((suceso) => narrar(suceso).texto).join(' ');
    };
    expect(pararse('lw t0, 1(zero)')).toBe(
      'Pasan 5 ciclos, hasta el 5, y salen 0 instrucciones. La instrucción de 0x1000 lee en una dirección que no es múltiplo de su tamaño, 0x1, y el programa se detiene.',
    );
    expect(pararse('jr zero')).toContain('El programa manda buscar donde no hay código, en 0x0.');
    expect(pararse('li t0, 6\njr t0')).toContain('salta a una dirección que no es múltiplo de 4, 0x6');
    expect(pararse('lw t0, 0(zero)')).toContain('lee fuera de la memoria de datos');
    expect(pararse('sw t0, 1(zero)')).toContain('escribe en una dirección que no es múltiplo de su tamaño');
    expect(pararse('sw t0, 0(zero)')).toContain('escribe fuera de la memoria de datos');
  });
});

describe('las acciones', () => {
  it('se describen antes de hacerlas', () => {
    const estado = avanzar(configurar(['nop']), 2);
    expect(motorDeCanal.describir({ tipo: 'ciclo' }, estado)).toBe('Pasa el ciclo 3');
    expect(motorDeCanal.describir({ tipo: 'retirar-una' }, estado)).toBe(
      'Sigue hasta que salga una instrucción',
    );
    expect(motorDeCanal.describir({ tipo: 'ejecutar-todo' }, estado)).toBe(
      'Sigue hasta el final del programa',
    );
    expect(motorDeCanal.reloj?.describir(motorDeCanal.reloj.momento(estado))).toBe('ciclo 2');
  });

  it('retirar una avanza hasta la siguiente que termina, y ejecutar todo, hasta el final', () => {
    const inicio = motorDeCanal.iniciar(configurar(['li t0, 1', 'li t1, 2', 'li t2, 3']));
    const una = reducir(inicio, { tipo: 'retirar-una' });
    expect([una.estado.ciclo, una.estado.cuentas.retiradas]).toEqual([5, 1]);
    expect(una.sucesos.map((suceso) => narrar(suceso).texto)).toEqual([
      'Pasan 5 ciclos, hasta el 5, y sale 1 instrucción.',
    ]);
    const todo = reducir(una.estado, { tipo: 'ejecutar-todo' });
    expect(todo.estado).toEqual(correr(['li t0, 1', 'li t1, 2', 'li t2, 3']));
  });

  it('un lote no se queda dando vueltas en un bucle infinito', () => {
    const inicio = motorDeCanal.iniciar(configurar(['bucle:', 'j bucle']));
    expect(reducir(inicio, { tipo: 'ejecutar-todo' }).estado.ciclo).toBe(400);
  });

  it('con el programa terminado o mal escrito no pasa nada y se dice por qué', () => {
    const fin = correr(['nop']);
    const otra = reducir(fin, { tipo: 'ciclo' });
    expect(otra.estado).toBe(fin);
    expect(otra.sucesos.map((suceso) => narrar(suceso))).toEqual([
      {
        texto: 'El programa ya se había detenido en el ciclo 5. Cambia algo o vuelve al principio.',
        piezas: [],
      },
    ]);
    const mal = motorDeCanal.iniciar(configurar(['nop', 'suma t0, t1']));
    expect(motorDeCanal.siguiente(mal)).toBeNull();
    const intento = reducir(mal, { tipo: 'retirar-una' });
    expect(intento.estado).toBe(mal);
    expect(intento.sucesos.map((suceso) => narrar(suceso).texto)).toEqual([
      'No se puede ejecutar. En la línea 2: «suma» no es una instrucción del subconjunto de RISC-V de este laboratorio.',
    ]);
  });
});

describe('las piezas', () => {
  const enMarcha = avanzar(
    configurar(['lw t0, 0(s0)', 'add t1, t0, t0', 'sw t1, 4(s0)', 'li t2, 1'], {
      datos: [21, 0],
      registros: [{ banco: 'x', numero: 8, valor: 0x2000 }],
    }),
    5,
  );

  it('el cauce se compone de sus cinco etapas, los registros que las separan y los atajos', () => {
    expect(ver(enMarcha, 'cauce').partes).toEqual([
      'etapa-if',
      'entre-if-id',
      'etapa-id',
      'entre-id-ex',
      'etapa-ex',
      'entre-ex-mem',
      'etapa-mem',
      'entre-mem-wb',
      'etapa-wb',
      'adelantamiento',
    ]);
    expect(ver(enMarcha, 'cauce').valor).toBe('4 instrucciones dentro');
    expect(ver(correr(['nop']), 'cauce').valor).toBe('El programa ha terminado');
  });

  it('cada registro del cauce guarda lo que usa la etapa que tiene detrás', () => {
    expect(ver(enMarcha, 'entre-if-id').valor).toBe('0x642223, de la dirección 0x1008');
    expect(ver(enMarcha, 'entre-id-ex').valor).toBe('t0 = 0, t0 = 0');
    expect(ver(enMarcha, 'entre-ex-mem').valor).toBe('La burbuja 1');
    expect(ver(enMarcha, 'entre-mem-wb').valor).toBe('El valor 21');
    const despues = reducir(reducir(enMarcha, { tipo: 'ciclo' }).estado, { tipo: 'ciclo' }).estado;
    expect(ver(despues, 'entre-ex-mem').valor).toBe('La dirección 0x2004 y el valor 42');
    expect(ver(despues, 'entre-id-ex').valor).toBe('Ningún registro que leer');
    expect(ver(avanzar(configurar(['nop']), 1), 'entre-if-id').valor).toBe('Nada todavía');
  });

  it('una instrucción en EX enseña lo que leyó, lo que usa y lo que ha calculado', () => {
    expect(ver(enMarcha, 'inst-2')).toMatchObject({
      padre: 'etapa-ex',
      valor: 'En EX',
      partes: ['inst-2/a', 'inst-2/b', 'inst-2/resultado'],
    });
    expect(ver(enMarcha, 'inst-2/a')).toMatchObject({
      valor: '21',
      explicacion: 'Al pasar por ID, en `t0` ponía 0. Ha operado con 21, que llegó por un atajo.',
      relaciones: [{ tipo: 'necesita', hacia: 'adelantamiento' }],
    });
    expect(ver(enMarcha, 'inst-2/resultado')).toMatchObject({
      valor: '42',
      relaciones: [{ tipo: 'copia', hacia: 'reg-x-6' }],
    });
    expect(ver(enMarcha, 'adelantamiento').valor).toBe('t0 = 21, t0 = 21');
    expect(examinar(enMarcha, 'inst-3/a')).toBeNull();
  });

  it('una instrucción que espera dice a cuál', () => {
    const antes = avanzar(enMarcha.configuracion, 4);
    expect(ver(antes, 'inst-2')).toMatchObject({
      valor: 'En ID, esperando',
      relaciones: [{ tipo: 'espera', hacia: 'inst-1' }],
    });
    expect(ver(antes, 'inst-1/resultado').valor).toBe('21');
    expect(ver(avanzar(enMarcha.configuracion, 3), 'inst-1/resultado').valor).toBe('Aún en la memoria');
  });

  it('una burbuja se mueve con su nombre y su motivo, y al salir queda en la lista', () => {
    expect(ver(enMarcha, 'burbuja-1')).toMatchObject({
      padre: 'etapa-mem',
      valor: 'Una carga y su uso, ahora en MEM',
      relaciones: [{ hacia: 'inst-1' }],
    });
    const fin = avanzar(enMarcha.configuracion, 50);
    expect(ver(fin, 'burbuja-1')).toMatchObject({ padre: 'burbujas', valor: 'Una carga y su uso' });
    expect(ver(fin, 'burbujas').partes).toEqual(['burbuja-1']);
    expect(examinar(fin, 'burbuja-2')).toBeNull();
    expect(examinar(fin, 'burbuja-1/a')).toBeNull();
  });

  it('un registro pendiente sabe quién lo va a escribir', () => {
    expect(ver(enMarcha, 'reg-x-6')).toMatchObject({
      valor: '0',
      relaciones: [{ tipo: 'espera', hacia: 'inst-2' }],
    });
    expect(ver(enMarcha, 'reg-x-5')).toMatchObject({ valor: '21', relaciones: [] });
    expect(examinar(enMarcha, 'reg-x-31')).toBeNull();
    const flotante = correr(['fadd.s f1, f2, f2'], {
      registros: [{ banco: 'f', numero: 2, valor: 0x3fc00000 }],
    });
    expect(ver(flotante, 'reg-f-1').valor).toBe('3 (0x40400000)');
  });

  it('las que han salido cuentan cuándo y cómo', () => {
    const fin = correr(['beq zero, zero, fin', 'li t0, 1', 'fin:', 'lw t1, 2(zero)']);
    expect(ver(fin, 'salida')).toMatchObject({
      valor: '1 terminada y 2 tiradas',
      partes: ['inst-1', 'inst-2', 'inst-3'],
    });
    expect(ver(fin, 'inst-1').valor).toBe('Terminada en el ciclo 5');
    expect(ver(fin, 'inst-2').valor).toBe('Tirada en el ciclo 4');
    expect(ver(fin, 'inst-4').padre).toBe('etapa-wb');
  });

  it('las cuentas reparten todos los ciclos', () => {
    const fin = avanzar(enMarcha.configuracion, 50);
    expect(ver(fin, 'cuentas')).toMatchObject({
      valor: '9 ciclos entre 4 instrucciones: 2,25 por instrucción',
      cifras: [
        { nombre: 'Instrucciones terminadas', valor: '4' },
        { nombre: 'Ciclos hasta que llegó la primera a WB', valor: '4' },
        { nombre: 'Ciclos perdidos: una carga y su uso', valor: '1' },
        { nombre: 'Valores que llegaron por un atajo', valor: '3' },
        { nombre: 'Instrucciones tiradas', valor: '0' },
      ],
    });
    expect(ver(avanzar(enMarcha.configuracion, 1), 'cuentas').valor).toBe(
      '1 ciclo, ninguna instrucción terminada',
    );
  });

  it('la memoria enseña las palabras con datos y las que se tocan', () => {
    const fin = correr(['sw s0, 64(s0)'], {
      datos: [5],
      registros: [{ banco: 'x', numero: 8, valor: 0x2000 }],
    });
    expect(ver(fin, 'memoria').partes).toEqual(['mem-2000', 'mem-2040']);
    expect(ver(fin, 'mem-2040')).toMatchObject({ valor: '8192', padre: 'memoria' });
    expect(examinar(fin, 'mem-2004')).toBeNull();
  });

  it('no se inventa piezas', () => {
    for (const id of ['', 'inst-0', 'inst-99', 'etapa-xx', 'entre-id-if', 'inst-1/c', 'burbuja-0'])
      expect(examinar(enMarcha, id)).toBeNull();
  });
});

describe('las preguntas de las escenas', () => {
  const respuesta = (escena: EscenaDeCanal): readonly [string | undefined, string] => {
    const dada = responderEscena(motorDeCanal, escena);
    if (dada?.clase !== 'respondida') throw new Error(JSON.stringify(dada));
    return [escena.prediccion?.opciones[dada.opcion], dada.explicacion];
  };

  it('se contestan con las cifras que salen del motor', () => {
    expect(respuesta(cincoALaVez)).toEqual([
      'En el 9',
      expect.stringContaining('En total, 9 ciclos. De una en una son 25.'),
    ]);
    expect(respuesta(elDatoAunNoEsta)).toEqual([
      '6, dos por cada una',
      expect.stringContaining('tarda 15 ciclos en vez de 9'),
    ]);
    expect(respuesta(elAtajo)).toEqual(['Ninguno', expect.stringContaining('9 ciclos en vez de 15')]);
    expect(respuesta(cargarYUsar)).toEqual(['1', expect.stringContaining('en medio no se pierde ninguno')]);
    expect(respuesta(nadieVigila)).toEqual(['0', expect.stringContaining('Con los dos `nop` queda 12.')]);
    expect(respuesta(unaMemoriaParaDos)).toEqual(['2', expect.stringContaining('12 ciclos en vez de 10')]);
    expect(respuesta(elSaltoQueVaciaLaTuberia)).toEqual([
      '2',
      expect.stringContaining('Al final tardan 10 y 10'),
    ]);
  });

  it('sus fotogramas van del principio al final de cada historia', () => {
    for (const { id, configuracion, fotogramas, horizonte } of escenas) {
      if (id === 'libre') continue;
      const fin = avanzar(configuracion, horizonte);
      expect([id, fin.parada?.causa, fotogramas.at(-1)]).toEqual([id, 'fin', fin.ciclo]);
    }
  });
});

describe('los invariantes', () => {
  const estado = avanzar(configurar(['li t0, 1', 'li t1, 2', 'sw t0, 0(sp)', 'li t2, 3']), 3);
  const cumple = (cual: number, otro: EstadoDeCanal): boolean | undefined =>
    motorDeCanal.invariantes[cual]?.seCumple(otro);

  it('notan un registro de más, dos instrucciones cambiadas de sitio y un ciclo sin explicar', () => {
    expect([0, 1, 2].map((cual) => cumple(cual, estado))).toEqual([true, true, true]);
    expect(cumple(0, { ...estado, x: estado.x.with(20, 1) })).toBe(false);
    expect(
      cumple(1, { ...estado, etapas: { ...estado.etapas, id: estado.etapas.ex, ex: estado.etapas.id } }),
    ).toBe(false);
    expect(cumple(2, { ...estado, ciclo: estado.ciclo + 1 })).toBe(false);
  });

  it('el primero se rompe donde nadie vigila, y solo ahí deja de exigirse', () => {
    const [primero] = motorDeCanal.invariantes;
    const roto = avanzar(nadieVigila.configuracion, 7);
    expect([primero?.seCumple(roto), primero?.exigible?.(roto), primero?.exigible?.(estado)]).toEqual([
      false,
      false,
      true,
    ]);
  });
});

it('la mesa cumple el contrato', () => {
  expect(revisarMesa(mesaDeCanal, { estados: 60 })).toEqual([]);
});
