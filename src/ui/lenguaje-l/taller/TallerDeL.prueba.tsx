import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { comparar } from '#dominio/lenguaje-l/taller/comparar.ts';
import { esDeCodigo, HOJAS } from '#dominio/lenguaje-l/taller/nombres-de-hojas.ts';
import { PROGRAMAS_DEL_TALLER } from '#dominio/lenguaje-l/taller/programas.ts';
import { Comentario } from './Comentario.tsx';
import { empezar, reducir, type AccionDeTaller } from './estado.ts';
import { repartirParticulas } from './reparto.ts';
import { simular } from './simulacion.ts';
import { programaDelTaller, TallerDeL } from './TallerDeL.tsx';
import { Trozo } from './Trozo.tsx';

/** Las letras de la página, sin etiquetas. */
const letras = (html: string): string =>
  html
    .replace(/<[^>]*>/gu, ' ')
    .replaceAll('&gt;', '>')
    .replaceAll('&lt;', '<')
    .replaceAll('&quot;', '"')
    .replace(/\s+/gu, ' ')
    .replace(/ ([.,:)])/gu, '$1');
const cuantas = (html: string, que: RegExp): number => html.match(que)?.length ?? 0;

describe('el taller, impreso y sin ponerse en marcha', () => {
  it.each(PROGRAMAS_DEL_TALLER.map(({ id }) => [id] as const))('enseña «%s» en todas las etapas', (id) => {
    const html = renderToStaticMarkup(<TallerDeL programa={id} />);
    expect(cuantas(html, /class="tl-tira"/gu)).toBe(2);
    expect(cuantas(html, /class="tl-etapa"/gu)).toBe(HOJAS.filter(esDeCodigo).length);
    expect(cuantas(html, /data-abierta="true"/gu)).toBe(1);
    expect(html).not.toMatch(/NaN|undefined|\[object/u);
    // El grabado se imprime, y la tabla lleva los datos de la partícula que se sigue.
    expect(cuantas(html, /<path d="M/gu)).toBeGreaterThan(20);
    expect(letras(html)).toContain('Partícula');
    // Nadie ha tocado nada: no hay cambios que contar ni nada que deshacer.
    expect(html).not.toContain('tl-cambia');
    expect(html).not.toContain('Déjalo como estaba');
  });

  it('cada etapa enseña lo que ha dado el trozo elegido', () => {
    const texto = letras(renderToStaticMarkup(<TallerDeL programa="rebotan" />));
    expect(texto).toContain('p.vy - G * dt');
    expect(texto).toContain('MUL_N');
    expect(texto).toContain('fmul double');
    expect(texto).toContain('mulsd');
    expect(texto).toContain('f64.mul');
    expect(texto).toMatch(/En la partícula 7 vale 11\.125\. Su tipo es Num\./u);
  });

  it('un capítulo puede pedir solo unas etapas, cuál sale abierta y quitar los demás programas', () => {
    const html = renderToStaticMarkup(
      <TallerDeL
        programa="viento"
        hojas={['arbol', 'pila', 'navegador']}
        abierta="navegador"
        conProgramas={false}
      />,
    );
    expect(cuantas(html, /class="tl-tira"/gu)).toBe(1);
    expect(cuantas(html, /class="tl-etapa"/gu)).toBe(2);
    expect(html).toMatch(/data-hoja="navegador" data-abierta="true"/u);
    expect(html).not.toContain('tl-lenguetas');
    expect(() => renderToStaticMarkup(<TallerDeL programa="otro" />)).toThrow('«otro»');
  });
});

describe('lo que se dice del trozo elegido', () => {
  const alElegir = (id: string, elegido: string): string => {
    const estado = empezar({ ...programaDelTaller(id), elegido }, 'llvm');
    const observacion = simular(estado.programa.comprobado, repartirParticulas(100)).observar(
      estado.siguiendo,
    );
    const html = renderToStaticMarkup(
      <Trozo
        estado={estado}
        observacion={observacion}
        hojas={[]}
        cambios={new Map()}
        hacer={() => undefined}
      />,
    );
    return letras(html).trim();
  };

  it('de una cuenta, lo que vale en la partícula que se sigue', () => {
    expect(alElegir('cuadrado', 'cuadrado(n)')).toBe(
      'cuadrado(n) Llama a una función. En la partícula 7 vale 49. Su tipo es Ent.',
    );
  });

  it('de una función o de una estructura, solo el tipo', () => {
    expect(alElegir('viento', 'viento(30.0)')).toBe(
      'viento(30.0) Llama a una función. Su tipo es fn(Num) -> Num.',
    );
    const { fuente } = programaDelTaller('cuadrado');
    const copia = fuente.slice(fuente.indexOf('p con {'), fuente.indexOf('};') + 1);
    expect(alElegir('cuadrado', copia)).toMatch(/Una copia con algo cambiado\. Su tipo es Particula\.$/u);
  });

  it('de donde no se ha pasado, que no se ha pasado', () => {
    expect(alElegir('rebotan', '-p.vy * REBOTE')).toContain(
      'En este paso, la partícula 7 no pasa por aquí. Su tipo es Num.',
    );
  });
});

describe('lo que se dice de un cambio al lado del trozo elegido', () => {
  it('si el cambio está en otra parte del programa, que son otras', () => {
    const { id, variaciones } = programaDelTaller('cuadrado');
    const variacion = variaciones.find((una) => una.id === 'decimales');
    if (variacion === undefined) throw new TypeError('No están los decimales');
    const estado = reducir(empezar(programaDelTaller(id), 'llvm'), {
      tipo: 'variar',
      variacion,
      seMueve: false,
    });
    const observacion = simular(estado.programa.comprobado, repartirParticulas(100)).observar(0);
    const cambios = new Map(HOJAS.map((cual) => [cual, comparar(estado.original, estado.programa, cual)]));
    const html = renderToStaticMarkup(
      <Trozo
        estado={estado}
        observacion={observacion}
        hojas={HOJAS}
        cambios={cambios}
        hacer={() => undefined}
      />,
    );
    // Las fichas de `n * n` son las mismas: las nuevas están en los tipos y en la llamada. En el árbol cambia su tipo.
    expect(letras(html)).toMatch(/Fichas n \* n igual Árbol .* cambia $/u);
  });
});

describe('lo que se lee debajo del programa', () => {
  /** Lo que se lee después de esas acciones y de tantos pasos de las partículas. */
  const trasHacer = (id: string, acciones: readonly AccionDeTaller[], pasos = 0): string => {
    const estado = acciones.reduce(reducir, empezar(programaDelTaller(id), 'llvm'));
    const simulacion = simular(estado.programa.comprobado, repartirParticulas(2000));
    for (let paso = 0; paso < pasos; paso += 1) simulacion.avanzar();
    const observacion = simulacion.observar(estado.siguiendo);
    return letras(
      renderToStaticMarkup(
        <Comentario id="c" estado={estado} observacion={observacion} hacer={() => undefined} />,
      ),
    );
  };
  const escribir = (id: string, de: string, a: string): AccionDeTaller => ({
    tipo: 'escribir',
    texto: programaDelTaller(id).fuente.replace(de, a),
    cursor: 0,
  });

  it('propone los cambios de ese programa y dice cómo se usa', () => {
    expect(trasHacer('cuadrado', [])).toMatch(
      /^ Prueba con más espacios, una suma, un número que no cabe o decimales\. El cambio se escribe solo\./u,
    );
  });

  it.each(
    PROGRAMAS_DEL_TALLER.flatMap(({ id, variaciones }) => variaciones.map((una) => [id, una] as const)),
  )('en «%s» cuenta qué ha pasado con «$rotulo»', (id, variacion) => {
    const texto = trasHacer(id, [{ tipo: 'variar', variacion, seMueve: true }], 1);
    expect(texto).toContain('Déjalo como estaba.');
    expect(texto).toContain(letras(variacion.queHaPasado.replaceAll('`', ' ')).trim());
  });

  it('si hay un error, lo explica en vez de proponer cambios', () => {
    const texto = trasHacer('cuadrado', [escribir('cuadrado', 'n * n;', 'n * n')]);
    expect(texto).toMatch(/^ Línea 2, columna 19\. Falta ; después de n\./u);
    expect(texto).toContain('Poner ;. Déjalo como estaba. Mientras, la caja sigue con el programa anterior.');
    expect(texto).not.toContain('Prueba con');
    expect(trasHacer('cuadrado', [escribir('cuadrado', 'n * n;', 'm * k;')])).toContain('Hay 2 errores.');
  });

  it('cuenta por qué se han parado las partículas', () => {
    expect(trasHacer('se-para', [])).toContain('El cambio se escribe solo');
    const paradas = trasHacer('se-para', [], 1);
    expect(paradas).toContain('Prueba con');
    expect(paradas).toMatch(
      /Línea 3, columna \d+\. 200 partículas se han quedado quietas\. No se puede dividir/u,
    );
    // Si lo ha escrito el lector, el sitio es para explicárselo.
    const suyas = trasHacer('se-para', [escribir('se-para', '% 10)', '% 5)')], 1);
    expect(suyas).toMatch(/^ Línea 3, columna \d+\. 400 partículas se han quedado quietas\./u);
    expect(suyas).not.toContain('Prueba con');
    const una = trasHacer('se-para', [escribir('se-para', 'p.id % 10', 'p.id - 41')], 1);
    expect(una).toContain('La partícula 41 se ha quedado quieta.');
  });

  it('con un programa del lector, dice lo que ha escrito o dónde mirar', () => {
    expect(trasHacer('viento', [escribir('viento', '+ ', '+  ')])).toContain(
      'en cada etapa se ve si ha cambiado lo que da el trozo elegido',
    );
    const saluda = 'fn principal() { escribe("hola"); escribe(texto(3)); }\n#';
    expect(trasHacer('cuadrado', [escribir('cuadrado', '#', saluda)])).toContain(
      'El programa ha escrito hola · 3.',
    );
    const seDetiene = 'fn principal() { escribe(texto(1 / 0)); }\n#';
    expect(trasHacer('cuadrado', [escribir('cuadrado', '#', seDetiene)])).toMatch(
      /El programa se ha detenido\. No se puede dividir/u,
    );
  });
});
