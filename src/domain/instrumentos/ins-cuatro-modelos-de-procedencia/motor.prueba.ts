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
      'La aceptan Solo direcciones, PNVI simple, PNVI-ae-udi. En PVI, la dirección de `r` cae fuera de la memoria de la que viene.',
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

describe('lo que cuenta', () => {
  it('cuando nadie se queja, lo dice, y avisa de lo que se expone', () => {
    expect(relato('p = &x\na = p')).toEqual([
      '`p = &x;` no rompe ninguna regla.',
      '`a = (uintptr_t)p;` no rompe ninguna regla. Con PNVI-ae-udi, además, la memoria de `x` queda expuesta.',
    ]);
  });

  it('agrupa a los modelos que se quejan de lo mismo y nombra a los que siguen', () => {
    expect(relato('p = &x\np = p + 1\n*p = 11').at(-1)).toBe(
      '`*p = 11;` es comportamiento indefinido. Con PVI, PNVI simple y PNVI-ae-udi, la dirección de `p` cae fuera de la memoria de la que viene. Sigue definido con Solo direcciones.',
    );
  });

  it('da un motivo a cada uno si no es el mismo', () => {
    const texto = relato('q = &y\na = 0x1008\nr = a\n*r = 1').at(-1);
    expect(texto).toContain('Con Solo direcciones, en la dirección de `r` no empieza ninguna variable.');
    expect(texto).toContain('Con PVI, PNVI simple y PNVI-ae-udi, `r` no viene de ninguna memoria.');
    expect(texto).not.toContain('Sigue definido');
  });

  it('cuando ya no queda ninguno, tampoco hay nada que contar', () => {
    expect(relato('*p = 1\np = &x')).toEqual([
      '`*p = 1;` es comportamiento indefinido. Con Solo direcciones, PVI, PNVI simple y PNVI-ae-udi, `p` no tiene ningún valor todavía.',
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
    expect([enHexadecimal(0x1004), enHexadecimal(-4)]).toEqual(['0x1004', '−0x4']);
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
