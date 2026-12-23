import { describe, expect, it } from 'vitest';
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { todasLasPiezas } from '../comun/piezas.ts';
import type { Nivel, NivelDeAbajo } from '../comun/cache.ts';
import { motorDeCache } from './motor.ts';
import { examinar, piezas } from './piezas.ts';
import type { Programa } from './programas.ts';
import type { AccionDeMesa, EstadoDeMesa } from './tipos.ts';

const L1: Nivel = {
  nombre: 'L1d',
  bytes: 128,
  vias: 1,
  bytesPorLinea: 64,
  reemplazo: 'lru',
  escritura: 'diferida',
  reservaEnEscritura: true,
};
const L2: NivelDeAbajo = { ...L1, nombre: 'L2', bytes: 256, vias: 2, inclusion: 'inclusiva' };

const MATRIZ: Programa = { tipo: 'sumar-matriz', orden: 'columnas', filas: 4, columnas: 8 };

const iniciar = (programa: Programa, niveles: readonly [Nivel, ...NivelDeAbajo[]] = [L1]): EstadoDeMesa =>
  motorDeCache.iniciar({
    carriles: [{ nombre: 'Programa', cache: { niveles, semilla: 1 }, programa }],
    ritmo: 'movimiento',
    latencias: niveles.length === 1 ? [4, 100] : [4, 14, 100],
    gemela: true,
  });

const hacer = (estado: EstadoDeMesa, ...acciones: readonly AccionDeMesa[]): EstadoDeMesa =>
  acciones.reduce((actual, accion) => motorDeCache.reducir(actual, accion).estado, estado);

const pasos = (cuantos: number, tipo: 'movimiento' | 'acceso' = 'movimiento'): AccionDeMesa[] =>
  Array.from({ length: cuantos }, () => ({ tipo }));

const valores = (estado: EstadoDeMesa, ...ids: readonly string[]): readonly (string | undefined)[] =>
  ids.map((id) => examinar(estado, id)?.valor);

describe('la dirección', () => {
  it('no está hasta que se pide algo, y entonces se ve partida por sus bits', () => {
    const inicio = iniciar(MATRIZ);
    expect(piezas(inicio)).toEqual(['programa', 'nucleo', 'nivel-1', 'gemela', 'memoria']);
    // La segunda lectura es a[1][0]: 64 = 0000 0 1 000000.
    const estado = hacer(inicio, ...pasos(6));
    expect(
      valores(estado, 'direccion', 'direccion/etiqueta', 'direccion/conjunto', 'direccion/desplazamiento'),
    ).toEqual(['0x040', '00000', '1', '000000']);
    expect(examinar(estado, 'direccion')?.relaciones).toEqual([
      {
        tipo: 'apunta',
        hacia: 'memoria/linea-1',
        explicacion: 'Cae en la línea 1, a 0 bytes de su principio.',
      },
    ]);
    expect(examinar(estado, 'direccion/conjunto')?.relaciones[0]?.hacia).toBe('nivel-1/conjunto-1');
  });

  it('no tiene trozo de conjunto si la caché no está partida en conjuntos', () => {
    const estado = hacer(iniciar(MATRIZ, [{ ...L1, vias: 2 }]), ...pasos(1));
    expect(examinar(estado, 'direccion')?.partes).toEqual(['direccion/etiqueta', 'direccion/desplazamiento']);
    expect(examinar(estado, 'direccion/conjunto')).toBeNull();
    expect(examinar(estado, 'nivel-1/conjunto-0')?.nombre).toBe('Todas las vías');
  });
});

