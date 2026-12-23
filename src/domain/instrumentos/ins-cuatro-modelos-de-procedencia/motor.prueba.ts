import { describe, expect, it } from 'vitest';
import { historiaPropia } from '../../laboratorios/nucleo/historias.ts';
import instrumento, { mesaDeLosCuatroModelos } from './instrumento.ts';
import { MODELOS } from './modelos.ts';
import { enC, enHexadecimal, porQueFalla } from './motor.ts';
import { leerPrograma } from './programa.ts';

const { motor, escenarios, ficha } = mesaDeLosCuatroModelos;
const escena = (id: string) => {
  const encontrada = escenarios.find((candidata) => candidata.id === id);
  if (encontrada === undefined) throw new Error(`No hay escena «${id}»`);
  return encontrada;
};
const historiaDe = (escenario: ReturnType<typeof escena>) => {
  const historia = historiaPropia(motor, escenario, 100);
  if (historia === null) throw new Error(`«${escenario.id}» no termina`);
  return historia;
};
const definidos = (id: string) => {
  const { estado } = historiaDe(escena(id));
  return MODELOS.filter((modelo) => estado.modelos[modelo].falta === null);
};
const instrucciones = (texto: string) => {
  const programa = leerPrograma(texto);
  if ('error' in programa) throw new Error(programa.error);
  return programa.instrucciones;
};
/** Lo que se cuenta al ejecutar cada renglón de un programa. */
const relato = (texto: string): readonly string[] => {
  let estado = motor.iniciar({ programa: [] });
  return instrucciones(texto).map((instruccion) => {
    const paso = motor.reducir(estado, instruccion);
    estado = paso.estado;
    return paso.sucesos.map((suceso) => motor.narrar(suceso).texto).join(' ');
  });
};
const tras = (texto: string) =>
  instrucciones(texto).reduce(
    (estado, instruccion) => motor.reducir(estado, instruccion).estado,
    motor.iniciar({ programa: [] }),
  );

describe('las escenas', () => {
  it('todas terminan dentro de su horizonte', () => {
    for (const escenario of escenarios) expect(historiaDe(escenario).terminada).toBe(true);
  });

  it.each([
    ['por-enteros', ['concreto', 'pnvi-simple', 'pnvi-ae-udi']],
    ['vecino', ['concreto']],
    ['el-final-y-el-principio', ['concreto']],
    ['xor', ['concreto', 'pnvi-simple', 'pnvi-ae-udi']],
    ['adivinar', ['concreto', 'pnvi-simple']],
    ['marca', [...MODELOS]],
  ])('en «%s» lo aceptan %j', (id, aceptan) => {
    expect(definidos(id)).toEqual(aceptan);
  });

  it('las predicciones se calculan con el final', () => {
    const { prediccion } = escena('por-enteros');
    if (prediccion?.segun !== 'esta-historia') throw new Error('Falta la predicción');
    const { estado } = historiaDe(escena('por-enteros'));
    const final = [{ estado, terminada: true }] as const;
    expect(prediccion.opciones[prediccion.correcta(final)]).toBe('Tres');
    expect(prediccion.explicacion(final)).toBe(
      'La aceptan el modelo de direcciones, PNVI simple y PNVI-ae-udi. En PVI, la dirección de `r` cae fuera de la memoria de la que viene.',
    );
    const vacio = [{ estado: motor.iniciar({ programa: [] }), terminada: true }] as const;
    expect(prediccion.explicacion(vacio)).toContain('En PVI, también.');
  });

  it('después de escribir por `r`, no se le puede restar uno', () => {
    const { prediccion } = escena('el-final-y-el-principio');
    if (prediccion?.segun !== 'esta-historia') throw new Error('Falta la predicción');
    const { estado } = historiaDe(escena('el-final-y-el-principio'));
    const final = [{ estado, terminada: true }] as const;
    expect(prediccion.opciones[prediccion.correcta(final)]).toBe('No');
    expect(prediccion.explicacion(final)).toBe(
      'Con la escritura se decidió que `r` era de `y`. Al restarle uno, la cuenta se sale de la memoria de la que viene `r`.',
    );
    const vacio = [{ estado: motor.iniciar({ programa: [] }), terminada: true }] as const;
    expect(prediccion.correcta(vacio)).toBe(0);
    expect(prediccion.explicacion(vacio)).toContain('vale');
  });
});

