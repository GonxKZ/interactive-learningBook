import { describe, expect, it } from 'vitest';
import type { Recorrido } from '../anatomia/anatomia.ts';
import {
  defectosDelMontaje,
  leerMontaje,
  pasosDe,
  pasosSinMotivo,
  suNumero,
  suPaso,
  suRecorrido,
} from './contrato.ts';
import type { Exportado } from './contrato.ts';
import type { Montaje, Solido } from './montaje.ts';

const caja = (id: string, altura: number): Solido => ({
  id,
  forma: 'caja',
  en: [0, altura, 0],
  mide: [1, 1, 1],
  material: 'papel',
});
const con = (altura: number): Montaje => ({
  metros: 0.01,
  pose: { mira: [0, 0, 0], distancia: 10, grados: 0, altura: 0 },
  solidos: [caja('una', altura)],
});
const recorrido = (id: string): Recorrido => ({
  id,
  titulo: id,
  pasos: [
    { pieza: 'a', texto: 'Uno.' },
    { pieza: 'b', texto: 'Dos.' },
  ],
});

const bueno = {
  montaje: (altura: number) => con(altura),
  REPOSO: 7,
  estadoDelPaso: (cual: string, paso: number) =>
    suRecorrido(['sube', 'otro'], cual) === 'sube' ? suPaso([0, 1], paso) : suPaso([7, 7], paso),
};
const fijo: Exportado = { montaje: () => con(3) };
const loQueDice = (modulo: Exportado, ...ids: readonly string[]) =>
  defectosDelMontaje(modulo, ids.map(recorrido));

describe('leer un montaje', () => {
  it('en reposo está como dice `REPOSO`, y en cada paso como dice `estadoDelPaso`', () => {
    const { enReposo, enElPaso } = leerMontaje(bueno);
    expect(enReposo).toEqual(con(7));
    expect([enElPaso('sube', 0), enElPaso('sube', 1), enElPaso('otro', 1)]).toEqual([con(0), con(1), con(7)]);
  });

  it('el mismo paso da siempre el mismo objeto', () => {
    const { enElPaso } = leerMontaje(bueno);
    expect(enElPaso('sube', 1)).toBe(enElPaso('sube', 1));
    expect(enElPaso('otro', 1)).not.toBe(enElPaso('sube', 1));
  });

  it('el que no cambia está siempre igual, sea una función o el montaje mismo', () => {
    for (const modulo of [fijo, { montaje: con(3) }]) {
      const { enReposo, enElPaso } = leerMontaje(modulo);
      expect([enReposo, enElPaso('cualquiera', 4)]).toEqual([con(3), con(3)]);
    }
  });

  it.each<[string, Exportado, RegExp]>([
    ['sin montaje', {}, /No exporta `montaje`/u],
    ['pide un estado y no dice cuál', { montaje: bueno.montaje }, /ni `REPOSO`|no exporta `REPOSO`/u],
    ['solo dice los pasos', { ...bueno, REPOSO: undefined }, /No exporta `REPOSO`/u],
    ['solo dice el reposo', { ...bueno, estadoDelPaso: undefined }, /No exporta `estadoDelPaso/u],
    ['los pasos no son una función', { ...bueno, estadoDelPaso: [1, 2] }, /No exporta `estadoDelPaso/u],
    ['el montaje no es una función', { ...bueno, montaje: con(1) }, /no es una función/u],
    ['no da un montaje', { montaje: () => ({ solidos: [] }) }, /no da un montaje sin estado/u],
    ['nada en reposo', { ...bueno, montaje: () => null }, /no da un montaje en `REPOSO`/u],
  ])('dice qué le falta: %s', (_, modulo, mensaje) => {
    expect(() => leerMontaje(modulo)).toThrow(mensaje);
  });

  it('un paso que no se puede dibujar lo dice con su nombre, contado desde 1', () => {
    const { enElPaso } = leerMontaje({
      ...bueno,
      montaje: (altura: number) => (altura === 1 ? undefined : con(altura)),
    });
    expect(() => enElPaso('sube', 1)).toThrow('en el paso 2 de «sube»');
  });
});

