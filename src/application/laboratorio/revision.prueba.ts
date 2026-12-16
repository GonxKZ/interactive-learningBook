import { describe, expect, it } from 'vitest';
import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import { conVentaja, dosHilos, mesaDeCuenta, motorDeCuenta } from './_pruebas/cuenta.ts';
import type { MesaDeCuenta } from './_pruebas/cuenta.ts';
import { DEFECTUOSAS } from './_pruebas/defectuosos.ts';
import { revisarMesa, revisarRecorrido } from './revision.ts';
import type { Defecto, Regla } from './revision.ts';

/** Los mensajes de una regla, uno por línea: si falta el que se busca, se ven los que hay. */
const mensajesDe = (defectos: readonly Defecto[], regla: Regla): string =>
  defectos
    .filter((defecto) => defecto.regla === regla)
    .map(({ mensaje }) => mensaje)
    .join('\n');

describe('revisar una mesa', () => {
  it('una mesa bien hecha no tiene defectos', () => {
    expect(revisarMesa(mesaDeCuenta)).toEqual([]);
  });

  it('hay al menos ocho maneras distintas de estropear una mesa, y todas se notan', () => {
    expect(new Set(DEFECTUOSAS.map(({ regla }) => regla)).size).toBeGreaterThanOrEqual(8);
  });

  it.each(DEFECTUOSAS.map((defectuosa) => [defectuosa.nombre, defectuosa] as const))(
    'descubre %s',
    (_, { mesa, regla, mensaje }) => {
      const defectos = mesa.usar((cualquiera) => revisarMesa(cualquiera));
      expect(mensajesDe(defectos, regla)).toContain(mensaje);
    },
  );

  it('dice dónde ha aparecido cada defecto', () => {
    const [tarde] = revisarMesa({
      ...mesaDeCuenta,
      motor: {
        ...motorDeCuenta,
        narrar: (suceso) =>
          suceso.tipo === 'suma' && suceso.cuenta === 3 ? { texto: '' } : motorDeCuenta.narrar(suceso),
      },
    });
    expect(tarde).toEqual({
      regla: 'narracion',
      donde: 'escena «dos-hilos», paso 3',
      mensaje: 'La narración del suceso 1 de «El hilo 2 suma uno» no tiene texto',
    });
  });

  it('un defecto que se repite en cada paso se cuenta tres veces como mucho', () => {
    const atras = DEFECTUOSAS.find(({ nombre }) => nombre === 'un reloj que va hacia atrás');
    const defectos = atras?.mesa.usar((mesa) => revisarMesa(mesa)) ?? [];
    expect(defectos.filter(({ regla }) => regla === 'reloj')).toHaveLength(3);
  });

  it('para ver roto un invariante que se deja romper, mira más allá de los estados revisados en detalle', () => {
    const conLimite = (limite: number): MesaDeCuenta => ({
      ...mesaDeCuenta,
      escenarios: [dosHilos],
      motor: {
        ...motorDeCuenta,
        invariantes: [
          ...motorDeCuenta.invariantes,
          {
            nombre: `la cuenta no llega a ${limite}`,
            seCumple: ({ cuenta }) => cuenta < limite,
            exigible: () => false,
          },
        ],
      },
    });
    expect(revisarMesa(conLimite(4), { estados: 1 })).toEqual([]);
    const defectos = revisarMesa(conLimite(5), { estados: 1 });
    expect(defectos).toHaveLength(1);
    expect(mensajesDe(defectos, 'invariante')).toContain('no se rompe');
  });

  it('un invariante que se exige solo a veces se exige cuando toca', () => {
    const aMedias: MesaDeCuenta = {
      ...mesaDeCuenta,
      escenarios: [dosHilos],
      motor: {
        ...motorDeCuenta,
        invariantes: [
          {
            nombre: 'la cuenta no pasa de uno',
            seCumple: ({ cuenta }) => cuenta <= 1,
            exigible: ({ ns }) => ns < 30,
          },
        ],
      },
    };
    expect(revisarMesa(aMedias).map(({ regla, mensaje }) => [regla, mensaje])).toEqual([
      ['invariante', 'Se incumple «la cuenta no pasa de uno»'],
    ]);
  });

  it('las escenas con una preparación la revisan antes del paso 0', () => {
    const [primero] = revisarMesa({
      ...mesaDeCuenta,
      escenarios: [{ ...conVentaja, preparacion: [{ hilo: 1 }, { hilo: 3 }] }],
      motor: {
        ...motorDeCuenta,
        describir: ({ hilo }) => (hilo === 3 ? 'nada' : `El hilo ${hilo} suma uno`),
      },
    });
    expect(primero).toMatchObject({ regla: 'descripcion', donde: 'escena «con-ventaja», preparación 2' });
  });
});

describe('revisar un recorrido', () => {
  const fragil: MesaDeCuenta = {
    ...mesaDeCuenta,
    motor: {
      ...motorDeCuenta,
      reducir: (estado, accion) => {
        if (accion.hilo === 0) throw new Error('no hay hilo 0');
        return motorDeCuenta.reducir(estado, accion);
      },
    },
  };

  it('una acción que ninguna alternativa propone solo se prueba si alguien la trae', () => {
    expect(revisarMesa(fragil)).toEqual([]);
    const defectos = revisarRecorrido(fragil, 0, [{ tipo: 'propia', accion: { hilo: 0 } }]);
    expect(mensajesDe(defectos, 'totalidad')).toContain('no hay hilo 0');
  });

  it('sigue el piloto, elige alternativas y repite acciones de otros momentos', () => {
    expect(
      revisarRecorrido(mesaDeCuenta, 1, [
        { tipo: 'alternativa', indice: 1 },
        { tipo: 'piloto' },
        { tipo: 'conocida', indice: 0 },
        { tipo: 'alternativa', indice: 7 },
        { tipo: 'conocida', indice: 99 },
      ]),
    ).toEqual([]);
  });

  it('se detiene en el horizonte y en el primer paso con defectos', () => {
    const roto = DEFECTUOSAS.find(({ regla }) => regla === 'determinismo');
    expect(roto).toBeDefined();
    const pasos = Array.from({ length: 50 }, () => ({ tipo: 'piloto' }) as const);
    const defectos = roto?.mesa.usar((mesa) => revisarRecorrido(mesa, 0, pasos)) ?? [];
    expect(defectos.map(({ donde }) => donde)).toEqual(['escena «dos-hilos», paso 1']);
    expect(revisarRecorrido(mesaDeCuenta, 0, pasos)).toEqual([]);
  });

  it('una mesa registrada se revisa igual', () => {
    expect(registrar(mesaDeCuenta).usar((mesa) => revisarRecorrido(mesa, 0, [{ tipo: 'piloto' }]))).toEqual(
      [],
    );
  });
});
