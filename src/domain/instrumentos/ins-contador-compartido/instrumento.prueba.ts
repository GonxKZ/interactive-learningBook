import { describe, expect, it } from 'vitest';
import { responderEscena } from '#aplicacion/laboratorio/respuestas.ts';
import { mesaDelContador } from './instrumento.ts';
import type { Accion, Configuracion, Estado } from './instrumento.ts';

const { motor, escenarios } = mesaDelContador;
const base: Configuracion = { hilos: 2, vueltas: 1, cuanto: 1, instruccion: 'separadas', procesadores: 2 };

const correr = (configuracion: Partial<Configuracion>, orden: readonly number[]): Estado =>
  orden.reduce<Estado>(
    (estado, hilo) => motor.reducir(estado, { hilo }).estado,
    motor.iniciar({ ...base, ...configuracion }),
  );

const contar = (estado: Estado, accion: Accion): string =>
  motor
    .reducir(estado, accion)
    .sucesos.map((suceso) => motor.narrar(suceso).texto)
    .join(' ');

describe('sumar en tres instrucciones', () => {
  it('suma bien si un hilo acaba antes de que empiece el otro', () => {
    expect(correr({}, [1, 1, 1, 2, 2, 2]).contador).toBe(2);
  });

  it('pierde una suma si los dos cargan antes de que ninguno guarde', () => {
    expect(correr({}, [1, 2, 1, 2, 1, 2]).contador).toBe(1);
  });

  it('puede deshacer todo el trabajo del otro', () => {
    // El 1 carga un 0; el 2 da sus tres vueltas; el 1 guarda un 1.
    const estado = correr({ vueltas: 3 }, [1, 2, 2, 2, 2, 2, 2, 2, 2, 2, 1, 1]);
    expect(estado.contador).toBe(1);
  });
});

describe('sumar con una sola instrucción', () => {
  it('no se puede partir si hay un solo procesador', () => {
    const estado = correr({ instruccion: 'unida', procesadores: 1 }, [1, 2]);
    expect(estado.contador).toBe(2);
    expect(motor.alternativas?.(estado)).toEqual([]);
  });

  it('se parte por dentro si hay dos, y entonces se pierde igual', () => {
    expect(correr({ instruccion: 'unida', cuanto: 10 }, [1, 2, 1, 2, 1, 2]).contador).toBe(10);
  });

  it('no se parte ni con dos si es atómica', () => {
    expect(correr({ instruccion: 'atomica' }, [1, 2]).contador).toBe(2);
  });
});

describe('quién avanza', () => {
  it('la simulación sola hace avanzar siempre al que menos ha hecho', () => {
    let estado = motor.iniciar({ ...base, hilos: 3 });
    const orden: number[] = [];
    for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
      orden.push(accion.hilo);
      estado = motor.reducir(estado, accion).estado;
    }
    expect(orden).toEqual([1, 2, 3, 1, 2, 3, 1, 2, 3]);
    expect(estado.contador).toBe(1);
  });

  it('ofrece a los que no han acabado', () => {
    expect(motor.alternativas?.(correr({}, [1, 1, 1]))).toEqual([{ hilo: 2 }]);
  });

  it('un hilo que ha acabado o que no existe no cambia nada', () => {
    const estado = correr({}, [1, 1, 1]);
    expect(motor.reducir(estado, { hilo: 1 }).estado).toBe(estado);
    expect(contar(estado, { hilo: 1 })).toBe('El hilo 1 ya ha dado todas sus vueltas.');
    expect(motor.reducir(estado, { hilo: 9 }).estado).toBe(estado);
    expect(contar(estado, { hilo: 9 })).toBe('No hay ningún hilo 9.');
  });
});

