import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { casos } from '#dominio/compartido/_pruebas/casos.ts';
import { fraseDe } from './_pruebas/frases.ts';
import { escribirPiezas, revisarMotor } from './_pruebas/revisar-motor.ts';
import { analizar } from './analisis.ts';
import type { AccionDeGuion, MotorDeGuion } from './guion.ts';
import { partirEnFichas } from './lexico.ts';
import { motorDeNombres } from './motor-de-nombres.ts';
import { motorDeTipos } from './motor-de-tipos.ts';
import { motorLexico } from './motor-lexico.ts';
import { motorDescensoRecursivo, motorPratt } from './motor-sintactico.ts';
import { FUERZAS_DE_L } from './pratt.ts';
import { CONTADOR, REGLAS } from './programas.ts';

const LEXICO = 'si  y sinónimo # nota\n<= 2.5 + 7 "a\\n" @ -';
const LECTURA = 'fn f(a: Ent) { si a < 2 * 3 {} b(; c = 1 }';
const NOMBRES = `fn f(a: Ent) {
  var n = a;
  sea g = fn() { sea h = fn() { n = RADIO; abs(zz); }; };
}`;
const TIPOS = 'sea a = 1 + 2.0; fn f(b: Ent) -> Num { var c = -b; devuelve c; }';

/** El relato de una historia y las piezas que quedan en los pasos que se piden. */
function contar<C, E, A, S>(
  motor: Parameters<typeof revisarMotor<C, E, A, S>>[0],
  configuracion: C,
  ...pasos: readonly number[]
): string {
  const { relato, estados, defectos } = revisarMotor(motor, configuracion);
  expect(defectos).toEqual([]);
  const fotos = pasos.map((paso) => {
    const estado = estados.at(paso);
    return estado === undefined
      ? ''
      : `\n--- ${paso === -1 ? 'Al final' : `Tras el paso ${paso}`}\n${escribirPiezas(motor, estado)}`;
  });
  return `${relato.join('\n')}\n${fotos.join('\n')}\n`;
}

describe('los motores cuentan lo que hace cada etapa', () => {
  it('el léxico', async () => {
    const historia = contar(motorLexico, { fuente: LEXICO }, 1, 2, 5, -1);
    await expect(historia).toMatchFileSnapshot('_pruebas/historias/lexico.txt');
  });

  it('el descenso recursivo', async () => {
    const historia = contar(motorDescensoRecursivo, { fuente: LECTURA }, 28, -1);
    await expect(historia).toMatchFileSnapshot('_pruebas/historias/descenso-recursivo.txt');
  });

  it('el descenso recursivo, con las demás construcciones', async () => {
    const fuente = `estructura P { x: Num }
regla r(p: Particula, dt: Num) -> Particula { para i en 0..1 { devuelve p; } devuelve p con { x: dt }; }`;
    const { relato, defectos } = revisarMotor(motorDescensoRecursivo, { fuente });
    expect(defectos).toEqual([]);
    const abre = relato.filter((linea) => linea.startsWith('Entrar'));
    await expect(`${abre.join('\n')}\n`).toMatchFileSnapshot('_pruebas/historias/construcciones.txt');
  });

  it('Pratt', async () => {
    const historia = contar(motorPratt, { fuente: '-a.b * (2 + 3) < f(1) y no c' }, 12, -1);
    await expect(historia).toMatchFileSnapshot('_pruebas/historias/pratt.txt');
  });

  it('el resolutor de nombres', async () => {
    const historia = contar(motorDeNombres, { fuente: NOMBRES }, 21, -1);
    await expect(historia).toMatchFileSnapshot('_pruebas/historias/nombres.txt');
  });

  it('el comprobador de tipos', async () => {
    const historia = contar(motorDeTipos, { fuente: TIPOS }, 12, -1);
    await expect(historia).toMatchFileSnapshot('_pruebas/historias/tipos.txt');
  });
});