describe('las piezas', () => {
  it('todas las que nombra se pueden examinar, y sus partes y relaciones también', () => {
    for (const escenario of escenarios) {
      const { estado } = historiaDe(escenario);
      const pendientes = [...motor.piezas(estado)];
      const vistas = new Set<string>();
      for (const id of pendientes) {
        const pieza = motor.examinar(estado, id);
        if (pieza === null) throw new Error(`No se puede examinar «${id}»`);
        expect(pieza.id).toBe(id);
        vistas.add(id);
        for (const parte of pieza.partes) {
          expect(motor.examinar(estado, parte)?.padre).toBe(id);
          pendientes.push(parte);
        }
      }
      for (const id of vistas)
        for (const { hacia } of motor.examinar(estado, id)?.relaciones ?? []) expect(vistas).toContain(hacia);
    }
  });

  const POR_ENTEROS = 'p = &x\np = p + 1\na = p\nq = &y\nb = q\nr = a';

  it.each([
    ['concreto-p', '0x1004'],
    ['por-los-enteros-a', '0x1004, de x'],
    ['pnvi-simple-a', '0x1004'],
    ['pnvi-simple-r', '0x1004, de y'],
    ['pnvi-ae-udi-r', '0x1004, de x o de y'],
    ['pnvi-ae-udi-expuestas', 'x y y'],
    ['pnvi-ae-udi-x', '1'],
    ['modelo-pnvi-ae-udi', 'definido'],
  ])('%s vale «%s» después del rodeo', (id, valor) => {
    expect(motor.examinar(tras(POR_ENTEROS), id)?.valor).toBe(valor);
  });

  it('un puntero dudoso se relaciona con las dos memorias', () => {
    const relaciones = motor.examinar(tras(POR_ENTEROS), 'pnvi-ae-udi-r')?.relaciones ?? [];
    expect(relaciones.map(({ tipo, hacia }) => `${tipo} ${hacia}`)).toEqual([
      'apunta pnvi-ae-udi-y',
      'necesita pnvi-ae-udi-x',
      'necesita pnvi-ae-udi-y',
    ]);
    expect(relaciones[1]?.explicacion).toContain('sin decidir');
    expect(motor.examinar(tras('p = &x'), 'pnvi-ae-udi-p')?.relaciones[1]?.explicacion).toBe(
      'Viene de esta memoria.',
    );
  });

  it('un número que no encuentra a nadie sale de nadie, y no apunta a ninguna variable', () => {
    const pieza = motor.examinar(tras('a = 0x1008\nr = a'), 'pnvi-ae-udi-r');
    expect([pieza?.valor, pieza?.relaciones]).toEqual(['0x1008, de nadie', []]);
  });

  it('una dirección anterior a las dos variables no apunta a ninguna', () => {
    expect(motor.examinar(tras('a = 4\nr = a'), 'concreto-r')?.relaciones).toEqual([]);
  });

  it('un puntero lleva a su término, y un entero dice si recuerda de dónde salió', () => {
    const estado = tras(POR_ENTEROS);
    expect(motor.examinar(estado, 'concreto-p')?.termino).toBe('puntero');
    expect(motor.examinar(estado, 'concreto-a')?.termino).toBeUndefined();
    expect(motor.examinar(estado, 'por-los-enteros-a')?.explicacion).toContain('recuerda de qué memoria');
    expect(motor.examinar(estado, 'pnvi-simple-a')?.explicacion).toContain('No recuerda');
  });

  it('cada modelo tiene como partes lo que ya tiene valor', () => {
    const estado = tras(POR_ENTEROS);
    const partes = (modelo: string) =>
      motor
        .examinar(estado, `modelo-${modelo}`)
        ?.partes.map((id) => id.slice(modelo.length + 1))
        .join(' ');
    expect(partes('concreto')).toBe('x y p q r a b');
    expect(partes('pnvi-ae-udi')).toBe('x y p q r a b expuestas');
  });

  it('las piezas que no existen son null', () => {
    const estado = tras('p = &x');
    for (const id of ['nada', 'concreto-q', 'concreto-a', 'concreto-expuestas', 'pnvi-ae-udi-z'])
      expect(motor.examinar(estado, id)).toBeNull();
    expect(motor.examinar(estado, 'pnvi-ae-udi-expuestas')?.valor).toBe('ninguna');
  });

  it('un modelo que se ha parado dice por qué', () => {
    expect(motor.examinar(tras('p = &x\np = p + 1\n*p = 11'), 'modelo-por-los-enteros')?.valor).toBe(
      'indefinido: la dirección de `p` cae fuera de la memoria de la que viene',
    );
  });
});

