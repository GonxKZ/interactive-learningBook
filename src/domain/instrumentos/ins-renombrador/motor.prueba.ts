import { describe, expect, test } from 'vitest';
import { motor, porQueEspera, terminado } from './motor.ts';
import type { Accion, Configuracion, Estado } from './motor.ts';
import type { Instruccion } from './programas.ts';
import {
  desdeCero,
  encadenado,
  productos,
  VALORES_DE_LOS_BUCLES,
  VALORES_DE_LOS_PRODUCTOS,
} from './programas.ts';

const deProductos: Configuracion = {
  programa: productos(2),
  valores: VALORES_DE_LOS_PRODUCTOS,
  fisicos: 12,
  renombra: true,
  leeAntes: true,
};

const deBucle: Configuracion = { ...deProductos, programa: desdeCero(6), valores: VALORES_DE_LOS_BUCLES };

function historia(configuracion: Configuracion): readonly Estado[] {
  const estados = [motor.iniciar(configuracion)];
  for (let i = 0; i < 400; i++) {
    const estado = estados.at(-1);
    const accion = estado === undefined ? null : motor.siguiente(estado);
    if (estado === undefined || accion === null) break;
    estados.push(motor.reducir(estado, accion).estado);
  }
  return estados;
}

const final = (configuracion: Configuracion): Estado =>
  historia(configuracion).at(-1) ?? motor.iniciar(configuracion);

const entrar: Accion = { tipo: 'entrar' };

function entradas(configuracion: Configuracion, cuantas: number): Estado {
  let estado = motor.iniciar(configuracion);
  while (estado.instrucciones.filter(({ fase }) => fase !== 'fuera').length < cuantas) {
    const accion = motor.siguiente(estado);
    if (accion === null) break;
    estado = motor.reducir(estado, accion).estado;
  }
  return estado;
}

describe('al entrar una instrucción', () => {
  test('recibe el primer registro libre y la tabla cambia de fila', () => {
    const { estado } = motor.reducir(motor.iniciar(deProductos), entrar);
    expect(estado.tabla).toEqual({ rax: 5, rdx: 2, rsi: 3, rdi: 4 });
    expect(estado.libres).toEqual([6, 7, 8, 9, 10, 11, 12]);
    expect(estado.instrucciones[0]).toMatchObject({ fase: 'espera', destino: 5, sustituye: 1, lee: [4] });
  });

  test('las seis quedan renombradas como a mano', () => {
    const { instrucciones, tabla } = entradas(deProductos, 6);
    expect(instrucciones.map(({ destino }) => destino)).toEqual([5, 6, null, 7, 8, null]);
    expect(instrucciones.map(({ lee }) => lee)).toEqual([[4], [5, 3], [2, 6], [4], [7, 3], [2, 8]]);
    expect(tabla['rax']).toBe(8);
  });

  test('entran dos por ciclo y la tercera espera al siguiente', () => {
    const dos = motor.reducir(motor.reducir(motor.iniciar(deProductos), entrar).estado, entrar).estado;
    expect(motor.siguiente(dos)).toEqual({ tipo: 'ciclo' });
    const { estado, sucesos } = motor.reducir(dos, entrar);
    expect(estado).toBe(dos);
    expect(sucesos).toEqual([{ tipo: 'no-entra', motivo: 'ancho' }]);
  });

  test('sin registros libres no entra la que escribe', () => {
    const lleno = motor.reducir(motor.iniciar({ ...deProductos, fisicos: 5 }), entrar).estado;
    expect(lleno.libres).toEqual([]);
    expect(motor.reducir(lleno, entrar).sucesos).toEqual([{ tipo: 'no-entra', motivo: 'libres' }]);
    expect(motor.siguiente(lleno)).toEqual({ tipo: 'ciclo' });
  });

  test('sin renombrar, cada nombre conserva su registro', () => {
    const { instrucciones, tabla } = entradas({ ...deProductos, renombra: false }, 6);
    expect(instrucciones.map(({ destino }) => destino)).toEqual([1, 1, null, 1, 1, null]);
    expect(tabla['rax']).toBe(1);
  });
});