describe('los motores acaban igual que la etapa de una vez', () => {
  const ROTOS = 'sea a = 1 @ 2;\nfn f() {\n  escribe{"a"};\n  var b = [1];\n} }';
  it.each([CONTADOR, REGLAS, LECTURA, LEXICO, NOMBRES, TIPOS, ROTOS, ''])('con el programa %#', (fuente) => {
    const { errores: todos, nombres, tipos } = analizar(fuente);
    const lexico = revisarMotor(motorLexico, { fuente });
    expect(lexico.defectos).toEqual([]);
    const { texto, fichas, errores: deLexico } = partirEnFichas(fuente);
    expect(lexico.estados.at(-1)).toMatchObject({ texto, fichas, errores: deLexico });

    const lectura = revisarMotor(motorDescensoRecursivo, { fuente });
    expect(lectura.defectos).toEqual([]);
    expect(lectura.estados.at(-1)?.vista.pila).toEqual([]);

    const deNombres = revisarMotor(motorDeNombres, { fuente });
    expect(deNombres.defectos).toEqual([]);
    const deTipos = revisarMotor(motorDeTipos, { fuente });
    expect(deTipos.defectos).toEqual([]);
    if (nombres === null || tipos === null) {
      expect(deNombres.relato).toEqual([]);
      expect(deTipos.relato).toEqual([]);
      // Todos enseñan la misma lista: sin los rebotes de los errores de léxico y en el orden del texto.
      for (const { estados } of [lectura, deNombres, deTipos]) {
        expect(estados.at(-1)?.vista.errores).toEqual(todos);
      }
      return;
    }
    const simbolos = deNombres.estados.at(-1)?.vista.cerrados.flatMap((ambito) => ambito.simbolos) ?? [];
    expect(simbolos.toSorted((a, b) => a.id - b.id)).toEqual(Array.from(nombres.simbolos.values()));
    const errores = deTipos.estados.at(-1)?.vista.errores ?? [];
    expect(errores.map(({ codigo }) => codigo).sort()).toEqual(todos.map(({ codigo }) => codigo).sort());
  });
});

describe('las acciones', () => {
  const avanzar = (acciones: readonly AccionDeGuion[], fuente = LECTURA): string[] => {
    let estado = motorDescensoRecursivo.iniciar({ fuente });
    return acciones.map((accion) => {
      const anuncio = motorDescensoRecursivo.describir(accion, estado);
      ({ estado } = motorDescensoRecursivo.reducir(estado, accion));
      const { vista, hechos, guion } = estado;
      return `${anuncio} | ${vista.pila.map(({ regla }) => regla).join(' ')} | ${hechos === guion.length}`;
    });
  };

  it('`salir` termina lo último que se ha abierto', () => {
    expect(
      avanzar(['paso', 'paso', 'paso', 'paso', 'paso', 'salir', 'salir', 'salir', 'paso'], 'fn f(a: Ent) {}'),
    ).toEqual([
      'Entrar a leer el programa | programa | false',
      'Entrar a leer una función | programa funcion | false',
      'Tomar `fn` | programa funcion | false',
      'Tomar `f` | programa funcion | false',
      'Entrar a leer los parámetros y el resultado | programa funcion firma | false',
      'Seguir hasta acabar con los parámetros y el resultado | programa funcion | false',
      'Seguir hasta acabar con una función | programa | false',
      'Seguir hasta acabar con el programa |  | true',
      'No queda nada por hacer |  | true',
    ]);
    expect(avanzar(['salir', 'salir'], 'fn f() {}')).toEqual([
      'Seguir hasta el final |  | true',
      'No queda nada por hacer |  | true',
    ]);
  });

  it('`salir` acaba también un trozo por comprobar, con lo que lleve dentro', () => {
    let estado = motorDeTipos.iniciar({ fuente: 'sea a = 1 + 2 * 3; sea b = 4;' });
    while (estado.vista.esperan.length < 2) ({ estado } = motorDeTipos.reducir(estado, 'paso'));
    const relato = (['salir', 'paso', 'salir', 'salir', 'salir'] as const).map((accion) => {
      const anuncio = motorDeTipos.describir(accion, estado);
      ({ estado } = motorDeTipos.reducir(estado, accion));
      return `${anuncio} | ${estado.vista.esperan.map(({ trozo }) => trozo).join(' > ')}`;
    });
    expect(relato).toMatchInlineSnapshot(`
      [
        "Seguir hasta acabar con \`1 + 2 * 3\` | sea a = 1 + 2 * 3;",
        "Apuntar el tipo de \`a\` | sea a = 1 + 2 * 3;",
        "Seguir hasta acabar con \`sea a = 1 + 2 * 3;\` | ",
        "Seguir hasta el final | ",
        "No queda nada por hacer | ",
      ]
    `);
  });

  it('los trozos largos se citan cortados y en una sola línea', () => {
    const citado = (valor: string): string | undefined =>
      motorDeTipos
        .iniciar({ fuente: `sea a = ${valor};` })
        .guion.flatMap((suceso) =>
          suceso.tipo === 'entra' && suceso.trozo.startsWith('"') ? [suceso.trozo] : [],
        )[0];
    expect(citado(`"${'x'.repeat(38)}"`)).toBe(`"${'x'.repeat(38)}"`);
    expect(citado(`"${'x'.repeat(39)}"`)).toBe(`"${'x'.repeat(38)}…`);
    const { guion } = motorDeTipos.iniciar({ fuente: 'sea a = 1 +\n    2;' });
    expect(guion.flatMap((suceso) => (suceso.tipo === 'entra' ? [suceso.trozo] : []))).toContain('1 + 2');
  });

  it('un programa mal escrito enseña sus errores en los motores que necesitan el árbol entero', () => {
    for (const motor of [motorDeNombres, motorDeTipos]) {
      expect(motor.iniciar({ fuente: 'sea a = ;' }).vista.errores.map(({ codigo }) => codigo)).toEqual([
        'falta-expresion',
      ]);
    }
  });

  it('una pieza con un número mal escrito no existe', () => {
    const { estado } = motorDescensoRecursivo.reducir(
      motorDescensoRecursivo.iniciar({ fuente: 'sea a = 1;' }),
      'salir',
    );
    for (const id of [`ficha-${estado.vista.lugar}`, 'nodo-1'])
      expect(motorDescensoRecursivo.examinar(estado, id)?.id).toBe(id);
    for (const id of ['ficha-00', 'ficha-', 'ficha-1x', 'ficha-x1', 'ficha', 'nodo-01']) {
      expect(motorDescensoRecursivo.examinar(estado, id)).toBeNull();
    }
  });

  it('al acabar dejan el estado como está y lo dicen', () => {
    const acabar = <C, V, S>(motor: MotorDeGuion<C, V, S>, configuracion: C): void => {
      const { estado } = motor.reducir(motor.iniciar(configuracion), 'salir');
      const despues = motor.reducir(estado, 'paso');
      expect(despues.estado).toBe(estado);
      expect(despues.sucesos.map((suceso) => motor.narrar(suceso).texto)).toEqual([
        'Ya ha terminado: no queda nada por hacer.',
      ]);
    };
    acabar(motorDescensoRecursivo, { fuente: '' });
    acabar(motorDeNombres, { fuente: '' });
    acabar(motorDeTipos, { fuente: '' });
    const { estado } = motorLexico.reducir(motorLexico.iniciar({ fuente: '' }), 'paso');
    const { sucesos } = motorLexico.reducir(estado, 'paso');
    expect(sucesos.map((suceso) => motorLexico.narrar(suceso).texto)).toEqual([
      'El programa ya está partido entero.',
    ]);
    expect(motorLexico.describir('paso', estado)).toBe('No queda nada por leer');
  });
});

