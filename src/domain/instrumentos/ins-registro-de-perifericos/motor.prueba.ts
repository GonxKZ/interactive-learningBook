import { describe, expect, it } from 'vitest';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado, Externo } from './motor.ts';
import { interpretar } from './programa.ts';
import type { Sentencia } from './programa.ts';

const programa = (texto: string): readonly Sentencia[] => {
  const leido = interpretar(texto);
  if ('error' in leido) throw new Error(leido.error);
  return leido.programa;
};

const VERDE: Externo = { tipo: 'enciende', bits: 2 };
const LETRA_V: Externo = { tipo: 'letra', letra: 0x56 };
const avisa = (pata: number): Externo => ({ tipo: 'avisa', pata });

const PROGRAMA: Accion = { tipo: 'programa' };
const fuera = (suceso: Externo): Accion => ({ tipo: 'fuera', suceso });

const empezar = (texto: string, resto: Partial<Configuracion> = {}): Estado =>
  motor.iniciar({
    programa: programa(texto),
    conVolatile: true,
    luces: 0,
    avisos: 0,
    letra: null,
    fuera: [],
    ...resto,
  });

const hacer = (estado: Estado, ...acciones: readonly Accion[]): Estado =>
  acciones.reduce((previo, accion) => motor.reducir(previo, accion).estado, estado);

const contar = (estado: Estado, accion: Accion): string =>
  motor
    .reducir(estado, accion)
    .sucesos.map((suceso) => motor.narrar(suceso).texto)
    .join(' ');

const valor = (estado: Estado, id: string): string | undefined => motor.examinar(estado, id)?.valor;

/** Deja que el programa siga solo hasta el final, o hasta que pasen muchos pasos. */
const hastaElFinal = (inicial: Estado): Estado => {
  let estado = inicial;
  for (let paso = 0; paso < 50; paso += 1) {
    const accion = motor.siguiente(estado);
    if (accion === null) break;
    estado = motor.reducir(estado, accion).estado;
  }
  return estado;
};

describe('lo que hace cada registro', () => {
  it('LUCES guarda lo que se escribe', () => {
    expect(hacer(empezar('LUCES = 5;', { luces: 2 }), PROGRAMA).luces).toBe(5);
  });

  it('PONER enciende las luces señaladas y deja las demás, y leerlo da 0', () => {
    expect(hacer(empezar('PONER = 1;', { luces: 2 }), PROGRAMA).luces).toBe(3);
    expect(hacer(empezar('x = PONER;', { luces: 2 }), PROGRAMA).copias).toEqual({ PONER: 0 });
  });

  it('AVISOS se borra escribiendo un 1', () => {
    expect(hacer(empezar('AVISOS = 1;', { avisos: 0b101 }), PROGRAMA).avisos).toBe(0b100);
  });

  it('ESTADO solo se lee', () => {
    const estado = empezar('ESTADO = 0;', { letra: 0x41 });
    expect(hacer(estado, PROGRAMA).hayLetra).toBe(true);
    expect(contar(estado, PROGRAMA)).toBe('El programa escribe 0 en ESTADO, que solo se lee. No pasa nada.');
  });

  it('leer DATO se lleva la letra y baja el bit de ESTADO', () => {
    const estado = empezar('x = DATO;\nx = ESTADO;', { letra: 0x41 });
    const despues = hacer(estado, PROGRAMA, PROGRAMA);
    expect(despues.copias).toEqual({ DATO: 0x41, ESTADO: 0 });
    expect(contar(estado, PROGRAMA)).toBe(
      'El programa lee DATO y se lleva 0x41, la letra «A». El bit 0 de ESTADO baja solo.',
    );
  });

  it('escribir en DATO manda una letra y no cambia la que hay para leer', () => {
    const despues = hacer(empezar('DATO = 0x42;\nx = DATO;', { letra: 0x41 }), PROGRAMA, PROGRAMA);
    expect(despues.copias).toEqual({ DATO: 0x41 });
  });
});

