/** El HTML que deja `<Bytes>` en la página, y lo que dice al construir cuando lo escrito no se puede guardar. */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { abrirBanco } from '../../../../pruebas/editorial/banco.ts';
import type { Banco } from '../../../../pruebas/editorial/banco.ts';
import { libroDePrueba } from '../../../../pruebas/editorial/libro.ts';

let banco: Banco;
beforeAll(async () => {
  banco = await abrirBanco();
}, 60_000);
afterAll(async () => {
  await banco.cerrar();
});

const RUTA = '/src/ui/editorial/Bytes.astro';
const dibujar = (props: Record<string, unknown>, locals: object = {}) =>
  banco.dibujar(RUTA, { props, locals });
const leido = (html: string) =>
  html
    .replace(/<[^>]+>/gu, ' ')
    .replace(/\s+/gu, ' ')
    .trim();
/** Lo que se lee dentro de cada elemento de esa clase. */
const trozo = (html: string, clase: string) =>
  [...html.matchAll(new RegExp(`<(\\w+)[^>]*class="${clase}"[^>]*>([\\s\\S]*?)</\\1>`, 'gu'))].map(
    ([, , dentro = '']) => leido(dentro),
  );
/** Los bits, de la izquierda a la derecha. */
const bits = (html: string) => [...html.matchAll(/data-v="([01])"/gu)].map(([, bit]) => bit).join('');

describe('<Bytes>', () => {
  it('dibuja los bits, su cifra hexadecimal, la dirección de cada byte y la cuenta', async () => {
    const html = await dibujar({ valor: '0,1', tipo: 'float32' });
    expect(bits(html)).toBe('00111101110011001100110011001101');
    expect(trozo(html, 'by-hex').join('')).toBe('3dcccccd');
    expect(trozo(html, 'by-direccion')).toEqual(['+3', '+2', '+1', '+0']);
    expect(trozo(html, 'by-pie-de-tira')[0]).toBe(
      '32 bits, 4 bytes. En la memoria va primero el byte de menos peso: little-endian . Desde la dirección más baja: cd cc cc 3d.',
    );
    expect(html).toContain('aria-label="0,1 en float32, bit a bit"');
    expect(leido(html)).toContain('= 0,100000001490116119384765625');
    expect(leido(html)).toContain('lo que se guarda');
  });

  it('con big-endian va primero el byte de más peso', async () => {
    const html = await dibujar({ valor: 1024, tipo: 'uint16', orden: 'big' });
    expect(trozo(html, 'by-direccion')).toEqual(['+0', '+1']);
    expect(leido(html)).toContain('va primero el byte de más peso: big-endian');
    expect(trozo(html, 'by-valor')).toEqual(['1024']);
  });

  it('asoman los tipos que miden lo mismo, con el suyo sacado, y un entero se puede doblar', async () => {
    const html = await dibujar({ valor: 1024, tipo: 'uint16' });
    expect(trozo(html, 'by-lengueta')).toEqual(['uint16', 'int16', 'float16', 'bfloat16']);
    expect([...html.matchAll(/data-leer="(\w+)" aria-pressed="true"/gu)].map(([, tipo]) => tipo)).toEqual([
      'uint16',
    ]);
    expect(leido(html)).toContain('Doblada por la mitad , queda un uint8.');
    expect(leido(await dibujar({ valor: 0.5, tipo: 'float16' }))).not.toContain('Doblada');
    expect(leido(await dibujar({ valor: 5, tipo: 'int8' }))).not.toContain('Doblada');
  });

  it('en un texto, cada carácter va delante de sus bytes, y en UTF-8 no se habla del orden', async () => {
    const html = await dibujar({ valor: 'añ', tipo: 'utf8' });
    expect(trozo(html, 'by-dibujo')).toEqual(['a', 'ñ']);
    expect(bits(html)).toBe('011000011100001110110001');
    expect(trozo(html, 'by-pie-de-tira')[0]).toBe('24 bits, 3 bytes.');
    expect(leido(await dibujar({ valor: '€', tipo: 'utf16' }))).toContain('En cada unidad de 16 bits');
  });

  it('en un texto, cada bit se llama como el byte que lleva escrito debajo', async () => {
    const html = await dibujar({ valor: 'añ', tipo: 'utf8' });
    expect(trozo(html, 'by-direccion')).toEqual(['+0', '+1', '+2']);
    expect(html).toContain('aria-label="Bit 7 del byte +1: 1"');
  });

  it('puede empezar por unos bytes que no son texto, y dice por qué no lo son', async () => {
    const html = await dibujar({ bytes: 'c0 ae', tipo: 'utf8' });
    expect(bits(html)).toBe('1100000010101110');
    expect(trozo(html, 'by-valor')).toEqual(['c0 ae']);
    expect(html).toContain('aria-label="c0 ae en utf8, bit a bit"');
    expect(leido(html)).toContain('El primero es c0. Daría una forma más larga de lo necesario');
  });

  it('dice que un número no cabe aunque se haya guardado algo', async () => {
    expect(leido(await dibujar({ valor: '1e-50', tipo: 'float32' }))).toContain(
      'es demasiado pequeño para float32',
    );
  });

  it('un número largo solo se puede partir entre dos grupos de cifras', async () => {
    const html = await dibujar({ valor: '4294967295', tipo: 'uint32' });
    expect(html).toContain('4\u202F<wbr>294\u202F<wbr>967\u202F<wbr>295</p>');
  });

  it('un exponente va entero en la letra que tiene todas sus cifras', async () => {
    const html = await dibujar({ valor: '0,1', tipo: 'float64' });
    expect(trozo(html, 'by-exponente')).toEqual(['⁻¹⁷']);
  });

  it('un texto no se convierte en etiquetas', async () => {
    const html = await dibujar({ valor: '<b>&"', tipo: 'utf8' });
    expect(trozo(html, 'by-valor')).toEqual(['&#60;b&#62;&#38;&#34;']);
    expect(trozo(html, 'by-dibujo')).toEqual(['&#60;', 'b', '&#62;', '&#38;', '&#34;']);
  });

  it('solo con editable hay dónde escribir, y nada se puede tocar hasta que llega el módulo', async () => {
    const quieta = await dibujar({ valor: 5, tipo: 'uint8' });
    const editable = await dibujar({ valor: 5, tipo: 'uint8', editable: true });
    expect(quieta).not.toContain('<input');
    expect(editable).toMatch(/<input[^>]* value="5"[^>]* disabled/u);
    const controles = editable.match(/<(?:button|input)[^>]*>/gu) ?? [];
    expect(controles.length).toBeGreaterThan(8);
    expect(controles.filter((control) => !/\sdisabled[\s>]/u.test(control))).toEqual([]);
  });
});

