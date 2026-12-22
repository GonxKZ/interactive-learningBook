import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import lamina from '#contenido/laminas/lam-carrera-con-un-manejador/lamina.ts';
import {
  avisar,
  entrar,
  estadoDelPaso,
  HISTORIAS,
  REPOSO,
  INSTRUCCIONES,
  montaje,
  salir,
  seCuela,
  seguir,
  sumarEnElManejador,
} from '#contenido/laminas/lam-carrera-con-un-manejador/montaje.ts';
import type { EstadoDeLaCarrera } from '#contenido/laminas/lam-carrera-con-un-manejador/montaje.ts';
import { camaraDe, proyectar } from '#dominio/montaje/camara.ts';
import type { Solido, V3 } from '#dominio/montaje/montaje.ts';
import { esquemaDeResultado } from '#infra/evidencia/esquemas.ts';

const solido = (estado: EstadoDeLaCarrera, id: string): Solido | undefined =>
  montaje(estado).solidos.find((uno) => uno.id === id);
const nombres = (estado: EstadoDeLaCarrera): readonly string[] => montaje(estado).solidos.map(({ id }) => id);
const rotulos = (estado: EstadoDeLaCarrera, id: string): readonly string[] =>
  solido(estado, id)?.impresos?.map(({ texto }) => texto) ?? [];
const historia = (id: string): readonly EstadoDeLaCarrera[] => HISTORIAS[id] ?? [];
const TODOS = [REPOSO, ...Object.values(HISTORIAS).flat()];

/** Ejecuta `cuantas` instrucciones, deja que entre el manejador y sigue hasta el final. */
const conElAvisoTras = (cuantas: number, inicial = REPOSO): EstadoDeLaCarrera => {
  let estado = inicial;
  for (let i = 0; i < cuantas; i += 1) estado = seguir(estado);
  estado = salir(sumarEnElManejador(entrar(avisar(estado))));
  for (let i = cuantas; i < INSTRUCCIONES.length; i += 1) estado = seguir(estado);
  return estado;
};

describe('las reglas', () => {
  it('dan el mismo total que la traza de `contar.c`, caiga donde caiga el aviso', () => {
    const { pasos } = esquemaDeResultado.parse(
      JSON.parse(readFileSync('ejemplos/interrupciones/en-cortex-m4/resultados.json', 'utf8')),
    );
    const traza = pasos.find(({ id }) => id === 'en-cada-hueco')?.salida ?? '';
    const totalSiCaeAntesDe = (instruccion: string): number =>
      Number(new RegExp(String.raw`^${instruccion}\b.* 0 +(\d)`, 'mu').exec(traza)?.[1]);
    expect(INSTRUCCIONES.map((_, i) => conElAvisoTras(i).total.length)).toEqual(
      INSTRUCCIONES.map(totalSiCaeAntesDe),
    );
    expect(conElAvisoTras(INSTRUCCIONES.length).total).toHaveLength(totalSiCaeAntesDe('bx'));
  });

  it('se pierde la suma del manejador, y solo cuando cae en el hueco', () => {
    for (let i = 0; i <= INSTRUCCIONES.length; i += 1) {
      let estado = REPOSO;
      for (let hechas = 0; hechas < i; hechas += 1) estado = seguir(estado);
      expect(conElAvisoTras(i).total.includes('manejador')).toBe(!seCuela(estado));
      expect(conElAvisoTras(i).total.includes('programa')).toBe(true);
    }
  });

  it('con PRIMASK a 1 el manejador no entra, y con el manejador dentro el programa no sigue', () => {
    const cerrada = avisar({ ...REPOSO, primask: 1 });
    expect(entrar(cerrada)).toBe(cerrada);
    const dentro = entrar(avisar(REPOSO));
    expect(seguir(dentro)).toBe(dentro);
  });

  it('sin aviso no entra nadie, y fuera de su sitio el manejador ni suma ni sale', () => {
    expect(entrar(REPOSO)).toBe(REPOSO);
    expect(sumarEnElManejador(REPOSO)).toBe(REPOSO);
    expect(salir(REPOSO)).toBe(REPOSO);
  });

  it('el manejador pisa R0, y al salir vuelve el que había', () => {
    const leido = seguir({ ...REPOSO, total: ['manejador'] });
    const dentro = sumarEnElManejador(entrar(avisar(leido)));
    expect(dentro.r0).toBe('direccion');
    expect(salir(dentro).r0).toEqual(['manejador']);
  });
});

