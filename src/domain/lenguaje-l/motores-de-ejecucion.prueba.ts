import { test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { cinta, particula } from './_pruebas/arbitrarios.ts';
import { comprobar } from './_pruebas/implementaciones.ts';
import { programaDe } from './_pruebas/programas-al-azar.ts';
import { escribirPiezas, revisarMotor } from './_pruebas/revisar-motor.ts';
import type { EstadoDeNucleo } from './a-pasos.ts';
import { CONDICIONES, ejecutar, moverParticulas, type Particula } from './anfitrion.ts';
import { interpretar } from './interprete.ts';
import { motorDeInterprete } from './motor-de-interprete.ts';
import { motorDeMaquina } from './motor-de-maquina.ts';
import type {
  AccionDeEjecucion,
  ConfiguracionDeEjecucion,
  EstadoDeEjecucion,
  MotorDeEjecucion,
} from './motor-de-ejecucion.ts';
import * as PROGRAMAS from './programas.ts';

const HISTORIA = `sea dos = 1 + 1;
fn contador() -> fn() -> Ent {
  var n = 0;
  devuelve fn() -> Ent { n = n + dos; devuelve n; };
}
fn principal() {
  sea c = contador();
  para i en 0..2 { si i == 0 o falso { c(); } sino { escribe(texto(c())); } }
}
`;
const PARTICULA: Particula = { id: 7n, x: 10, y: 1.5, vx: 2, vy: -3, edad: 0n };
const REGLA = `estructura Golpe { vy: Num, veces: Ent }
fn frena(g: Golpe) -> Golpe { devuelve g con { vy: -g.vy * 0.9 }; }
regla suelo(p: Particula, dt: Num) -> Particula {
  si p.y > 2.0 y cierto { devuelve p; }
  sea g = frena(Golpe { veces: 1, vy: p.vy });
  devuelve p con { vy: g.vy, y: max(p.y, RADIO) };
}
`;

/** Tres reglas y un contador que comparten las dos primeras. */
const CONTADOR_COMPARTIDO = `fn cuenta() -> fn() -> Num { var n = 0.0; devuelve fn() -> Num { n = n + 1.0; devuelve n; }; }
sea siguiente = cuenta();
regla uno(p: Particula, dt: Num) -> Particula { devuelve p con { x: siguiente() }; }
regla dos(p: Particula, dt: Num) -> Particula { devuelve p con { y: siguiente() }; }
regla tres(p: Particula, dt: Num) -> Particula { devuelve p; }
`;

/** Lo que cuenta una historia y cómo quedan las piezas en algunos pasos. */
function contar<Estado, Detalle>(
  motor: MotorDeEjecucion<Estado, Detalle>,
  configuracion: ConfiguracionDeEjecucion,
  ...pasos: readonly number[]
): string {
  const { relato, estados, defectos } = revisarMotor(motor, configuracion);
  expect(defectos).toEqual([]);
  const fotos = pasos.map((paso) => {
    const estado = estados.at(paso);
    return estado === undefined ? '' : `\n--- Tras el paso ${paso}\n${escribirPiezas(motor, estado)}`;
  });
  return `${relato.join('\n')}\n${fotos.join('\n')}\n`;
}

function repetir<Estado, Detalle>(
  motor: MotorDeEjecucion<Estado, Detalle>,
  configuracion: ConfiguracionDeEjecucion,
  ...acciones: readonly AccionDeEjecucion[]
): readonly [EstadoDeEjecucion<Estado>, readonly string[]] {
  let estado = motor.iniciar(configuracion);
  const relato = acciones.flatMap((accion) => {
    const { estado: despues, sucesos } = motor.reducir(estado, accion);
    const anuncio = motor.describir(accion, estado);
    estado = despues;
    return [anuncio, ...sucesos.map((suceso) => `  ${motor.narrar(suceso).texto}`)];
  });
  return [estado, relato];
}

/** Con el presupuesto entero, un programa al azar puede dar un millón de vueltas, y paso a paso tardan. */
const CON_POCO = { ...CONDICIONES, limites: { ...CONDICIONES.limites, presupuesto: 2000 } };

describe('los motores de ejecución cuentan lo que pasa', () => {
  it('el intérprete con `principal`', async () => {
    const historia = contar(motorDeInterprete, { fuente: HISTORIA }, 24, 60, -1);
    await expect(historia).toMatchFileSnapshot('_pruebas/historias/interprete.txt');
  });

  it('la máquina con `principal`', async () => {
    const historia = contar(motorDeMaquina, { fuente: HISTORIA }, 16, 40, -1);
    await expect(historia).toMatchFileSnapshot('_pruebas/historias/maquina.txt');
  });

  it('el intérprete con una regla', async () => {
    const encargo = { clase: 'reglas', particula: PARTICULA, dt: 0.1 } as const;
    const historia = contar(motorDeInterprete, { fuente: REGLA, encargo }, -1);
    await expect(historia).toMatchFileSnapshot('_pruebas/historias/interprete-con-regla.txt');
  });

  it('la máquina con una regla', async () => {
    const encargo = { clase: 'reglas', particula: PARTICULA, dt: 0.1 } as const;
    const historia = contar(motorDeMaquina, { fuente: REGLA, encargo }, 30, -1);
    await expect(historia).toMatchFileSnapshot('_pruebas/historias/maquina-con-regla.txt');
  });
});

/** Lo mismo con los dos motores. */
function comunes<Estado extends EstadoDeNucleo, Detalle>(
  nombre: string,
  motor: MotorDeEjecucion<Estado, Detalle>,
): void {
  describe(nombre, () => {
    it.each(Object.entries(PROGRAMAS).filter(([cual]) => !cual.startsWith('PRESUPUESTO')))(
      'paso a paso, %s acaba igual que de una vez',
      (_, fuente) => {
        const { salida, fallo } = ejecutar(interpretar, comprobar(fuente));
        let estado = motor.iniciar({ fuente });
        for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
          estado = motor.reducir(estado, accion).estado;
        }
        expect([...estado.escrito, ...estado.nucleo.salida]).toEqual(salida);
        expect(estado.fallo).toEqual(fallo);
      },
    );

    test.prop([cinta, particula], { numRuns: 60 })(
      'cualquier programa deja la partícula igual que al ejecutarlo de una vez',
      (decisiones, p) => {
        const fuente = programaDe(decisiones);
        const programa = interpretar(comprobar(fuente), CON_POCO);
        const { inicio } = programa;
        const { particulas, fallos, salida, gastado } = moverParticulas(programa, [p], 0.25);
        const encargo = { clase: 'reglas', particula: p, dt: 0.25 } as const;
        let estado = motor.iniciar({ fuente, encargo, condiciones: CON_POCO });
        while (motor.siguiente(estado) !== null) estado = motor.reducir(estado, 'final').estado;
        expect(estado.particula).toEqual(particulas[0]);
        expect(estado.fallo).toEqual(inicio.fallo ?? fallos[0]?.fallo ?? null);
        expect([...estado.escrito, ...estado.nucleo.salida]).toEqual([...inicio.salida, ...salida]);
        expect(estado.gastadoAntes + estado.nucleo.gastado).toBe(inicio.gastado + gastado);
      },
    );

    it('cada regla empieza con las variables como quedaron al cargar el programa', () => {
      const encargo = { clase: 'reglas', particula: PARTICULA, dt: 0.1 } as const;
      const { relato, estados } = revisarMotor(motor, { fuente: CONTADOR_COMPARTIDO, encargo });
      const [esperada] = moverParticulas(
        interpretar(comprobar(CONTADOR_COMPARTIDO)),
        [PARTICULA],
        0.1,
      ).particulas;
      expect(esperada).toMatchObject({ x: 1, y: 1, vx: 2 });
      expect(estados.at(-1)?.particula).toEqual(esperada);
      const recogidas = relato.filter((linea) => linea.includes('recoge la partícula'));
      expect(recogidas.map((linea) => linea.includes('Vuelven a valer'))).toEqual([true, true, false]);
    });

    it('un valor enorme se cuenta en pocas letras y sin escribirlo entero', () => {
      const niveles = Array.from({ length: 40 }, (_, i) => i + 1);
      const fuente = [
        'estructura S0 { a: Ent }',
        ...niveles.map((i) => `estructura S${i} { a: S${i - 1}, b: S${i - 1} }`),
        'fn principal() {',
        '  sea s0 = S0 { a: 7 };',
        ...niveles.map((i) => `  sea s${i} = S${i} { a: s${i - 1}, b: s${i - 1} };`),
        '}',
      ].join('\n');
      const { relato } = revisarMotor(motor, { fuente });
      expect(Math.max(...relato.map(({ length }) => length))).toBeLessThan(1000);
    });

    it('avanzar de línea en línea pasa por encima de las llamadas', () => {
      const [estado, relato] = repetir(
        motor,
        {
          fuente:
            'fn f() -> Ent {\n  devuelve 1;\n}\nfn principal() {\n  sea a = f();\n  escribe(texto(a));\n}',
        },
        ...Array.from({ length: 8 }, () => 'linea' as const),
      );
      expect(relato.filter((linea) => !linea.startsWith('  '))).toEqual([
        'Apuntar la función `f`',
        'Apuntar la función `principal`',
        'Llamar a `principal`',
        ...Array.from({ length: 3 }, () => 'Seguir hasta la línea siguiente'),
        'Terminar con `principal`',
        'No queda nada por hacer',
      ]);
      expect(relato.at(-1)).toBe('  El programa ya ha terminado: no queda nada por hacer.');
      expect(estado.escrito).toEqual(['1']);
    });

    it('`final` llega al fallo y deja el estado como estaba justo antes', () => {
      const fuente = 'fn principal() {\n  escribe("a");\n  sea a = 7;\n  escribe(texto(a / 0));\n}';
      const [estado, relato] = repetir(motor, { fuente }, 'paso', 'paso', 'final', 'final');
      expect(estado.fallo).toEqual({ clase: 'division-por-cero', sitio: { linea: 4, columna: 19 } });
      expect(relato.at(-3)).toContain('Falla en la línea 4, columna 19.');
      expect(relato.at(-1)).toBe('  El programa se ha detenido por un fallo y ya no sigue.');
      expect(motor.siguiente(estado)).toBeNull();
      const cuenta = escribirPiezas(motor, estado);
      expect(cuenta).toContain('`7`');
      expect(cuenta).toContain('`0`');
    });

    it('`volver` acaba la función en la que está y se queda en la que la llamó', () => {
      const fuente =
        'fn f() -> Ent {\n  para i en 0..50 { }\n  devuelve 1;\n}\nfn principal() {\n  sea a = f();\n}';
      let estado = motor.iniciar({ fuente });
      const abiertas = (): number =>
        motor.piezas(estado).filter((id) => id.startsWith('marco-') || id.startsWith('llamada-')).length;
      while (abiertas() < 2) estado = motor.reducir(estado, 'paso').estado;
      const { estado: despues, sucesos } = motor.reducir(estado, 'volver');
      estado = despues;
      expect(abiertas()).toBe(1);
      expect(sucesos).toHaveLength(1);
      expect(estado.nucleo.gastado).toBe(52);
    });

    it('un programa con errores los enseña y no se mueve', () => {
      const estado = motor.iniciar({ fuente: 'fn principal() { 1 + 2.0; }' });
      expect(motor.siguiente(estado)).toBeNull();
      expect(motor.piezas(estado)).toEqual(['error-0']);
      expect(motor.examinar(estado, 'error-0')?.valor).toContain('`+`');
      expect(motor.reducir(estado, 'final')).toEqual({
        estado,
        sucesos: [{ tipo: 'acabado', porque: 'errores' }],
      });
    });

    it('sin presupuesto falla la propia llamada del anfitrión', () => {
      const condiciones = { ...CONDICIONES, limites: { ...CONDICIONES.limites, presupuesto: 0 } };
      const [estado, relato] = repetir(motor, { fuente: 'fn principal() { }', condiciones }, 'paso', 'paso');
      expect(estado.fallo?.clase).toBe('presupuesto-agotado');
      expect(relato.at(-1)).toContain('Falla en la línea 1, columna 4.');
    });

    it('una regla que cambia el `id` no mueve la partícula', () => {
      const fuente = 'regla r(p: Particula, dt: Num) -> Particula { devuelve p con { id: 0, x: 0.0 }; }';
      const encargo = { clase: 'reglas', particula: PARTICULA, dt: 0.1 } as const;
      const [estado] = repetir(motor, { fuente, encargo }, 'paso', 'paso', 'final', 'paso');
      expect(estado.particula).toEqual(PARTICULA);
      expect(estado.fallo).toEqual({ clase: 'id-cambiado', sitio: { linea: 1, columna: 7 } });
    });
  });
}