describe('lo que se comprueba en cada paso', () => {
  const [mismaMemoria, mismaFalta] = motor.invariantes;
  if (mismaMemoria === undefined || mismaFalta === undefined) throw new Error('Faltan invariantes');
  const estado = tras('p = &x\n*p = 11');
  const { modelos } = estado;
  const falta = { clase: 'fuera', nombre: 'p' } as const;

  it('se cumple con lo que ejecuta el instrumento', () => {
    expect([mismaMemoria.seCumple(estado), mismaFalta.seCumple(estado)]).toEqual([true, true]);
  });

  it('un modelo que acepta el programa no puede dejar otra memoria', () => {
    const otra = { ...modelos['pnvi-simple'], memoria: { x: 9, y: 2 } };
    expect(mismaMemoria.seCumple({ ...estado, modelos: { ...modelos, 'pnvi-simple': otra } })).toBe(false);
  });

  it('ni aceptar lo que no acepta el de las direcciones', () => {
    const parado = { ...modelos.concreto, falta };
    expect(mismaMemoria.seCumple({ ...estado, modelos: { ...modelos, concreto: parado } })).toBe(false);
  });

  it('sin enteros convertidos en punteros, no se puede parar uno solo de los tres', () => {
    const parado = { ...modelos['pnvi-simple'], falta };
    const roto = { ...estado, modelos: { ...modelos, 'pnvi-simple': parado } };
    expect(mismaFalta.seCumple(roto)).toBe(false);
    expect(mismaFalta.seCumple({ ...roto, hechas: instrucciones('r = a') })).toBe(true);
  });
});