describe('una línea que viaja conserva su nombre', () => {
  const padre = (estado: EstadoDeMesa, id: string): string | null | undefined => examinar(estado, id)?.padre;

  it('al subir ya se llama como la copia que será', () => {
    // Pedir, buscar en la L1d, buscar en la L2, elegir vía y guardarla en la L2.
    const subiendo = hacer(iniciar(MATRIZ, [L1, L2]), ...pasos(5));
    expect(padre(subiendo, 'nivel-2/copia-0')).toBe('nivel-2/conjunto-0/via-0');
    expect(padre(subiendo, 'nivel-1/copia-0')).toBe('camino');
    expect(examinar(subiendo, 'camino')).toMatchObject({ valor: 'la línea 0', partes: ['nivel-1/copia-0'] });
    expect(examinar(subiendo, 'nivel-1/copia-0')?.nombre).toBe('Línea 0, camino de la L1d');

    const arriba = hacer(subiendo, ...pasos(2));
    expect(padre(arriba, 'nivel-1/copia-0')).toBe('nivel-1/conjunto-0/via-0');
    expect(valores(arriba, 'nivel-1/copia-0')).toEqual(valores(subiendo, 'nivel-1/copia-0'));
  });

  it('al núcleo sube solo el dato pedido', () => {
    const estado = hacer(iniciar(MATRIZ), ...pasos(4));
    expect(examinar(estado, 'dato-pedido')).toMatchObject({
      padre: 'camino',
      nombre: 'El dato pedido',
      valor: '0',
    });
    const entregado = hacer(estado, ...pasos(1));
    expect(examinar(entregado, 'dato-pedido')).toBeNull();
    expect(examinar(entregado, 'camino')).toBeNull();
  });

  it('al bajar sucia sigue siendo la misma copia hasta que la memoria la recibe', () => {
    const sucia = hacer(
      iniciar(MATRIZ),
      ...pasos(1, 'acceso'),
      { tipo: 'escribir', carril: 0, direccion: 0, valor: 9 },
      ...pasos(3),
    );
    expect(valores(sucia, 'nivel-1/conjunto-0/via-0')).toEqual(['etiqueta 0, sucia, la próxima en salir']);
    // a[1][0] entra en el otro conjunto; a[2][0] echa a la línea 0: pedir, buscar, elegir y echar.
    const saliendo = hacer(sucia, ...pasos(1, 'acceso'), ...pasos(4));
    expect(examinar(saliendo, 'nivel-1/copia-0')).toMatchObject({
      padre: 'camino',
      nombre: 'Línea 0, que sale de la L1d',
    });
    expect(valores(saliendo, 'nivel-1/copia-0/dato-0', 'memoria/linea-0/dato-0')).toEqual(['9', '0 (viejo)']);
    const abajo = hacer(saliendo, ...pasos(1));
    expect(examinar(abajo, 'nivel-1/copia-0')).toBeNull();
    expect(valores(abajo, 'memoria/linea-0/dato-0')).toEqual(['9']);
  });

  it('si la línea se queda, lo que baja es la escritura', () => {
    const directa = iniciar(MATRIZ, [
      { ...L1, escritura: 'inmediata' },
      { ...L2, escritura: 'inmediata' },
    ]);
    const escribir: AccionDeMesa = { tipo: 'escribir', carril: 0, direccion: 0, valor: 9 };
    // Con la línea dentro: pedir, encontrarla, escribir en la L1d y mandar la escritura abajo.
    const bajando = hacer(directa, ...pasos(1, 'acceso'), escribir, ...pasos(3));
    expect(examinar(bajando, 'nivel-1/copia-0')?.padre).toBe('nivel-1/conjunto-0/via-0');
    expect(examinar(bajando, 'nivel-1/escritura-0')).toMatchObject({
      padre: 'camino',
      nombre: 'Escritura en la línea 0',
    });
  });
});

