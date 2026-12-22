import { describe, expect, it } from 'vitest';
import { planDe } from './estado.ts';
import type { Accion, Configuracion, Estado } from './estado.ts';
import { motor, soloLoQueSeMira } from './motor.ts';

const configuracion: Configuracion = {
  efectos: ['sombras', 'oclusion', 'brillos'],
  reparto: 'grandes-primero',
  antesDe: [],
  sinBarreras: [],
  historiaOlvidada: false,
  desde: 'declarar',
  fotogramas: 1,
};
const de = (cambios: Partial<Configuracion> = {}): Estado => motor.iniciar({ ...configuracion, ...cambios });
const SEGUIR: Accion = { tipo: 'seguir' };
const tras = (estado: Estado, ...acciones: readonly Accion[]): Estado =>
  acciones.reduce((actual, accion) => motor.reducir(actual, accion).estado, estado);
function hasta(estado: Estado, fase: Estado['fase']): Estado {
  let actual = estado;
  while (actual.fase !== fase) actual = tras(actual, SEGUIR);
  return actual;
}
const cumple = (estado: Estado) => motor.invariantes.map(({ seCumple }) => seCumple(estado));

describe('las fases', () => {
  it('declarar, descartar, repartir y ejecutar', () => {
    const estado = de();
    const declarado = motor.reducir(estado, SEGUIR);
    expect(declarado.sucesos).toEqual([
      { tipo: 'declarado', pase: 'mapa-de-sombras', lee: [], escribe: ['sombras'] },
    ]);
    expect(declarado.estado).toMatchObject({ fase: 'declarar', hechos: 1 });
    const enDescartar = hasta(estado, 'descartar');
    expect(enDescartar.hechos).toBe(0);
    const nada = motor.reducir(enDescartar, SEGUIR);
    expect(nada.sucesos).toEqual([{ tipo: 'nada-que-quitar' }]);
    const { pico, minimo, sueltas, aparte, barreras } = planDe(estado);
    const repartida = motor.reducir(nada.estado, SEGUIR);
    expect(repartida.sucesos).toEqual([
      { tipo: 'repartida', pico, minimo, sueltas, aparte, barreras: barreras.length },
    ]);
    expect(repartida.estado).toMatchObject({ fase: 'ejecutar', hechos: 0 });
    const acabado = hasta(repartida.estado, 'acabado');
    expect(acabado.ejecutados.map(({ pase }) => pase)).toEqual(acabado.orden);
    expect(motor.siguiente(acabado)).toBeNull();
    expect(motor.reducir(acabado, SEGUIR)).toEqual({ estado: acabado, sucesos: [{ tipo: 'acabado' }] });
  });

  it('se quita un pase en cada paso', () => {
    const estado = hasta(de({ efectos: [...configuracion.efectos, 'revision'] }), 'descartar');
    const { descartes } = planDe(estado);
    expect(descartes).toHaveLength(6);
    let actual = estado;
    for (const descarte of descartes) {
      const paso = motor.reducir(actual, SEGUIR);
      expect(paso.sucesos).toEqual([{ tipo: 'descartado', descarte }]);
      actual = paso.estado;
    }
    expect(actual.fase).toBe('repartir');
  });

  it('al acabar un fotograma empieza otro, si se han pedido más', () => {
    const dos = de({ desde: 'ejecutar', fotogramas: 2, efectos: [] });
    const pases = planDe(dos).pases.length;
    const alFinal = tras(dos, ...Array.from({ length: pases }, () => SEGUIR));
    // El primero se queda a la vista hasta que empieza el segundo.
    expect(alFinal).toMatchObject({ fase: 'ejecutar', fotograma: 0, hechos: pases, empezo: 0 });
    expect(alFinal.ejecutados).toHaveLength(pases);
    expect(motor.describir(SEGUIR, alFinal)).toContain('en el fotograma 2');
    const enElSegundo = tras(alFinal, SEGUIR);
    expect(enElSegundo).toMatchObject({ fase: 'ejecutar', fotograma: 1, hechos: 1 });
    expect(enElSegundo.ejecutados).toHaveLength(1);
    expect(enElSegundo.empezo).toBe(motor.reloj?.momento(alFinal));
    expect(enElSegundo.memoria.length).toBeGreaterThan(0);
    expect(motor.reloj?.momento(enElSegundo)).toBeGreaterThan(enElSegundo.empezo);
    const acabado = hasta(enElSegundo, 'acabado');
    expect(motor.reloj?.momento(acabado)).toBe(2 * enElSegundo.empezo);
    expect(motor.reloj?.describir(7700)).toBe('7,7 ms');
  });

  it.each([
    [NaN, 1],
    [0, 1],
    [2.2, 2],
    [50, 3],
  ])('con %d fotogramas pedidos se dibujan %d', (fotogramas, son) => {
    expect(de({ fotogramas }).configuracion.fotogramas).toBe(son);
  });

  it('el último pase cierra el fotograma con lo que ha tardado', () => {
    const casi = de({ desde: 'ejecutar' });
    const cuantos = planDe(casi).pases.length;
    const { sucesos, estado } = motor.reducir(
      tras(casi, ...Array.from({ length: cuantos - 1 }, () => SEGUIR)),
      SEGUIR,
    );
    expect(sucesos.map(({ tipo }) => tipo)).toEqual(['ejecutado', 'fotograma']);
    expect(sucesos[1]).toMatchObject({ numero: 0, averias: 0, dura: motor.reloj?.momento(estado) });
  });
});

