import { describe, expect, it } from 'vitest';
import {
  elMismoNombreDosVeces,
  enUnZen4,
  laQueSeAdelanta,
} from '#dominio/laboratorios/lab02/fuera-de-orden/escenarios.ts';
import type { EscenaDeNucleo } from '#dominio/laboratorios/lab02/fuera-de-orden/escenarios.ts';
import { motorDeNucleo } from '#dominio/laboratorios/lab02/fuera-de-orden/motor.ts';
import type { EnVuelo, EstadoDeNucleo } from '#dominio/laboratorios/lab02/fuera-de-orden/tipos.ts';
import {
  cabenDentro,
  cabenEnPuerto,
  columnasDePuertos,
  estaLista,
  hechoDe,
  hilo,
  hilosDe,
  lineasDe,
  nombresDe,
  trozosDe,
} from './geometria.ts';
import { viajes } from './viajes.ts';

function historia({ configuracion }: EscenaDeNucleo, ciclos: number): readonly EstadoDeNucleo[] {
  const estados = [motorDeNucleo.iniciar(configuracion)];
  while (estados.length <= ciclos) {
    const ultimo = estados.at(-1);
    if (ultimo === undefined) break;
    estados.push(motorDeNucleo.reducir(ultimo, { tipo: 'ciclo' }).estado);
  }
  return estados;
}

function enElCiclo(escena: EscenaDeNucleo, ciclo: number): EstadoDeNucleo {
  const estado = historia(escena, ciclo).at(-1);
  if (estado === undefined) throw new Error('La historia está vacía');
  return estado;
}

function laDe({ enVuelo }: EstadoDeNucleo, id: number): EnVuelo {
  const una = enVuelo.find((otra) => otra.id === id);
  if (una === undefined) throw new Error(`La ${String(id)} no está dentro`);
  return una;
}

describe('los puertos', () => {
  it('los de un núcleo pequeño van de dos en dos, y al lado de un nombre largo cabe un número', () => {
    const { configuracion } = laQueSeAdelanta;
    expect(columnasDePuertos(configuracion)).toBe(2);
    expect(['Memoria', 'Coma flotante'].map((nombre) => cabenEnPuerto(configuracion, nombre))).toEqual([
      3, 1,
    ]);
  });

  it('los doce de un Zen 4 van de cuatro en cuatro, y en cada uno cabe un número', () => {
    const { configuracion } = enUnZen4;
    expect(columnasDePuertos(configuracion)).toBe(4);
    expect(cabenEnPuerto(configuracion, 'FP0')).toBe(1);
  });
});

describe('el texto de una instrucción', () => {
  it('no pierde una letra, y cada registro es su operando', () => {
    const estado = enElCiclo(laQueSeAdelanta, 3);
    for (const una of estado.enVuelo) {
      const trozos = trozosDe(una, estado);
      expect(trozos.map(({ texto }) => texto).join('')).toBe(una.texto);
      const operandos = trozos.flatMap(({ operando }) => operando?.parte ?? []);
      // La que acaba de llegar todavía no se ha renombrado, y no tiene ninguno.
      expect(operandos).toHaveLength([...una.fuentes, una.destino].filter((uno) => uno !== null).length);
    }
  });

  it('un registro que se lee dos veces lleva un operando en cada sitio', () => {
    const estado = enElCiclo(elMismoNombreDosVeces, 3);
    const partes = trozosDe(laDe(estado, 2), estado).flatMap(({ operando }) => operando?.parte ?? []);
    expect(partes).toEqual(['destino', 'a', 'b']);
  });
});

describe('la carrera', () => {
  it('en un programa sin vueltas atrás no se guarda sitio para más de las que hay', () => {
    expect(cabenDentro(enElCiclo(laQueSeAdelanta, 0))).toBe(5);
    expect(cabenDentro(enElCiclo(enUnZen4, 0))).toBeGreaterThan(5);
  });

  it('la que está trabajando se va llenando, y nunca pasa de entera', () => {
    const hechos = historia(laQueSeAdelanta, 14).flatMap((estado) => {
      const una = estado.enVuelo.find(({ id }) => id === 1);
      return una === undefined ? [] : [hechoDe(una, estado.ciclo)];
    });
    expect(hechos).toEqual(hechos.toSorted((a, b) => a - b));
    expect(hechos.at(-1)).toBe(1);
  });

  it('la que espera la división no está lista, y un hilo la une con ella', () => {
    const estado = enElCiclo(laQueSeAdelanta, 4);
    expect(estaLista(laDe(estado, 2), estado)).toBe(false);
    expect(hilosDe(estado)).toContainEqual({ de: 'inst-2', a: 'inst-1', camino: hilo(1, 0) });
  });

  it('un hilo va del centro de un renglón al del otro', () => {
    expect(hilo(3, 1)).toBe('M10 350C3 350 3 150 10 150');
  });
});

describe('los nombres', () => {
  it('uno que se escribe dos veces tiene varios registros a la vez, y solo uno es el de ahora', () => {
    const t0 = nombresDe(enElCiclo(elMismoNombreDosVeces, 3)).find(({ nombre }) => nombre === 't0');
    expect(t0?.casillas.length).toBeGreaterThan(1);
    expect(t0?.casillas.filter(({ ahora }) => ahora)).toHaveLength(1);
  });

  it('sin caché no hay líneas', () => {
    expect(lineasDe(enElCiclo(laQueSeAdelanta, 4))).toEqual([]);
  });
});

describe('los viajes', () => {
  it('al acabar la división, su resultado va a su registro y a la que lo esperaba', () => {
    const estados = historia(laQueSeAdelanta, 20);
    const llegan = estados.flatMap((anterior) => {
      const { estado, sucesos } = motorDeNucleo.reducir(anterior, { tipo: 'ciclo' });
      return viajes({ sucesos, anterior, estado }).filter(({ desde }) => desde === 'inst-1/destino');
    });
    expect(llegan.map(({ hacia, que }) => [hacia.replace(/\d+$/u, 'N'), que])).toEqual([
      ['fis-x-N', '30'],
      ['inst-2/a', '30'],
    ]);
  });
});