describe('lo que se puede señalar', () => {
  const estado = hacer(iniciar(MATRIZ, [L1, L2]), ...pasos(3, 'acceso'));

  it('la memoria dice dónde hay copia de cada línea', () => {
    expect(valores(estado, 'memoria/linea-1', 'memoria/linea-3')).toEqual([
      '10 · 11 · 12 · 13 · 14 · 15 · 16 · 17 (copiada en L1d y L2)',
      '30 · 31 · 32 · 33 · 34 · 35 · 36 · 37',
    ]);
  });

  it('una copia dice si la memoria sigue atrasada, aunque haya vuelto limpia de la L2', () => {
    const cuatro: Nivel = { ...L1, bytes: 256, vias: 2 };
    const debajo: NivelDeAbajo = { ...cuatro, nombre: 'L2', bytes: 1024, vias: 4, inclusion: 'inclusiva' };
    const deOcho: Programa = { ...MATRIZ, filas: 8 };
    const vuelta = hacer(
      iniciar(deOcho, [cuatro, debajo]),
      { tipo: 'escribir', carril: 0, direccion: 0, valor: 77 },
      // Acaba la escritura, baja la primera columna y vuelve a por la línea 0.
      ...pasos(10, 'acceso'),
    );
    const deLaCopia = (linea: number): string | undefined =>
      examinar(vuelta, `nivel-1/copia-${linea}`)?.relaciones[0]?.explicacion;
    expect(deLaCopia(0)).toBe(
      'Se copió de ahí, y desde entonces el programa ha escrito valores que ahí no han llegado.',
    );
    expect(deLaCopia(6)).toBe('Tiene lo mismo que la original.');
  });

  it.each([
    { latencias: [3, 240] as const, matiz: 'En un Pentium M, según Intel', categoria: 'observacion' },
    { latencias: [4, 100] as const, matiz: 'De ejemplo', categoria: 'ilustracion' },
  ])('con $latencias ciclos, dice de dónde sale el número', ({ latencias, matiz, categoria }) => {
    const { configuracion } = iniciar(MATRIZ);
    const inicio = motorDeCache.iniciar({ ...configuracion, latencias });
    for (const pieza of ['nivel-1', 'memoria']) {
      expect(examinar(inicio, pieza)?.cifras).toContainEqual(
        expect.objectContaining({ nombre: 'Lo que tarda en contestar', matiz, categoria }),
      );
    }
  });

  it('una caché exclusiva guarda lo que echa la de encima, y la memoria no le entrega nada', () => {
    const inicio = iniciar(MATRIZ, [L1, { ...L2, inclusion: 'exclusiva' }]);
    expect(examinar(inicio, 'nivel-2')?.explicacion).toMatch(
      /^Guarda las líneas que echa la L1d\. Si una vuelve a hacer falta, la entrega y se queda sin ella\. /u,
    );
    expect(examinar(inicio, 'memoria')?.relaciones[0]?.hacia).toBe('nivel-1');
    const inclusiva = iniciar(MATRIZ, [L1, L2]);
    expect(examinar(inclusiva, 'nivel-2')?.explicacion).toMatch(/^Guarda copias de las líneas/u);
    expect(examinar(inclusiva, 'memoria')?.relaciones[0]?.hacia).toBe('nivel-2');
  });

  it('el núcleo dice de qué caché son sus aciertos si hay más de una', () => {
    const cifras = (...niveles: readonly NivelDeAbajo[]): readonly string[] | undefined =>
      examinar(iniciar(MATRIZ, [L1, ...niveles]), 'nucleo')
        ?.cifras?.map(({ nombre }) => nombre)
        .slice(1);
    expect(cifras()).toEqual(['Aciertos', 'Fallos']);
    expect(cifras(L2)).toEqual(['Aciertos en la L1d', 'Fallos en la L1d']);
  });

  it('la caché sin conjuntos culpa también al reemplazo si no es LRU', () => {
    const culpa = (reemplazo: Nivel['reemplazo']): string | undefined =>
      examinar(iniciar(MATRIZ, [{ ...L1, reemplazo }]), 'gemela')?.explicacion;
    expect(culpa('lru')).toMatch(/la culpa es del reparto en conjuntos\.$/u);
    expect(culpa('fifo')).toMatch(/la culpa es del reparto en conjuntos o de cómo se elige la que sale\.$/u);
  });

  it('la caché sin conjuntos ordena sus líneas por la última vez que se usaron', () => {
    expect(examinar(estado, 'gemela')?.partes).toEqual(['gemela/linea-2', 'gemela/linea-1']);
    expect(valores(estado, 'gemela/linea-2', 'gemela/linea-1')).toEqual([
      'la última que se ha usado',
      '1 línea usada después',
    ]);
  });

  it('el programa señala la línea de código por la que va', () => {
    expect(valores(estado, 'programa', 'programa/linea-5', 'programa/linea-1')).toEqual([
      '3 de 32 accesos',
      '`suma += a[f][c];` (aquí va)',
      '`long a[4][8];`',
    ]);
  });

  it('un puntero apunta al dato que está en la dirección que guarda', () => {
    const cadena = iniciar({ tipo: 'seguir-punteros', nodos: 3, bytesPorNodo: 64, semilla: 1 });
    const primero = examinar(cadena, 'memoria/linea-0/dato-0');
    const destino = primero?.relaciones[0];
    expect(destino?.tipo).toBe('apunta');
    expect(primero?.valor).toBe(
      `\`0x${(64 * Number(destino?.hacia.at(-1))).toString(16).padStart(3, '0')}\``,
    );
  });

  it('de una caché grande solo se enseñan los conjuntos con algo dentro y el que se está mirando', () => {
    const grande = iniciar(MATRIZ, [{ ...L1, bytes: 32 * 64 }]);
    expect(examinar(grande, 'nivel-1')?.partes).toEqual([]);
    const mirando = hacer(grande, ...pasos(1, 'acceso'), ...pasos(1));
    expect(examinar(mirando, 'nivel-1')?.partes).toEqual(['nivel-1/conjunto-0', 'nivel-1/conjunto-1']);
    expect(examinar(mirando, 'nivel-1/conjunto-7')).toBeNull();
    expect(examinar(mirando, 'nivel-1/conjunto-7/via-0')).toBeNull();
  });

  it('con muchos datos, las líneas se enseñan enteras y no se abren', () => {
    const larga = hacer(
      iniciar({ tipo: 'sumar-uno-de-cada', elementos: 256, cada: 16 }),
      ...pasos(1, 'acceso'),
    );
    expect(examinar(larga, 'nivel-1/copia-0')?.partes).toEqual([]);
    expect(examinar(larga, 'memoria/linea-0')?.partes).toEqual([]);
    expect(examinar(larga, 'memoria/linea-0/dato-0')).toBeNull();
    expect(examinar(larga, 'nivel-1/copia-0/dato-0')).toBeNull();
  });

  it.each([
    'nada',
    'programa/linea-0',
    'programa/linea-9',
    'nucleo/algo',
    'direccion/otro',
    'nivel-3',
    'nivel-1/conjunto-2',
    'nivel-1/conjunto-0/via-1',
    'nivel-1/copia-3',
    'nivel-1/copia-2/dato-0',
    'nivel-1/escritura-0',
    'memoria/linea-4',
    'memoria/linea-0/dato-8',
    'memoria/otra',
    'gemela/linea-0',
    'camino',
    'camino/algo',
    'dato-pedido',
    'dato-pedido/algo',
    'carril-1',
  ])('«%s» no existe', (id) => {
    expect(examinar(estado, id)).toBeNull();
  });

  it('la caché sin conjuntos solo está cuando la escena la enseña', () => {
    const sinGemela = motorDeCache.iniciar({ ...estado.configuracion, gemela: false });
    expect(piezas(sinGemela)).not.toContain('gemela');
    expect(examinar(sinGemela, 'gemela')).toBeNull();
  });
});

describe('el inventario completo de un instante', () => {
  it('se lee de arriba abajo', async () => {
    const estado = hacer(iniciar(MATRIZ, [L1, L2]), ...pasos(4, 'acceso'), ...pasos(4));
    const renglon = ({ id, nombre, valor, explicacion, cifras = [], relaciones }: PiezaViva): string =>
      [
        `${id}\n  ${nombre}: ${valor}\n  ${explicacion}`,
        ...cifras.map(
          (cifra) =>
            `  · ${cifra.nombre}: ${cifra.valor}${cifra.matiz === undefined ? '' : ` (${cifra.matiz})`}`,
        ),
        ...relaciones.map(({ tipo, hacia, explicacion: porque }) => `  → ${tipo} ${hacia}: ${porque}`),
      ].join('\n');
    const todas = [...todasLasPiezas({ piezas, examinar }, estado).values()].map(renglon).join('\n\n');
    await expect(`${todas}\n`).toMatchFileSnapshot('_pruebas/inventario.txt');
  });
});