describe('cambiar el grafo', () => {
  it('poner o quitar un efecto obliga a compilar otra vez, con la tarjeta vacía', () => {
    const { estado, sucesos } = motor.reducir(hasta(de(), 'acabado'), { tipo: 'efecto', efecto: 'sombras' });
    expect(sucesos).toEqual([{ tipo: 'recompilar', porque: 'efecto', que: 'sin las sombras' }]);
    expect(estado).toMatchObject({
      fase: 'descartar',
      ejecutados: [],
      memoria: [],
      averias: [],
      fotograma: 0,
    });
    expect(estado.orden).not.toContain('mapa-de-sombras');
    const otraVez = tras(estado, { tipo: 'efecto', efecto: 'sombras' });
    expect(otraVez.orden).toEqual(de().orden);
    expect(otraVez.efectos).toEqual(['sombras', 'oclusion', 'brillos']);
  });

  it('al quitar uno, los demás siguen donde los haya puesto el lector', () => {
    const movido = tras(de(), { tipo: 'retrasar', pase: 'mapa-de-sombras' });
    expect(movido.orden.slice(0, 2)).toEqual(['profundidad', 'mapa-de-sombras']);
    const sinBrillos = tras(movido, { tipo: 'efecto', efecto: 'brillos' });
    expect(sinBrillos.orden.slice(0, 2)).toEqual(['profundidad', 'mapa-de-sombras']);
  });

  it('un pase se mueve si nadie acaba leyendo otra cosa', () => {
    const estado = de();
    const negado = (accion: Accion) => {
      const paso = motor.reducir(estado, accion);
      expect(paso.estado).toBe(estado);
      return paso.sucesos;
    };
    expect(negado({ tipo: 'adelantar', pase: 'mapa-de-sombras' })).toEqual([
      { tipo: 'no-se-puede', pase: 'mapa-de-sombras', motivo: 'extremo' },
    ]);
    expect(negado({ tipo: 'retrasar', pase: 'presentar' })).toMatchObject([{ motivo: 'extremo' }]);
    expect(negado({ tipo: 'adelantar', pase: 'guardar' })).toMatchObject([{ motivo: 'extremo' }]);
    expect(negado({ tipo: 'adelantar', pase: 'geometria' })).toMatchObject([{ motivo: 'dependencia' }]);
    const { sucesos } = motor.reducir(estado, { tipo: 'retrasar', pase: 'mapa-de-sombras' });
    expect(sucesos).toEqual([{ tipo: 'recompilar', porque: 'retrasar', que: 'Mapa de sombras' }]);
  });

  it('se puede empezar con otro orden', () => {
    expect(de({ antesDe: [['mapa-de-sombras', 'iluminar']] }).orden).toEqual([
      'profundidad',
      'geometria',
      'oclusion',
      'difuminar',
      'mapa-de-sombras',
      'iluminar',
      'brillos',
      'tono',
      'presentar',
    ]);
    const igual = de().orden;
    expect(de({ antesDe: [['suavizar', 'iluminar']] }).orden).toEqual(igual);
    expect(de({ antesDe: [['iluminar', 'suavizar']] }).orden).toEqual(igual);
    expect(de({ antesDe: [['iluminar', 'iluminar']] }).orden).toEqual(igual);
  });

  it('otro reparto', () => {
    const estado = tras(de(), { tipo: 'repartir', reparto: 'sin-compartir' });
    expect(planDe(estado).pico).toBe(planDe(estado).sueltas);
  });

  it('una barrera se quita y se vuelve a poner; una que no existe, no', () => {
    const id = 'geometria/oclusion/normales';
    const sin = tras(de(), { tipo: 'barrera', barrera: id });
    expect(sin.sinBarreras).toEqual([id]);
    expect(tras(sin, { tipo: 'barrera', barrera: id }).sinBarreras).toEqual([]);
    const estado = de();
    expect(motor.reducir(estado, { tipo: 'barrera', barrera: 'nada' })).toEqual({
      estado,
      sucesos: [{ tipo: 'no-hay-barrera' }],
    });
  });
});

describe('los invariantes', () => {
  it('con todas las barreras se cumplen todos', () => {
    expect(cumple(hasta(de(), 'acabado'))).toEqual([true, true, true, true]);
  });

  it('sin una que hacía falta, un pase lee algo a medias, y ese no se exige', () => {
    const roto = hasta(de({ sinBarreras: ['geometria/oclusion/normales'] }), 'acabado');
    expect(cumple(roto)).toEqual([false, true, true, true]);
    expect(roto.averias).toMatchObject([{ tipo: 'a-medias', pase: 'oclusion', recurso: 'normales' }]);
    const exigible = (estado: Estado) => motor.invariantes[0]?.exigible?.(estado);
    expect(exigible(roto)).toBe(false);
    expect(exigible(de())).toBe(true);
    expect(exigible(de({ historiaOlvidada: true }))).toBe(false);
  });

  it('nota si se ejecuta algo que nadie mira o falta algo que sí', () => {
    const plan = planDe(de({ efectos: [...configuracion.efectos, 'revision'] }));
    expect(soloLoQueSeMira(plan)).toBe(true);
    expect(soloLoQueSeMira({ ...plan, pases: plan.declarados })).toBe(false);
    expect(soloLoQueSeMira({ ...plan, pases: plan.pases.slice(1) })).toBe(false);
  });
});
