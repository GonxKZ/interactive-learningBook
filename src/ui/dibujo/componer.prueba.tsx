import { describe, expect, it } from 'vitest';
import type { ReactNode } from 'react';
import { seSolapan } from '#dominio/anatomia/geometria.ts';
import { componer, medidasDeMarca } from './componer.ts';
import { piezasDe, rotulosDe } from './escena.ts';
import type { ElementoDeEscena, TrazoEnEscena } from './escena.ts';
import { alturasDe, medirTexto } from './letra/tipografias.ts';
import {
  Bloque,
  Bus,
  Capa,
  Celdas,
  Corte,
  Cota,
  Flecha,
  Grupo,
  Lienzo,
  Llave,
  Lupa,
  Rotulo,
} from './primitivas.tsx';

const enLienzo = (hijos: ReactNode, ancho = 400, alto = 300): ReactNode => (
  <Lienzo ancho={ancho} alto={alto} titulo="Prueba" descripcion="Un dibujo para las pruebas">
    {hijos}
  </Lienzo>
);

const NOMBRE = { letra: 'interfaz', peso: 600 } as const;

function trazosDe(elementos: readonly ElementoDeEscena[]): readonly TrazoEnEscena[] {
  return elementos.flatMap((e): readonly TrazoEnEscena[] => {
    if (e.tipo === 'trazo') return [e];
    if (e.tipo === 'pieza' || e.tipo === 'capa') return trazosDe(e.hijos);
    return [];
  });
}