describe('los ciclos', () => {
  test('dos productos acaban antes si se renombra', () => {
    const con = final(deProductos);
    const sin = final({ ...deProductos, renombra: false });
    expect(terminado(con)).toBe(true);
    expect(terminado(sin)).toBe(true);
    expect(con.ciclo).toBe(11);
    expect(sin.ciclo).toBe(18);
  });

  test('la segunda carga empieza antes de que acabe la primera multiplicación', () => {
    const cuando = historia(deProductos).find(({ instrucciones }) => instrucciones[3]?.fase === 'en-marcha');
    expect(cuando?.instrucciones[1]?.fase).not.toBe('hecha');
  });

  test('con el 3 recién puesto llega a haber tres multiplicaciones a la vez', () => {
    expect(final(deBucle).maximo).toBe(3);
  });

  test('encadenadas no pasa de una, tenga los registros que tenga', () => {
    const cadena = { ...deBucle, programa: encadenado(6) };
    expect(final(cadena).maximo).toBe(1);
    expect(final({ ...cadena, fisicos: 60 }).ciclo).toBe(final(cadena).ciclo);
  });

  test('solo empieza una multiplicación por ciclo', () => {
    for (const estado of historia(deBucle)) {
      const empiezan = estado.instrucciones.filter(
        ({ fase, acaba }) => fase === 'en-marcha' && acaba === estado.ciclo + 3,
      );
      expect(empiezan.length).toBeLessThanOrEqual(1);
    }
  });
});

describe('los registros físicos', () => {
  test('uno se suelta cuando se retira la instrucción que lo sustituyó', () => {
    const estados = historia(deProductos);
    const cuando = estados.findIndex(({ ciclo, libres }) => ciclo > 1 && libres.includes(5));
    expect(estados[cuando]?.instrucciones[1]?.fase).toBe('retirada');
    expect(estados[cuando - 1]?.instrucciones[1]?.fase).toBe('hecha');
  });

  test('con pocos tarda más y acaba igual', () => {
    const pocos = final({ ...deProductos, programa: productos(3), fisicos: 6 });
    const muchos = final({ ...deProductos, programa: productos(3), fisicos: 16 });
    expect(pocos.ciclo).toBeGreaterThan(muchos.ciclo);
    expect(pocos.guardado).toEqual(muchos.guardado);
    expect(muchos.guardado).toEqual([10, 15, 20]);
  });
});

describe('apuntar en la tabla antes de leer', () => {
  const despistado: Configuracion = { ...deProductos, leeAntes: false };

  test('la multiplicación se espera a sí misma y la máquina se para', () => {
    const { instrucciones } = final(despistado);
    expect(instrucciones[1]).toMatchObject({ fase: 'espera', destino: 6, lee: [6, 3] });
    expect(porQueEspera(final(despistado), 1)).toEqual([{ tipo: 'a-si-misma', registro: 6, de: 1 }]);
    expect(terminado(final(despistado))).toBe(false);
    expect(motor.siguiente(final(despistado))).toBeNull();
  });
});

describe('por qué espera una instrucción', () => {
  const sin = entradas({ ...deProductos, renombra: false }, 4);

  test('sin renombrar, la cuarta espera por el nombre', () => {
    expect(porQueEspera(sin, 3)).toContainEqual({ tipo: 'antidependencia', registro: 1, de: 2 });
    expect(porQueEspera(sin, 3)).toContainEqual({ tipo: 'salida', registro: 1, de: 1 });
  });

  test('renombrada, no espera a nadie', () => {
    expect(porQueEspera(entradas(deProductos, 4), 3)).toEqual([]);
  });

  test('la que lee espera a la última que escribió', () => {
    expect(porQueEspera(entradas(deProductos, 2), 1)).toEqual([{ tipo: 'dato', registro: 5, de: 0 }]);
  });
});

describe('lo que se lee', () => {
  test('la tabla y los registros se examinan', () => {
    const estado = entradas(deProductos, 2);
    expect(motor.examinar(estado, 'tabla/rax')).toMatchObject({ padre: 'tabla', valor: 'P6' });
    expect(motor.examinar(estado, 'registros/p5')).toMatchObject({ valor: 'sin llegar' });
    expect(motor.examinar(estado, 'registros/p3')).toMatchObject({ valor: '5' });
    expect(motor.examinar(estado, 'registros/p9')).toMatchObject({ valor: 'libre' });
    expect(motor.examinar(estado, 'libres')?.valor).toBe('P7, P8, P9, P10, P11 y P12');
    expect(motor.examinar(estado, 'programa/2')?.nombre).toBe('2: `imul rax, rsi`');
    expect(motor.examinar(estado, 'registros/p99')).toBeNull();
    expect(motor.examinar(estado, 'programa/0')).toBeNull();
    expect(motor.examinar(estado, 'tabla/rbx')).toBeNull();
  });

  test('entrar se cuenta con el registro que recibe y el que deja', () => {
    const { sucesos } = motor.reducir(motor.iniciar(deProductos), entrar);
    expect(sucesos.map((suceso) => motor.narrar(suceso).texto)).toEqual([
      'Entra la 1, `mov rax, [rdi]`. Lee P4 y recibe P5. La tabla deja de decir que `rax` está en P1.',
    ]);
  });
});

