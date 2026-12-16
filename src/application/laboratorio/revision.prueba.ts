import { describe, expect, it } from 'vitest';
import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { conVentaja, dosHilos, libre, masHilos, mesaDeCuenta, motorDeCuenta } from './_pruebas/cuenta.ts';
import type { EstadoDeCuenta, MesaDeCuenta } from './_pruebas/cuenta.ts';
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
      escenarios: [dosHilos, libre],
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
      escenarios: [dosHilos, libre],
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

  it('una comparación revisa también la otra historia, con su rótulo en cada sitio', () => {
    const conTres: MesaDeCuenta = {
      ...mesaDeCuenta,
      escenarios: [
        {
          ...masHilos,
          comparar: {
            rotulos: ['Dos hilos', 'Tres hilos'],
            configuracion: { hilos: 3, vueltas: 2 },
            preparacion: [{ hilo: 3 }],
          },
        },
        libre,
      ],
      motor: {
        ...motorDeCuenta,
        describir: ({ hilo }, { hilos }) =>
          hilo === 3 && hilos.length === 3 ? 'nada' : `El hilo ${hilo} suma uno`,
      },
    };
    const [primero] = revisarMesa(conTres);
    expect(primero).toMatchObject({
      regla: 'descripcion',
      donde: 'escena «mas-hilos», historia «Tres hilos», preparación 1',
    });
  });

  it('un invariante que solo se incumple en la otra historia también se ve', () => {
    const soloDos: MesaDeCuenta = {
      ...mesaDeCuenta,
      escenarios: [masHilos, libre],
      motor: {
        ...motorDeCuenta,
        invariantes: [
          {
            nombre: 'hay dos hilos como mucho',
            seCumple: ({ hilos }) => hilos.length <= 2,
            exigible: ({ vueltas }) => vueltas < 3,
          },
        ],
      },
    };
    expect(revisarMesa(soloDos).map(({ donde, mensaje }) => `${donde}: ${mensaje}`)).toEqual([
      'escena «mas-hilos», historia «Tres hilos», al iniciar: Se incumple «hay dos hilos como mucho»',
    ]);
  });

  it('un reloj que da un momento raro dice cuál, aunque sea el del estado de partida', () => {
    const raro: MesaDeCuenta = {
      ...mesaDeCuenta,
      motor: {
        ...motorDeCuenta,
        reloj: { momento: ({ ns }) => (ns === 0 ? Number.NaN : ns), describir: (ns) => `${ns} ns` },
      },
    };
    expect(mensajesDe(revisarMesa(raro), 'reloj')).toContain(
      'el reloj da un momento que no es un número: NaN',
    );
  });

  it('una función que lanza un error no cuenta además como indecisa', () => {
    const rota: MesaDeCuenta = {
      ...mesaDeCuenta,
      motor: {
        ...motorDeCuenta,
        siguiente: () => {
          throw new Error('no sé seguir');
        },
        alternativas: () => {
          throw new Error('no sé elegir');
        },
      },
    };
    const defectos = revisarMesa(rota);
    expect(mensajesDe(defectos, 'totalidad')).toContain('no sé seguir');
    expect(mensajesDe(defectos, 'totalidad')).toContain('no sé elegir');
    expect(mensajesDe(defectos, 'determinismo')).toBe('');
  });

  it('un instrumento no necesita una escena libre', () => {
    const instrumento: MesaDeCuenta = {
      ...mesaDeCuenta,
      ficha: { ...mesaDeCuenta.ficha, id: 'ins-cuenta' },
      motor: { ...motorDeCuenta, id: 'ins-cuenta' },
      escenarios: [dosHilos],
    };
    expect(revisarMesa(instrumento)).toEqual([]);
  });

  it('las escenas con una preparación la revisan antes del paso 0', () => {
    const [primero] = revisarMesa({
      ...mesaDeCuenta,
      escenarios: [{ ...conVentaja, preparacion: [{ hilo: 1 }, { hilo: 3 }] }, libre],
      motor: {
        ...motorDeCuenta,
        describir: ({ hilo }) => (hilo === 3 ? 'nada' : `El hilo ${hilo} suma uno`),
      },
    });
    expect(primero).toMatchObject({ regla: 'descripcion', donde: 'escena «con-ventaja», preparación 2' });
  });

  it('una narración puede citar la pieza que aparece en ese paso y la que desaparece', () => {
    const quedan = ({ hilos, vueltas }: EstadoDeCuenta): boolean =>
      hilos.some(({ hechas }) => hechas < vueltas);
    const sencilla = (id: string, nombre: string): PiezaViva => ({
      id,
      padre: null,
      nombre,
      valor: 'Sí',
      explicacion: 'Existe solo durante una parte de la historia.',
      partes: [],
      relaciones: [],
    });
    const defectos = revisarMesa({
      ...mesaDeCuenta,
      motor: {
        ...motorDeCuenta,
        piezas: (estado) => [
          ...motorDeCuenta.piezas(estado),
          ...(estado.cuenta > 0 ? ['ultima-suma'] : []),
          ...(quedan(estado) ? ['pendientes'] : []),
        ],
        examinar: (estado, id) => {
          if (id === 'ultima-suma') return estado.cuenta > 0 ? sencilla(id, 'Última suma') : null;
          if (id === 'pendientes') return quedan(estado) ? sencilla(id, 'Vueltas pendientes') : null;
          return motorDeCuenta.examinar(estado, id);
        },
        narrar: (suceso) => {
          const narracion = motorDeCuenta.narrar(suceso);
          return suceso.tipo === 'suma'
            ? { ...narracion, piezas: [...(narracion.piezas ?? []), 'ultima-suma', 'pendientes'] }
            : narracion;
        },
      },
    });
    expect(mensajesDe(defectos, 'narracion')).toBe('');
  });

  it('comprueba los invariantes en todos los estados alcanzables hasta el límite y enseña el camino hasta el fallo', () => {
    // Trampa H3: 4 hilos de 4 vueltas (625 estados) con fallo solo al llegar a [0, 4, 3, 2] en el paso 9.
    const esTrampa = ({ hilos }: EstadoDeCuenta): boolean =>
      hilos.map(({ hechas }) => hechas).join(',') === '0,4,3,2';
    const trampaH3: MesaDeCuenta = {
      ...mesaDeCuenta,
      escenarios: [{ ...libre, configuracion: { hilos: 4, vueltas: 4 }, horizonte: 16 }],
      motor: {
        ...motorDeCuenta,
        reducir: (estado, accion) => {
          const transicion = motorDeCuenta.reducir(estado, accion);
          return esTrampa(transicion.estado)
            ? { ...transicion, estado: { ...transicion.estado, cuenta: transicion.estado.cuenta + 1 } }
            : transicion;
        },
      },
    };
    const [defecto] = revisarMesa(trampaH3);
    expect(defecto).toMatchObject({
      regla: 'invariante',
      mensaje: 'Se incumple «la cuenta es la suma de las vueltas de todos los hilos»',
    });
    expect(defecto?.donde).toContain('a 9 pasos del principio');
    expect(defecto?.donde).toContain('El hilo 2 suma uno');
    expect(defecto?.donde).toContain('El hilo 3 suma uno');
    expect(defecto?.donde).toContain('El hilo 4 suma uno');
  });

  it('al llegar al límite revisa todos los estados ya vistos en lugar de abandonar los pendientes', () => {
    const vistosEnInvariante = new Set<string>();
    const vistosEnDetalle = new Set<string>();
    const grande: MesaDeCuenta = {
      ...mesaDeCuenta,
      escenarios: [{ ...libre, configuracion: { hilos: 4, vueltas: 4 }, horizonte: 8 }],
      motor: {
        ...motorDeCuenta,
        piezas: (estado) => {
          vistosEnDetalle.add(estado.hilos.map(({ hechas }) => hechas).join(','));
          return motorDeCuenta.piezas(estado);
        },
        invariantes: [
          {
            nombre: 'la cuenta es la suma de las vueltas de todos los hilos',
            seCumple: (estado) => {
              vistosEnInvariante.add(estado.hilos.map(({ hechas }) => hechas).join(','));
              return estado.cuenta === estado.hilos.reduce((suma, { hechas }) => suma + hechas, 0);
            },
          },
        ],
      },
    };
    expect(revisarMesa(grande, { estados: 40, limite: 300 })).toEqual([]);
    expect(vistosEnInvariante.size).toBe(300);
    expect(vistosEnDetalle.size).toBeGreaterThanOrEqual(40);
  });

  it('el camino en un defecto del recorrido distingue 1 paso de varios pasos', () => {
    const soloSegundoHilo: MesaDeCuenta = {
      ...mesaDeCuenta,
      escenarios: [libre],
      motor: {
        ...motorDeCuenta,
        invariantes: [
          {
            nombre: 'el segundo hilo no suma el primero',
            seCumple: ({ hilos }) => (hilos[1]?.hechas ?? 0) === 0 || (hilos[0]?.hechas ?? 0) > 0,
          },
        ],
      },
    };
    const [defecto] = revisarMesa(soloSegundoHilo);
    expect(defecto).toEqual({
      regla: 'invariante',
      donde: 'escena «libre», a 1 paso del principio (El hilo 2 suma uno)',
      mensaje: 'Se incumple «el segundo hilo no suma el primero»',
    });
  });

  it('permite exigir que el recorrido mire el espacio entero de estados alcanzables', () => {
    const grande: MesaDeCuenta = {
      ...mesaDeCuenta,
      escenarios: [{ ...libre, configuracion: { hilos: 4, vueltas: 4 }, horizonte: 16 }],
    };
    expect(revisarMesa(grande, { limite: 625, espacioCompleto: true })).toEqual([]);
    const incompleta = revisarMesa(grande, { limite: 624, espacioCompleto: true });
    expect(mensajesDe(incompleta, 'invariante')).toContain('más de 624 estados alcanzables');
    expect(revisarMesa(grande, { limite: 300 })).toEqual([]);
  });

  it('detecta una respuesta o explicación escrita a mano en las tres formas de predicción y admite leer solo finales.length', () => {
    const aMano: MesaDeCuenta = {
      ...mesaDeCuenta,
      escenarios: [
        {
          ...masHilos,
          prediccion: {
            pregunta: '¿En qué historia acaba más alta la cuenta?',
            opciones: ['En la de dos hilos', 'En la de tres hilos', 'Acaban igual'],
            segun: 'las-dos-historias',
            correcta: () => 1,
            explicacion: () => 'Con tres hilos la cuenta llega más alto.',
          },
        },
        libre,
      ],
    };
    const defectos = revisarMesa(aMano);
    expect(mensajesDe(defectos, 'prediccion')).toContain(
      'La respuesta de «mas-hilos» no mira los finales: está escrita a mano',
    );
    expect(mensajesDe(defectos, 'prediccion')).toContain(
      'La explicación de «mas-hilos» no mira los finales: está escrita a mano',
    );

    const porLongitud: MesaDeCuenta = {
      ...mesaDeCuenta,
      escenarios: [
        {
          ...dosHilos,
          prediccion: {
            pregunta: '¿Cuántos finales distintos pueden salir?',
            opciones: ['Uno', 'Dos'],
            segun: 'todas-las-historias',
            correcta: (finales) => (finales.length === 1 ? 0 : 1),
            explicacion: (finales) => `Solo hay ${Object.keys(finales).length} final posible.`,
          },
        },
        {
          ...conVentaja,
          prediccion: {
            pregunta: '¿Hay algún final en esta historia?',
            opciones: ['Sí', 'No'],
            segun: 'esta-historia',
            correcta: (finales) => (0 in finales ? 0 : 1),
            explicacion: ([final]) => `La cuenta termina en ${final.estado.cuenta}.`,
          },
        },
        libre,
      ],
    };
    expect(revisarMesa(porLongitud)).toEqual([]);
  });

  it('un reloj al azar se señala como falta de determinismo y no como retroceso', () => {
    let paso = 0;
    const aleatorio: MesaDeCuenta = {
      ...mesaDeCuenta,
      escenarios: [dosHilos, libre],
      motor: {
        ...motorDeCuenta,
        reloj: {
          momento: ({ ns }) => {
            paso += 1;
            return ns + (paso % 2 === 0 ? 5 : 1);
          },
          describir: (ns) => `${ns} ns`,
        },
      },
    };
    const defectos = revisarMesa(aleatorio);
    expect(mensajesDe(defectos, 'determinismo')).toContain('El reloj da dos respuestas distintas');
    expect(mensajesDe(defectos, 'reloj')).toBe('');
  });

  it('detecta una preparación inútil también en la segunda historia de una comparación', () => {
    const segundaInutil: MesaDeCuenta = {
      ...mesaDeCuenta,
      escenarios: [
        {
          ...masHilos,
          comparar: {
            rotulos: ['Dos hilos', 'Tres hilos'],
            configuracion: { hilos: 3, vueltas: 2 },
            preparacion: [{ hilo: 9 }],
          },
        },
        libre,
      ],
    };
    const [primero] = revisarMesa(segundaInutil);
    expect(primero).toEqual({
      regla: 'escenario',
      donde: 'escena «mas-hilos», historia «Tres hilos», preparación 1',
      mensaje: 'El paso 1 de la preparación («El hilo 9 suma uno») no cambia el estado',
    });
  });

  it('una comparación en la que iniciar muta la configuración se señala como inmutabilidad', () => {
    const mutaConfig: MesaDeCuenta = {
      ...mesaDeCuenta,
      escenarios: [dosHilos, libre],
      motor: {
        ...motorDeCuenta,
        iniciar: (configuracion) => {
          Reflect.set(configuracion, 'hilos', 99);
          return motorDeCuenta.iniciar({ hilos: 2, vueltas: 2 });
        },
      },
    };
    expect(mensajesDe(revisarMesa(mutaConfig), 'inmutabilidad')).toContain('iniciar ha cambiado');
  });

  it('también detecta un piloto atascado al revisar un recorrido', () => {
    const { alternativas: _sin, ...motorSinAlt } = motorDeCuenta;
    const atascado: MesaDeCuenta = {
      ...mesaDeCuenta,
      motor: { ...motorSinAlt, siguiente: () => ({ hilo: 7 }) },
    };
    const defectos = revisarRecorrido(atascado, 0, [{ tipo: 'piloto' }]);
    expect(mensajesDe(defectos, 'alternativas')).toContain('no cambia nada');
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

  it('las historias al azar recorren también la otra historia de cada comparación', () => {
    const conTres: MesaDeCuenta = {
      ...mesaDeCuenta,
      motor: {
        ...motorDeCuenta,
        invariantes: [{ nombre: 'hay dos hilos como mucho', seCumple: ({ hilos }) => hilos.length <= 2 }],
      },
    };
    expect(revisarRecorrido(conTres, 2, [])).toEqual([]);
    expect(revisarRecorrido(conTres, 3, []).map(({ donde }) => donde)).toEqual([
      'escena «mas-hilos», historia «Tres hilos», al iniciar',
    ]);
  });

  it('una mesa registrada se revisa igual', () => {
    expect(registrar(mesaDeCuenta).usar((mesa) => revisarRecorrido(mesa, 0, [{ tipo: 'piloto' }]))).toEqual(
      [],
    );
  });
});
