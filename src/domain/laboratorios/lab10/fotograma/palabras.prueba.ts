import { describe, expect, it } from 'vitest';
import type { Accion, Configuracion, Estado, Suceso } from './estado.ts';
import { motor } from './motor.ts';
import { al, aQueEspera, describir, enMiB, enMs, narrar, narrarAveria } from './palabras.ts';

const configuracion: Configuracion = {
  efectos: ['sombras'],
  reparto: 'grandes-primero',
  antesDe: [],
  sinBarreras: [],
  historiaOlvidada: false,
  desde: 'declarar',
  fotogramas: 1,
};
const inicial = motor.iniciar(configuracion);
const SEGUIR: Accion = { tipo: 'seguir' };
function hasta(fase: Estado['fase'], cambios: Partial<Configuracion> = {}): Estado {
  let estado = motor.iniciar({ ...configuracion, ...cambios });
  while (estado.fase !== fase) estado = motor.reducir(estado, SEGUIR).estado;
  return estado;
}

describe('los números y los artículos', () => {
  it('las páginas se dicen en MiB, con un decimal si hace falta', () => {
    expect(enMiB(256)).toBe('16 MiB');
    expect(enMiB(127)).toBe('7,9 MiB');
    expect(enMs(2250)).toBe('2,3 ms');
  });

  it('la preposición se junta con «el»', () => {
    expect([al('el mapa'), al('las normales')]).toEqual(['al mapa', 'a las normales']);
  });
});

describe('describir', () => {
  it('seguir es lo que toca en cada fase', () => {
    expect(describir(SEGUIR, inicial)).toBe('Declarar el pase «Mapa de sombras»');
    expect(describir(SEGUIR, hasta('descartar'))).toBe('Buscar pases que nadie mire');
    expect(describir(SEGUIR, hasta('descartar', { efectos: ['revision'] }))).toBe(
      'Quitar el pase «Ajuste de tono»',
    );
    expect(describir(SEGUIR, hasta('repartir'))).toBe('Repartir la memoria y poner las barreras');
    expect(describir(SEGUIR, hasta('ejecutar'))).toBe(
      'Mandar el pase «Mapa de sombras» a la tarjeta, en el fotograma 1',
    );
    expect(describir(SEGUIR, hasta('acabado'))).toBe('No queda nada por dibujar');
  });

  it.each<[Accion, string]>([
    [{ tipo: 'efecto', efecto: 'sombras' }, 'Quitar las sombras'],
    [{ tipo: 'efecto', efecto: 'brillos' }, 'Poner los brillos'],
    [{ tipo: 'adelantar', pase: 'tono' }, 'Declarar antes el pase «Ajuste de tono»'],
    [{ tipo: 'retrasar', pase: 'tono' }, 'Declarar después el pase «Ajuste de tono»'],
    [{ tipo: 'repartir', reparto: 'sin-compartir' }, 'Repartir la memoria: cada recurso con su memoria'],
    [{ tipo: 'barrera', barrera: 'iluminar/tono/luz' }, 'Quitar una barrera'],
  ])('%j', (accion, texto) => {
    expect(describir(accion, inicial)).toBe(texto);
  });

  it('una barrera quitada se puede volver a poner', () => {
    const barrera = 'iluminar/tono/luz';
    expect(describir({ tipo: 'barrera', barrera }, { ...inicial, sinBarreras: [barrera] })).toBe(
      'Volver a poner una barrera',
    );
  });
});

describe('por qué se espera', () => {
  const barrera = { id: 'x', espera: 'iluminar', a: 'oclusion' } as const;
  it.each([
    [
      'leer' as const,
      'normales' as const,
      'a que el pase «Oclusión ambiental» acabe de escribir las normales',
    ],
    [
      'reescribir' as const,
      'historia' as const,
      'a que el pase «Oclusión ambiental» deje de usar la historia de antes',
    ],
    [
      'sitio' as const,
      'sombras' as const,
      'a que el pase «Oclusión ambiental» deje libre la memoria que le toca al mapa de sombras',
    ],
  ])('%s', (motivo, recurso, texto) => {
    expect(aQueEspera({ ...barrera, motivo, recurso })).toBe(texto);
  });
});

describe('las averías', () => {
  it.each([
    [
      {
        tipo: 'a-medias' as const,
        pase: 'oclusion' as const,
        recurso: 'normales' as const,
        de: 'geometria' as const,
        escrito: 0.0567,
      },
      'El pase «Oclusión ambiental» lee las normales cuando el pase «Geometría» lleva escrito el 5 %. En el resto encuentra lo que hubiera antes.',
    ],
    [
      {
        tipo: 'pisado' as const,
        pase: 'suavizar' as const,
        recurso: 'historia' as const,
        encima: ['sombras' as const],
        paginas: 32,
      },
      'El pase «Suavizado temporal» busca la historia y en 2 MiB de su sitio hay otra cosa: el mapa de sombras.',
    ],
    [
      {
        tipo: 'pisado' as const,
        pase: 'suavizar' as const,
        recurso: 'historia' as const,
        encima: ['profundidad' as const, 'color' as const],
        paginas: 254,
      },
      'El pase «Suavizado temporal» busca la historia y en 15,9 MiB de su sitio hay otras cosas: la profundidad y el color de las superficies.',
    ],
    [
      {
        tipo: 'pisa' as const,
        pase: 'iluminar' as const,
        recurso: 'luz' as const,
        lector: 'difuminar' as const,
        lee: 'oclusion' as const,
      },
      'El pase «Iluminación» escribe la luz mientras el pase «Quitar el grano» todavía lee la oclusión con grano en ese mismo sitio.',
    ],
  ])('%j', (averia, texto) => {
    expect(narrarAveria(averia)).toBe(texto);
    expect(narrar({ tipo: 'averia', averia })).toEqual({ texto, piezas: [`pase/${averia.pase}`] });
  });
});