describe('los recorridos', () => {
  it('tienen un estado por paso de la lámina', () => {
    expect(
      Object.fromEntries(Object.entries(HISTORIAS).map(([id, estados]) => [id, estados.length])),
    ).toEqual(Object.fromEntries(lamina.recorridos.map(({ id, pasos }) => [id, pasos.length])));
  });

  it('se piden por su nombre y su paso, y uno que no existe es un error', () => {
    for (const { id, pasos } of lamina.recorridos)
      for (const paso of pasos.keys()) expect(estadoDelPaso(id, paso)).toBe(historia(id)[paso]);
    expect(() => estadoDelPaso('antes', 4)).toThrow('no tiene el paso 4');
    expect(() => estadoDelPaso('otro', 0)).toThrow('de «otro»');
  });

  /** Lo que se lee en el dibujo: memoria, R0, R2, la copia de la pila y si el manejador está dentro. */
  const seLee = (estado: EstadoDeLaCarrera): string =>
    [
      ...(['total', 'r0', 'r2'] as const).map((id) => rotulos(estado, id).join(' ')),
      ...rotulos(estado, 'r0-guardada').map((texto) => `guarda ${texto}`),
    ].join(', ');

  it('«Entra después de leer» acaba en 1 con dos sumas hechas', () => {
    expect(historia('en-medio').map(seLee)).toEqual([
      'total 0, R0 0, R2',
      'total 0, R0 0, R2, guarda R0 = 0',
      'total 1, R0 0x20000000, R2, guarda R0 = 0',
      'total 1, R0 0x20000000, R2, guarda R0 = 0',
      'total 1, R0 0, R2',
      'total 1, R0 0, R2 1',
      'total 1, R0 0, R2 1',
    ]);
    expect(historia('en-medio').at(-1)?.total).toEqual(['programa']);
  });

  it('la suma que se pisa es la misma ficha que estaba en `total`, y se cae apagada', () => {
    const suma = (paso: number) => solido(historia('en-medio')[paso] ?? REPOSO, 'total-0-manejador');
    expect([suma(1), suma(5)?.material, suma(6)?.material]).toEqual([undefined, 'dato', 'papel']);
    expect(suma(6)?.en[1]).toBeLessThan(suma(5)?.en[1] ?? 0);
    const [x = 0, , z = 0] = suma(6)?.en ?? [];
    const tarjeta = solido(REPOSO, 'total');
    const fondo = tarjeta !== undefined && 'mide' in tarjeta ? tarjeta.mide[2] : Number.NaN;
    expect(z - 0.75).toBeGreaterThan((tarjeta?.en[2] ?? 0) + fondo / 2);
    expect(x).toBe(tarjeta?.en[0]);
  });

  it('solo se cae alguna cuando el manejador se cuela en el hueco', () => {
    for (let i = 0; i <= INSTRUCCIONES.length; i += 1) {
      const { total, perdidas } = conElAvisoTras(i);
      expect([...total, ...perdidas].sort()).toEqual(['manejador', 'programa']);
    }
  });

  it('«Entra antes de leer» acaba en 2', () => {
    expect(historia('antes').map(seLee)).toEqual([
      'total 1, R0 0x20000000, R2, guarda R0',
      'total 1, R0 1, R2',
      'total 1, R0 1, R2 2',
      'total 2, R0 0, R2 2',
    ]);
  });

  it('«Con la puerta cerrada» el manejador espera, y acaba en 2', () => {
    expect(historia('puerta-cerrada').map(seLee)).toEqual([
      'total 0, R0, R2',
      'total 0, R0 0, R2',
      'total 0, R0 0, R2',
      'total 1, R0 0, R2 1',
      'total 1, R0 0, R2 1',
      'total 2, R0 0x20000000, R2 1, guarda R0 = 0',
    ]);
    expect(historia('puerta-cerrada').map(({ pendiente }) => pendiente)).toEqual([
      false,
      false,
      true,
      true,
      true,
      false,
    ]);
  });

  it('el hueco se enciende entre leer y escribir, y no con la puerta cerrada', () => {
    const encendido = (id: string) => historia(id).map((estado) => (solido(estado, 'hueco')?.luz ?? 0) > 0);
    expect(encendido('en-medio')).toEqual([false, true, true, true, true, true, false]);
    expect(encendido('antes')).toEqual([false, false, true, false]);
    expect(encendido('puerta-cerrada')).toEqual(Array.from({ length: 6 }, () => false));
  });
});