/** Lo que cuenta un motor de un programa sin reglas, desde que se le llama. */
const relatoDe = <Estado, Detalle>(motor: MotorDeEjecucion<Estado, Detalle>, fuente: string): string =>
  revisarMotor(motor, { fuente }).relato.join('\n');

describe('la máquina dice qué variables se van a su celda', () => {
  const EN_UN_BLOQUE = (condicion: string): string =>
    `fn principal() { si cierto { sea i = 7; si ${condicion} { sea f = fn() -> Ent { devuelve i; }; } } }`;

  it('al salir de un bloque, si alguna función se la ha llevado', () => {
    expect(relatoDe(motorDeMaquina, EN_UN_BLOQUE('cierto'))).toContain(
      '`CIERRA_CAPTURA` muda a su celda `i`, porque una función se la llevó y puede seguir usándola. En la pila ya no está.',
    );
  });

  it('y si ninguna ha llegado a hacerlo, que solo se quita de la pila', () => {
    const relato = relatoDe(motorDeMaquina, EN_UN_BLOQUE('falso'));
    expect(relato).toContain(
      '`CIERRA_CAPTURA` quita `7` de la pila. Era de una variable que ninguna función ha llegado a llevarse.',
    );
    expect(relato).not.toContain('muda a');
  });

  it('y al volver de una función', () => {
    const relato = relatoDe(
      motorDeMaquina,
      `fn suma(a: Ent, b: Ent, c: Ent) -> fn() -> Ent { devuelve fn() -> Ent { devuelve a + c; }; }
fn principal() { suma(1, 2, 3)(); }`,
    );
    expect(relato).toContain(
      '`DEVUELVE` muda a sus celdas `a` y `c`, porque hay funciones que se las llevaron y pueden seguir usándolas. Después cierra el marco, quita de la pila todo lo que era suyo y deja `fn`.',
    );
    expect(relato).toContain('`DEVUELVE` cierra el marco, quita de la pila todo lo que era suyo y deja `4`.');
    expect(relato).toContain('crea una función que se lleva `a` y `c` y apunta en qué celdas están.');
  });
});