describe('lo que se lee', () => {
  it('cuenta cada paso con sus números', () => {
    const textos: string[] = [];
    let estado = motor.iniciar(base);
    for (const hilo of [1, 2, 1, 2, 1, 2]) {
      textos.push(`${motor.describir({ hilo }, estado)} → ${contar(estado, { hilo })}`);
      estado = motor.reducir(estado, { hilo }).estado;
    }
    expect(textos).toEqual([
      'El hilo 1 carga el contador en su registro → El hilo 1 lee el contador, que vale 0, y se lo queda en su registro.',
      'El hilo 2 carga el contador en su registro → El hilo 2 lee el contador, que vale 0, y se lo queda en su registro.',
      'El hilo 1 suma 1 en su registro → El hilo 1 suma en su registro, que ahora vale 1. El contador sigue valiendo 0.',
      'El hilo 2 suma 1 en su registro → El hilo 2 suma en su registro, que ahora vale 1. El contador sigue valiendo 0.',
      'El hilo 1 guarda su registro en el contador → El hilo 1 guarda un 1 en el contador, que valía 0.',
      'El hilo 2 guarda su registro en el contador → El hilo 2 guarda un 1 en el contador, que valía 1. Lo había leído cuando valía 0, así que lo que se sumó desde entonces se pierde.',
    ]);
  });

  it('cuenta la suma que no se puede partir', () => {
    const estado = motor.iniciar({ ...base, instruccion: 'atomica', cuanto: 5 });
    expect(motor.describir({ hilo: 2 }, estado)).toBe('El hilo 2 suma 5 al contador de una vez');
    expect(contar(estado, { hilo: 2 })).toBe(
      'El hilo 2 suma 5 al contador, que pasa de 0 a 5 sin que nadie pueda colarse.',
    );
    expect(motor.describir({ hilo: 9 }, estado)).toBe('El hilo 9, que no existe');
    const acabado = motor.reducir(estado, { hilo: 2 }).estado;
    expect(motor.describir({ hilo: 2 }, acabado)).toBe('El hilo 2 no tiene nada que hacer');
  });
});

describe('las piezas', () => {
  it('dicen qué guarda cada una y si lo que tiene un hilo se ha quedado viejo', () => {
    const alEmpezar = motor.iniciar(base);
    expect(motor.piezas(alEmpezar)).toEqual(['contador', 'hilo-1', 'hilo-2']);
    expect(motor.examinar(alEmpezar, 'contador')).toEqual({
      id: 'contador',
      padre: null,
      nombre: 'El contador',
      valor: '0',
      explicacion: 'Una variable en la memoria, que ven los dos hilos. Al acabar debería valer 2.',
      partes: [],
      relaciones: [],
    });
    expect(motor.examinar(alEmpezar, 'hilo-1')).toMatchObject({
      nombre: 'Hilo 1',
      termino: 'hilo',
      valor: '0 de 1 vueltas',
      explicacion: 'Lo siguiente que hace es cargar el contador en su registro.',
      partes: ['hilo-1/registro'],
      relaciones: [],
    });
    expect(motor.examinar(alEmpezar, 'hilo-1/registro')).toMatchObject({
      padre: 'hilo-1',
      nombre: 'Registro del hilo 1',
      termino: 'registro',
      valor: 'vacío',
      explicacion: 'Solo lo ve este hilo. Todavía no ha leído nada.',
      relaciones: [],
    });

    const cargados = correr({}, [1, 2, 1]);
    expect(motor.examinar(cargados, 'hilo-1')).toMatchObject({
      explicacion: 'Lo siguiente que hace es guardar su registro en el contador.',
      relaciones: [
        {
          tipo: 'compite',
          hacia: 'hilo-2',
          explicacion:
            'Los dos han leído el contador y ninguno ha guardado todavía. El último que guarde borra lo del otro.',
        },
      ],
    });
    expect(motor.examinar(cargados, 'hilo-1/registro')).toMatchObject({
      valor: '1',
      explicacion: 'Solo lo ve este hilo. Sale del 0 que leyó, y el contador sigue valiendo lo mismo.',
      relaciones: [
        {
          tipo: 'copia',
          hacia: 'contador',
          explicacion: 'Lo leyó cuando valía 0. Si el contador cambia, aquí no se nota.',
        },
      ],
    });

    const viejo = correr({}, [1, 2, 2, 2]);
    expect(motor.examinar(viejo, 'hilo-1/registro')).toMatchObject({
      valor: '0',
      explicacion: 'Solo lo ve este hilo. Sale del 0 que leyó, pero el contador vale ya 1.',
    });
    expect(motor.examinar(viejo, 'hilo-1')?.relaciones).toEqual([]);
    expect(motor.examinar(viejo, 'hilo-2')).toMatchObject({
      valor: '1 de 1 vueltas',
      explicacion: 'Ha terminado.',
    });
  });

  it('no existen si no hay hilo', () => {
    const estado = motor.iniciar(base);
    for (const id of ['hilo-3', 'hilo-0', 'hilo-3/registro', 'hilo-1/otro', 'nada'])
      expect(motor.examinar(estado, id)).toBeNull();
  });

  it('señalan lo que ha cambiado en cada paso', () => {
    const { sucesos } = motor.reducir(motor.iniciar(base), { hilo: 1 });
    expect(sucesos.map((suceso) => motor.narrar(suceso).piezas)).toEqual([['hilo-1/registro']]);
    const { sucesos: alGuardar } = motor.reducir(correr({}, [1, 1]), { hilo: 1 });
    expect(alGuardar.map((suceso) => motor.narrar(suceso).piezas)).toEqual([
      ['contador', 'hilo-1', 'hilo-1/registro'],
    ]);
  });
});