describe('componer: nombres de las piezas', () => {
  it('escribe el nombre dentro, arriba a la izquierda, con su número delante y medido con la letra real', () => {
    const { escena, problemas } = componer(
      enLienzo(<Bloque pieza="cache" x={20} y={20} ancho={300} alto={120} rotulo="Caché L1" />),
      { numeros: new Map([['cache', 3]]) },
    );
    expect(problemas).toEqual([]);
    expect(piezasDe(escena.elementos)).toMatchObject([
      { id: 'cache', dentroDe: null, nivel: 1, caja: { x: 20, y: 20, ancho: 300, alto: 120 } },
    ]);
    const [rotulo] = rotulosDe(escena.elementos);
    const marca = medidasDeMarca(3, 20);
    const texto = medirTexto('Caché L1', NOMBRE, 20);
    expect(rotulo).toMatchObject({ para: 'cache', numero: 3, cuerpo: 20, clase: 'nombre', llamada: null });
    // El relleno es 0,45 del cuerpo: 9 unidades.
    expect(rotulo?.caja.x).toBe(29);
    expect(rotulo?.caja.y).toBe(29);
    expect(rotulo?.caja.ancho).toBeCloseTo(marca.ancho + marca.hueco + texto, 9);
    expect(rotulo?.renglones).toHaveLength(1);
    expect(rotulo?.renglones[0]?.x).toBeCloseTo(29 + marca.ancho + marca.hueco, 9);
    expect(rotulo?.renglones[0]?.base).toBeCloseTo(29 + alturasDe(NOMBRE).ascendente * 20, 9);
  });

  it('centra el nombre cuando se pide', () => {
    const { escena } = componer(
      enLienzo(<Bloque pieza="a" x={0} y={0} ancho={200} alto={100} rotulo="Puerto" alinear="centro" />),
    );
    const [rotulo] = rotulosDe(escena.elementos);
    expect(rotulo).toBeDefined();
    if (rotulo === undefined) return;
    expect(rotulo.caja.x + rotulo.caja.ancho / 2).toBeCloseTo(100, 9);
    expect(rotulo.caja.y + rotulo.caja.alto / 2).toBeCloseTo(50, 9);
  });

  it('parte el nombre en renglones cuando no cabe en uno pero sí en alto', () => {
    const { escena, problemas } = componer(
      enLienzo(
        <Bloque pieza="rob" x={10} y={10} ancho={130} alto={80} rotulo="Búfer de reordenación" cuerpo={15} />,
      ),
    );
    expect(problemas).toEqual([]);
    const [rotulo] = rotulosDe(escena.elementos);
    expect(rotulo?.renglones.map((r) => r.texto)).toEqual(['Búfer de', 'reordenación']);
    const paso = (alturasDe(NOMBRE).ascendente + alturasDe(NOMBRE).descendente) * 15;
    expect((rotulo?.renglones[1]?.base ?? 0) - (rotulo?.renglones[0]?.base ?? 0)).toBeCloseTo(paso, 9);
  });

  it('avisa de cuánto falta cuando el nombre no cabe, y no lo dibuja recortado', () => {
    const { escena, problemas } = componer(
      enLienzo(<Bloque pieza="rob" x={10} y={10} ancho={60} alto={30} rotulo="Búfer de reordenación" />),
    );
    expect(problemas).toHaveLength(1);
    expect(problemas[0]).toMatch(/^El nombre de «rob» no cabe: faltan \d+\.\d unidades\./);
    expect(rotulosDe(escena.elementos)).toEqual([]);
  });

  it('pone el detalle debajo, más pequeño y sin número', () => {
    const { escena, problemas } = componer(
      enLienzo(
        <Bloque
          pieza="l1d"
          x={0}
          y={0}
          ancho={260}
          alto={90}
          rotulo="Caché L1 de datos"
          detalle="32 KiB · 8 vías"
        />,
      ),
      { numeros: new Map([['l1d', 1]]) },
    );
    expect(problemas).toEqual([]);
    const [nombre, detalle] = rotulosDe(escena.elementos);
    expect(detalle).toMatchObject({ clase: 'detalle', numero: null, cuerpo: 16, peso: 400 });
    expect((detalle?.caja.y ?? 0) > (nombre?.caja.y ?? 0) + (nombre?.caja.alto ?? 0)).toBe(true);
  });

  it('avisa del carácter que la letra no tiene, porque el navegador lo pintaría con otra', () => {
    const { problemas } = componer(
      enLienzo(<Bloque pieza="a" x={0} y={0} ancho={300} alto={80} rotulo="1 μs" />),
    );
    expect(problemas).toEqual(['En «a», la letra «interfaz» no tiene «μ»']);
  });

  it('da a cada nivel de anidamiento su cuerpo de letra', () => {
    const { escena, problemas } = componer(
      enLienzo(
        <Bloque pieza="a" x={0} y={0} ancho={400} alto={300} rotulo="A">
          <Bloque pieza="b" x={20} y={50} ancho={360} alto={230} rotulo="B">
            <Bloque pieza="c" x={20} y={50} ancho={300} alto={160} rotulo="C" />
          </Bloque>
        </Bloque>,
      ),
    );
    expect(problemas).toEqual([]);
    expect(piezasDe(escena.elementos).map(({ id, dentroDe, nivel }) => ({ id, dentroDe, nivel }))).toEqual([
      { id: 'a', dentroDe: null, nivel: 1 },
      { id: 'b', dentroDe: 'a', nivel: 2 },
      { id: 'c', dentroDe: 'b', nivel: 3 },
    ]);
    expect(rotulosDe(escena.elementos).map((r) => r.cuerpo)).toEqual([20, 15, 13]);
  });

  it('saca el nombre en llamada, fuera de la pieza y unido a ella, cuando la pieza es pequeña', () => {
    const { escena, problemas } = componer(
      enLienzo(<Bloque pieza="bit" x={180} y={130} ancho={16} alto={16} rotulo="Bit sucio" llamada />),
    );
    expect(problemas).toEqual([]);
    const [rotulo] = rotulosDe(escena.elementos);
    expect(rotulo?.llamada).not.toBeNull();
    expect(rotulo !== undefined && seSolapan(rotulo.caja, { x: 180, y: 130, ancho: 16, alto: 16 })).toBe(
      false,
    );
    // El rótulo queda dentro de su pieza en la escena, para que se ilumine con ella.
    expect(piezasDe(escena.elementos)[0]?.hijos.some((h) => h.tipo === 'rotulo')).toBe(true);
  });

  it('avisa si no hay sitio para la llamada', () => {
    const { problemas } = componer(
      enLienzo(<Bloque pieza="bit" x={0} y={0} ancho={16} alto={16} rotulo="Bit sucio" llamada />, 20, 20),
    );
    expect(problemas).toEqual(['No hay sitio libre alrededor de «bit» para su llamada']);
  });
});