describe('la historia contada', () => {
  function relato(configuracion: Configuracion): readonly string[] {
    return historia(configuracion).flatMap((estado) => {
      const accion = motor.siguiente(estado);
      if (accion === null) return [];
      return motor.reducir(estado, accion).sucesos.map((suceso) => motor.narrar(suceso).texto);
    });
  }

  test('con renombrado, los dos productos se solapan', () => {
    expect(relato(deProductos)).toEqual([
      'Entra la 1, `mov rax, [rdi]`. Lee P4 y recibe P5. La tabla deja de decir que `rax` está en P1.',
      'Entra la 2, `imul rax, rsi`. Lee P5 y P3 y recibe P6. La tabla deja de decir que `rax` está en P5.',
      'Ciclo 1: empieza la 1.',
      'Entra la 3, `mov [rdx], rax`. Lee P2 y P6 y no escribe ninguno.',
      'Entra la 4, `mov rax, [rdi + 8]`. Lee P4 y recibe P7. La tabla deja de decir que `rax` está en P6.',
      'Ciclo 2: empieza la 4.',
      'Entra la 5, `imul rax, rsi`. Lee P7 y P3 y recibe P8. La tabla deja de decir que `rax` está en P7.',
      'Entra la 6, `mov [rdx + 8], rax`. Lee P2 y P8 y no escribe ninguno.',
      'Ciclo 3: todas siguen como estaban.',
      'Ciclo 4: todas siguen como estaban.',
      'Ciclo 5: acaba la 1; empieza la 2.',
      'Ciclo 6: se retira la 1, y queda libre P1; acaba la 4; empieza la 5.',
      'Ciclo 7: todas siguen como estaban.',
      'Ciclo 8: acaba la 2; empieza la 3.',
      'Ciclo 9: se retira la 2, y queda libre P5; acaban la 3 y la 5; empieza la 6.',
      'Ciclo 10: se retiran la 3, la 4 y la 5, y quedan libres P6 y P7; acaba la 6.',
      'Ciclo 11: se retira la 6.',
    ]);
  });

  test('sin renombrado, cada una escribe donde siempre', () => {
    expect(relato({ ...deProductos, renombra: false }).slice(0, 3)).toEqual([
      'Entra la 1, `mov rax, [rdi]`. Lee P4 y escribe en P1, el de siempre.',
      'Entra la 2, `imul rax, rsi`. Lee P1 y P3 y escribe en P1, el de siempre.',
      'Ciclo 1: empieza la 1.',
    ]);
  });

  test('la que pone un número no lee nada, y empiezan dos si no multiplican', () => {
    const dos = { ...deBucle, programa: [...desdeCero(1), ...desdeCero(1)] };
    const [primera] = relato(dos);
    expect(primera).toBe(
      'Entra la 1, `mov rax, 3`. No lee ningún registro y recibe P3. La tabla deja de decir que `rax` está en P1.',
    );
    const sueltos = { ...deBucle, programa: [...desdeCero(1).slice(0, 1), ...desdeCero(1).slice(0, 1)] };
    expect(relato(sueltos)[2]).toBe('Ciclo 1: empiezan la 1 y la 2.');
  });

  test('cada acción se anuncia antes de hacerla', () => {
    const inicio = motor.iniciar(deProductos);
    expect(motor.describir(entrar, inicio)).toBe('Entra la 1, `mov rax, [rdi]`');
    expect(motor.describir({ tipo: 'ciclo' }, inicio)).toBe('Pasa al ciclo 1');
    expect(motor.describir(entrar, final(deProductos))).toBe('No queda ninguna por entrar');
    expect(motor.reloj?.describir(4)).toBe('ciclo 4');
  });

  test('lo que no procede dice por qué', () => {
    const acabado = final(deProductos);
    const cuenta = (estado: Estado, accion: Accion): string =>
      motor
        .reducir(estado, accion)
        .sucesos.map((suceso) => motor.narrar(suceso).texto)
        .join(' ');
    expect(cuenta(acabado, entrar)).toBe('Ya han entrado todas las instrucciones.');
    expect(cuenta(acabado, { tipo: 'ciclo' })).toBe('No va a cambiar nada más, por muchos ciclos que pasen.');
    expect(motor.reducir(acabado, { tipo: 'ciclo' }).estado).toBe(acabado);
    expect(cuenta(entradas(deProductos, 2), entrar)).toBe(
      'En este ciclo ya han entrado 2. La siguiente entra en el próximo.',
    );
    expect(cuenta(entradas({ ...deProductos, fisicos: 5 }, 1), entrar)).toBe(
      'La siguiente necesita un registro y la lista de libres está vacía. Hay que esperar a que se suelte uno.',
    );
  });

  test('cada suceso señala las piezas que cambian y ninguna más', () => {
    const { sucesos } = motor.reducir(motor.iniciar(deProductos), entrar);
    expect(sucesos.flatMap((suceso) => motor.narrar(suceso).piezas ?? [])).toEqual([
      'libres',
      'programa/1',
      'tabla/rax',
      'registros/p5',
    ]);
  });
});