describe('los números de la configuración', () => {
  it('se quedan en lo que el instrumento puede seguir', () => {
    const { hilos, vueltas, cuanto } = motor.iniciar({ ...base, hilos: 99, vueltas: 0, cuanto: Number.NaN });
    expect([hilos.length, vueltas, cuanto]).toEqual([4, 1, 1]);
    const otra = motor.iniciar({ ...base, hilos: 0.5, vueltas: 1000, cuanto: 2.9 });
    expect([otra.hilos.length, otra.vueltas, otra.cuanto]).toEqual([1, 100, 2]);
  });
});

describe('lo que descubre cada escena', () => {
  it.each([
    ['perder-una', 2, 'La cuenta puede acabar en 1 o en 2.'],
    ['el-minimo', 1, 'De todas las historias posibles, la peor deja un 2 en vez de un 6.'],
    ['de-golpe', 2, 'La cuenta puede acabar en 10\u202F000\u202F000 o en 20\u202F000\u202F000.'],
    ['un-procesador', 0, 'En todas las historias sale 6.'],
    ['atomica', 0, 'En todas las historias sale 6.'],
  ])('«%s» se contesta con la opción %i', (id, opcion, trozo) => {
    const escena = escenarios.find((candidata) => candidata.id === id);
    const respuesta = escena === undefined ? null : responderEscena(motor, escena);
    expect(respuesta).toMatchObject({ clase: 'respondida', opcion });
    if (respuesta?.clase === 'respondida') expect(respuesta.explicacion).toContain(trozo);
  });

  it('la cuenta sale exacta si la suma no se puede partir, y solo entonces se promete', () => {
    const [exacta] = motor.invariantes;
    expect(exacta?.nombre).toBe('al acabar, el contador vale lo que han sumado entre todos');
    const seExige = (cambio: Partial<Configuracion>): boolean | undefined =>
      exacta?.exigible?.(motor.iniciar({ ...base, ...cambio }));
    expect(seExige({})).toBe(false);
    expect(seExige({ instruccion: 'unida' })).toBe(false);
    expect(seExige({ instruccion: 'unida', procesadores: 1 })).toBe(true);
    expect(seExige({ procesadores: 1 })).toBe(false);
    expect(seExige({ instruccion: 'atomica' })).toBe(true);
    expect(seExige({ hilos: 1 })).toBe(true);
    expect(exacta?.seCumple(correr({}, [1, 2, 1, 2, 1, 2]))).toBe(false);
    expect(exacta?.seCumple(correr({}, [1, 2, 1, 2, 1]))).toBe(true);
  });
});

