import { describe, expect, it } from 'vitest';
import { partirFinal, pegarLlamadas, temasFueraDeSitio } from './rematar.ts';

const llamada = (n: number) => `<a class="ed-f" href="/biblioteca/o${n}/"><sup>${n}</sup></a>`;

describe('las llamadas a las fuentes', () => {
  it('se pegan a la palabra que las precede, aunque haya saltos de línea', () => {
    expect(pegarLlamadas(`<p>indefinido\n  ${llamada(1)}.</p>`)).toBe(`<p>indefinido${llamada(1)}.</p>`);
  });

  it('dos seguidas se separan con una coma que no se lee en voz alta', () => {
    expect(pegarLlamadas(`<p>Uno ${llamada(1)} ${llamada(2)} y ${llamada(3)}</p>`)).toBe(
      `<p>Uno${llamada(1)}<span class="ed-f-coma" aria-hidden="true">,</span>${llamada(2)} y${llamada(3)}</p>`,
    );
  });

  it('las seguidas van de menor a mayor, y dos a la misma obra, en el orden en que se escribieron', () => {
    const coma = '<span class="ed-f-coma" aria-hidden="true">,</span>';
    expect(pegarLlamadas(`<p>Uno ${llamada(10)} ${llamada(6)} ${llamada(5)}.</p>`)).toBe(
      `<p>Uno${llamada(5)}${coma}${llamada(6)}${coma}${llamada(10)}.</p>`,
    );
    const [antes, despues] = ['§1', '§2'].map((en) => llamada(6).replace('<sup>', `<sup data-en="${en}">`));
    expect(pegarLlamadas(`Uno ${antes} ${despues}`)).toBe(`Uno${antes}${coma}${despues}`);
  });

  it('el resto del texto no cambia', () => {
    const html = '<p>Sin fuentes, con <a href="/x/">un enlace</a> y  dos espacios.</p>';
    expect(pegarLlamadas(html)).toBe(html);
  });
});

describe('dónde se reclama un tema', () => {
  const tema = (id: string) => `<span hidden data-tema="${id}"></span>`;

  it('justo debajo de un titular está bien, aunque haya espacios en medio', () => {
    expect(temasFueraDeSitio(`<h2>Uno</h2>${tema('a')}<p>x</p><h3 id="d">Dos</h3>\n ${tema('b')}`)).toEqual(
      [],
    );
  });

  it('en medio del texto, no', () => {
    expect(temasFueraDeSitio(`<h2>Uno</h2><p>Antes.</p>${tema('a')}<p>x</p>${tema('b')}`)).toEqual([
      'a',
      'b',
    ]);
  });
});

describe('la última palabra, para pegarle una etiqueta', () => {
  it('se separa del resto por el último espacio', () => {
    expect(partirFinal('Deja de existir. ')).toEqual({ cuerpo: 'Deja de ', final: 'existir.' });
  });

  it('se lleva sus etiquetas, y los espacios de dentro de una etiqueta no cuentan', () => {
    expect(partirFinal('en el registro <code class="a b">rdi</code>.')).toEqual({
      cuerpo: 'en el registro ',
      final: '<code class="a b">rdi</code>.',
    });
  });

  it('no corta dentro de un elemento: si el final es una frase con énfasis, va entera', () => {
    expect(partirFinal('dice <em>muy claro</em>.')).toEqual({
      cuerpo: 'dice ',
      final: '<em>muy claro</em>.',
    });
    expect(partirFinal('una<br>dos')).toEqual({ cuerpo: '', final: 'una<br>dos' });
  });

  it('si es demasiado larga para no partirla en un teléfono, no se pega nada', () => {
    expect(partirFinal('una palabra desreferenciaciones')).toBeNull();
    expect(partirFinal('<em>una frase entera con énfasis</em>.')).toBeNull();
    expect(partirFinal('   ')).toBeNull();
  });
});