describe('lo que llega de fuera', () => {
  it('la otra parte del programa enciende su luz sin tocar las demás', () => {
    expect(hacer(empezar('x = DATO;', { luces: 1 }), fuera(VERDE)).luces).toBe(3);
  });

  it('una pata que cambia deja un aviso', () => {
    expect(hacer(empezar('x = DATO;', { avisos: 1 }), fuera(avisa(3))).avisos).toBe(0b1001);
  });

  it('una letra que llega antes de recoger la anterior se pierde', () => {
    const estado = empezar('x = DATO;', { letra: 0x41 });
    expect(hacer(estado, fuera(LETRA_V))).toMatchObject({ letra: 0x41, letrasPerdidas: 1 });
    expect(contar(estado, fuera(LETRA_V))).toBe(
      'Llega la letra «V» y nadie ha recogido la anterior. La nueva se pierde.',
    );
  });

  it('lo que estaba previsto deja de estarlo cuando ocurre', () => {
    const estado = empezar('x = DATO;', { fuera: [{ suceso: VERDE, tras: 1 }] });
    expect(valor(estado, 'fuera/enciende-2')).toBe('por llegar');
    expect(motor.examinar(hacer(estado, fuera(VERDE)), 'fuera/enciende-2')).toBeNull();
  });

  it('lo que no cambia nada lo dice', () => {
    const estado = empezar('x = DATO;', { luces: 2 });
    expect(motor.reducir(estado, fuera(VERDE)).estado).toBe(estado);
    expect(contar(estado, fuera(VERDE))).toBe(
      'La otra parte del programa enciende la luz verde, que ya estaba encendida.',
    );
  });

  it.each<Externo>([
    { tipo: 'enciende', bits: 0 },
    { tipo: 'enciende', bits: 1.5 },
    { tipo: 'avisa', pata: 8 },
    { tipo: 'avisa', pata: -1 },
    { tipo: 'letra', letra: 256 },
  ])('no acepta lo que no puede ocurrir: %o', (suceso) => {
    const estado = empezar('x = DATO;');
    expect(motor.reducir(estado, fuera(suceso)).estado).toBe(estado);
  });
});

describe('la carrera', () => {
  const inicio = empezar('LUCES |= 1;', { fuera: [{ suceso: VERDE, tras: 1 }] });

  it.each<[string, readonly Accion[], number]>([
    ['antes de la lectura', [fuera(VERDE), PROGRAMA, PROGRAMA], 3],
    ['entre la lectura y la escritura', [PROGRAMA, fuera(VERDE), PROGRAMA], 1],
    ['después de la escritura', [PROGRAMA, PROGRAMA, fuera(VERDE)], 3],
  ])('si la otra parte entra %s, quedan encendidas %s', (_, acciones, luces) => {
    expect(hacer(inicio, ...acciones).luces).toBe(luces);
  });

  it('cuenta qué se ha pisado y con qué acceso', () => {
    const enMedio = hacer(inicio, PROGRAMA, fuera(VERDE));
    expect(contar(enMedio, PROGRAMA)).toBe(
      'El programa escribe 0x01 en LUCES. Enciende la luz azul. Apaga la luz verde, que se había encendido después de la lectura.',
    );
    const final = hacer(enMedio, PROGRAMA);
    expect(motor.examinar(final, 'bus/acceso-2')?.relaciones).toContainEqual(
      expect.objectContaining({ tipo: 'invalida', hacia: 'luces/bit-1' }),
    );
  });

  it('con PONER no se pierde en ningún orden', () => {
    const conPoner = empezar('PONER = 1;', { fuera: [{ suceso: VERDE, tras: 1 }] });
    expect(hacer(conPoner, fuera(VERDE), PROGRAMA).luces).toBe(3);
    expect(hacer(conPoner, PROGRAMA, fuera(VERDE)).luces).toBe(3);
  });
});

