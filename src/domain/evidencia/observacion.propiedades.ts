import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { datosDeInstante } from './ejecucion.ts';
import { BYTE_DE_RELLENO, compararInstantes, componerInstantes } from './observacion.ts';
import type { InstanteObservado, Observacion, VariableObservada } from './observacion.ts';

const maquina = { carpeta: '/tmp/ejemplo', casas: ['/home/usuario'], usuario: 'ana', nombre: 'portatil' };
/** Linux reparte la pila y el montón por aquí. Cada pasada los pone en un sitio. */
const BASES = { pila: 0x7ffc_0000_0000, monton: 0x5555_5555_0000 };
const HUECO = 16;

/** Una memoria sin direcciones: quién apunta a quién, y qué está sin escribir. */
interface Plano {
  readonly variables: readonly {
    readonly clase: 'numero' | 'puntero' | 'sin-escribir';
    readonly nombre: string;
    readonly valor: number;
    readonly destino: number;
  }[];
  readonly bloques: readonly { readonly liberado: boolean; readonly destino: number }[];
}

const planos: fc.Arbitrary<Plano> = fc.record({
  variables: fc.array(
    fc.record({
      clase: fc.constantFrom('numero' as const, 'puntero' as const, 'sin-escribir' as const),
      // Pocos nombres, para que se repitan.
      nombre: fc.constantFrom('a', 'b', 'c'),
      valor: fc.integer({ min: 0, max: 127 }),
      destino: fc.nat(),
    }),
    { minLength: 1, maxLength: 8 },
  ),
  bloques: fc.array(fc.record({ liberado: fc.boolean(), destino: fc.nat() }), { maxLength: 5 }),
});

/** La misma memoria, vista en una pasada: con sus direcciones y con lo que haya en lo que nadie ha escrito. */
function levantar(plano: Plano, desplazada: number, basura: string): Observacion {
  const pila = BASES.pila + desplazada;
  const monton = BASES.monton + desplazada;
  const deVariable = (cual: number): number => pila - HUECO * (cual + 1);
  const deBloque = (cual: number): number => monton + HUECO * cual;
  const sitios = [
    ...plano.variables.map((_, cual) => deVariable(cual)),
    ...plano.bloques.map((_, cual) => deBloque(cual)),
  ];
  const enBytes = (valor: number): string => {
    const cifras = valor.toString(16).padStart(16, '0');
    return (cifras.match(/../gu) ?? []).toReversed().join('');
  };
  const dato = (nombre: string, direccion: number, clase: string, valor: number, destino: number) => {
    const a = sitios[destino % sitios.length] ?? 0;
    const apunta = clase === 'puntero';
    return {
      nombre,
      tipo: apunta ? 'void *' : 'long',
      direccion,
      bytes: 8,
      valor: apunta ? '' : clase === 'sin-escribir' ? String(Number.parseInt(basura, 16)) : String(valor),
      contenido: clase === 'sin-escribir' ? basura.repeat(8) : enBytes(apunta ? a : valor),
      partes: [],
      puntero: apunta ? { a, bytes: 0, funcion: null, dentro: true } : null,
      texto: false,
      estado: 'vivo' as const,
    };
  };
  const datos: readonly VariableObservada[] = plano.variables.map(
    ({ clase, nombre, valor, destino }, cual) => ({
      ...dato(nombre, deVariable(cual), clase, valor, destino),
      linea: 3,
      nacida: true,
    }),
  );
  const instante: InstanteObservado = {
    hilos: [
      {
        numero: 1,
        nombre: 'principal',
        archivo: 'uno.c',
        linea: 5,
        pila: [
          {
            numero: 1,
            funcion: 'main',
            archivo: 'uno.c',
            linea: 5,
            inicio: pila - 512,
            fin: pila,
            guardados: [{ registro: 'rip', direccion: pila - 8 }],
            datos,
          },
        ],
      },
    ],
    regiones: [],
    bloques: plano.bloques.map(({ liberado, destino }, cual) => ({
      numero: cual + 1,
      direccion: deBloque(cual),
      bytes: 8,
      estado: liberado ? 'liberado' : 'reservado',
      contenido: liberado ? null : dato('', deBloque(cual), 'puntero', 0, destino),
    })),
    devuelto: null,
    salida: '',
  };
  const zonaDelMonton = [monton, monton + 0x1000] as const;
  return { instantes: [instante], zonas: [[pila - 0x1000, pila], zonaDelMonton], monton: zonaDelMonton };
}

