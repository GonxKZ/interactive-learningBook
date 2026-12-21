import { describe, expect, it } from 'vitest';
import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa, PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { conVentaja, dosHilos, libre, masHilos, mesaDeCuenta, motorDeCuenta } from './_pruebas/cuenta.ts';
import type { EstadoDeCuenta, MesaDeCuenta, MotorDeCuenta } from './_pruebas/cuenta.ts';
import { DEFECTUOSAS } from './_pruebas/defectuosos.ts';
import { claveDe } from './datos.ts';
import { explorarMesa, revisarMesa, revisarRecorrido } from './revision.ts';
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
    const { defectos, recorridos } = explorarMesa(grande, { estados: 40, limite: 300 });
    expect(defectos).toEqual([]);
    expect(recorridos).toEqual([{ lugar: 'escena «libre»', estados: 300, alcance: 'hasta-el-limite' }]);
    // Y dos más, los del final del piloto, que quedan más lejos que los trescientos primeros.
    expect(vistosEnInvariante.size).toBe(302);
    expect(vistosEnDetalle.size).toBe(44);
  });

  it('dice cuántos estados ha mirado en cada historia y si eran todos', () => {
    const { defectos, recorridos } = explorarMesa(mesaDeCuenta);
    expect(defectos).toEqual([]);
    expect(recorridos).toEqual([
      { lugar: 'escena «dos-hilos»', estados: 9, alcance: 'entero' },
      { lugar: 'escena «con-ventaja»', estados: 12, alcance: 'entero' },
      { lugar: 'escena «mas-hilos», historia «Dos hilos»', estados: 9, alcance: 'entero' },
      { lugar: 'escena «mas-hilos», historia «Tres hilos»', estados: 27, alcance: 'entero' },
      { lugar: 'escena «libre»', estados: 64, alcance: 'entero' },
    ]);
  });

  it.each([
    ['todos con detalle', 300],
    ['casi todos deprisa', 1],
  ])('distingue si la ha cortado el horizonte, mirando %s', (_, estados) => {
    const conHorizonte = (horizonte: number): MesaDeCuenta => ({
      ...mesaDeCuenta,
      escenarios: [{ ...libre, horizonte }],
    });
    // Tres hilos de tres vueltas: nueve pasos hasta que no queda nada por hacer.
    expect(explorarMesa(conHorizonte(9), { estados }).recorridos[0]).toMatchObject({
      estados: 64,
      alcance: 'entero',
    });
    expect(explorarMesa(conHorizonte(8), { estados }).recorridos[0]).toMatchObject({
      estados: 63,
      alcance: 'hasta-el-horizonte',
    });
    expect(explorarMesa(conHorizonte(8), { estados, limite: 20 }).recorridos[0]).toMatchObject({
      estados: 20,
      alcance: 'hasta-el-limite',
    });
    expect(
      mensajesDe(revisarMesa(conHorizonte(8), { estados, espacioCompleto: true }), 'invariante'),
    ).toContain('Alguna historia sigue después del paso 8: alarga el horizonte');
  });

  it('una partida que no es un dato plano no se puede recorrer, y no se da por recorrida', () => {
    const conMapa: Mesa<unknown, unknown, never, never> = {
      ficha: { ...mesaDeCuenta.ficha, id: 'ins-mapa' },
      motor: {
        id: 'ins-mapa',
        iniciar: () => new Map(),
        reducir: (estado) => ({ estado, sucesos: [] }),
        siguiente: () => null,
        describir: () => 'Nada',
        narrar: () => ({ texto: 'Nada.' }),
        piezas: () => [],
        examinar: () => null,
        invariantes: [{ nombre: 'es un mapa', seCumple: (estado) => estado instanceof Map }],
      },
      escenarios: [
        { id: 'mapa', titulo: 'Mapa', invitacion: 'Mira.', configuracion: {}, horizonte: 1, fotogramas: [0] },
      ],
    };
    const { defectos, recorridos } = explorarMesa(conMapa);
    expect(mensajesDe(defectos, 'dato-plano')).toBe('«estado» es un Map: usa una lista o un objeto');
    expect(recorridos).toEqual([{ lugar: 'escena «mapa»', estados: 1, alcance: 'hasta-el-limite' }]);
  });

  describe('en los estados que ya no se revisan enteros', () => {
    /** Donde ya van siete sumas y el primer hilo lleva solo una; el piloto no pasa por ahí. */
    const enUnRincon = ({ hilos }: EstadoDeCuenta): boolean =>
      hilos.map(({ hechas }) => hechas).join(',') === '1,3,3';

    /** La cuenta, con un primer hilo que solo falla en ese estado. */
    const conFallo = (reducir: MotorDeCuenta['reducir']): MesaDeCuenta => ({
      ...mesaDeCuenta,
      escenarios: [libre],
      motor: {
        ...motorDeCuenta,
        reducir: (estado, accion) =>
          enUnRincon(estado) && accion.hilo === 1
            ? reducir(estado, accion)
            : motorDeCuenta.reducir(estado, accion),
      },
    });
    const revisar = (reducir: MotorDeCuenta['reducir']): readonly Defecto[] =>
      revisarMesa(conFallo(reducir), { estados: 5 });

    it('señala un paso que lanza un error, con el camino que lleva hasta él', () => {
      const [defecto, ...resto] = revisar(() => {
        throw new Error('se acabó la memoria');
      });
      expect(resto).toEqual([]);
      expect(defecto).toEqual({
        regla: 'totalidad',
        donde:
          'escena «libre», a 8 pasos del principio (El hilo 1 suma uno → El hilo 2 suma uno → El hilo 2 suma uno → ' +
          'El hilo 2 suma uno → El hilo 3 suma uno → El hilo 3 suma uno → El hilo 3 suma uno → El hilo 1 suma uno)',
        mensaje: 'reducir, con «El hilo 1 suma uno», lanza un error: se acabó la memoria',
      });
    });

    it('señala un paso que no cuenta nada', () => {
      const defectos = revisar((estado, accion) => ({
        ...motorDeCuenta.reducir(estado, accion),
        sucesos: [],
      }));
      expect(defectos.map(({ regla, mensaje }) => [regla, mensaje])).toEqual([
        [
          'sucesos',
          '«El hilo 1 suma uno» no produce ningún suceso: hasta una acción que no procede tiene que contar por qué',
        ],
      ]);
    });

    it('señala un estado que deja de ser un dato plano, y no sigue por él', () => {
      const defectos = revisar((estado, accion) => {
        const paso = motorDeCuenta.reducir(estado, accion);
        return { ...paso, estado: { ...paso.estado, cuando: new Date(0) } };
      });
      expect(defectos.map(({ regla, mensaje }) => [regla, mensaje])).toEqual([
        ['dato-plano', '«estado.cuando» es un Date: guarda el instante como número'],
      ]);
    });

    it('señala una acción que escribe en el estado', () => {
      const defectos = revisar((estado, accion) => {
        const hilos: unknown = estado.hilos;
        if (Array.isArray(hilos)) hilos.push({ hechas: 0 });
        return motorDeCuenta.reducir(estado, accion);
      });
      expect(mensajesDe(defectos, 'inmutabilidad')).toContain('modifica lo que recibe');
    });

    it('señala unas alternativas o un piloto que lanzan un error', () => {
      const falla = <Valor>(estado: EstadoDeCuenta, valor: Valor): Valor => {
        if (enUnRincon(estado)) throw new Error('no sé seguir');
        return valor;
      };
      const con = (cambios: Partial<MotorDeCuenta>): readonly Defecto[] =>
        revisarMesa(
          { ...mesaDeCuenta, escenarios: [libre], motor: { ...motorDeCuenta, ...cambios } },
          { estados: 5 },
        );
      const alternativas = con({
        alternativas: (estado) => falla(estado, motorDeCuenta.alternativas?.(estado) ?? []),
      });
      expect(alternativas.map(({ mensaje }) => mensaje)).toEqual([
        'alternativas lanza un error: no sé seguir',
      ]);
      const { alternativas: _sin, ...sinAlternativas } = motorDeCuenta;
      const alReves = (estado: EstadoDeCuenta): { hilo: number } | null =>
        motorDeCuenta.alternativas?.(estado).at(-1) ?? null;
      const piloto = revisarMesa(
        {
          ...mesaDeCuenta,
          escenarios: [{ ...libre, horizonte: 8 }],
          motor: { ...sinAlternativas, siguiente: (estado) => falla(estado, alReves(estado)) },
        },
        { estados: 5 },
      );
      expect(piloto.map(({ mensaje }) => mensaje)).toEqual(['siguiente lanza un error: no sé seguir']);
    });

    it('nombra la acción aunque describir también falle', () => {
      const defectos = revisarMesa(
        {
          ...mesaDeCuenta,
          escenarios: [libre],
          motor: {
            ...motorDeCuenta,
            describir: (accion, estado) => {
              if (enUnRincon(estado)) throw new Error('sin palabras');
              return motorDeCuenta.describir(accion, estado);
            },
            reducir: (estado, accion) => {
              if (enUnRincon(estado)) throw new Error('sin salida');
              return motorDeCuenta.reducir(estado, accion);
            },
          },
        },
        { estados: 5 },
      );
      expect(defectos).toHaveLength(1);
      expect(defectos[0]?.mensaje).toBe('reducir, con «{"hilo":1}», lanza un error: sin salida');
      expect(defectos[0]?.donde).toContain('El hilo 3 suma uno → {"hilo":1})');
    });
  });

  describe('con acciones a deshora', () => {
    /** Reiniciar no lo propone nadie: solo sale en la preparación de una escena. */
    const conReinicio = (alReiniciar: Partial<EstadoDeCuenta>, vueltas: number): MesaDeCuenta => ({
      ...mesaDeCuenta,
      escenarios: [
        { ...dosHilos, preparacion: [{ hilo: 1 }, { hilo: 99 }], fotogramas: [0] },
        { ...libre, configuracion: { hilos: 2, vueltas }, horizonte: 40 },
      ],
      motor: {
        ...motorDeCuenta,
        reducir: (estado, accion) =>
          accion.hilo === 99
            ? {
                estado: { ...estado, ...alReiniciar, ns: estado.ns + 1 },
                sucesos: [{ tipo: 'suma', hilo: 1, cuenta: 0 }],
              }
            : motorDeCuenta.reducir(estado, accion),
        narrar: () => ({ texto: 'Pasa algo.' }),
      },
    });

    it('lo que solo sale de ellas también se revisa', () => {
      const defectos = revisarMesa(conReinicio({ cuenta: 0 }, 2));
      expect(mensajesDe(defectos, 'invariante')).toContain('la cuenta es la suma de las vueltas');
    });

    it('no gastan el límite ni se cuentan entre los estados que pueden ocurrir', () => {
      const { defectos, recorridos } = explorarMesa(conReinicio({}, 9), {
        limite: 100,
        espacioCompleto: true,
      });
      expect(defectos).toEqual([]);
      expect(recorridos.at(-1)).toEqual({ lugar: 'escena «libre»', estados: 100, alcance: 'entero' });
    });

    it('se siguen unos cuantos pasos más, hasta cien estados', () => {
      const vistos = new Set<string>();
      const mesa = conReinicio({}, 9);
      explorarMesa({
        ...mesa,
        motor: {
          ...mesa.motor,
          piezas: (estado) => {
            if (estado.vueltas === 9 && estado.ns % 10 !== 0) vistos.add(claveDe(estado));
            return motorDeCuenta.piezas(estado);
          },
        },
      });
      expect(vistos.size).toBe(100);
    });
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

  it('dos acciones simétricas pueden llevar al mismo estado y contar lo mismo', () => {
    // Quitar cualquiera de dos copias iguales deja una copia: da igual cuál, y las dos se pueden elegir.
    const copias: Mesa<
      null,
      { readonly quedan: number },
      'izquierda' | 'derecha',
      { readonly quedan: number }
    > = {
      ficha: { ...mesaDeCuenta.ficha, id: 'ins-copias' },
      motor: {
        id: 'ins-copias',
        iniciar: () => ({ quedan: 2 }),
        reducir: ({ quedan }) => {
          const estado = { quedan: Math.max(quedan - 1, 0) };
          return { estado, sucesos: [estado] };
        },
        siguiente: ({ quedan }) => (quedan > 0 ? 'izquierda' : null),
        alternativas: ({ quedan }) => (quedan > 0 ? ['izquierda', 'derecha'] : []),
        describir: (lado) => `Se quita la copia de la ${lado}`,
        narrar: ({ quedan }) => ({ texto: `Quedan ${quedan} copias.` }),
        piezas: () => [],
        examinar: () => null,
        invariantes: [{ nombre: 'nunca hay más de dos copias', seCumple: ({ quedan }) => quedan <= 2 }],
      },
      escenarios: [
        {
          id: 'quitar',
          titulo: 'Quitar copias',
          invitacion: 'Quita una copia.',
          configuracion: null,
          horizonte: 3,
          fotogramas: [0, 2],
        },
      ],
    };
    expect(revisarMesa(copias)).toEqual([]);
  });

  it('no da falsos positivos en invariantes sobre textos o booleanos que sí notan un estado estropeado', () => {
    interface EstadoCerrojo {
      readonly hilos: readonly ('fuera' | 'dentro')[];
      readonly ocupado: boolean;
    }
    const mesaCerrojo = {
      ficha: { ...mesaDeCuenta.ficha, id: 'ins-cerrojo' as const },
      motor: {
        id: 'ins-cerrojo' as const,
        iniciar: (): EstadoCerrojo => ({ hilos: ['fuera', 'fuera'], ocupado: false }),
        reducir: (estado: EstadoCerrojo, hilo: 0 | 1) => {
          const actual = estado.hilos[hilo];
          if (actual === 'dentro') {
            const hilos = estado.hilos.map((fase, i) => (i === hilo ? ('fuera' as const) : fase));
            return { estado: { hilos, ocupado: false }, sucesos: [`Sale el hilo ${hilo + 1}.`] };
          }
          if (estado.ocupado) return { estado, sucesos: [`El hilo ${hilo + 1} espera.`] };
          const hilos = estado.hilos.map((fase, i) => (i === hilo ? ('dentro' as const) : fase));
          return { estado: { hilos, ocupado: true }, sucesos: [`Entra el hilo ${hilo + 1}.`] };
        },
        siguiente: (estado: EstadoCerrojo): 0 | 1 | null => (estado.hilos[1] === 'dentro' ? 1 : 0),
        alternativas: (estado: EstadoCerrojo): readonly (0 | 1)[] => {
          if (estado.hilos[0] === 'dentro') return [0];
          if (estado.hilos[1] === 'dentro') return [1];
          return [0, 1];
        },
        describir: (hilo: 0 | 1) => `Actúa el hilo ${hilo + 1}`,
        narrar: (texto: string) => ({ texto }),
        piezas: () => ['cerrojo'],
        examinar: (estado: EstadoCerrojo, id: string): PiezaViva | null =>
          id === 'cerrojo'
            ? {
                id,
                padre: null,
                nombre: 'El cerrojo',
                valor: estado.ocupado ? 'Ocupado' : 'Libre',
                explicacion: 'Solo deja entrar a un hilo cada vez.',
                partes: [],
                relaciones: [],
              }
            : null,
        invariantes: [
          {
            nombre: 'nunca hay dos hilos dentro a la vez',
            seCumple: ({ hilos }: EstadoCerrojo) => hilos.filter((fase) => fase === 'dentro').length <= 1,
          },
        ],
      },
      escenarios: [
        {
          id: 'turno',
          titulo: 'Por turnos',
          invitacion: 'Comprueba que nunca entran dos hilos a la vez.',
          configuracion: null,
          horizonte: 4,
          fotogramas: [0, 2],
        },
      ] as const,
    };
    expect(revisarMesa(mesaCerrojo)).toEqual([]);
  });

  it('comprueba las citas de la ficha y de las piezas contra el catálogo cuando se entrega', () => {
    const catalogo = new Set(['03-libro-2023-ostep-26-threads-intro']);
    expect(revisarMesa(mesaDeCuenta, { recursos: catalogo })).toEqual([]);

    const fichaInventada: MesaDeCuenta = {
      ...mesaDeCuenta,
      ficha: {
        ...mesaDeCuenta.ficha,
        fuentes: [{ recurso: 'libro-que-no-existe', lugar: 'p. 9999' }],
      },
    };
    expect(mensajesDe(revisarMesa(fichaInventada, { recursos: catalogo }), 'ficha')).toContain(
      'La fuente 1 cita «libro-que-no-existe», que no existe en el catálogo',
    );

    const piezaInventada: MesaDeCuenta = {
      ...mesaDeCuenta,
      motor: {
        ...motorDeCuenta,
        examinar: (estado, id) => {
          const pieza = motorDeCuenta.examinar(estado, id);
          if (pieza === null) return null;
          if (id === 'cuenta') return { ...pieza, cita: { recurso: 'fuente-falsa', lugar: '§1' } };
          if (id === 'hilo-1') {
            return {
              ...pieza,
              cifras: [
                {
                  nombre: 'latencia',
                  valor: '10 ns',
                  categoria: 'observacion',
                  cita: { recurso: 'cifra-falsa', lugar: 'p. 2' },
                },
              ],
              relaciones: pieza.relaciones.map((relacion) => ({
                ...relacion,
                cita: { recurso: 'relacion-falsa', lugar: 'p. 3' },
              })),
            };
          }
          return pieza;
        },
      },
    };
    const defectos = revisarMesa(piezaInventada, { recursos: catalogo });
    expect(mensajesDe(defectos, 'anatomia')).toContain('«fuente-falsa», que no existe en el catálogo');
    expect(mensajesDe(defectos, 'anatomia')).toContain('«cifra-falsa», que no existe en el catálogo');
    expect(mensajesDe(defectos, 'anatomia')).toContain('«relacion-falsa», que no existe en el catálogo');
  });

  it('valida matices declarados con su verbo, textos de la ficha y bordes de escenarios y fotogramas', () => {
    const matizValido = {
      id: 'suma-a',
      verbo: 'alimenta' as const,
      directa: 'suma a',
      inversa: 'recibe de',
      queSignifica: 'Le suma uno en cada vuelta.',
    };
    const conMatiz: MesaDeCuenta = {
      ...mesaDeCuenta,
      ficha: { ...mesaDeCuenta.ficha, matices: [matizValido] },
      escenarios: [{ ...dosHilos, horizonte: 1, fotogramas: [0, 1] }, libre],
      motor: {
        ...motorDeCuenta,
        examinar: (estado, id) => {
          const pieza = motorDeCuenta.examinar(estado, id);
          if (pieza === null || id !== 'hilo-1') return pieza;
          return {
            ...pieza,
            relaciones: [
              ...pieza.relaciones.map((r) => ({ ...r, matiz: 'suma-a' })),
              {
                tipo: 'apunta',
                hacia: 'externa',
                enLamina: 'lam-cpu',
                explicacion: 'Enlaza con otra lámina.',
              },
            ],
          };
        },
      },
    };
    expect(revisarMesa(conMatiz)).toEqual([]);

    const verboDistinto: MesaDeCuenta = {
      ...conMatiz,
      ficha: {
        ...conMatiz.ficha,
        matices: [
          { ...matizValido, verbo: 'controla', directa: 'mal.', inversa: 'peor.', queSignifica: 'sin punto' },
        ],
      },
    };
    const defectosMatiz = revisarMesa(verboDistinto);
    expect(mensajesDe(defectosMatiz, 'anatomia')).toContain('no declara para «alimenta»');
    expect(mensajesDe(defectosMatiz, 'ficha')).toContain('La lectura directa del matiz «suma-a»');
    expect(mensajesDe(defectosMatiz, 'ficha')).toContain('La lectura inversa del matiz «suma-a»');
    expect(mensajesDe(defectosMatiz, 'ficha')).toContain('Lo que significa el matiz «suma-a»');

    const textosMalos: MesaDeCuenta = {
      ...mesaDeCuenta,
      ficha: {
        ...mesaDeCuenta.ficha,
        titulo: 'En minúscula.',
        representa: ['Sin punto'],
        omite: ['Tampoco acaba'],
      },
      motor: {
        ...motorDeCuenta,
        invariantes: [
          {
            nombre: 'acaba en punto.',
            seCumple: ({ cuenta, hilos }) => cuenta === hilos.reduce((suma, { hechas }) => suma + hechas, 0),
          },
        ],
      },
      escenarios: [
        {
          ...masHilos,
          titulo: 'Título mal.',
          fotogramas: [-1, 1.5, 1.5],
          comparar: {
            rotulos: ['En minúscula', 'Bien'],
            configuracion: { hilos: 3, vueltas: 2 },
          },
          prediccion: {
            pregunta: '¿Sin cierre',
            opciones: ['Opción mala.', 'Bien', 'Otra'],
            segun: 'las-dos-historias',
            correcta: ([dos, tres]) => (dos.estado.cuenta > tres.estado.cuenta ? 0 : 1),
            explicacion: ([dos, tres]) => `Acaban en ${dos.estado.cuenta} y ${tres.estado.cuenta}.`,
          },
        },
        libre,
      ],
    };
    const defectosTextos = revisarMesa(textosMalos);
    expect(
      defectosTextos.some((d) => d.donde === 'ficha' && d.mensaje.includes('El título de la ficha')),
    ).toBe(true);
    expect(
      defectosTextos.some(
        (d) => d.donde === 'ficha' && d.mensaje.includes('Lo que representa, en el punto 1,'),
      ),
    ).toBe(true);
    expect(
      defectosTextos.some((d) => d.donde === 'ficha' && d.mensaje.includes('Lo que omite, en el punto 1,')),
    ).toBe(true);
    expect(
      defectosTextos.some((d) => d.donde === 'ficha' && d.mensaje.includes('El nombre del invariante 1')),
    ).toBe(true);
    expect(
      defectosTextos.some(
        (d) => d.donde === 'escena «mas-hilos»' && d.mensaje.includes('El título de «mas-hilos»'),
      ),
    ).toBe(true);
    expect(mensajesDe(defectosTextos, 'escenario')).toContain('El fotograma -1');
    expect(mensajesDe(defectosTextos, 'escenario')).toContain('El fotograma 1.5');
    expect(
      mensajesDe(
        revisarMesa({ ...mesaDeCuenta, escenarios: [{ ...dosHilos, fotogramas: [0, 0] }, libre] }),
        'escenario',
      ),
    ).toContain('no van de menor a mayor');
    expect(mensajesDe(defectosTextos, 'prediccion')).toContain('La pregunta de «mas-hilos»');
    expect(mensajesDe(defectosTextos, 'prediccion')).toContain('La opción 1 de «mas-hilos»');

    const fuenteConEspacios: MesaDeCuenta = {
      ...mesaDeCuenta,
      ficha: { ...mesaDeCuenta.ficha, fuentes: [{ recurso: '  ', lugar: '  ' }] },
    };
    const defectosFuente = revisarMesa(fuenteConEspacios);
    expect(mensajesDe(defectosFuente, 'ficha')).toContain('La fuente 1 no dice qué obra cita');
    expect(mensajesDe(defectosFuente, 'ficha')).toContain('La fuente 1 no dice en qué lugar de la obra');

    const rotuloPrimeroMal: MesaDeCuenta = {
      ...mesaDeCuenta,
      escenarios: [
        {
          ...masHilos,
          comparar: { rotulos: ['en minúscula', 'Tres hilos'], configuracion: { hilos: 3, vueltas: 2 } },
        },
        libre,
      ],
    };
    expect(mensajesDe(revisarMesa(rotuloPrimeroMal), 'escenario')).toContain(
      'El rótulo de la primera historia de «mas-hilos»',
    );
  });

  it('comprueba identificadores compuestos de piezas, piezas duplicadas como parte e identidad sin falsos positivos', () => {
    const compuestaValida: MesaDeCuenta = {
      ...mesaDeCuenta,
      escenarios: [dosHilos, libre],
      motor: {
        ...motorDeCuenta,
        examinar: (estado, id) => {
          if (id === 'hilo-1/reg-01') {
            return {
              id,
              padre: 'hilo-1',
              nombre: 'Registro 1',
              valor: String(estado.cuenta),
              explicacion: 'Guarda la suma temporal.',
              partes: [],
              relaciones: [],
            };
          }
          const base = motorDeCuenta.examinar(estado, id);
          return id === 'hilo-1' && base !== null ? { ...base, partes: ['hilo-1/reg-01'] } : base;
        },
      },
    };
    expect(revisarMesa(compuestaValida)).toEqual([]);

    for (const malo of ['hilo-1/Bad', 'hilo-1/', 'hilo-1/a--b', 'hilo-1/a!']) {
      const conMalo: MesaDeCuenta = {
        ...mesaDeCuenta,
        escenarios: [dosHilos, libre],
        motor: {
          ...motorDeCuenta,
          examinar: (estado, id) => {
            if (id === malo) {
              return {
                id,
                padre: 'hilo-1',
                nombre: 'Raro',
                valor: '0',
                explicacion: 'Pieza con identificador inválido.',
                partes: [],
                relaciones: [],
              };
            }
            const base = motorDeCuenta.examinar(estado, id);
            return id === 'hilo-1' && base !== null ? { ...base, partes: [malo] } : base;
          },
        },
      };
      expect(mensajesDe(revisarMesa(conMalo), 'anatomia')).toContain(`«${malo}» no es un identificador`);
    }

    const parteDuplicada: MesaDeCuenta = {
      ...mesaDeCuenta,
      escenarios: [dosHilos, libre],
      motor: {
        ...motorDeCuenta,
        examinar: (estado, id) => {
          const base = motorDeCuenta.examinar(estado, id);
          return id === 'hilos' && base !== null ? { ...base, partes: [...base.partes, 'cuenta'] } : base;
        },
      },
    };
    expect(mensajesDe(revisarMesa(parteDuplicada), 'anatomia')).toContain('como parte de «hilos»');

    const distintasAlCambiar: MesaDeCuenta = {
      ...mesaDeCuenta,
      escenarios: [dosHilos, libre],
      motor: {
        ...motorDeCuenta,
        piezas: (estado) => [...motorDeCuenta.piezas(estado), `paso-${estado.cuenta}`],
        examinar: (estado, id) => {
          if (id === `paso-${estado.cuenta}`) {
            return {
              id,
              padre: null,
              nombre: `Marca ${estado.cuenta}`,
              valor: String(estado.cuenta),
              explicacion: 'Marca única de este paso.',
              partes: [],
              relaciones: [],
            };
          }
          return motorDeCuenta.examinar(estado, id);
        },
      },
    };
    expect(revisarMesa(distintasAlCambiar)).toEqual([]);
  });

  it('prueba acciones conocidas por turnos, alternativas no planas, mutación de acción y motores sin alternativas', () => {
    const cincoAcciones: MesaDeCuenta = {
      ...mesaDeCuenta,
      escenarios: [
        {
          ...conVentaja,
          configuracion: { hilos: 5, vueltas: 2 },
          preparacion: [{ hilo: 1 }, { hilo: 2 }, { hilo: 3 }, { hilo: 4 }, { hilo: 5 }],
          horizonte: 6,
          fotogramas: [0],
        },
        libre,
      ],
      motor: {
        ...motorDeCuenta,
        reducir: (estado, accion) => {
          if (estado.hilos.length === 3 && accion.hilo === 5) throw new Error('hilo 5 fuera de sitio');
          return motorDeCuenta.reducir(estado, accion);
        },
      },
    };
    expect(mensajesDe(revisarMesa(cincoAcciones), 'totalidad')).toContain('hilo 5 fuera de sitio');

    const accionMutada: MesaDeCuenta = {
      ...mesaDeCuenta,
      escenarios: [dosHilos, libre],
      motor: {
        ...motorDeCuenta,
        reducir: (estado, accion) => {
          Reflect.set(accion, 'hilo', 99);
          return motorDeCuenta.reducir(estado, { hilo: 1 });
        },
      },
    };
    expect(mensajesDe(revisarMesa(accionMutada), 'inmutabilidad')).toContain('ha cambiado el estado');

    let veces = 0;
    const fallaSegunda: MesaDeCuenta = {
      ...mesaDeCuenta,
      escenarios: [dosHilos, libre],
      motor: {
        ...motorDeCuenta,
        siguiente: (estado) => {
          veces += 1;
          if (veces % 2 === 0) throw new Error('falla a la segunda');
          return motorDeCuenta.siguiente(estado);
        },
      },
    };
    expect(mensajesDe(revisarMesa(fallaSegunda), 'determinismo')).toContain('siguiente da dos respuestas');

    const { alternativas: _sin, ...motorSinAlt } = motorDeCuenta;
    const sinAltConFalloTardio: MesaDeCuenta = {
      ...mesaDeCuenta,
      escenarios: [dosHilos, libre],
      motor: {
        ...motorSinAlt,
        invariantes: [{ nombre: 'la cuenta no llega a cuatro', seCumple: ({ cuenta }) => cuenta < 4 }],
      },
    };
    expect(mensajesDe(revisarMesa(sinAltConFalloTardio, { estados: 1 }), 'invariante')).toContain(
      'la cuenta no llega a cuatro',
    );

    const comparadaMasCorta: MesaDeCuenta = {
      ...mesaDeCuenta,
      escenarios: [
        {
          ...dosHilos,
          id: 'corta-segunda',
          comparar: { rotulos: ['Larga', 'Corta'], configuracion: { hilos: 1, vueltas: 2 } },
          fotogramas: [0, 4],
        },
        libre,
      ],
    };
    expect(revisarMesa(comparadaMasCorta)).toEqual([]);
    const primeraCorta = revisarMesa({
      ...comparadaMasCorta,
      escenarios: [{ ...comparadaMasCorta.escenarios[0], fotogramas: [0, 5] }, libre],
    });
    expect(primeraCorta[0]).toMatchObject({
      regla: 'escenario',
      donde: 'escena «corta-segunda», historia «Larga»',
    });

    const alternativaNoPlana = {
      ...mesaDeCuenta,
      escenarios: [dosHilos, libre] as const,
      motor: {
        ...motorDeCuenta,
        alternativas: () => [{ hilo: 1, fecha: new Date(0) }],
      },
    };
    expect(mensajesDe(revisarMesa(alternativaNoPlana), 'dato-plano')).toContain(
      'Alguna de las alternativas no es un dato plano',
    );

    const compararNoPlano = {
      ...mesaDeCuenta,
      escenarios: [
        {
          ...dosHilos,
          comparar: {
            rotulos: ['A', 'B'] as const,
            configuracion: { hilos: 2, vueltas: 2, fecha: new Date(0) },
          },
        },
        libre,
      ] as const,
    };
    expect(mensajesDe(revisarMesa(compararNoPlano), 'dato-plano')).toContain(
      '«comparar.configuracion.fecha» es un Date',
    );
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

  it('respeta el horizonte, selecciona alternativas y conocidas por índice y se detiene al primer fallo', () => {
    const fallaPasadoHorizonte: MesaDeCuenta = {
      ...mesaDeCuenta,
      escenarios: [{ ...dosHilos, horizonte: 2, fotogramas: [0] }, libre],
      motor: {
        ...motorDeCuenta,
        invariantes: [{ nombre: 'la cuenta no llega a tres', seCumple: ({ cuenta }) => cuenta < 3 }],
      },
    };
    expect(
      revisarRecorrido(fallaPasadoHorizonte, 0, [{ tipo: 'piloto' }, { tipo: 'piloto' }, { tipo: 'piloto' }]),
    ).toEqual([]);

    const fallaEnSegundoHilo: MesaDeCuenta = {
      ...mesaDeCuenta,
      motor: {
        ...motorDeCuenta,
        reducir: (estado, accion) => {
          if (accion.hilo === 2) throw new Error('falló el segundo');
          return motorDeCuenta.reducir(estado, accion);
        },
      },
    };
    expect(
      mensajesDe(revisarRecorrido(fallaEnSegundoHilo, 0, [{ tipo: 'alternativa', indice: 1 }]), 'totalidad'),
    ).toContain('falló el segundo');

    const fallaEnConocida: MesaDeCuenta = {
      ...mesaDeCuenta,
      escenarios: [{ ...dosHilos, preparacion: [{ hilo: 1 }, { hilo: 2 }] }, libre],
      motor: {
        ...motorDeCuenta,
        reducir: (estado, accion) => {
          if (estado.cuenta >= 2 && accion.hilo === 2) throw new Error('conocida 2 falló');
          return motorDeCuenta.reducir(estado, accion);
        },
      },
    };
    expect(
      mensajesDe(revisarRecorrido(fallaEnConocida, 0, [{ tipo: 'conocida', indice: 1 }]), 'totalidad'),
    ).toContain('conocida 2 falló');

    const fallaEnPreparacion: MesaDeCuenta = {
      ...mesaDeCuenta,
      escenarios: [{ ...conVentaja, preparacion: [{ hilo: 3 }] }, libre],
    };
    expect(revisarRecorrido(fallaEnPreparacion, 0, [{ tipo: 'piloto' }]).map(({ donde }) => donde)).toEqual([
      'escena «con-ventaja», preparación 1',
    ]);

    const fallaEnPosibles: MesaDeCuenta = {
      ...mesaDeCuenta,
      motor: {
        ...motorDeCuenta,
        siguiente: () => null,
      },
    };
    expect(
      revisarRecorrido(fallaEnPosibles, 0, [{ tipo: 'alternativa', indice: 0 }]).map(({ donde }) => donde),
    ).toEqual(['escena «dos-hilos», paso 0']);
  });
});