describe('los avisos', () => {
  it('con |= se borran también los que ya estaban', () => {
    const estado = empezar('AVISOS |= 1;', { avisos: 0b101 });
    expect(hacer(estado, PROGRAMA, PROGRAMA).avisos).toBe(0);
    expect(contar(hacer(estado, PROGRAMA), PROGRAMA)).toBe(
      'El programa escribe 0x05 en AVISOS. Borra el aviso de la pata 0. Se lleva por delante el aviso de la pata 2, que nadie ha atendido.',
    );
  });

  it('con |= se salva el que llega después de la lectura', () => {
    const estado = empezar('AVISOS |= 1;', { avisos: 1 });
    expect(hacer(estado, PROGRAMA, fuera(avisa(2)), PROGRAMA).avisos).toBe(0b100);
    expect(hacer(estado, fuera(avisa(2)), PROGRAMA, PROGRAMA).avisos).toBe(0);
  });

  it('con = se borra solo el pedido', () => {
    const estado = empezar('AVISOS = 1;', { avisos: 0b101 });
    expect(hacer(estado, PROGRAMA).avisos).toBe(0b100);
    expect(hacer(estado, fuera(avisa(1)), PROGRAMA).avisos).toBe(0b110);
  });
});

describe('esperar', () => {
  const BUCLE = 'while ((ESTADO & 1) == 0) {}\nx = DATO;';
  const llega = { fuera: [{ suceso: LETRA_V, tras: 3 }] };

  it('con volatile pregunta hasta que llega la letra', () => {
    const final = hastaElFinal(empezar(BUCLE, llega));
    expect(final.copias).toEqual({ ESTADO: 1, DATO: 0x56 });
    expect(final.bus).toEqual([
      { hace: 'leer', registro: 'ESTADO', valor: 0, veces: 3, pisa: 0 },
      { hace: 'leer', registro: 'ESTADO', valor: 1, veces: 1, pisa: 0 },
      { hace: 'leer', registro: 'DATO', valor: 0x56, veces: 1, pisa: 0 },
    ]);
  });

  it('sin volatile lee una vez y se queda dando vueltas aunque llegue', () => {
    const final = hastaElFinal(empezar(BUCLE, { ...llega, conVolatile: false }));
    expect(final).toMatchObject({ atascado: true, hayLetra: true });
    expect(final.bus).toHaveLength(1);
    expect(motor.siguiente(final)).toBeNull();
    expect(motor.reducir(final, PROGRAMA).estado).toBe(final);
  });

  it('sin volatile sale del bucle si la letra ya estaba', () => {
    const final = hastaElFinal(empezar(BUCLE, { letra: 0x41, conVolatile: false }));
    expect(final).toMatchObject({ atascado: false, copias: { DATO: 0x41, ESTADO: 1 } });
  });
});

describe('quién va ahora', () => {
  it('lo previsto entra tras los accesos que dice', () => {
    const estado = empezar('LUCES |= 1;', { fuera: [{ suceso: VERDE, tras: 1 }] });
    expect(motor.siguiente(estado)).toEqual(PROGRAMA);
    expect(motor.siguiente(hacer(estado, PROGRAMA))).toEqual(fuera(VERDE));
  });

  it('cuando el programa acaba, ocurre lo que quede', () => {
    const estado = hacer(empezar('LUCES = 1;', { fuera: [{ suceso: VERDE, tras: 9 }] }), PROGRAMA);
    expect(motor.siguiente(estado)).toEqual(fuera(VERDE));
    expect(motor.siguiente(hacer(estado, fuera(VERDE)))).toBeNull();
    expect(contar(estado, PROGRAMA)).toBe('El programa ya ha terminado.');
  });

  it('se puede elegir el programa o cualquiera de los sucesos, una vez cada uno', () => {
    const estado = empezar('LUCES = 1;', {
      fuera: [
        { suceso: VERDE, tras: 1 },
        { suceso: VERDE, tras: 2 },
        { suceso: avisa(2), tras: 1 },
      ],
    });
    expect(motor.alternativas?.(estado)).toEqual([PROGRAMA, fuera(VERDE), fuera(avisa(2))]);
    expect(valor(estado, 'fuera/enciende-2')).toBe('2 por llegar');
  });
});