describe('cada pieza dice cómo está', () => {
  const como = (estado: Estado, id: string): readonly [string, string] | null => {
    const pieza = motor.examinar(estado, id);
    return pieza === null ? null : [pieza.valor, pieza.explicacion];
  };
  const aMedias = historia(deProductos)[12] ?? motor.iniciar(deProductos);

  test('las instrucciones, en cada una de sus fases', () => {
    expect(aMedias.ciclo).toBe(6);
    expect(como(motor.iniciar(deProductos), 'programa/1')).toEqual([
      'sin entrar',
      'Todavía no ha entrado en el núcleo.',
    ]);
    expect(como(entradas(deProductos, 1), 'programa/1')).toEqual([
      'espera',
      'Tiene todo lo que necesita y le toca empezar.',
    ]);
    expect(como(aMedias, 'programa/1')).toEqual(['retirada', 'Lo que escribió ya es definitivo.']);
    expect(como(aMedias, 'programa/2')).toEqual(['en marcha', 'Acaba en el ciclo 8.']);
    expect(como(aMedias, 'programa/3')).toEqual([
      'espera',
      'No puede empezar porque le falta el valor de P6, que lo calcula la 2.',
    ]);
    expect(como(aMedias, 'programa/4')).toEqual([
      'hecha, sin retirar',
      'Su resultado ya se puede usar. Espera a que se retiren las anteriores.',
    ]);
    expect(como(final(deProductos), 'programa/3')).toEqual(['retirada', 'Lo que guardó ya es definitivo.']);
  });

  test('la que espera por el nombre dice a quién y para qué, sin repetir', () => {
    const sin = entradas({ ...deProductos, renombra: false }, 5);
    expect(como(sin, 'programa/4')?.[1]).toBe(
      'No puede empezar porque va a escribir en P1 y la 3 todavía tiene que leerlo, y además va a escribir en P1 y la 2 todavía no ha escrito el suyo.',
    );
    expect(motor.examinar(sin, 'programa/4')?.relaciones).toEqual([
      {
        tipo: 'espera',
        hacia: 'programa/3',
        explicacion: 'La otra tiene que leer el registro antes de que esta lo pise.',
      },
      {
        tipo: 'espera',
        hacia: 'programa/2',
        explicacion: 'La otra tiene que escribir primero, para que quede el valor de esta.',
      },
    ]);
    expect(como(sin, 'programa/2')?.[1]).toBe(
      'No puede empezar porque le falta el valor de P1, que lo calcula la 1.',
    );
  });

  test('la que se espera a sí misma lo reconoce', () => {
    const atascada = final({ ...deProductos, leeAntes: false });
    expect(como(atascada, 'programa/2')?.[1]).toBe(
      'No puede empezar porque le falta el valor de P6, que tiene que calcular ella misma.',
    );
    expect(motor.examinar(atascada, 'programa/2')?.relaciones).toEqual([
      {
        tipo: 'espera',
        hacia: 'registros/p6',
        explicacion: 'Espera un valor que tiene que producir ella.',
      },
    ]);
  });

  test('los registros, según quién los use', () => {
    expect(como(aMedias, 'registros/p1')).toEqual([
      'libre',
      'No lo usa nadie. Será para una instrucción que entre.',
    ]);
    expect(como(aMedias, 'registros/p5')).toEqual([
      '2',
      'Ningún nombre está ya en él, pero no se puede soltar hasta que se retire la instrucción que lo sustituyó.',
    ]);
    expect(como(aMedias, 'registros/p8')).toEqual(['sin llegar', 'Es donde está ahora `rax`.']);
  });

  test('los grupos llevan la cuenta', () => {
    expect(como(aMedias, 'programa')?.[0]).toBe('1 de 6 retiradas');
    expect(como(aMedias, 'tabla')?.[0]).toBe('4 nombres');
    expect(como(aMedias, 'registros')?.[0]).toBe('12 en total');
    expect(como(aMedias, 'libres')?.[0]).toBe('P9, P10, P11, P12 y P1');
    expect(como(entradas({ ...deProductos, fisicos: 5 }, 1), 'libres')?.[0]).toBe('vacía');
    expect(como(aMedias, 'otra-cosa')).toBeNull();
    expect(motor.piezas(aMedias).map((id) => motor.examinar(aMedias, id)?.partes.length)).toEqual([
      6, 4, 0, 12,
    ]);
  });
});