describe('componer: lo que se monta o se sale', () => {
  it('dos piezas hermanas que se montan son un error', () => {
    const { problemas } = componer(
      enLienzo(
        <>
          <Bloque pieza="a" x={0} y={0} ancho={100} alto={100} />
          <Bloque pieza="b" x={90} y={0} ancho={100} alto={100} />
        </>,
      ),
    );
    expect(problemas).toEqual(['«a» y «b» se montan']);
  });

  it('dos piezas que solo se tocan por el borde no se montan', () => {
    const { problemas } = componer(
      enLienzo(
        <>
          <Bloque pieza="a" x={0} y={0} ancho={100} alto={100} />
          <Bloque pieza="b" x={100} y={0} ancho={100} alto={100} />
        </>,
      ),
    );
    expect(problemas).toEqual([]);
  });

  it('una parte que se sale de su pieza es un error', () => {
    const { problemas } = componer(
      enLienzo(
        <Bloque pieza="a" x={0} y={0} ancho={100} alto={100}>
          <Bloque pieza="b" x={50} y={50} ancho={60} alto={20} />
        </Bloque>,
      ),
    );
    expect(problemas).toEqual(['«b» se sale de «a»']);
  });

  it('lo que se sale del lienzo es un error', () => {
    const { problemas } = componer(enLienzo(<Bloque x={350} y={10} ancho={60} alto={20} />));
    expect(problemas).toEqual(['Un bloque en el lienzo se sale del lienzo']);
  });

  it('una parte que tapa el nombre de su pieza es un error', () => {
    const { problemas } = componer(
      enLienzo(
        <Bloque pieza="a" x={0} y={0} ancho={300} alto={200} rotulo="Núcleo">
          <Bloque pieza="b" x={4} y={4} ancho={100} alto={60} />
        </Bloque>,
      ),
    );
    expect(problemas).toEqual(['El rótulo «Núcleo» pisa «b»']);
  });

  it('dos rótulos que se pisan son un error', () => {
    const { problemas } = componer(
      enLienzo(
        <>
          <Rotulo x={10} y={50} texto="Hola" />
          <Rotulo x={14} y={54} texto="Adiós" />
        </>,
      ),
    );
    expect(problemas).toEqual(['Los rótulos «Hola» y «Adiós» se pisan']);
  });

  it('un rótulo suelto encima de una pieza que no es la suya es un error', () => {
    const { problemas } = componer(
      enLienzo(
        <>
          <Bloque pieza="a" x={0} y={0} ancho={100} alto={100} />
          <Rotulo x={50} y={50} texto="nota" />
        </>,
      ),
    );
    expect(problemas).toEqual(['El rótulo «nota» pisa «a»']);
  });

  it('una flecha que tacha un rótulo es un error; una que pasa cerca no', () => {
    const tacha = componer(
      enLienzo(
        <>
          <Rotulo x={100} y={100} texto="Dato" />
          <Flecha
            puntos={[
              { x: 50, y: 95 },
              { x: 200, y: 95 },
            ]}
          />
        </>,
      ),
    );
    expect(tacha.problemas).toEqual(['Una flecha en el lienzo tacha el rótulo «Dato»']);
    const cerca = componer(
      enLienzo(
        <>
          <Rotulo x={100} y={100} texto="Dato" />
          <Flecha
            puntos={[
              { x: 50, y: 120 },
              { x: 200, y: 120 },
            ]}
          />
        </>,
      ),
    );
    expect(cerca.problemas).toEqual([]);
  });
});