/** Lo que ocupa en x, sin apartar. */
const enX = (uno: Solido | undefined): readonly [number, number] =>
  uno !== undefined && 'mide' in uno
    ? [uno.en[0] - uno.mide[0] / 2, uno.en[0] + uno.mide[0] / 2]
    : [Number.NaN, Number.NaN];

/** Las esquinas de todo lo que tiene medidas, contando las copias, con la lámina abierta o cerrada. */
function esquinas(
  estado: EstadoDeLaCarrera,
  abierta: boolean,
): readonly { readonly id: string; readonly donde: V3 }[] {
  const ceroUno = [0, 1];
  return montaje(estado).solidos.flatMap((uno) => {
    if (!('mide' in uno)) return [];
    const { id, en, mide, aparte = [0, 0, 0], copias } = uno;
    const { cuantas, paso } = copias ?? { cuantas: [1, 1, 1], paso: [0, 0, 0] };
    const lado = (eje: 0 | 1 | 2, extremo: number, base: number) =>
      en[eje] +
      (abierta ? aparte[eje] : 0) +
      (extremo - base) * mide[eje] +
      extremo * (cuantas[eje] - 1) * paso[eje];
    return ceroUno.flatMap((x) =>
      ceroUno.flatMap((y) =>
        ceroUno.map((z) => ({ id, donde: [lado(0, x, 0.5), lado(1, y, 0), lado(2, z, 0.5)] as const })),
      ),
    );
  });
}