describe('describir', () => {
  it.each<[string, Accion, string]>([
    ['LUCES |= 1;', PROGRAMA, 'El programa lee LUCES'],
    ['PONER = 0x20;', PROGRAMA, 'El programa escribe 0x20 en PONER'],
    ['while ((ESTADO & 1) == 0) {}', PROGRAMA, 'El programa mira el bit 0 de ESTADO'],
    ['LUCES = 1;', fuera(VERDE), 'La otra parte del programa enciende la luz verde'],
    ['LUCES = 1;', fuera(avisa(3)), 'Cambia la pata 3'],
    ['LUCES = 1;', fuera(LETRA_V), 'Llega la letra «V»'],
    ['LUCES = 1;', fuera({ tipo: 'letra', letra: 0 }), 'Llega el byte 0'],
  ])('en «%s»', (texto, accion, esperado) => {
    expect(motor.describir(accion, empezar(texto))).toBe(esperado);
  });
});

describe('lo que se puede señalar', () => {
  it('cada sentencia dice si se ha hecho y si el compilador la ha quitado', () => {
    const estado = empezar('LUCES = 1;\nLUCES = 0;', { conVolatile: false });
    expect(valor(estado, 'programa/sentencia-1')).toBe('sin accesos');
    expect(valor(estado, 'programa/sentencia-2')).toBe('le toca');
    expect(valor(hacer(estado, PROGRAMA), 'programa/sentencia-2')).toBe('hecha');
    expect(valor(empezar('LUCES = 1;\nLUCES = 0;'), 'programa/sentencia-2')).toBe('pendiente');
  });

  it('una copia vieja dice que ya no vale', () => {
    const estado = hacer(empezar('LUCES |= 1;'), PROGRAMA);
    expect(motor.examinar(estado, 'procesador/luces')?.explicacion).toMatch(/coinciden/u);
    expect(motor.examinar(hacer(estado, fuera(VERDE)), 'procesador/luces')?.explicacion).toMatch(
      /ha cambiado después/u,
    );
  });

  it('no inventa piezas', () => {
    const estado = empezar('LUCES = 1;');
    for (const id of ['bus/acceso-1', 'programa/sentencia-2', 'luces/bit-8', 'procesador/luces', 'nada'])
      expect(motor.examinar(estado, id)).toBeNull();
  });
});

describe('lo que se dice que ha cambiado', () => {
  const piezas = (estado: Estado, accion: Accion): readonly string[] =>
    motor
      .reducir(estado, accion)
      .sucesos.flatMap((suceso) => motor.narrar(suceso).piezas ?? [])
      .toSorted();

  it('una lectura cambia la copia, el bus y la sentencia, y no el registro', () => {
    expect(piezas(empezar('LUCES |= 1;'), PROGRAMA)).toEqual([
      'bus',
      'bus/acceso-1',
      'procesador',
      'procesador/luces',
      'programa/sentencia-1',
    ]);
  });

  it('una pata que cambia toca solo su bit y su registro', () => {
    expect(piezas(empezar('LUCES |= 1;'), fuera(avisa(3)))).toEqual(['avisos', 'avisos/bit-3']);
  });

  it('una acción que no procede no cambia nada', () => {
    expect(piezas(empezar('LUCES |= 1;'), fuera(avisa(9)))).toEqual([]);
  });
});