describe('componer: celdas, grupos y componentes', () => {
  it('las celdas de una rejilla se tocan sin montarse, y cada una puede ser una pieza', () => {
    const { escena, problemas } = componer(
      enLienzo(
        <Celdas
          pieza="linea"
          x={10}
          y={10}
          filas={2}
          columnas={4}
          ancho={40}
          alto={24}
          texto={(f, c) => (f * 4 + c).toString(16)}
          piezaDe={(f, c) => `byte-${f * 4 + c}`}
        />,
      ),
    );
    expect(problemas).toEqual([]);
    const piezas = piezasDe(escena.elementos);
    expect(piezas[0]).toMatchObject({ id: 'linea', nivel: 1, caja: { x: 10, y: 10, ancho: 160, alto: 48 } });
    expect(piezas.slice(1).map((p) => [p.id, p.dentroDe, p.nivel])).toEqual(
      Array.from({ length: 8 }, (_, i) => [`byte-${i}`, 'linea', 2]),
    );
    const septima = piezas.find((p) => p.id === 'byte-7');
    const rotulo = septima === undefined ? undefined : rotulosDe(septima.hijos)[0];
    expect(rotulo).toMatchObject({
      letra: 'codigo',
      clase: 'celda',
      para: 'byte-7',
      renglones: [{ texto: '7' }],
    });
    // Centrado en su celda, la de la fila 1 y la columna 3.
    expect((rotulo?.caja.x ?? 0) + (rotulo?.caja.ancho ?? 0) / 2).toBeCloseTo(10 + 3 * 40 + 20, 9);
    expect((rotulo?.caja.y ?? 0) + (rotulo?.caja.alto ?? 0) / 2).toBeCloseTo(10 + 24 + 12, 9);
  });

  it('avisa del texto que no cabe en su celda', () => {
    const { problemas } = componer(
      enLienzo(<Celdas x={0} y={0} filas={1} columnas={1} ancho={20} alto={20} texto={() => '0xffff'} />),
    );
    expect(problemas).toEqual(['El texto «0xffff» no cabe en la celda (0, 0) del lienzo']);
  });

  it('un grupo desplaza y escala lo que lleva dentro, letra incluida', () => {
    const { escena, problemas } = componer(
      enLienzo(
        <Grupo x={100} y={50} escala={0.5}>
          <Bloque pieza="p" x={0} y={0} ancho={200} alto={100} rotulo="Puerto" cuerpo={24} />
        </Grupo>,
      ),
    );
    expect(problemas).toEqual([]);
    expect(piezasDe(escena.elementos)[0]).toMatchObject({
      caja: { x: 100, y: 50, ancho: 100, alto: 50 },
      escala: 0.5,
    });
    const [rotulo] = rotulosDe(escena.elementos);
    expect(rotulo?.cuerpo).toBe(12);
    expect(rotulo?.caja.ancho).toBeCloseTo(medirTexto('Puerto', NOMBRE, 24) / 2, 9);
  });

  it('un grupo con pieza ocupa lo que ocupan sus partes', () => {
    const { escena } = componer(
      enLienzo(
        <Grupo pieza="g" x={10} y={10}>
          <Bloque pieza="a" x={0} y={0} ancho={50} alto={50} />
          <Bloque pieza="b" x={100} y={20} ancho={50} alto={50} />
        </Grupo>,
      ),
    );
    expect(piezasDe(escena.elementos).map((p) => [p.id, p.dentroDe])).toEqual([
      ['g', null],
      ['a', 'g'],
      ['b', 'g'],
    ]);
    expect(piezasDe(escena.elementos)[0]?.caja).toEqual({ x: 10, y: 10, ancho: 150, alto: 70 });
  });

  it('despliega los componentes del autor', () => {
    function Par({ x }: { readonly x: number }): ReactNode {
      return (
        <>
          <Bloque pieza={`a${x}`} x={x} y={0} ancho={40} alto={40} />
          <Bloque pieza={`b${x}`} x={x} y={50} ancho={40} alto={40} />
        </>
      );
    }
    const { escena, problemas } = componer(
      enLienzo(
        <>
          <Par x={0} />
          <Par x={50} />
        </>,
      ),
    );
    expect(problemas).toEqual([]);
    expect(piezasDe(escena.elementos).map((p) => p.id)).toEqual(['a0', 'b0', 'a50', 'b50']);
  });

  it('agrupa en capas lo que se muestra y oculta junto', () => {
    const { escena } = componer(
      enLienzo(
        <Capa nombre="Rutas de datos">
          <Bloque pieza="a" x={0} y={0} ancho={40} alto={40} />
        </Capa>,
      ),
    );
    expect(escena.elementos).toMatchObject([
      { tipo: 'capa', nombre: 'Rutas de datos', hijos: [{ tipo: 'pieza', id: 'a' }] },
    ]);
  });
});