describe('lo que cuentan los dos de una función', () => {
  const fuente = `fn principal() {
  var n = 0;
  sea suelta = fn(a: Ent) -> Ent { devuelve a; };
  sea atada = fn() -> Ent { n = n + 1; devuelve n; };
  escribe(texto(suelta(atada())));
}`;

  it('el intérprete dice qué se lleva y qué hace falta para llamarla', () => {
    const relato = relatoDe(motorDeInterprete, fuente);
    expect(relato).toContain('Crea la función. Su cuerpo no se ejecuta todavía.');
    expect(relato).toContain('Crea la función y le da la celda de `n`, que usa de fuera. Su cuerpo');
    expect(relato).toContain('Para la llamada `atada()` hace falta antes la función `atada`.');
    expect(relato).toContain(
      'Para la llamada `suelta(atada())` hacen falta antes la función `suelta` y el argumento `atada()`, por ese orden.',
    );
    expect(relato).toContain(
      'Para la llamada `texto(suelta(atada()))` hace falta antes el argumento `suelta(atada())`.',
    );
  });

  it('la máquina dice qué se lleva', () => {
    const relato = relatoDe(motorDeMaquina, fuente);
    expect(relato).toContain('`CLAUSURA` crea una función que no se lleva ninguna variable de fuera.');
    expect(relato).toContain('`CLAUSURA` crea una función que se lleva `n` y apunta en qué celda está.');
  });

  it('al guardar la partícula se nombran todos los campos que cambian', () => {
    const recoger = (cambios: string): string => {
      const regla = `regla r(p: Particula, dt: Num) -> Particula { devuelve p con { ${cambios} }; }`;
      const encargo = { clase: 'reglas', particula: PARTICULA, dt: 0.1 } as const;
      return revisarMotor(motorDeMaquina, { fuente: regla, encargo }).relato.join('\n');
    };
    expect(recoger('x: 0.1')).toContain('`x` pasa de `0.1` a `0.10000000149011612`.');
    expect(recoger('x: 0.1')).not.toContain('también');
    expect(recoger('x: 0.1, vy: 0.2')).toContain('`0.10000000149011612`. Cambia también `vy`.');
    expect(recoger('x: 0.1, y: 0.3, vy: 0.2')).toContain(
      '`0.10000000149011612`. Cambian también `y` y `vy`.',
    );
  });
});

comunes('el motor del intérprete', motorDeInterprete);
comunes('el motor de la máquina', motorDeMaquina);