describe('lo que le falta a un montaje', () => {
  it('nada, si cada recorrido cambia el dibujo o se dice por qué no', () => {
    expect(loQueDice(bueno, 'sube')).toEqual([]);
    expect(loQueDice({ ...bueno, SIN_CAMBIO: { otro: 'Porque sí.' } }, 'sube', 'otro')).toEqual([]);
    expect(loQueDice(fijo)).toEqual([]);
  });

  it('dice cada recorrido en el que no cambia nada y nadie lo explica', () => {
    const quieto = 'En «otro» no cambia nada de un paso a otro, y `SIN_CAMBIO` no dice por qué';
    expect(loQueDice(bueno, 'sube', 'otro')).toEqual([quieto]);
    expect(loQueDice(fijo, 'otro')).toEqual([quieto]);
    expect(loQueDice({ ...bueno, SIN_CAMBIO: { otro: ' ' } }, 'otro')).toEqual([quieto]);
  });

  it('mover la cámara no cuenta como un cambio, ni la de fuera ni la de dentro', () => {
    const lejos = (montaje: Montaje, distancia: number): Montaje => ({
      ...montaje,
      pose: { ...montaje.pose, distancia },
    });
    const dentroDe = (suyo: Montaje): Montaje => ({
      ...con(1),
      dentro: { pieza: 'a', en: [0, 0, 0], montaje: suyo },
    });
    const soloLaCamara = 'En «sube» no cambia nada de un paso a otro, y `SIN_CAMBIO` no dice por qué';
    const montaje = (paso: number) => lejos(con(1), 10 + paso);
    expect(loQueDice({ ...bueno, montaje }, 'sube')).toEqual([soloLaCamara]);
    const porDentro = (paso: number) => dentroDe(lejos(con(1), 10 + paso));
    expect(loQueDice({ ...bueno, montaje: porDentro }, 'sube')).toEqual([soloLaCamara]);
    expect(loQueDice({ ...bueno, montaje: (paso: number) => dentroDe(con(paso)) }, 'sube')).toEqual([]);
  });

  it('dibujar un recorrido que no existe es un defecto', () => {
    const modulo = { ...bueno, estadoDelPaso: (_: string, paso: number) => suPaso([0, 1], paso) };
    expect(loQueDice(modulo, 'sube')).toEqual([
      '`estadoDelPaso` contesta a un recorrido que no existe: pásalo por `suRecorrido`',
    ]);
  });

  it('dibujar un paso de más es un defecto, y se dice cuántos hay', () => {
    const modulo = {
      ...bueno,
      estadoDelPaso: (cual: string, paso: number) =>
        suRecorrido(['sube', 'otro'], cual) === 'sube' ? paso : 7,
      SIN_CAMBIO: { otro: 'Se compara, y no se mueve.' },
    };
    const deMas = (cual: string) =>
      `En «${cual}» dibuja un paso 3, y tiene 2: pásalo por \`suPaso\` o por \`suNumero\``;
    expect(loQueDice(modulo, 'sube', 'otro')).toEqual([deMas('sube'), deMas('otro')]);
  });

  it('dos sólidos con el mismo nombre se dicen una vez, estén en reposo o en un paso', () => {
    const doble = (altura: number): Montaje => ({
      ...con(altura),
      solidos: [caja('una', altura), caja('otra', 0), caja('una', 3)],
    });
    const dicho = ['Hay dos sólidos que se llaman «una»'];
    expect(loQueDice({ montaje: doble(1) })).toEqual(dicho);
    expect(loQueDice({ ...bueno, montaje: (a: number) => (a === 7 ? con(a) : doble(a)) }, 'sube')).toEqual(
      dicho,
    );
  });

  it('una explicación que sobra también es un defecto', () => {
    expect(loQueDice({ ...bueno, SIN_CAMBIO: { sube: 'No cambia.', viejo: 'Ya no está.' } }, 'sube')).toEqual(
      [
        '`SIN_CAMBIO` explica «viejo», que no es ningún recorrido',
        'En «sube» sí cambia algo: quítalo de `SIN_CAMBIO`',
      ],
    );
  });

  it('un recorrido que falla no esconde lo que le pasa a los demás', () => {
    const modulo = {
      ...bueno,
      estadoDelPaso: (cual: string, paso: number) => {
        if (cual !== 'otro') throw new RangeError('No lo conozco');
        return suPaso([7, 7], paso);
      },
    };
    expect(loQueDice(modulo, 'roto', 'otro')).toEqual(['No lo conozco', expect.stringContaining('«otro»')]);
    expect(loQueDice({}, 'roto', 'otro')).toEqual(['No exporta `montaje`']);
  });
});