describe('Pratt con otra tabla', () => {
  it('hace otro árbol', () => {
    const suma = { fuerza: 75, asociatividad: 'izquierda' } as const;
    const fuerzas = { ...FUERZAS_DE_L, infijos: { ...FUERZAS_DE_L.infijos, '+': suma } };
    const raiz = (configuracion: Parameters<typeof motorPratt.iniciar>[0]): string | undefined => {
      const { vista } = revisarMotor(motorPratt, configuracion).estados.at(-1) ?? {};
      return vista?.nodos.at(-1)?.rotulo;
    };
    expect(raiz({ fuente: '1 + 2 * 3' })).toBe('+');
    expect(raiz({ fuente: '1 + 2 * 3', fuerzas })).toBe('*');
  });

  it('avisa si sobra algo detrás de la expresión', () => {
    const errores = (fuente: string): readonly string[] =>
      revisarMotor(motorPratt, { fuente })
        .estados.at(-1)
        ?.vista.errores.map(({ codigo }) => codigo) ?? [];
    expect(errores('1 + 2')).toEqual([]);
    expect(errores('1 2')).toEqual(['dos-valores-seguidos']);
    expect(errores('1)')).toEqual(['cierre-de-mas']);
    expect(errores('1 +')).toEqual(['falta-expresion']);
    expect(errores('')).toEqual(['falta-expresion']);
  });
});