describe('lo que no se puede guardar detiene la construcción', () => {
  it.each([
    [
      { valor: 300, tipo: 'int8' },
      '<Bytes valor="300">: 300 no cabe en int8, que va de −128 a 127. Se esperaba un valor que se pueda guardar en int8.',
    ],
    [
      { valor: 1, tipo: 'flaot32' },
      '<Bytes tipo="flaot32">: no hay ningún tipo «flaot32». Se esperaba uno de los de la guía. El más parecido es «float32».',
    ],
    [
      { valor: 1, tipo: 'int16', orden: 'medio' },
      '<Bytes orden="medio">: no es un orden de bytes. Se esperaba little o big.',
    ],
    [
      { valor: 2 ** 53, tipo: 'uint64' },
      '<Bytes valor="9007199254740992">: JavaScript ya ha redondeado este número. Se esperaba entre comillas, para guardarlo con todas sus cifras.',
    ],
    [
      { bytes: 'c0 a', tipo: 'utf8' },
      '<Bytes bytes="c0 a">: «c0 a» no son bytes en hexadecimal. Se esperaba algo como «c0 ae».',
    ],
    [
      { bytes: 'c0', tipo: 'uint8' },
      '<Bytes bytes="c0">: los bytes sueltos son para los textos, y el tipo uint8 no lo es. Se esperaba `bytes` con utf8 o utf16, o bien `valor`.',
    ],
    [
      { bytes: 'c0', valor: 'a', tipo: 'utf8' },
      '<Bytes bytes="c0">: sobra uno de los dos. Se esperaba `bytes` con utf8 o utf16, o bien `valor`.',
    ],
    [{ tipo: 'utf8' }, '<Bytes valor="">: falta el valor. Se esperaba `valor`, o `bytes` en un texto.'],
  ])('%o', async (props, mensaje) => {
    await expect(dibujar(props)).rejects.toThrow(mensaje);
    const locals = {};
    const alcance = await banco.abrirAlcance(locals, '/libro/enteros/', { libro: libroDePrueba });
    expect(await dibujar(props, locals)).not.toContain('<figure');
    expect(alcance.informe()).toContain(mensaje);
  });
});