describe('el montaje', () => {
  it('no repite nombres, y cada pieza de la lámina tiene su sólido', () => {
    for (const estado of TODOS) expect(new Set(nombres(estado)).size).toBe(nombres(estado).length);
    const dibujadas = new Set(TODOS.flatMap((estado) => montaje(estado).solidos.map(({ pieza }) => pieza)));
    dibujadas.delete(undefined);
    expect([...dibujadas].sort()).toEqual(lamina.piezas.map(({ id }) => id).sort());
  });

  it('en cada paso está dibujada la pieza de la que se habla', () => {
    for (const { id, pasos } of lamina.recorridos)
      for (const [i, { pieza }] of pasos.entries()) {
        const estado = historia(id)[i] ?? REPOSO;
        expect(montaje(estado).solidos.some((uno) => uno.pieza === pieza)).toBe(true);
      }
  });

  it('el manejador cae entre dos instrucciones sin pisar ninguna', () => {
    for (let hechas = 0; hechas <= INSTRUCCIONES.length; hechas += 1) {
      let estado = REPOSO;
      for (let i = 0; i < hechas; i += 1) estado = seguir(estado);
      const dentro = entrar(avisar(estado));
      const puestas = [
        ...INSTRUCCIONES.slice(0, hechas).map((una) => `instruccion-${una}`),
        'hoja-del-manejador',
        ...INSTRUCCIONES.slice(hechas).map((una) => `instruccion-${una}`),
      ].map((id) => enX(solido(dentro, id)));
      for (const [i, [desde]] of puestas.entries())
        if (i > 0) expect(desde).toBeGreaterThan(puestas[i - 1]?.[1] ?? Infinity);
      const tira = enX(solido(dentro, 'tira'));
      expect(puestas[0]?.[0]).toBeGreaterThan(tira[0]);
      expect(puestas.at(-1)?.[1]).toBeLessThan(tira[1]);
    }
  });

  it('la marca de por dónde va el programa no se sale de la tira ni pisa su nombre', () => {
    for (const estado of TODOS) {
      const [desde, hasta] = enX(solido(estado, 'por-donde-va'));
      const tira = solido(estado, 'tira');
      const nombre = tira?.impresos?.[0];
      expect(desde).toBeGreaterThan(enX(tira)[0]);
      expect(hasta).toBeLessThan((tira?.en[0] ?? 0) + (nombre?.en[0] ?? 0) - 1);
    }
  });

  it('la bandera no toca la hoja del manejador que espera', () => {
    expect(enX(solido(REPOSO, 'aviso'))[1]).toBeLessThan(enX(solido(REPOSO, 'hoja-del-manejador'))[0]);
  });

  it('con la puerta cerrada se lee el nombre del manejador que espera', () => {
    const estado = historia('puerta-cerrada')[2] ?? REPOSO;
    const camara = camaraDe(montaje(estado).pose, { ancho: 4, alto: 3 });
    const [puerta, hoja] = ['puerta', 'hoja-del-manejador'].map((id) => solido(estado, id));
    const nombre = hoja?.impresos?.[0];
    if (puerta === undefined || !('mide' in puerta) || hoja === undefined || nombre === undefined)
      throw new Error('Falta la puerta o la hoja');
    const [x, y, z] = hoja.en;
    const pie = proyectar(camara, [x, y, z + nombre.en[1] + nombre.cuerpo / 2]);
    const canto = proyectar(camara, [x, puerta.en[1] + puerta.mide[1], puerta.en[2] - puerta.mide[2] / 2]);
    expect(pie.y).toBeLessThan(canto.y);
  });

  it('las sumas del programa son redondas y las del manejador, cuadradas', () => {
    const fin = historia('antes').at(-1) ?? REPOSO;
    expect(['total-0-manejador', 'total-1-programa'].map((id) => solido(fin, id)?.forma)).toEqual([
      'caja',
      'cilindro',
    ]);
  });

  it('un hilo se abre con las dos cosas que une', () => {
    for (const estado of TODOS)
      for (const uno of montaje(estado).solidos.filter(({ forma }) => forma === 'hilo'))
        for (const id of ['total', 'r0', 'r2', 'del-manejador-str'])
          expect([uno.aparte, uno.turno]).toEqual([solido(estado, id)?.aparte, solido(estado, id)?.turno]);
  });

  it('la puerta es más alta cerrada', () => {
    const alto = (primask: 0 | 1) => {
      const puerta = solido({ ...REPOSO, primask }, 'puerta');
      return puerta !== undefined && 'mide' in puerta ? puerta.mide[1] : Number.NaN;
    };
    expect(alto(1)).toBeGreaterThan(alto(0));
  });

  it('cabe entero en 4 × 3, cerrado y abierto, en todos los pasos', () => {
    const fuera = TODOS.flatMap((estado) => {
      const camara = camaraDe(montaje(estado).pose, { ancho: 4, alto: 3 });
      return [false, true].flatMap((abierta) =>
        esquinas(estado, abierta).flatMap(({ id, donde }) => {
          const { x, y } = proyectar(camara, donde);
          return Math.min(x, y) < 0.03 || Math.max(x, y) > 0.97
            ? [`${id} en ${x.toFixed(2)}, ${y.toFixed(2)}`]
            : [];
        }),
      );
    });
    expect(fuera).toEqual([]);
  });
});