describe('los invariantes notan un estado estropeado', () => {
  const rotos = <E>(
    {
      invariantes,
    }: { readonly invariantes: readonly { nombre: string; seCumple: (estado: E) => boolean }[] },
    estado: E,
  ): readonly string[] => invariantes.filter(({ seCumple }) => !seCumple(estado)).map(({ nombre }) => nombre);

  it('del léxico', () => {
    const estado = revisarMotor(motorLexico, { fuente: 'a\nb c' }).estados.at(-1);
    if (estado === undefined) throw new Error('sin estados');
    const { cursor, fichas } = estado;
    expect(rotos(motorLexico, { ...estado, cursor: { ...cursor, linea: 1 } })).toEqual([
      'el cursor está donde sale de contar el texto leído',
    ]);
    expect(rotos(motorLexico, { ...estado, cursor: { ...cursor, desplazamiento: 9 } })).toHaveLength(1);
    expect(rotos(motorLexico, { ...estado, fichas: fichas.toReversed() })).toEqual([
      'las fichas van en orden y no se pisan',
    ]);
    expect(rotos(motorLexico, { ...estado, texto: 'x\nb c' })).toEqual([
      'cada ficha guarda el trozo de texto que ocupa',
    ]);
  });

  it('del sintáctico', () => {
    const estado = revisarMotor(motorPratt, { fuente: '1 + 2' }).estados.at(-1);
    if (estado === undefined) throw new Error('sin estados');
    const { vista } = estado;
    const con = (cambios: Partial<typeof vista>): readonly string[] =>
      rotos(motorPratt, { ...estado, vista: { ...vista, ...cambios } });
    expect(con({ nodos: vista.nodos.toReversed() })).toEqual(['cada nodo se hace después que sus hijos']);
    expect(con({ sueltos: [] })).toEqual(['los nodos sueltos son los que no tienen padre']);
    expect(con({ sueltos: [1] })).toEqual(['los nodos sueltos son los que no tienen padre']);
    expect(con({ pila: [{ numero: 0, regla: 'si', desde: 9, minimo: null }] })).toEqual([
      'las reglas abiertas no empiezan después de donde se está leyendo',
    ]);
    expect(rotos(motorPratt, { ...estado, hechos: -1 })).toEqual([
      'nunca se han dado más pasos de los que hay',
    ]);
    expect(rotos(motorPratt, { ...estado, hechos: 999 })).toEqual([
      'nunca se han dado más pasos de los que hay',
    ]);
  });

  it('de los nombres', () => {
    const estado = revisarMotor(motorDeNombres, { fuente: CONTADOR }).estados.at(-1);
    if (estado === undefined) throw new Error('sin estados');
    const { vista } = estado;
    expect(rotos(motorDeNombres, { ...estado, vista: { ...vista, capturas: [] } })).toEqual([
      'lo que captura una función está marcado como capturado',
    ]);
    const { cerrados } = vista;
    expect(
      rotos(motorDeNombres, { ...estado, vista: { ...vista, cerrados: [...cerrados, ...cerrados] } }),
    ).toEqual(['cada símbolo está en un solo ámbito']);
  });

  it('de los tipos', () => {
    const estado = revisarMotor(motorDeTipos, { fuente: 'sea a = 1 + 2;' }).estados.at(-1);
    if (estado === undefined) throw new Error('sin estados');
    const { vista } = estado;
    const { juicios } = vista;
    const con = (cambios: Partial<typeof vista>): readonly string[] =>
      rotos(motorDeTipos, { ...estado, vista: { ...vista, ...cambios } });
    expect(con({ juicios: [...juicios, ...juicios] })).toEqual(['un nodo se juzga una sola vez']);
    expect(con({ juicios: juicios.map((juicio) => ({ ...juicio, seSostiene: false })) })).toEqual([
      'un juicio se sostiene si se cumplen todas sus premisas',
    ]);
    expect(con({ esperan: juicios.map(({ nodo, trozo }) => ({ nodo, trozo })) })).toEqual([
      'nada espera por un trozo que ya se ha juzgado',
    ]);
  });
});

describe('con cualquier programa', () => {
  const programa = fraseDe('programa').filter((lexemas) => lexemas.length < 60);

  test.prop([programa, fc.infiniteStream(fc.boolean())], { numRuns: casos(40) })(
    'los motores cumplen el contrato, vaya como vaya el lector',
    (lexemas, monedas) => {
      const fuente = lexemas.join(' ');
      const elegir = (): AccionDeGuion => (monedas.next().value === true ? 'salir' : 'paso');
      expect(revisarMotor(motorLexico, { fuente }).defectos).toEqual([]);
      expect(revisarMotor(motorDescensoRecursivo, { fuente }, elegir).defectos).toEqual([]);
      expect(revisarMotor(motorDeNombres, { fuente }, elegir).defectos).toEqual([]);
      expect(revisarMotor(motorDeTipos, { fuente }, elegir).defectos).toEqual([]);
    },
  );
});
