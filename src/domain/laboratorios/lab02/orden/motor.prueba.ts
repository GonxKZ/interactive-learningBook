import { describe, expect, it } from 'vitest';
import { explicar } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { claveDe } from '#aplicacion/laboratorio/datos.ts';
import { MAXIMO_DE_ESTADOS } from '#aplicacion/laboratorio/limites.ts';
import { revisarMesa } from '#aplicacion/laboratorio/revision.ts';
import { escenaComparada, historiasPosibles } from '#dominio/laboratorios/nucleo/historias.ts';
import { indiceSiAparece } from './escenarios.ts';
import { mesaDeOrden } from './mesa.ts';
import {
  cachesCumplenSWMR,
  claveDeFinal,
  claveDeFinalConMemoria,
  motorDeOrden,
  textoInstruccion,
} from './motor.ts';
import type { ConfiguracionDeOrden } from './motor.ts';

describe('la mesa lab02/orden', () => {
  it('pasa el arnés completo del contrato en todas sus escenas', () => {
    expect(explicar(revisarMesa(mesaDeOrden, { estados: 400 }))).toBe('');
  });

  it('incluye todas las escenas mínimas del volumen 1 y del volumen 6, terminando en libre', () => {
    const ids = mesaDeOrden.escenarios.map(({ id }) => id);
    for (const esperada of [
      'los-dos-ven-cero',
      'con-una-barrera',
      'sb-con-valla',
      'avisar-con-una-bandera',
      'cuatro-que-no-se-ponen-de-acuerdo',
      'coherente-y-aun-asi',
      'libre',
    ]) {
      expect(ids).toContain(esperada);
    }
    expect(ids.at(-1)).toBe('libre');
  });

  it('permite r1=0 y r2=0 en x86-TSO pero lo prohíbe en SC y con MFENCE o LOCK', () => {
    const finalesDe = (idEscena: string, usarComparacion = false): Set<string> => {
      const escena = mesaDeOrden.escenarios.find(({ id }) => id === idEscena);
      expect(escena).toBeDefined();
      if (escena === undefined) return new Set();
      const objetivo = usarComparacion ? escenaComparada(escena) : escena;
      expect(objetivo).not.toBeNull();
      if (objetivo === null) return new Set();
      const busqueda = historiasPosibles(motorDeOrden, objetivo, {
        maximo: MAXIMO_DE_ESTADOS,
        clave: claveDe,
      });
      expect(busqueda.clase).toBe('completa');
      if (busqueda.clase !== 'completa') return new Set();
      return new Set(busqueda.historias.map(({ estado }) => claveDeFinal(estado)));
    };

    const sbTso = finalesDe('los-dos-ven-cero', false);
    const sbSc = finalesDe('los-dos-ven-cero', true);
    const sbFence = finalesDe('con-una-barrera', false);
    const sbLock = finalesDe('sb-con-valla', false);

    expect(sbTso.has('r1=0,r2=0')).toBe(true);
    expect(sbSc.has('r1=0,r2=0')).toBe(false);
    expect(sbFence.has('r1=0,r2=0')).toBe(false);
    expect(sbLock.has('t0=0,r1=0,t1=0,r2=0')).toBe(false);
  });

  it('soporta LOCK INC, reenvío local, bloqueo por bandeja y rechaza acciones fuera de lugar', () => {
    const cfg: ConfiguracionDeOrden = {
      modelo: 'tso',
      variables: ['x'],
      hilos: [
        {
          nombre: 'Hilo 0',
          instrucciones: [
            { tipo: 'escribir', variable: 'x', valor: 5 },
            { tipo: 'leer', registro: 'r0', variable: 'x' },
            { tipo: 'lock-inc', variable: 'x' },
          ],
        },
      ],
      mostrarCaches: true,
    };
    let est = motorDeOrden.iniciar(cfg);
    expect(textoInstruccion({ tipo: 'lock-inc', variable: 'x' })).toBe('LOCK INC [x]');
    // Escribe x=5 en bandeja y lee por reenvío.
    est = motorDeOrden.reducir(est, { tipo: 'ejecutar', hilo: 0 }).estado;
    const lectura = motorDeOrden.reducir(est, { tipo: 'ejecutar', hilo: 0 });
    expect(lectura.sucesos[0]).toMatchObject({ tipo: 'lectura', valor: 5, reenviada: true });
    est = lectura.estado;
    expect(motorDeOrden.narrar(lectura.sucesos[0] ?? { tipo: 'no-procede', motivo: '' }).texto).toContain(
      'reenvío',
    );
    // Intenta ejecutar LOCK INC con bandeja llena -> no procede.
    const bloqueado = motorDeOrden.reducir(est, { tipo: 'ejecutar', hilo: 0 });
    expect(bloqueado.estado).toEqual(est);
    expect(bloqueado.sucesos[0]?.tipo).toBe('no-procede');
    // Vacía la bandeja y ahora LOCK INC sube x de 5 a 6.
    est = motorDeOrden.reducir(est, { tipo: 'vaciar', hilo: 0 }).estado;
    const inc = motorDeOrden.reducir(est, { tipo: 'ejecutar', hilo: 0 });
    expect(inc.sucesos[0]).toMatchObject({ tipo: 'atomica', leido: 5, escrito: 6 });
    expect(claveDeFinalConMemoria(inc.estado)).toBe('r0=5|x=6');
    expect(motorDeOrden.narrar(inc.sucesos[0] ?? { tipo: 'no-procede', motivo: '' }).texto).toContain(
      'LOCK INC',
    );
    // Acciones inválidas: hilo inexistente, bandeja ya vacía, programa terminado.
    expect(motorDeOrden.reducir(inc.estado, { tipo: 'ejecutar', hilo: 9 }).sucesos[0]?.tipo).toBe(
      'no-procede',
    );
    expect(motorDeOrden.reducir(inc.estado, { tipo: 'vaciar', hilo: 0 }).sucesos[0]?.tipo).toBe('no-procede');
    expect(motorDeOrden.reducir(inc.estado, { tipo: 'ejecutar', hilo: 0 }).sucesos[0]?.tipo).toBe(
      'no-procede',
    );
    expect(motorDeOrden.describir({ tipo: 'ejecutar', hilo: 9 }, inc.estado)).toContain('hilo 9');
    expect(motorDeOrden.describir({ tipo: 'vaciar', hilo: 0 }, inc.estado)).toContain('vacía');
    expect(motorDeOrden.describir({ tipo: 'ejecutar', hilo: 0 }, inc.estado)).toContain('terminado');
  });

  it('detecta piezas desconocidas, corrupción de SWMR y cubre claveDeFinalConMemoria sin registros', () => {
    const escena = mesaDeOrden.escenarios.find(({ id }) => id === 'coherente-y-aun-asi');
    expect(escena).toBeDefined();
    if (escena === undefined) return;
    const inicial = motorDeOrden.iniciar(escena.configuracion);
    expect(motorDeOrden.examinar(inicial, 'no-existe')).toBeNull();
    expect(motorDeOrden.examinar(inicial, 'memoria/z')).toBeNull();
    expect(motorDeOrden.examinar(inicial, 'hilo-9')).toBeNull();
    expect(motorDeOrden.examinar(inicial, 'hilo-9/bufer')).toBeNull();
    expect(motorDeOrden.examinar(inicial, 'hilo-0/reg-zzz')).toBeNull();
    expect(
      cachesCumplenSWMR({
        ...inicial,
        caches: [
          [
            { variable: 'x', estado: 'M' },
            { variable: 'y', estado: 'I' },
          ],
          [
            { variable: 'x', estado: 'M' },
            { variable: 'y', estado: 'I' },
          ],
        ],
      }),
    ).toBe(false);
    expect(
      claveDeFinalConMemoria({
        ...inicial,
        hilos: [
          { pc: 0, bufer: [], registros: [] },
          { pc: 0, bufer: [], registros: [] },
        ],
      }),
    ).toBe('x=0,y=0');
    expect(indiceSiAparece(true)).toBe(0);
    expect(indiceSiAparece(false)).toBe(1);
  });
});
