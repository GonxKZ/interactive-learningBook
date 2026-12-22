import { describe, expect, it } from 'vitest';
import { comprobar } from './_pruebas/implementaciones.ts';
import { escribirPiezas, revisarMotor } from './_pruebas/revisar-motor.ts';
import type { EstadoDeNucleo } from './a-pasos.ts';
import { CONDICIONES, ejecutar, type Particula } from './anfitrion.ts';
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

    it('avanzar de línea en línea entra en las llamadas y sale de ellas', () => {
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

comunes('el motor del intérprete', motorDeInterprete);
comunes('el motor de la máquina', motorDeMaquina);
