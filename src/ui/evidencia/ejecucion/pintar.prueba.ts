/** El HTML de la mesa y lo que se prepara al construir, con programas grabados con GDB. */
import { describe, expect, it } from 'vitest';
import type { DatoEnMemoria } from '#dominio/evidencia/evidencia.ts';
import { evidenciaDePrueba } from '../../../../pruebas/visores/evidencia.ts';
import { Historia } from './cambios.ts';
import { Disposicion } from './escena.ts';
import { contenidoDeHoja, hojaHtml, valorVisible } from './pintar.ts';
import { prepararEjecucion } from './preparar.ts';
import { dato, instante, marco } from './_pruebas/fabrica.ts';

const evidencia = evidenciaDePrueba();
const EN_FILA = { enFila: true, conBytes: false, alto: 116 } as const;
const EN_COLUMNA = { enFila: false, conBytes: false, alto: 150 } as const;

async function abrir(nombre: string) {
  const preparada = await prepararEjecucion(evidencia, { id: `ejecuciones/${nombre}` });
  const historia = new Historia(preparada.instantes, preparada.fuentes);
  return { preparada, historia, disposicion: new Disposicion(historia, EN_FILA) };
}

describe('las hojas de la mesa', () => {
  it('una casilla dice su nombre, su tipo y lo que vale a quien no la ve', async () => {
    const { historia, disposicion } = await abrir('marcos');
    const indice = historia.instantes.findIndex(
      (_, i) => i > 0 && historia.cambios(i - 1).linea?.numero === 17,
    );
    const memoria = historia.memoria(indice);
    const html = [...disposicion.escena(indice).hojas.values()]
      .map((hoja) => hojaHtml(memoria, hoja))
      .join('');
    expect(html).toContain('aria-label="Función main, en curso"');
    expect(html).toContain('aria-label="x, int, vale 3"');
    expect(html).toContain('<span class="ej-valor">3</span>');
  });

  it('un puntero se dice por lo que señala, nunca por su dirección', async () => {
    const { historia, disposicion } = await abrir('lista');
    const ultimo = historia.instantes.length - 1;
    for (let indice = 0; indice <= ultimo; indice++) {
      const memoria = historia.memoria(indice);
      for (const hoja of disposicion.escena(indice).hojas.values()) {
        const html = contenidoDeHoja(memoria, hoja);
        expect(html).not.toMatch(/0x[\da-f]+|undefined|NaN|‹/u);
      }
    }
  });

  it('un texto se reparte en letras, con el cero del final a la vista', async () => {
    const { historia, disposicion } = await abrir('copia');
    const memoria = historia.memoria(2);
    const html = [...disposicion.escena(2).hojas.values()].map((hoja) => hojaHtml(memoria, hoja)).join('');
    expect(html).toContain(
      '<span>D</span><span>e</span><span>n</span><span>n</span><span>i</span><span>s</span><span>\\0</span>',
    );
  });

  it('lo que se lee en una casilla', () => {
    expect(valorVisible(dato('a', { valor: '7' }))).toBe('7');
    expect(valorVisible(dato('a', { valor: "97 'a'", tipo: 'char' }))).toBe("'a'");
    expect(valorVisible(dato('a', { valor: '32767', estado: 'sin-inicializar' }))).toBe('?');
    expect(valorVisible(dato('p', { valor: '0x0', tipo: 'int *' }))).toBe('nulo');
    expect(valorVisible(dato('p', { valor: '‹A›', tipo: 'int *', apuntaA: 'a' }))).toBe('');
    // Justo detrás de un array no hay ningún dato, pero no es el puntero nulo.
    expect(valorVisible(dato('fin', { valor: '‹A›', tipo: 'int *' }))).toBe('dirección A');
    expect(valorVisible(dato('n', { valor: '‹B›', tipo: 'uintptr_t' }))).toBe('dirección B');
    expect(valorVisible(dato('f', { valor: 'suma', tipo: 'double (*)(double, double)' }))).toBe('suma');
  });

  it('un booleano de un byte se ve como está en la memoria, y se oye con su palabra', () => {
    const datos = [
      dato('si', { tipo: 'bool', bytes: 1, desplazamiento: 0, valor: 'true' }),
      dato('no', { tipo: 'bool', bytes: 1, desplazamiento: 1, valor: 'false' }),
    ];
    const historia = new Historia([instante({ pila: [marco('m', 'main', datos)] })], new Map());
    const html = [...new Disposicion(historia, EN_COLUMNA).escena(0).hojas.values()]
      .map((hoja) => hojaHtml(historia.memoria(0), hoja))
      .join('');
    // En un byte caben tres letras, y `true` tiene cuatro.
    expect(html).toMatch(/aria-label="si, bool, vale true"><span class="ej-valor">1</);
    expect(html).toMatch(/aria-label="no, bool, vale false"><span class="ej-valor">0</);
  });

  it('en la pestaña de una región cabe lo que guarda, y quien no la ve lo oye entero', () => {
    const queGuarda =
      'Constantes que guardan direcciones: se rellenan al cargar el programa y no cambian más';
    const region = { id: 'r', nombre: '.data.rel.ro', queGuarda, datos: [dato('r/n', { valor: '1' })] };
    const historia = new Historia([instante({ regiones: [region] })], new Map());
    const [hoja] = new Disposicion(historia, EN_COLUMNA).escena(0).hojas.values();
    const html = hoja === undefined ? '' : hojaHtml(historia.memoria(0), hoja);
    expect(html).toContain('<b>.data.rel.ro</b><span>direcciones fijas</span>');
    expect(html).toContain(`aria-label=".data.rel.ro, ${queGuarda}"`);
  });

  it('el nombre de un texto que empieza en el último byte se escribe hacia la izquierda', () => {
    const cifras = dato('cifras', { tipo: 'char [2]', bytes: 2, desplazamiento: -1, representacion: '3700' });
    const n = dato('n', { tipo: 'int', bytes: 4, desplazamiento: -8, valor: '1' });
    const historia = new Historia([instante({ pila: [marco('m', 'main', [n, cifras])] })], new Map());
    const rotulos = [...new Disposicion(historia, EN_COLUMNA).escena(0).hojas.values()]
      .flatMap(({ impresos }) => impresos)
      .filter(({ clase }) => clase === 'rotulo');
    expect(rotulos).toMatchObject([{ alReves: true, caja: { x: 4, ancho: 4 } }]);
  });

  describe('un array que empieza en la fila de otro dato', () => {
    const otro = dato('lugar', { bytes: 4, desplazamiento: -24, valor: '7' });
    const dibujar = (array: DatoEnMemoria): string => {
      const historia = new Historia([instante({ pila: [marco('m', 'main', [otro, array])] })], new Map());
      const [hoja] = new Disposicion(historia, EN_COLUMNA).escena(0).hojas.values();
      return hoja === undefined ? '' : hojaHtml(historia.memoria(0), hoja);
    };
    const texto = (bytes: number, cambios: Partial<DatoEnMemoria> = {}): DatoEnMemoria =>
      dato('cifras', { tipo: `char [${bytes}]`, bytes, desplazamiento: -17, ...cambios });

    it('no dice que falta lo que ya se ve en esa fila', () => {
      expect(dibujar(texto(9, { representacion: '30'.repeat(9) }))).not.toContain('más abajo');
    });

    it('y si de verdad queda algo sin enseñar, cuenta solo eso', () => {
      // De las 40 letras, una está en la fila de `lugar` y caben tres filas de ocho.
      expect(dibujar(texto(40, { representacion: '30'.repeat(40) }))).toContain('>y 15 más abajo<');
    });

    it('si nadie ha escrito en él, ninguna de sus filas queda en blanco', () => {
      const html = dibujar(texto(9, { estado: 'sin-inicializar' }));
      expect(html.match(/<span class="ej-valor">\?<\/span>/gu)).toHaveLength(2);
      expect(html).not.toContain('<span class="ej-valor"></span>');
    });
  });
});

describe('lo que se prepara al construir', () => {
  it('una frase por paso y el trozo del programa por el que se pasa', async () => {
    const { preparada } = await abrir('marcos');
    expect(preparada.pasos).toHaveLength(preparada.instantes.length - 1);
    const [listado] = preparada.listados;
    expect(preparada.listados).toHaveLength(1);
    expect(listado?.archivo).toBe('marcos.c');
    const numeros = listado?.lineas.map(({ numero }) => numero) ?? [];
    for (const { linea } of preparada.pasos) expect(numeros).toContain(linea);
  });

  it('se puede enseñar solo una parte, y una que no existe detiene la construcción', async () => {
    const parte = await prepararEjecucion(evidencia, { id: 'ejecuciones/lista', desde: 3, hasta: 9 });
    expect(parte.instantes).toHaveLength(7);
    await expect(
      prepararEjecucion(evidencia, { id: 'ejecuciones/lista', desde: 9, hasta: 3 }),
    ).rejects.toThrow(/no se puede enseñar del 9 al 3/u);
    await expect(prepararEjecucion(evidencia, { id: 'ejecuciones/lista', hasta: 9999 })).rejects.toThrow(
      /instantes/u,
    );
  });
});