describe('lo que cuenta', () => {
  it('cuando nadie se queja, lo dice, y avisa de lo que se expone', () => {
    expect(relato('p = &x\na = p')).toEqual([
      '`p = &x;` no rompe ninguna regla.',
      '`a = (uintptr_t)p;` no rompe ninguna regla. En PNVI-ae-udi, además, la memoria de `x` queda expuesta.',
    ]);
  });

  it('agrupa a los modelos que se quejan de lo mismo y nombra a los que siguen', () => {
    expect(relato('p = &x\np = p + 1\n*p = 11').at(-1)).toBe(
      '`*p = 11;` es comportamiento indefinido en PVI, PNVI simple y PNVI-ae-udi: la dirección de `p` cae fuera de la memoria de la que viene. Solo lo acepta el modelo de direcciones.',
    );
  });

  it('da un motivo a cada uno si no es el mismo', () => {
    expect(relato('q = &y\na = 0x1008\nr = a\n*r = 1').at(-1)).toBe(
      '`*r = 1;` es comportamiento indefinido en el modelo de direcciones: en la dirección de `r` no empieza ninguna variable. En PVI, PNVI simple y PNVI-ae-udi, `r` no viene de ninguna memoria.',
    );
  });

  it('no repite lo que ya había contado', () => {
    expect(relato('p = &x\np = p + 1\n*p = 11\nq = &x').at(-1)).toBe(
      '`q = &x;` solo lo ejecuta el modelo de direcciones, y no rompe ninguna regla.',
    );
    expect(relato('p = &x\na = p\nb = p').at(-1)).toBe('`b = (uintptr_t)p;` no rompe ninguna regla.');
  });

  it('dice cuándo un puntero queda entre dos memorias y cuándo se decide', () => {
    const entreDos = 'p = &x\np = p + 1\na = p\nq = &y\nb = q\nr = a';
    expect(relato(entreDos).at(-1)).toBe(
      '`r = (int *)a;` no rompe ninguna regla. En PNVI-ae-udi, `r` puede ser de `x` o de `y`. Se decidirá al usarlo.',
    );
    expect(relato(`${entreDos}\n*r = 11`).at(-1)).toMatch(
      /En PNVI-ae-udi queda decidido que `r` es de `y`\.$/u,
    );
    expect(relato(`${entreDos}\ns = r + 0`).at(-1)).toContain('`s` puede ser de `x` o de `y`');
    expect(relato(`${entreDos}\ns = r + 0\nr = r - 1`).at(-1)).toMatch(/que `r` y `s` son de `x`\.$/u);
    expect(relato(`${entreDos}\n*r = 11\nlee *r`).at(-1)).not.toContain('decidido');
  });

  it('dice lo que se lee, y quién ha llegado hasta ahí', () => {
    expect(relato('p = &x\nlee *p').at(-1)).toBe('`printf("%d\\n", *p);` imprime 1 en los cuatro modelos.');
    const vecino = 'p = &x\np = p + 1\nq = &y\n*p = 11\nlee *q';
    expect(relato(vecino).at(-1)).toBe(
      '`printf("%d\\n", *q);` solo lo ejecuta el modelo de direcciones, e imprime 11.',
    );
    expect(motor.examinar(tras(vecino), 'modelo-concreto')?.valor).toBe('definido, y ha leído 11');
    const porEnteros = 'p = &x\np = p + 1\na = p\nq = &y\nb = q\nr = a\n*r = 11\nlee *q';
    expect(relato(porEnteros).at(-1)).toContain(
      'lo ejecutan el modelo de direcciones, PNVI simple y PNVI-ae-udi, e imprime 11.',
    );
  });

  it('cuando ya no queda ninguno, tampoco hay nada que contar', () => {
    expect(relato('*p = 1\np = &x')).toEqual([
      '`*p = 1;` es comportamiento indefinido en los cuatro modelos: `p` no tiene ningún valor todavía.',
      '`p = &x;` ya no lo ejecuta ningún modelo. Todos habían dejado de responder del programa.',
    ]);
  });

  it('cita las piezas que han cambiado y ninguna más', () => {
    const [primera, segunda] = instrucciones('p = &x\n*p = 11');
    if (primera === undefined || segunda === undefined) throw new Error('Faltan instrucciones');
    const { estado } = motor.reducir(motor.iniciar({ programa: [] }), primera);
    const { sucesos } = motor.reducir(estado, segunda);
    expect(sucesos.flatMap((suceso) => motor.narrar(suceso).piezas ?? [])).toEqual(
      MODELOS.map((modelo) => `${modelo}-x`),
    );
    const [lectura] = instrucciones('*q = 1');
    if (lectura === undefined) throw new Error('Falta la instrucción');
    const parada = motor.reducir(estado, lectura);
    expect(parada.sucesos.flatMap((suceso) => motor.narrar(suceso).piezas ?? [])).toEqual(
      MODELOS.map((modelo) => `modelo-${modelo}`),
    );
  });

  it('cada falta tiene su frase', () => {
    expect(porQueFalla({ clase: 'mal-alineado', nombre: 'r' })).toBe(
      'la dirección de `r` no es múltiplo de cuatro',
    );
  });

  it('escribe las conversiones como en C', () => {
    expect(instrucciones('p = &x\na = p\nr = a\n*r = 11\nlee *r').map(enC)).toEqual([
      'p = &x;',
      'a = (uintptr_t)p;',
      'r = (int *)a;',
      '*r = 11;',
      'printf("%d\\n", *r);',
    ]);
    expect([0x1004, 0, -4].map(enHexadecimal)).toEqual(['0x1004', '0x0', '−0x4']);
  });

  it('salirse del guion lo deja de lado', () => {
    const inicial = motor.iniciar(escena('vecino').configuracion);
    const [primera] = inicial.guion;
    const [otra] = instrucciones('q = &x');
    if (primera === undefined || otra === undefined) throw new Error('Faltan instrucciones');
    expect(motor.reducir(inicial, primera).estado.guion).toHaveLength(4);
    expect(motor.siguiente(motor.reducir(inicial, otra).estado)).toBeNull();
    expect(motor.describir(otra, inicial)).toBe('Ejecuta `q = &x;`');
  });

  it('se registra con su ficha', () => {
    expect(instrumento.ficha).toBe(ficha);
    expect(instrumento.usar(({ motor: { id } }) => id)).toBe('ins-cuatro-modelos-de-procedencia');
  });
});