describe('lo que cambia si cambian los hilos', () => {
  const contador = (cambio: Partial<Configuracion>) =>
    motor.examinar(motor.iniciar({ ...base, ...cambio }), 'contador')?.explicacion;

  it('la ficha del contador dice cuántos lo ven y en cuánto debería acabar', () => {
    expect(contador({ hilos: 1 })).toBe(
      'Una variable en la memoria, que ve el único hilo. Al acabar debería valer 1.',
    );
    expect(contador({ hilos: 3, vueltas: 5, cuanto: 1000 })).toBe(
      'Una variable en la memoria, que ven los 3 hilos. Al acabar debería valer 15\u202F000.',
    );
    expect(contador({ cuanto: 5000 })).toContain('debería valer 10\u202F000.');
    expect(contador({ cuanto: 4999 })).toContain('debería valer 9998.');
  });

  it('dos hilos solo compiten si los dos tienen un valor que sigue al día', () => {
    const vinculos = (orden: readonly number[], id: string) =>
      motor.examinar(correr({ vueltas: 2 }, orden), id)?.relaciones.length;
    expect(vinculos([1], 'hilo-2')).toBe(0);
    expect(vinculos([1], 'hilo-1')).toBe(0);
    expect(vinculos([1, 2], 'hilo-2')).toBe(1);
    // El 1 guarda: lo que tiene el 2 se queda viejo, y el 1 todavía no ha vuelto a leer.
    expect(vinculos([1, 2, 1, 1], 'hilo-2')).toBe(0);
    expect(vinculos([1, 2, 1, 1, 1], 'hilo-1')).toBe(0);
    expect(vinculos([1, 2, 1, 1, 1], 'hilo-2')).toBe(0);
  });

  it('una suma que no se parte señala el contador y al hilo', () => {
    const { sucesos } = motor.reducir(motor.iniciar({ ...base, instruccion: 'atomica' }), { hilo: 2 });
    expect(sucesos.map((suceso) => motor.narrar(suceso))).toMatchObject([{ piezas: ['contador', 'hilo-2'] }]);
    const { sucesos: nada } = motor.reducir(motor.iniciar(base), { hilo: 9 });
    expect(nada.map((suceso) => 'piezas' in motor.narrar(suceso))).toEqual([false]);
  });

  it('el identificador tiene que ser entero, de principio a fin', () => {
    const estado = motor.iniciar(base);
    for (const id of ['otro-hilo-1', 'hilo-12', 'hilo-1/registro/mas'])
      expect(motor.examinar(estado, id)).toBeNull();
  });

  it('el contador no puede tener más de lo que se ha sumado', () => {
    const [, tope] = motor.invariantes;
    const estado = correr({}, [1, 1, 1]);
    expect(tope?.seCumple(estado)).toBe(true);
    expect(tope?.seCumple({ ...estado, contador: 2 })).toBe(false);
  });
});

describe('la respuesta la da lo que ocurre', () => {
  const contestar = (id: string, ...contadores: readonly number[]): number | undefined => {
    const prediccion = escenarios.find((escena) => escena.id === id)?.prediccion;
    const [primero, ...resto] = contadores.map((contador) => ({
      estado: { ...motor.iniciar(base), contador },
      terminada: true,
    }));
    return prediccion?.segun === 'todas-las-historias' && primero !== undefined
      ? prediccion.correcta([primero, ...resto])
      : undefined;
  };

  it.each<[string, readonly number[], number]>([
    ['perder-una', [2, 2], 0],
    ['perder-una', [1], 1],
    ['perder-una', [2, 1], 2],
    ['el-minimo', [6, 1], 0],
    ['el-minimo', [2, 6], 1],
    ['el-minimo', [3], 2],
    ['el-minimo', [6], 3],
    ['de-golpe', [20_000_000], 0],
    ['de-golpe', [19_999_999, 20_000_000], 1],
    ['de-golpe', [10_000_000, 20_000_000], 2],
    ['un-procesador', [6, 6], 0],
    ['un-procesador', [5, 6], 1],
    ['atomica', [6], 0],
    ['atomica', [2, 6], 1],
  ])('en «%s», con %j toca la %i', (id, contadores, opcion) => {
    expect(contestar(id, ...contadores)).toBe(opcion);
  });
});