describe('los pasos en los que no ocurre nada', () => {
  const hilo = (radio: number, luz: number): readonly Solido[] => [
    { id: 'h', forma: 'hilo', en: [0, 0, 0], hasta: [1, 0, 0], radio, luz, material: 'cobre' },
    {
      id: 'h/punta',
      forma: 'esfera',
      en: [1, -radio * 2, 0],
      mide: [radio * 4, radio * 4, radio * 4],
      luz,
      material: 'cobre',
    },
  ];
  /** De un montaje por paso, el módulo que los exporta. */
  const con3 = (...pasos: readonly Montaje[]): Exportado => ({
    montaje: (paso: number) => pasos[paso] ?? con(0),
    REPOSO: 9,
    estadoDelPaso: (cual: string, paso: number) => suNumero([suRecorrido(['sube'], cual), 1, 2], paso),
  });
  const conSolidos = (...solidos: readonly Solido[]): Montaje => ({ ...con(0), solidos });
  const deTres: Recorrido = {
    ...recorrido('sube'),
    pasos: [
      { pieza: 'a', texto: 'Uno.' },
      { pieza: 'b', texto: 'Dos.' },
      { pieza: 'c', texto: 'Tres.' },
    ],
  };
  const sinMotivo = (modulo: Exportado) => pasosSinMotivo(modulo, [deTres]);

  it('ninguno, si cada uno cambia de sitio o de letra, por fuera o por dentro', () => {
    expect(sinMotivo(con3(con(0), con(1), con(2)))).toEqual([]);
    const dentro = (suyo: Montaje): Montaje => ({
      ...con(1),
      dentro: { pieza: 'a', en: [0, 0, 0], montaje: suyo },
    });
    expect(sinMotivo(con3(con(1), dentro(con(1)), dentro(con(2))))).toEqual([]);
    expect(sinMotivo(con3(dentro(con(1)), dentro(con(2)), dentro(con(2))))).toEqual(['sube/3']);
  });

  it('encender otra pieza no es que ocurra algo, ni engordar un hilo', () => {
    const luces = [0, 1, 0].map((luz) => conSolidos({ ...caja('una', 0), luz }));
    expect(sinMotivo(con3(...luces))).toEqual(['sube/2', 'sube/3']);
    const hilos = [conSolidos(...hilo(0.07, 0)), conSolidos(...hilo(0.12, 1)), conSolidos(...hilo(0.12, 1))];
    expect(sinMotivo(con3(...hilos))).toEqual(['sube/2', 'sube/3']);
  });

  it('una esfera que no es la punta de un hilo sí cuenta', () => {
    const bola = (x: number): Montaje =>
      conSolidos({ id: 'bola', forma: 'esfera', en: [x, 0, 0], mide: [1, 1, 1], material: 'papel' });
    expect(sinMotivo(con3(bola(0), bola(1), bola(2)))).toEqual([]);
  });

  it('lo que no se ve no es que ocurra algo: de qué pieza es un sólido y el número de sus listas', () => {
    const deOtra = ['a', 'b', 'b'].map((pieza, i) =>
      conSolidos({ ...caja('una', 0), pieza, ejemplar: String(i) }),
    );
    expect(sinMotivo(con3(...deOtra))).toEqual(['sube/2', 'sube/3']);
    const vasos = (edicion: number, ...llenos: readonly number[]): Montaje =>
      conSolidos({
        id: 'vasos',
        forma: 'vaso',
        en: [0, 0, 0],
        mide: [1, 1, 1],
        pared: 0.1,
        material: 'vidrio',
        copias: { cuantas: [2, 1, 1], paso: [2, 1, 1], luces: Uint8Array.from(llenos), edicion },
      });
    expect(sinMotivo(con3(vasos(1, 9, 0), vasos(2, 9, 0), vasos(3, 0, 9)))).toEqual(['sube/2']);
    const puntos = (edicion: number, x: number): Montaje =>
      conSolidos({
        id: 'puntos',
        forma: 'nube',
        en: [0, 0, 0],
        puntos: Float32Array.of(x, 0, 0, 1),
        diametro: 1,
        material: 'dato',
        edicion,
      });
    expect(sinMotivo(con3(puntos(1, 0), puntos(2, 0), puntos(3, 0.5)))).toEqual(['sube/2']);
  });

  it('donde la luz es el dato, encenderse cuenta, y en las demás piezas no', () => {
    const luces = (
      [
        [0, 0],
        [1, 0],
        [1, 1],
      ] as const
    ).map(([una, otra]) =>
      conSolidos(
        { ...caja('una', 0), pieza: 'transistor', luz: una },
        { ...caja('otra', 2), pieza: 'cable', luz: otra },
      ),
    );
    const modulo = con3(...luces);
    expect(sinMotivo({ ...modulo, LA_LUZ_ES: { transistor: 'Encendido, conduce.' } })).toEqual(['sube/3']);
    expect(sinMotivo({ ...modulo, LA_LUZ_ES: { cable: 'Lleva un 1.' } })).toEqual(['sube/2']);
    expect(sinMotivo({ ...modulo, LA_LUZ_ES: { transistor: ' ' } })).toEqual(['sube/2', 'sube/3']);
  });

  it('las luces de muchos iguales también señalan, si su pieza no dice otra cosa', () => {
    const fila = (...luces: readonly number[]): Montaje =>
      conSolidos({
        ...caja('fila', 0),
        pieza: 'fila',
        copias: { cuantas: [2, 1, 1], paso: [2, 1, 1], luces: Uint8Array.from(luces) },
      });
    const modulo = con3(fila(0, 0), fila(255, 0), fila(0, 255));
    expect(sinMotivo(modulo)).toEqual(['sube/2', 'sube/3']);
    expect(sinMotivo({ ...modulo, LA_LUZ_ES: { fila: 'Encendida, guarda un 1.' } })).toEqual([]);
  });

  it('la tabla de las luces habla de piezas dibujadas, y dice algo de cada una', () => {
    const modulo = con3(...[0, 1, 2].map((altura) => conSolidos({ ...caja('una', altura), pieza: 'a' })));
    const dicho = (LA_LUZ_ES: unknown) => defectosDelMontaje({ ...modulo, LA_LUZ_ES }, [deTres]);
    expect(dicho({ a: 'Conduce.' })).toEqual([]);
    expect(dicho({ a: '', b: 'Conduce.' })).toEqual([
      '`LA_LUZ_ES` no dice qué es la luz de «a»',
      '`LA_LUZ_ES` habla de «b», que no está en el dibujo',
    ]);
    expect(dicho('Lo encendido conduce.')).toEqual([
      '`LA_LUZ_ES` es una tabla: en qué piezas la luz es el dato, y qué quiere decir en cada una',
    ]);
  });

  it('se puede explicar un paso, o el recorrido entero si no cambia nada en él', () => {
    const quieto = con3(con(0), con(0), con(1));
    expect(sinMotivo(quieto)).toEqual(['sube/2']);
    expect(sinMotivo({ ...quieto, SIN_CAMBIO: { 'sube/2': 'Se espera.' } })).toEqual([]);
    expect(sinMotivo({ ...quieto, SIN_CAMBIO: { 'sube/2': '' } })).toEqual(['sube/2']);
    expect(sinMotivo({ ...con3(con(0), con(0), con(0)), SIN_CAMBIO: { sube: 'Se compara.' } })).toEqual([]);
  });

  it('explicar un paso en el que sí pasa algo, o que no existe, es un defecto', () => {
    const sobra = (cual: string) =>
      `En «${cual}» sí cambia algo, o no hay tal paso: quítalo de \`SIN_CAMBIO\``;
    const modulo = con3(con(0), con(0), con(1));
    const dicho = (SIN_CAMBIO: Readonly<Record<string, string>>) =>
      defectosDelMontaje({ ...modulo, SIN_CAMBIO }, [deTres]);
    expect(dicho({ 'sube/2': 'Se espera.' })).toEqual([]);
    expect(dicho({ 'sube/3': 'x', 'sube/9': 'x' })).toEqual([sobra('sube/3'), sobra('sube/9')]);
    expect(dicho({ 'baja/2': 'x' })).toEqual(['`SIN_CAMBIO` explica «baja/2», que no es ningún recorrido']);
  });
});