describe('narrar', () => {
  const reparto = {
    tipo: 'repartida',
    pico: 160,
    minimo: 160,
    sueltas: 320,
    aparte: 0,
    barreras: 9,
  } as const;
  it.each<[Suceso, string, readonly string[] | undefined]>([
    [
      { tipo: 'declarado', pase: 'mapa-de-sombras', lee: [], escribe: ['sombras'] },
      'El pase «Mapa de sombras» dice que escribe el mapa de sombras. Todavía no se dibuja nada.',
      ['pase/mapa-de-sombras'],
    ],
    [
      { tipo: 'declarado', pase: 'oclusion', lee: ['profundidad', 'normales'], escribe: ['oclusion'] },
      'El pase «Oclusión ambiental» dice que lee la profundidad y las normales y escribe la oclusión con grano. Todavía no se dibuja nada.',
      ['pase/oclusion'],
    ],
    [
      { tipo: 'declarado', pase: 'presentar', lee: ['imagen'], escribe: [] },
      'El pase «Enseñar la imagen» dice que lee la imagen. Todavía no se dibuja nada.',
      ['pase/presentar'],
    ],
    [
      { tipo: 'descartado', descarte: { pase: 'tono', enBalde: ['imagen'] } },
      'Nadie va a leer la imagen. El pase «Ajuste de tono» sobra, y se quita.',
      ['pase/tono'],
    ],
    [
      { tipo: 'nada-que-quitar' },
      'Todo lo que escribe cada pase lo lee alguien. No sobra ninguno.',
      undefined,
    ],
    [
      reparto,
      'Los recursos que no coinciden comparten sitio: 10 MiB en vez de 20 MiB. No se puede bajar más, porque en el peor momento hace falta todo eso a la vez. El grafo pone 9 barreras.',
      ['memoria'],
    ],
    [
      { ...reparto, pico: 320, aparte: 16, barreras: 1 },
      'Cada recurso tiene su sitio: 20 MiB. En el peor momento hacen falta a la vez 10 MiB. Lo que tiene que durar hasta el fotograma siguiente va aparte: 1 MiB. El grafo pone 1 barrera.',
      ['memoria'],
    ],
    [
      { tipo: 'ejecutado', pase: 'profundidad', inicio: 100, fin: 500, espera: null },
      'El pase «Profundidad» empieza a los 0,1 ms y acaba a los 0,5 ms.',
      ['pase/profundidad'],
    ],
    [
      {
        tipo: 'ejecutado',
        pase: 'geometria',
        inicio: 500,
        fin: 2300,
        espera: {
          id: 'profundidad/geometria/profundidad',
          espera: 'geometria',
          a: 'profundidad',
          recurso: 'profundidad',
          motivo: 'leer',
        },
      },
      'El pase «Geometría» empieza a los 0,5 ms y acaba a los 2,3 ms. Ha tenido que esperar a que el pase «Profundidad» acabe de escribir la profundidad.',
      ['pase/geometria'],
    ],
    [
      { tipo: 'fotograma', numero: 0, dura: 7700, averias: 0 },
      'El fotograma 1 ha tardado 7,7 ms, y sale bien.',
      ['tarjeta'],
    ],
    [
      { tipo: 'fotograma', numero: 1, dura: 7700, averias: 1 },
      'El fotograma 2 ha tardado 7,7 ms, con 1 lectura estropeada hasta ahora.',
      ['tarjeta'],
    ],
    [
      { tipo: 'recompilar', porque: 'efecto', que: 'sin las sombras' },
      'El fotograma va ahora sin las sombras. Hay que volver a compilar el grafo.',
      undefined,
    ],
    [
      { tipo: 'recompilar', porque: 'adelantar', que: 'Ajuste de tono' },
      '«Ajuste de tono» se declara antes. Hay que volver a compilar el grafo.',
      undefined,
    ],
    [
      { tipo: 'recompilar', porque: 'retrasar', que: 'Ajuste de tono' },
      '«Ajuste de tono» se declara después. Hay que volver a compilar el grafo.',
      undefined,
    ],
    [
      { tipo: 'recompilar', porque: 'repartir', que: 'cada recurso con su memoria' },
      'Se reparte la memoria de otra manera: cada recurso con su memoria. Hay que volver a compilar el grafo.',
      undefined,
    ],
    [
      { tipo: 'recompilar', porque: 'barrera', que: 'x' },
      'Cambian las barreras. Hay que volver a compilar el grafo.',
      undefined,
    ],
    [{ tipo: 'acabado' }, 'Ya se han dibujado todos los fotogramas.', undefined],
    [{ tipo: 'no-hay-barrera' }, 'En este grafo no hay ninguna barrera como esa.', undefined],
    [
      { tipo: 'no-se-puede', pase: 'tono', motivo: 'extremo' },
      'El pase «Ajuste de tono» no se puede mover más hacia ese lado.',
      undefined,
    ],
    [
      { tipo: 'no-se-puede', pase: 'tono', motivo: 'dependencia' },
      'El pase «Ajuste de tono» no puede cambiar su turno con el de al lado: uno de los dos usa lo que escribe el otro.',
      undefined,
    ],
  ])('%j', (suceso, texto, piezas) => {
    expect(narrar(suceso)).toEqual(piezas === undefined ? { texto } : { texto, piezas });
  });
});
