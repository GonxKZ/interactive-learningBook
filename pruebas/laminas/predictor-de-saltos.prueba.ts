import { describe, expect, it } from 'vitest';
import lamina from '../../contenido/laminas/lam-predictor-de-saltos/lamina.ts';
import { INICIAL, momentoDe, montaje } from '../../contenido/laminas/lam-predictor-de-saltos/montaje.ts';
import type { Estado } from '../../contenido/laminas/lam-predictor-de-saltos/montaje.ts';
import { indexarAnatomia } from '#dominio/anatomia/anatomia.ts';
import { defectosDeAnatomia } from '#dominio/anatomia/defectos.ts';
import { PREDICTORES } from '#dominio/instrumentos/ins-predictores-en-carrera/predictores.ts';
import { anchoDeLetra, camaraDe, proyectar } from '#dominio/montaje/camara.ts';
import type { Camara } from '#dominio/montaje/camara.ts';
import type { Solido, V3 } from '#dominio/montaje/montaje.ts';

const RECORRIDOS = ['un-salto-conocido', 'una-llamada-y-su-vuelta', 'un-fallo'] as const;
const pasosDe = (recorrido: Estado['recorrido']) =>
  lamina.recorridos.find(({ id }) => id === recorrido)?.pasos ?? [];
const TODOS: readonly Estado[] = [
  INICIAL,
  ...RECORRIDOS.flatMap((recorrido) => pasosDe(recorrido).map((_, paso): Estado => ({ recorrido, paso }))),
];
const solido = (estado: Estado, id: string): Solido | undefined =>
  montaje(estado).solidos.find((candidato) => candidato.id === id);
/** Cuántas monedas hay en un contador: es lo que vale. */
const monedas = (estado: Estado, numero: number): number =>
  montaje(estado).solidos.filter(({ id }) => id.startsWith(`moneda-${String(numero)}-`)).length;

/** Las esquinas de lo que ocupa un sólido, desde su primera copia hasta la última, cerrado o con la lámina abierta. */
function esquinas(solido: Solido, abierta: boolean): readonly V3[] {
  const [dx, dy, dz] = abierta && solido.aparte !== undefined ? solido.aparte : [0, 0, 0];
  const [x, y, z] = [solido.en[0] + dx, solido.en[1] + dy, solido.en[2] + dz];
  if (!('mide' in solido)) return [[x, y, z]];
  const [ancho, alto, fondo] = solido.mide;
  const cuantas = solido.copias?.cuantas ?? [1, 1, 1];
  const paso = solido.copias?.paso ?? [0, 0, 0];
  const hasta = (eje: 0 | 1 | 2): number => (cuantas[eje] - 1) * paso[eje];
  return [x - ancho / 2, x + ancho / 2 + hasta(0)].flatMap((a) =>
    [y, y + alto + hasta(1)].flatMap((b) =>
      [z - fondo / 2, z + fondo / 2 + hasta(2)].map((c): V3 => [a, b, c]),
    ),
  );
}

interface Punto {
  readonly x: number;
  readonly y: number;
}
interface Letrero {
  readonly texto: string;
  readonly puntas: readonly Punto[];
}

/** Dónde caen en la pantalla las cuatro puntas de cada letrero de un sólido. */
function letreros(solido: Solido, abierta: boolean, camara: Camara): readonly Letrero[] {
  if (!('mide' in solido)) return [];
  const [dx, dy, dz] = abierta && solido.aparte !== undefined ? solido.aparte : [0, 0, 0];
  const [x, y, z] = [solido.en[0] + dx, solido.en[1] + dy + solido.mide[1], solido.en[2] + dz];
  return (solido.impresos ?? []).map(({ texto, en, cuerpo }): Letrero => {
    const [ancho, fondo] = [anchoDeLetra(texto, cuerpo) / 2, cuerpo * 0.36];
    const punta = (a: number, b: number): Punto =>
      proyectar(camara, [x + en[0] + a * ancho, y, z + en[1] + b * fondo]);
    return { texto, puntas: [punta(-1, -1), punta(1, -1), punta(1, 1), punta(-1, 1)] };
  });
}