describe('el nombre de un recorrido', () => {
  it('se busca en una lista o en las filas de una tabla', () => {
    expect(suRecorrido(['ida', 'vuelta'], 'vuelta')).toBe('vuelta');
    expect(suRecorrido({ ida: [1], vuelta: [2] }, 'ida')).toBe('ida');
  });

  it('el que no se conoce no se cambia por otro', () => {
    expect(() => suRecorrido(['ida'], 'vuelta')).toThrow('no conoce el recorrido «vuelta»');
    expect(() => suRecorrido({ ida: [1] }, 'toString')).toThrow(RangeError);
  });
});

describe('el paso de un recorrido', () => {
  it('es el que toca, y si no hay tantos es un error', () => {
    expect(suPaso([4, 5], 1)).toBe(5);
    expect(() => suPaso([4, 5], 2)).toThrow('no conoce el paso 3');
    expect(() => suPaso([4, 5], -1)).toThrow(RangeError);
  });

  it('por su número se busca igual, y los pasos los dice la lámina', () => {
    const lamina = { recorridos: [recorrido('sube'), recorrido('otro')] };
    expect(pasosDe(lamina, 'otro').map(({ pieza }) => pieza)).toEqual(['a', 'b']);
    expect(pasosDe(lamina, 'ninguno')).toEqual([]);
    expect([0, 1].map((paso) => suNumero(pasosDe(lamina, 'otro'), paso))).toEqual([0, 1]);
    expect(() => suNumero(pasosDe(lamina, 'otro'), 2)).toThrow('no conoce el paso 3');
    expect(() => suNumero(pasosDe(lamina, 'ninguno'), 0)).toThrow(RangeError);
  });
});