const paginas = fc.integer({ min: 1, max: 0xffff }).map((cuantas) => cuantas * 0x1000);
const basuras = fc.constantFrom('00', '41', 'ff');

describe('una memoria cualquiera, vista en dos pasadas', () => {
  test.prop([planos, paginas, basuras])(
    'mover la memoria de sitio y cambiar la basura no cambia lo que se guarda',
    (plano, distancia, basura) => {
      const rellena = levantar(plano, distancia, BYTE_DE_RELLENO);
      const guardada = componerInstantes(levantar(plano, 0, basura), rellena, maquina);
      expect(guardada).toEqual(componerInstantes(rellena, rellena, maquina));
      expect(compararInstantes(guardada, componerInstantes(rellena, rellena, maquina))).toBeNull();
    },
  );

  test.prop([planos, paginas, basuras])(
    'cada dato tiene su nombre y ningún puntero señala algo que no está',
    (plano, distancia, basura) => {
      const [instante] = componerInstantes(
        levantar(plano, 0, basura),
        levantar(plano, distancia, BYTE_DE_RELLENO),
        maquina,
      );
      if (instante === undefined) throw new Error('falta el instante');
      const datos = [...datosDeInstante(instante)];
      const ids = [...datos.map(({ id }) => id), ...instante.dinamica.map(({ id }) => id)];
      expect(new Set(ids).size).toBe(ids.length);
      for (const { apuntaA } of datos) if (apuntaA !== null) expect(ids).toContain(apuntaA);
    },
  );

  test.prop([planos, paginas, basuras])(
    'lo que nadie ha escrito se dice y no se enseña, y lo escrito se enseña siempre',
    (plano, distancia, basura) => {
      const [instante] = componerInstantes(
        levantar(plano, 0, basura),
        levantar(plano, distancia, BYTE_DE_RELLENO),
        maquina,
      );
      const datos = instante?.hilos[0].pila[0]?.datos ?? [];
      expect(datos.map(({ estado, valor }) => [estado, valor === ''])).toEqual(
        plano.variables.map(({ clase }) =>
          clase === 'sin-escribir' ? ['sin-inicializar', true] : ['vivo', false],
        ),
      );
    },
  );

  test.prop([planos, fc.nat(), paginas])(
    'si un número escrito cambia de una pasada a otra, se dice cuál y en qué instante',
    (plano, cual, distancia) => {
      const elegida = cual % plano.variables.length;
      const con = (valor: number): Plano => ({
        ...plano,
        variables: plano.variables.map((una, indice) =>
          indice === elegida ? { ...una, clase: 'numero' as const, valor } : una,
        ),
      });
      const segunda = levantar(con(2), distancia, BYTE_DE_RELLENO);
      const primera = levantar(con(1), 0, '00');
      const diferencia = compararInstantes(
        componerInstantes(primera, segunda, maquina),
        componerInstantes(segunda, segunda, maquina),
      );
      expect(diferencia).toMatch(
        /^en el instante 1 \(uno\.c, línea 5\), «marco-1\/[abc]:3(?:#\d)?» vale 1 en una ejecución y 2 en la otra/u,
      );
    },
  );

  test.prop([planos, paginas])('ninguna dirección llega a lo guardado', (plano, distancia) => {
    const vista = levantar(plano, distancia, '00');
    const guardado = JSON.stringify(componerInstantes(vista, vista, maquina));
    for (const [inicio] of vista.zonas) {
      expect(guardado).not.toContain(inicio.toString(16).slice(0, 7));
      expect(guardado).not.toContain(String(inicio).slice(0, 7));
    }
  });
});