/** Un punto está dentro si se queda del mismo lado de los cuatro bordes. */
const dentro = ({ puntas }: Letrero, { x, y }: Punto): boolean => {
  const lados = puntas.map((a, i) => {
    const b = puntas[(i + 1) % puntas.length] ?? a;
    return (b.x - a.x) * (y - a.y) - (b.y - a.y) * (x - a.x) > 0;
  });
  return new Set(lados).size === 1;
};

describe('la lámina', () => {
  it('no tiene piezas sueltas ni relaciones rotas', () => {
    expect(defectosDeAnatomia(lamina)).toEqual([]);
  });

  it('cada recorrido tiene su montaje', () => {
    expect(lamina.recorridos.map(({ id }) => id)).toEqual(RECORRIDOS);
  });
});

describe('el montaje', () => {
  it.each(TODOS)('en %j, cada sólido es distinto y es de una pieza que existe', (estado) => {
    const { solidos } = montaje(estado);
    const ids = solidos.map(({ id }) => id);
    expect(new Set(ids).size).toBe(ids.length);
    const { pieza: buscar } = indexarAnatomia(lamina);
    for (const { pieza } of solidos) if (pieza !== undefined) expect(buscar(pieza)).not.toBeNull();
  });

  it.each(TODOS)('en %j cabe entera en el marco más estrecho, cerrada y abierta', (estado) => {
    const { pose, solidos } = montaje(estado);
    // En un marco más estrecho que 4:3 la cámara abre el campo, y en uno más ancho sobra sitio. Al levantarse del
    // papel, la lámina se acerca un 5 %.
    const cerca = { ...pose, distancia: pose.distancia * 0.95 };
    const camara = camaraDe(cerca, { ancho: 1200, alto: 900 });
    const seSale = (solido: Solido, abierta: boolean): boolean =>
      esquinas(solido, abierta).some((esquina) => {
        const { x, y } = proyectar(camara, esquina);
        return Math.min(x, y) < 0 || Math.max(x, y) > 1;
      });
    for (const abierta of [false, true])
      expect(solidos.filter((solido) => seSale(solido, abierta)).map(({ id }) => id)).toEqual([]);
  });

  it.each(TODOS)('en %j ningún cable pasa por encima de un letrero', (estado) => {
    const { pose, solidos } = montaje(estado);
    const camara = camaraDe(pose, { ancho: 1200, alto: 900 });
    for (const abierta of [false, true]) {
      const escritos = solidos.flatMap((solido) => letreros(solido, abierta, camara));
      const tapados = solidos.flatMap((cable) => {
        if (cable.forma !== 'hilo') return [];
        const { en: desde, hasta, arco = 0 } = cable;
        const recorrido = Array.from({ length: 101 }, (_, i) => {
          const t = i / 100;
          const entre = (eje: 0 | 1 | 2): number => desde[eje] + (hasta[eje] - desde[eje]) * t;
          return proyectar(camara, [entre(0), entre(1) + 4 * arco * t * (1 - t), entre(2)]);
        });
        return escritos
          .filter((letrero) => recorrido.some((punto) => dentro(letrero, punto)))
          .map(({ texto }) => `${cable.id} sobre «${texto}»`);
      });
      expect(tapados).toEqual([]);
    }
  });

  it.each(TODOS)('en %j ninguna moneda tapa un número', (estado) => {
    const { pose, solidos } = montaje(estado);
    const camara = camaraDe(pose, { ancho: 1200, alto: 900 });
    for (const abierta of [false, true]) {
      const numeros = solidos
        .filter(({ id }) => id.startsWith('plato-'))
        .flatMap((plato) => letreros(plato, abierta, camara));
      const tapados = solidos.flatMap((moneda) => {
        if (moneda.forma !== 'cilindro' || !moneda.id.startsWith('moneda-')) return [];
        const [dx, dy, dz] = abierta && moneda.aparte !== undefined ? moneda.aparte : [0, 0, 0];
        const [ancho, alto] = moneda.mide;
        const [x, y, z] = [moneda.en[0] + dx, moneda.en[1] + dy + alto, moneda.en[2] + dz];
        const centro = proyectar(camara, [x, y, z]);
        const alLado = proyectar(camara, [x + ancho / 2, y, z]).x - centro.x;
        const alFondo = proyectar(camara, [x, y, z - ancho / 2]).y - centro.y;
        return numeros
          .filter(({ puntas }) =>
            puntas.some(
              (punta) => Math.hypot((punta.x - centro.x) / alLado, (punta.y - centro.y) / alFondo) < 1,
            ),
          )
          .map(({ texto }) => `${moneda.id} sobre «${texto}»`);
      });
      expect(tapados).toEqual([]);
    }
  });

  it.each(TODOS)('en %j se ven todas las piezas', (estado) => {
    const vistas = new Set(montaje(estado).solidos.map(({ pieza }) => pieza));
    expect(lamina.piezas.map(({ id }) => id).filter((id) => !vistas.has(id))).toEqual([]);
  });

  it('la pieza de la que habla cada paso es la que lleva la luz entera', () => {
    for (const recorrido of RECORRIDOS)
      pasosDe(recorrido).forEach(({ pieza }, paso) => {
        const encendidas = montaje({ recorrido, paso }).solidos.filter(({ luz }) => luz === 1);
        expect(new Set(encendidas.map((encendido) => encendido.pieza))).toEqual(new Set([pieza]));
      });
  });

  it('dibuja las entradas que dice AMD', () => {
    const cuantas = (id: string): number => {
      const [x, y, z] = solido(INICIAL, id)?.copias?.cuantas ?? [0, 0, 0];
      return x * y * z;
    };
    expect(cuantas('fichas-de-la-btb')).toBe(1536);
    expect(cuantas('fichas-de-los-indirectos')).toBe(3072);
  });

  it('los contadores guardan lo que aprende un gshare de verdad en un bucle de cuatro vueltas', () => {
    const { alEmpezar, aprender } = PREDICTORES.gshare;
    const tabla = new Map<number, readonly number[]>();
    let historia = [true, true, true, false];
    for (let i = 0; i < 40; i++) {
      const tomado = i % 4 !== 3;
      const numero = historia.reduce((suma, bit) => suma * 2 + Number(bit), 0);
      const entrada = 100 ^ numero;
      tabla.set(entrada, aprender(tabla.get(entrada) ?? alEmpezar, historia, tomado));
      historia = [...historia.slice(1), tomado];
    }
    for (let numero = 96; numero < 112; numero++)
      expect(monedas(INICIAL, numero)).toBe((tabla.get(numero) ?? alEmpezar)[0]);
  });
});

describe('un fallo', () => {
  const en = (paso: number): Estado => ({ recorrido: 'un-fallo', paso });

  it('mete tarjetas que sobran y las quita cuando se descubre', () => {
    expect([0, 1, 2, 3].map((paso) => momentoDe(en(paso)).cola.length)).toEqual([4, 7, 7, 4]);
    expect(
      momentoDe(en(1))
        .cola.slice(4)
        .every(({ sobra }) => sobra === true),
    ).toBe(true);
  });

  it('baja el contador una vez, y sigue apostando que sí', () => {
    expect(monedas(en(3), 111)).toBe(3);
    expect(monedas(en(4), 111)).toBe(2);
  });

  it('acaba buscando en la instrucción de debajo', () => {
    expect(momentoDe(en(6))).toMatchObject({ direccion: 102, historia: '0110', via: 'debajo' });
  });
});

it('una llamada apila su vuelta, y el `ret` la saca', () => {
  const alto = (paso: number): number =>
    montaje({ recorrido: 'una-llamada-y-su-vuelta', paso }).solidos.filter(({ id }) =>
      id.startsWith('vuelta-'),
    ).length;
  expect([0, 1, 3, 4, 5].map(alto)).toEqual([3, 4, 4, 3, 3]);
});