describe('los invariantes notan un estado estropeado', () => {
  const acabado = final(deProductos);
  const seCumplen = (estado: Estado): readonly boolean[] =>
    motor.invariantes.map(({ seCumple }) => seCumple(estado));

  test('bien acabado, se cumplen los tres', () => {
    expect(seCumplen(acabado)).toEqual([true, true, true]);
    expect(motor.invariantes.map(({ exigible }) => exigible?.(motor.iniciar(deProductos)))).toEqual([
      undefined,
      undefined,
      false,
    ]);
  });

  test('un registro en dos sitios, uno perdido, una retirada fuera de turno o un valor que no es', () => {
    expect(seCumplen({ ...acabado, libres: [...acabado.libres, 2] })[0]).toBe(false);
    expect(seCumplen({ ...acabado, libres: acabado.libres.slice(1) })[0]).toBe(false);
    expect(seCumplen({ ...acabado, libres: [2, ...acabado.libres.slice(1)] })[0]).toBe(false);
    const [primera, ...resto] = acabado.instrucciones;
    if (primera !== undefined)
      expect(seCumplen({ ...acabado, instrucciones: [{ ...primera, fase: 'hecha' }, ...resto] })[1]).toBe(
        false,
      );
    expect(seCumplen({ ...acabado, guardado: [15, 10] })[2]).toBe(false);
    expect(
      seCumplen({ ...acabado, registros: acabado.registros.map(() => ({ valor: 1, listo: true })) })[2],
    ).toBe(false);
  });
});

describe('con un solo multiplicador, quitar esperas puede salir caro', () => {
  const pone = (dato: number): Instruccion => ({
    texto: `mov rax, ${dato}`,
    operacion: 'pone',
    destino: 'rax',
    lee: [],
    dato,
  });
  const cuadrado = (nombre: string): Instruccion => ({
    texto: `imul ${nombre}, ${nombre}`,
    operacion: 'multiplica',
    destino: nombre,
    lee: [nombre, nombre],
    dato: 0,
  });
  const programa = [pone(3), pone(7), cuadrado('rax'), cuadrado('rcx'), cuadrado('rcx')];
  const valores = [
    ['rax', 1],
    ['rcx', 2],
  ] as const;

  /** En qué ciclo empieza cada una, y en cuál acaba todo. */
  const cuando = (renombra: boolean): readonly [readonly number[], number] => {
    const estados = historia({ programa, valores, fisicos: 12, renombra, leeAntes: true });
    const empieza = programa.map(
      (_, lugar) =>
        estados.find(({ instrucciones }) => instrucciones[lugar]?.fase === 'en-marcha')?.ciclo ?? 0,
    );
    return [empieza, estados.at(-1)?.ciclo ?? 0];
  };

  test('sin renombrar, la cuarta coge el multiplicador porque la tercera llega tarde', () => {
    expect(cuando(false)).toEqual([[1, 2, 3, 2, 5], 9]);
  });

  test('al renombrar, la tercera llega a la vez, pasa por ser más antigua y se tarda uno más', () => {
    expect(cuando(true)).toEqual([[1, 1, 2, 3, 6], 10]);
  });
});