describe('lo que siempre se cumple', () => {
  const comoVa = (estado: Estado, lugar: number) => {
    const invariante = motor.invariantes[lugar];
    return [invariante?.exigible?.(estado) ?? true, invariante?.seCumple(estado)];
  };

  it('no se pisa nada, salvo en un programa que cambia bits sueltos de LUCES o de AVISOS', () => {
    for (const texto of ['LUCES |= 1;', 'AVISOS &= ~1;', 'AVISOS |= 1;', 'LUCES &= ~2;'])
      expect(comoVa(empezar(texto), 0)).toEqual([false, true]);
    for (const texto of ['PONER |= 1;', 'LUCES = 1;', 'DATO &= ~1;', 'x = AVISOS;'])
      expect(comoVa(empezar(texto), 0)).toEqual([true, true]);
    const pisado = hacer(empezar('LUCES |= 1;'), PROGRAMA, fuera(VERDE), PROGRAMA);
    expect(comoVa(pisado, 0)).toEqual([false, false]);
  });

  it('salen todos los accesos escritos, salvo si el compilador puede quitar alguno', () => {
    const texto = 'LUCES = 1;\nLUCES = 0;';
    expect(comoVa(hacer(empezar(texto), PROGRAMA, PROGRAMA), 1)).toEqual([true, true]);
    expect(comoVa(hacer(empezar(texto, { conVolatile: false }), PROGRAMA), 1)).toEqual([false, false]);
    expect(comoVa(empezar('LUCES = 1;', { conVolatile: false }), 1)).toEqual([true, true]);
  });

  it('nadie espera algo que ya ha ocurrido, salvo quien no vuelve a mirar', () => {
    const atascado = hacer(
      empezar('while ((ESTADO & 1) == 0) {}', { conVolatile: false }),
      PROGRAMA,
      PROGRAMA,
    );
    expect(comoVa(atascado, 2)).toEqual([false, true]);
    expect(comoVa(hacer(atascado, fuera(LETRA_V)), 2)).toEqual([false, false]);
  });
});

describe('casos límite', () => {
  it('lo que ya estaba al empezar se conserva', () => {
    expect(empezar('LUCES = 1;', { letra: 0 })).toMatchObject({ hayLetra: true, letra: 0 });
    expect(empezar('LUCES = 1;')).toMatchObject({ hayLetra: false, letra: 0, luces: 0, avisos: 0 });
  });

  it('acepta los números más altos', () => {
    const estado = empezar('LUCES = 1;');
    expect(hacer(estado, fuera({ tipo: 'enciende', bits: 255 })).luces).toBe(255);
    expect(hacer(estado, fuera(avisa(7))).avisos).toBe(128);
    expect(hacer(estado, fuera({ tipo: 'letra', letra: 255 })).letra).toBe(255);
  });

  it('al ocurrir algo, quita de lo previsto eso y no otra cosa', () => {
    const estado = empezar('LUCES = 1;', {
      fuera: [
        { suceso: VERDE, tras: 1 },
        { suceso: avisa(2), tras: 1 },
      ],
    });
    expect(hacer(estado, fuera(avisa(2))).porLlegar).toEqual([{ suceso: VERDE, tras: 1 }]);
    expect(hacer(estado, fuera(avisa(5))).porLlegar).toHaveLength(2);
  });

  it('dos lecturas seguidas de registros distintos son dos accesos', () => {
    const final = hacer(empezar('x = LUCES;\nx = AVISOS;\nx = AVISOS;'), PROGRAMA, PROGRAMA, PROGRAMA);
    expect(final.bus.map(({ registro, veces }) => [registro, veces])).toEqual([
      ['LUCES', 1],
      ['AVISOS', 2],
    ]);
  });

  it('leer otro registro no se lleva la letra', () => {
    expect(hacer(empezar('x = ESTADO;', { letra: 0x41 }), PROGRAMA).hayLetra).toBe(true);
  });

  it.each<[string, Partial<Configuracion>, number, string]>([
    ['LUCES = 1;', {}, 1, 'El programa ya ha terminado'],
    [
      'while ((ESTADO & 1) == 0) {}',
      { conVolatile: false },
      1,
      'El programa decide sin volver a leer ESTADO',
    ],
    ['while ((ESTADO & 1) == 0) {}', { conVolatile: false }, 2, 'El programa sigue dando vueltas'],
    ['while ((ESTADO & 0) == 0) {}', {}, 0, 'El programa lee ESTADO y no mira ningún bit'],
  ])('describe «%s» con %o tras %i pasos', (texto, resto, pasos, esperado) => {
    const estado = hacer(empezar(texto, resto), ...Array.from({ length: pasos }, () => PROGRAMA));
    expect(motor.describir(PROGRAMA, estado)).toBe(esperado);
  });

  it('una lectura vacía de DATO lo dice', () => {
    expect(contar(empezar('x = DATO;'), PROGRAMA)).toContain('no hay ninguna letra nueva');
    expect(contar(empezar('x = AVISOS;', { letra: 1 }), PROGRAMA)).toBe('El programa lee AVISOS y ve 0x00.');
  });

  it('una escritura que no sale de una copia no habla de la lectura', () => {
    const texto = 'LUCES = 3;\nwhile ((ESTADO & 1) == 0) {}\nLUCES |= 4;';
    const estado = hacer(
      empezar(texto, { conVolatile: false, letra: 0x41 }),
      PROGRAMA,
      PROGRAMA,
      PROGRAMA,
      fuera({ tipo: 'enciende', bits: 8 }),
    );
    expect(contar(estado, PROGRAMA)).toBe(
      'El programa escribe 0x07 en LUCES. Enciende la luz 2. Apaga la luz 3, que se había encendido mientras tanto.',
    );
  });
});