describe('componer: trazos con texto', () => {
  it('la cota escribe su medida fuera de lo medido, sin tocar la línea', () => {
    const { escena, problemas } = componer(
      enLienzo(<Cota desde={{ x: 20, y: 100 }} hasta={{ x: 220, y: 100 }} texto="64 bytes" />),
    );
    expect(problemas).toEqual([]);
    expect(trazosDe(escena.elementos).map((t) => [t.clase, t.inicio, t.fin])).toEqual([
      ['cota', 'ninguna', 'ninguna'],
      ['cota', 'ninguna', 'ninguna'],
      ['cota', 'flecha', 'flecha'],
    ]);
    const [rotulo] = rotulosDe(escena.elementos);
    // La línea de cota va 12 unidades por encima; el texto, 3 más arriba.
    expect((rotulo?.caja.y ?? 0) + (rotulo?.caja.alto ?? 0)).toBeCloseTo(85, 9);
    expect((rotulo?.caja.x ?? 0) + (rotulo?.caja.ancho ?? 0) / 2).toBeCloseTo(120, 9);
  });

  it('el bus lleva su barra inclinada y su anchura escrita', () => {
    const { escena, problemas } = componer(
      enLienzo(
        <Bus
          puntos={[
            { x: 20, y: 150 },
            { x: 300, y: 150 },
          ]}
          anchura="256 bits"
        />,
      ),
    );
    expect(problemas).toEqual([]);
    expect(trazosDe(escena.elementos).map((t) => [t.clase, t.grosor])).toEqual([
      ['bus', 3],
      ['guia', 1.25],
    ]);
    expect(rotulosDe(escena.elementos)).toMatchObject([
      { clase: 'cota', renglones: [{ texto: '256 bits' }] },
    ]);
  });

  it('la llave pone su texto al lado del pico', () => {
    const { escena, problemas } = componer(
      enLienzo(<Llave x={300} y={20} largo={200} lado="derecha" texto="8 vías" />),
    );
    expect(problemas).toEqual([]);
    expect(escena.elementos[0]).toMatchObject({ tipo: 'curva', clase: 'llave' });
    const [rotulo] = rotulosDe(escena.elementos);
    expect((rotulo?.caja.x ?? 0) > 310).toBe(true);
    expect((rotulo?.caja.y ?? 0) + (rotulo?.caja.alto ?? 0) / 2).toBeCloseTo(120, 9);
  });

  it('la lupa une la zona con su ampliación', () => {
    const { escena, problemas } = componer(
      enLienzo(
        <Lupa
          zona={{ x: 20, y: 20, ancho: 40, alto: 40 }}
          detalle={{ x: 200, y: 60, ancho: 160, alto: 160 }}
          texto="Detalle"
        />,
      ),
    );
    expect(problemas).toEqual([]);
    const uniones = trazosDe(escena.elementos).slice(2);
    expect(uniones.map((t) => t.puntos)).toEqual([
      [
        { x: 60, y: 20 },
        { x: 200, y: 60 },
      ],
      [
        { x: 60, y: 60 },
        { x: 200, y: 220 },
      ],
    ]);
  });

  it('el corte marca sus dos extremos con su letra', () => {
    const { escena, problemas } = componer(
      enLienzo(<Corte desde={{ x: 50, y: 150 }} hasta={{ x: 350, y: 150 }} nombre="A" />),
    );
    expect(problemas).toEqual([]);
    expect(rotulosDe(escena.elementos).map((r) => r.renglones[0]?.texto)).toEqual(['A', 'A']);
  });
});

describe('componer: errores de escritura', () => {
  it('un dibujo empieza por <Lienzo>', () => {
    expect(() => componer(<Bloque x={0} y={0} ancho={1} alto={1} />)).toThrow(
      'Un dibujo empieza por <Lienzo>',
    );
  });

  it('acepta un componente que devuelve el lienzo', () => {
    function Dibujo(): ReactNode {
      return enLienzo(<Bloque pieza="a" x={0} y={0} ancho={40} alto={40} />);
    }
    expect(piezasDe(componer(<Dibujo />).escena.elementos).map((p) => p.id)).toEqual(['a']);
  });

  it('avisa de lo que no es una primitiva y del texto suelto', () => {
    const { problemas } = componer(
      enLienzo(
        <>
          <rect />
          texto
        </>,
      ),
    );
    expect(problemas).toEqual([
      '<rect> no es una primitiva del juego de dibujo (en el lienzo)',
      'En el lienzo hay texto suelto: los textos van en <Rotulo> o en un rótulo',
    ]);
  });

  it('las primitivas no se pintan solas', () => {
    expect(() => Bloque({ x: 0, y: 0, ancho: 1, alto: 1 })).toThrow('<Bloque> solo tiene sentido');
  });
});
