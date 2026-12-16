import { describe, expect, it } from 'vitest';
import { ensamblar } from '../comun/riscv/ensamblador.ts';
import { crearMaquina, ejecutar } from '../comun/riscv/maquina.ts';
import { escenariosDeCanal } from './escenarios.ts';
import { motorDeCanal } from './motor.ts';
import type { ConfiguracionDeCanal, EstadoDeCanal } from './tipos.ts';

function correrHastaElFin(config: ConfiguracionDeCanal, maxCiclos = 200): EstadoDeCanal {
  let estado = motorDeCanal.iniciar(config);
  for (let i = 0; i < maxCiclos; i += 1) {
    const accion = motorDeCanal.siguiente(estado);
    if (accion === null) break;
    estado = motorDeCanal.reducir(estado, accion).estado;
  }
  return estado;
}

describe('motor de canal (cauce de cinco etapas)', () => {
  it('ejecuta cinco instrucciones independientes en 9 ciclos con cauce y en 25 sin segmentar', () => {
    const programa = [
      'addi t0, zero, 10',
      'addi t1, zero, 20',
      'addi t2, zero, 30',
      'addi t3, zero, 40',
      'addi t4, zero, 50',
    ].join('\n');

    const conCauce = correrHastaElFin({
      programa,
      segmentado: true,
      adelantamiento: true,
      resolucionDeSalto: 'ex',
      puertoUnicoDeMemoria: false,
    });
    expect(conCauce.ciclo).toBe(9);
    expect(conCauce.contadores.retiradas).toBe(5);
    expect(conCauce.contadores.burbujasDatos).toBe(0);
    expect(conCauce.contadores.burbujasCargaUso).toBe(0);
    expect(conCauce.contadores.burbujasControl).toBe(0);
    expect(conCauce.contadores.burbujasEstructurales).toBe(0);
    expect(conCauce.x[5]).toBe(10);
    expect(conCauce.x[6]).toBe(20);
    expect(conCauce.x[7]).toBe(30);
    expect(conCauce.x[28]).toBe(40);
    expect(conCauce.x[29]).toBe(50);

    const sinSegmentar = correrHastaElFin({
      programa,
      segmentado: false,
      adelantamiento: false,
      resolucionDeSalto: 'ex',
      puertoUnicoDeMemoria: false,
    });
    expect(sinSegmentar.ciclo).toBe(25);
    expect(sinSegmentar.contadores.retiradas).toBe(5);
    expect(sinSegmentar.x).toEqual(conCauce.x);
  });

  it('inserta dos burbujas por riesgo RAW sin adelantamiento y cero con adelantamiento', () => {
    const programa = ['addi t0, zero, 7', 'add t1, t0, t0'].join('\n');

    const sinAtajo = correrHastaElFin({
      programa,
      segmentado: true,
      adelantamiento: false,
      resolucionDeSalto: 'ex',
      puertoUnicoDeMemoria: false,
    });
    expect(sinAtajo.ciclo).toBe(8);
    expect(sinAtajo.contadores.burbujasDatos).toBe(2);
    expect(sinAtajo.x[6]).toBe(14);

    const conAtajo = correrHastaElFin({
      programa,
      segmentado: true,
      adelantamiento: true,
      resolucionDeSalto: 'ex',
      puertoUnicoDeMemoria: false,
    });
    expect(conAtajo.ciclo).toBe(6);
    expect(conAtajo.contadores.burbujasDatos).toBe(0);
    expect(conAtajo.contadores.adelantamientos).toBeGreaterThanOrEqual(1);
    expect(conAtajo.x[6]).toBe(14);
  });

  it('inserta exactamente una burbuja de carga-uso incluso con adelantamiento', () => {
    const programa = ['li s0, 0x2000', 'lw t0, 0(s0)', 'add t1, t0, t0'].join('\n');

    const conAtajo = correrHastaElFin({
      programa,
      datos: [21],
      segmentado: true,
      adelantamiento: true,
      resolucionDeSalto: 'ex',
      puertoUnicoDeMemoria: false,
    });
    expect(conAtajo.contadores.retiradas).toBe(3);
    expect(conAtajo.contadores.burbujasCargaUso).toBe(1);
    expect(conAtajo.ciclo).toBe(8);
    expect(conAtajo.x[6]).toBe(42);
  });

  it('vacía dos instrucciones al resolver un salto tomado en EX y solo una si se resuelve en ID', () => {
    const programa = [
      'beq zero, zero, destino',
      'addi t0, zero, 99',
      'addi t1, zero, 88',
      'destino:',
      'addi t2, zero, 7',
    ].join('\n');

    const enEx = correrHastaElFin({
      programa,
      segmentado: true,
      adelantamiento: true,
      resolucionDeSalto: 'ex',
      puertoUnicoDeMemoria: false,
    });
    expect(enEx.contadores.retiradas).toBe(2);
    expect(enEx.contadores.burbujasControl).toBe(2);
    expect(enEx.contadores.instruccionesAnuladas).toBe(2);
    expect(enEx.ciclo).toBe(8);
    expect(enEx.x[5]).toBe(0);
    expect(enEx.x[6]).toBe(0);
    expect(enEx.x[7]).toBe(7);

    const enId = correrHastaElFin({
      programa,
      segmentado: true,
      adelantamiento: true,
      resolucionDeSalto: 'id',
      puertoUnicoDeMemoria: false,
    });
    expect(enId.contadores.retiradas).toBe(2);
    expect(enId.contadores.burbujasControl).toBe(1);
    expect(enId.contadores.instruccionesAnuladas).toBe(1);
    expect(enId.ciclo).toBe(7);
    expect(enId.x[5]).toBe(0);
    expect(enId.x[6]).toBe(0);
    expect(enId.x[7]).toBe(7);
  });

  it('inserta una espera para salto en ID tras ALU y dos tras carga', () => {
    const trasAlu = correrHastaElFin({
      programa: ['addi t0, zero, 1', 'bnez t0, fin', 'addi t1, zero, 9', 'fin:', 'addi t2, zero, 3'].join(
        '\n',
      ),
      segmentado: true,
      adelantamiento: true,
      resolucionDeSalto: 'id',
      puertoUnicoDeMemoria: false,
    });
    expect(trasAlu.contadores.burbujasDatos).toBe(1);
    expect(trasAlu.contadores.burbujasControl).toBe(1);
    expect(trasAlu.x[6]).toBe(0);
    expect(trasAlu.x[7]).toBe(3);

    const trasCarga = correrHastaElFin({
      programa: [
        'li s0, 0x2000',
        'lw t0, 0(s0)',
        'bnez t0, fin',
        'addi t1, zero, 9',
        'fin:',
        'addi t2, zero, 4',
      ].join('\n'),
      datos: [1],
      segmentado: true,
      adelantamiento: true,
      resolucionDeSalto: 'id',
      puertoUnicoDeMemoria: false,
    });
    expect(trasCarga.contadores.burbujasCargaUso).toBe(2);
    expect(trasCarga.contadores.burbujasControl).toBe(1);
    expect(trasCarga.x[6]).toBe(0);
    expect(trasCarga.x[7]).toBe(4);
  });

  it('adelanta correctamente registros enteros y flotantes con el mismo número', () => {
    const programa = [
      'li x1, 0x2000',
      'flw f1, 0(x1)',
      'fadd.s f1, f1, f1',
      'fsw f1, 4(x1)',
      'flw f2, 4(x1)',
    ].join('\n');
    const fin = correrHastaElFin({
      programa,
      datos: [0x3f800000, 0], // 1.0f -> 2.0f (0x40000000)
      segmentado: true,
      adelantamiento: true,
      resolucionDeSalto: 'ex',
      puertoUnicoDeMemoria: false,
    });
    expect(fin.f[1]).toBe(0x40000000);
    expect(fin.f[2]).toBe(0x40000000);
    expect(fin.parada?.causa).toBe('fin');
  });

  it('detiene IF por riesgo estructural cuando la memoria tiene un solo puerto', () => {
    const programa = [
      'li s0, 0x2000',
      'lw t0, 0(s0)',
      'addi t1, zero, 1',
      'addi t2, zero, 2',
      'addi t3, zero, 3',
    ].join('\n');

    const unPuerto = correrHastaElFin({
      programa,
      datos: [15],
      segmentado: true,
      adelantamiento: true,
      resolucionDeSalto: 'ex',
      puertoUnicoDeMemoria: true,
    });
    const dosPuertos = correrHastaElFin({
      programa,
      datos: [15],
      segmentado: true,
      adelantamiento: true,
      resolucionDeSalto: 'ex',
      puertoUnicoDeMemoria: false,
    });
    expect(unPuerto.contadores.burbujasEstructurales).toBe(1);
    expect(dosPuertos.contadores.burbujasEstructurales).toBe(0);
    expect(unPuerto.ciclo).toBe(dosPuertos.ciclo + 1);
    expect(unPuerto.x).toEqual(dosPuertos.x);
  });

  it('mantiene excepciones precisas ante accesos inválidos y saltos desalineados o fuera del código', () => {
    const casos = [
      { programa: 'li s0, 0x2000\nlw t0, 1(s0)\naddi t1, zero, 77', causa: 'carga-desalineada' },
      { programa: 'li s0, 0x100\nlw t0, 0(s0)\naddi t1, zero, 77', causa: 'carga-fuera-de-memoria' },
      { programa: 'li s0, 0x2000\nsw t0, 2(s0)\naddi t1, zero, 77', causa: 'almacenamiento-desalineado' },
      { programa: 'li s0, 0x100\nsw t0, 0(s0)\naddi t1, zero, 77', causa: 'almacenamiento-fuera-de-memoria' },
      {
        programa: 'auipc t0, 0\naddi t0, t0, 6\njalr ra, 0(t0)\naddi t1, zero, 77',
        causa: 'salto-desalineado',
      },
      { programa: 'li t0, 0x3000\njr t0\naddi t1, zero, 77', causa: 'fuera-del-codigo' },
    ] as const;

    for (const { programa, causa } of casos) {
      const ens = ensamblar(programa);
      expect(ens.correcto).toBe(true);
      if (!ens.correcto) continue;
      const ref = ejecutar(ens.programa, crearMaquina(ens.programa), 50);
      for (const resolucionDeSalto of ['ex', 'id'] as const) {
        const estado = correrHastaElFin({
          programa,
          segmentado: true,
          adelantamiento: true,
          resolucionDeSalto,
          puertoUnicoDeMemoria: false,
        });
        expect(estado.parada?.causa).toBe(causa);
        expect(estado.parada).toEqual(ref.parada);
        expect(estado.x).toEqual(ref.x);
        expect(estado.contadores.retiradas).toBe(ref.retiradas);
      }
    }
  });

  it('maneja errores de ensamblado, programa vacío y acciones después de terminar', () => {
    const erroneo = motorDeCanal.iniciar({
      programa: 'operacion_inventada x1, x2',
      segmentado: true,
      adelantamiento: true,
      resolucionDeSalto: 'ex',
      puertoUnicoDeMemoria: false,
    });
    expect(erroneo.erroresDeEnsamblado.length).toBe(1);
    expect(motorDeCanal.siguiente(erroneo)).toBeNull();
    const resErr = motorDeCanal.reducir(erroneo, { tipo: 'ciclo' });
    expect(resErr.estado).toBe(erroneo);
    expect(motorDeCanal.narrar(resErr.sucesos[0] ?? { tipo: 'ya-termino', ciclo: 0 }).texto).toContain(
      'línea 1',
    );
    const resLoteErr = motorDeCanal.reducir(erroneo, { tipo: 'retirar-una' });
    expect(resLoteErr.estado).toBe(erroneo);

    const vacio = motorDeCanal.iniciar({
      programa: '',
      segmentado: true,
      adelantamiento: true,
      resolucionDeSalto: 'ex',
      puertoUnicoDeMemoria: false,
    });
    expect(vacio.parada?.causa).toBe('fin');
    const resFin = motorDeCanal.reducir(vacio, { tipo: 'ejecutar-todo' });
    expect(resFin.estado).toBe(vacio);
    expect(motorDeCanal.narrar(resFin.sucesos[0] ?? { tipo: 'ya-termino', ciclo: 0 }).texto).toContain(
      'ya había terminado',
    );
  });

  it('permite avanzar con retirar-una y ejecutar-todo y examinar piezas existentes e inexistentes', () => {
    const inicio = motorDeCanal.iniciar({
      programa: ['addi t0, zero, 5', 'addi t1, zero, 6'].join('\n'),
      registros: [
        { banco: 'f', numero: 0, valor: 0x3f800000 },
        { banco: 'x', numero: 0, valor: 99 },
        { banco: 'x', numero: 5, valor: 2 },
      ],
      segmentado: true,
      adelantamiento: true,
      resolucionDeSalto: 'ex',
      puertoUnicoDeMemoria: false,
    });
    expect(inicio.x[0]).toBe(0);
    expect(inicio.x[5]).toBe(2);
    const trasUna = motorDeCanal.reducir(inicio, { tipo: 'retirar-una' });
    expect(trasUna.estado.contadores.retiradas).toBe(1);
    expect(motorDeCanal.narrar(trasUna.sucesos[0] ?? { tipo: 'ya-termino', ciclo: 0 }).texto).toContain(
      'retira 1 instrucción',
    );
    const trasTodo = motorDeCanal.reducir(trasUna.estado, { tipo: 'ejecutar-todo' });
    expect(trasTodo.estado.parada?.causa).toBe('fin');
    expect(motorDeCanal.examinar(trasTodo.estado, 'no-existe')).toBeNull();
    expect(motorDeCanal.examinar(trasTodo.estado, 'inst-999')).toBeNull();
    expect(motorDeCanal.examinar(trasTodo.estado, 'burbuja-999')).toBeNull();
    expect(motorDeCanal.examinar(trasTodo.estado, 'reg-x-31')).toBeNull();
    expect(motorDeCanal.examinar(trasTodo.estado, 'reg-f-0')?.valor).toContain('0x3f800000');
    expect(motorDeCanal.examinar(trasTodo.estado, 'mem-ffff')).toBeNull();
  });

  it('las funciones de predicción de cada escena clasifican todos los casos posibles', () => {
    const base = correrHastaElFin({
      programa: 'addi t0, zero, 1',
      segmentado: true,
      adelantamiento: true,
      resolucionDeSalto: 'ex',
      puertoUnicoDeMemoria: false,
    });
    const f = (estado: EstadoDeCanal) => ({ estado, terminada: true });

    const [e0, e1, e2, e3, e4, e5] = escenariosDeCanal;
    if (e0.prediccion?.segun === 'las-dos-historias') {
      expect(e0.prediccion.correcta([f({ ...base, ciclo: 1 }), f({ ...base, ciclo: 5 })])).toBe(2);
      expect(e0.prediccion.correcta([f({ ...base, ciclo: 9 }), f({ ...base, ciclo: 25 })])).toBe(1);
      expect(e0.prediccion.correcta([f({ ...base, ciclo: 20 }), f({ ...base, ciclo: 25 })])).toBe(0);
    }
    if (e1.prediccion?.segun === 'esta-historia') {
      expect(
        e1.prediccion.correcta([f({ ...base, contadores: { ...base.contadores, burbujasDatos: 0 } })]),
      ).toBe(0);
      expect(
        e1.prediccion.correcta([f({ ...base, contadores: { ...base.contadores, burbujasDatos: 2 } })]),
      ).toBe(1);
      expect(
        e1.prediccion.correcta([f({ ...base, contadores: { ...base.contadores, burbujasDatos: 6 } })]),
      ).toBe(2);
    }
    if (e2.prediccion?.segun === 'las-dos-historias') {
      const cero = f({ ...base, contadores: { ...base.contadores, burbujasDatos: 0 } });
      const dos = f({ ...base, contadores: { ...base.contadores, burbujasDatos: 2 } });
      const seis = f({ ...base, contadores: { ...base.contadores, burbujasDatos: 6 } });
      expect(e2.prediccion.correcta([cero, seis])).toBe(0);
      expect(e2.prediccion.correcta([dos, seis])).toBe(1);
      expect(e2.prediccion.correcta([seis, seis])).toBe(2);
    }
    if (e3.prediccion?.segun === 'las-dos-historias') {
      const cero = f({ ...base, contadores: { ...base.contadores, burbujasCargaUso: 0 } });
      const una = f({ ...base, contadores: { ...base.contadores, burbujasCargaUso: 1 } });
      expect(e3.prediccion.correcta([cero, cero])).toBe(0);
      expect(e3.prediccion.correcta([una, cero])).toBe(1);
      expect(e3.prediccion.correcta([una, una])).toBe(2);
    }
    if (e4.prediccion?.segun === 'las-dos-historias') {
      const cero = f({ ...base, contadores: { ...base.contadores, instruccionesAnuladas: 0 } });
      const una = f({ ...base, contadores: { ...base.contadores, instruccionesAnuladas: 1 } });
      const dos = f({ ...base, contadores: { ...base.contadores, instruccionesAnuladas: 2 } });
      expect(e4.prediccion.correcta([cero, cero])).toBe(0);
      expect(e4.prediccion.correcta([dos, una])).toBe(1);
      expect(e4.prediccion.correcta([dos, dos])).toBe(2);
    }
    if (e5.prediccion?.segun === 'las-dos-historias') {
      const fallo = f({ ...base, parada: { causa: 'carga-desalineada', pc: 0x1000, direccion: 0x2001 } });
      const dos = f({ ...base, contadores: { ...base.contadores, burbujasEstructurales: 2 } });
      const cero = f({ ...base, contadores: { ...base.contadores, burbujasEstructurales: 0 } });
      expect(e5.prediccion.correcta([fallo, cero])).toBe(0);
      expect(e5.prediccion.correcta([dos, cero])).toBe(1);
      expect(e5.prediccion.correcta([cero, cero])).toBe(2);
    }
  });

  it('los invariantes detectan estados corruptos y cada escena alcanza el resultado esperado', () => {
    const inicio = motorDeCanal.iniciar({
      programa: ['addi t0, zero, 5', 'addi t1, zero, 6'].join('\n'),
      segmentado: true,
      adelantamiento: true,
      resolucionDeSalto: 'ex',
      puertoUnicoDeMemoria: false,
    });
    const paso2 = motorDeCanal.reducir(motorDeCanal.reducir(inicio, { tipo: 'ciclo' }).estado, {
      tipo: 'ciclo',
    }).estado;
    // Invertimos orden entre IF y ID para comprobar invariante de orden
    const invertido: EstadoDeCanal = {
      ...paso2,
      etapas: { ...paso2.etapas, id: paso2.etapas.if, if: paso2.etapas.id },
    };
    expect(motorDeCanal.invariantes[0]?.seCumple(invertido)).toBe(false);
    // Alteramos un registro para comprobar invariante de equivalencia arquitectónica
    const regCorrupto: EstadoDeCanal = { ...paso2, x: paso2.x.map((v, i) => (i === 5 ? 999 : v)) };
    expect(motorDeCanal.invariantes[1]?.seCumple(regCorrupto)).toBe(false);
    // Reloj negativo
    expect(motorDeCanal.invariantes[2]?.seCumple({ ...paso2, ciclo: -1 })).toBe(false);
    // Burbujas desfasadas
    expect(motorDeCanal.invariantes[3]?.seCumple({ ...paso2, totalBurbujasRegistradas: 99 })).toBe(false);

    // Todas las escenas tienen ids únicos y terminan limpiamente
    const ids = escenariosDeCanal.map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.at(-1)).toBe('libre');
  });

  it('resuelve un bucle completo igual que el intérprete de referencia en todas las configuraciones', () => {
    const programa = [
      'li s0, 0x2000',
      'addi t0, zero, 4',
      'addi a0, zero, 0',
      'bucle:',
      'lw t1, 0(s0)',
      'add a0, a0, t1',
      'addi s0, s0, 4',
      'addi t0, t0, -1',
      'bnez t0, bucle',
      'sw a0, 0(s0)',
    ].join('\n');
    const datos = [3, 5, 8, 13, 0];
    const ens = ensamblar(programa);
    expect(ens.correcto).toBe(true);
    if (!ens.correcto) return;
    const ref = ejecutar(ens.programa, crearMaquina(ens.programa, { datos }), 200);

    for (const adelantamiento of [true, false]) {
      for (const resolucionDeSalto of ['ex', 'id'] as const) {
        for (const puertoUnicoDeMemoria of [false, true]) {
          const fin = correrHastaElFin(
            {
              programa,
              datos,
              segmentado: true,
              adelantamiento,
              resolucionDeSalto,
              puertoUnicoDeMemoria,
            },
            300,
          );
          expect(fin.parada).toEqual(ref.parada);
          expect(fin.contadores.retiradas).toBe(ref.retiradas);
          expect(fin.x).toEqual(ref.x);
          expect(fin.memoria).toEqual(ref.memoria);
          expect(fin.x[10]).toBe(29);
        }
      }
    }
  });
});