describe('qué dice cada línea cuando el compilador la cambia', () => {
  const linea = (texto: string, numero: number): string | undefined =>
    motor.examinar(empezar(texto, { conVolatile: false }), `programa/sentencia-${numero}`)?.explicacion;

  it.each([
    [
      'LUCES = 1;\nx = LUCES;',
      2,
      'Dice `x = LUCES;`. El compilador no lee LUCES. Cree saber lo que vale, por lo que el programa ha hecho antes, y le da ese valor a `x`.',
    ],
    ['LUCES;', 1, 'Dice `LUCES;`. El compilador ha quitado la lectura, porque nadie usa lo que se lee.'],
    [
      'LUCES = 1;\nwhile ((LUCES & 1) == 0) {}',
      2,
      'Dice `while ((LUCES & 1) == 0) {}`. El compilador ha quitado el bucle, porque cree saber que uno de esos bits ya está a 1.',
    ],
    [
      'LUCES = 1;\nLUCES |= 1;',
      2,
      'Dice `LUCES |= 1;`. El compilador ha quitado la escritura, porque cree que LUCES ya vale eso.',
    ],
    [
      'LUCES |= 1;\nLUCES |= 2;',
      1,
      'Dice `LUCES |= 1;`. Su cambio sale junto con el de la línea 2, en una sola escritura.',
    ],
    [
      'LUCES = 1;\nLUCES = 2;',
      1,
      'Dice `LUCES = 1;`. Su escritura no llega a salir, porque la línea 2 escribe después en LUCES y la tapa.',
    ],
    ['LUCES |= 1;', 1, 'Dice `LUCES |= 1;`.'],
  ])('%s, línea %i', (texto, numero, esperado) => {
    expect(linea(texto, numero)).toBe(esperado);
  });
});

it('al borrar con &= ~, dice qué aviso se pierde y cuál se queda', () => {
  const estado = hacer(empezar('AVISOS &= ~1;', { avisos: 0b101 }), PROGRAMA);
  expect(contar(estado, PROGRAMA)).toBe(
    'El programa escribe 0x04 en AVISOS. Se lleva por delante el aviso de la pata 2, que nadie ha atendido. En ese número, el aviso de la pata 0 lleva un 0 y sigue pendiente.',
  );
  expect(hacer(estado, PROGRAMA).avisos).toBe(1);
});

it('la letra que se pierde es la que llega, y DATO sigue con la que esperaba', () => {
  const estado = hacer(empezar('LUCES = 1;', { letra: 0x41 }), fuera(LETRA_V));
  expect(motor.examinar(estado, 'dato')?.valor).toBe('0x41');
});
