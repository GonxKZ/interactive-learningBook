import { describe, expect, it } from 'vitest';
import { preguntasPendientes } from './pregunta.ts';

const nota = { ejemplo: 'cap/nota', archivo: 'nota.c' };
const LISTADO = '<Codigo ejemplo="cap/nota" archivo="nota.c" />';
const predice = (atributos: string, respuesta = ''): string =>
  `<Predice id="q" pregunta="¿Qué hace \`a > b\`?" ${atributos}>
  <Opcion>42</Opcion>
  <Respuesta>\n\n${respuesta}\n\n  </Respuesta>\n</Predice>`;

describe('las preguntas que vienen después de un listado', () => {
  it('una predicción que nombra el ejemplo cuenta, con el paso por el que pregunta', () => {
    const texto = `${LISTADO}\n\n${predice('ejemplo="cap/nota" paso="ejecutar"')}`;
    expect(preguntasPendientes(texto, nota)).toEqual([{ pasos: ['ejecutar'] }]);
  });

  it('una que no lo nombra también, si su respuesta lo enseña', () => {
    const texto = `${LISTADO}\n${predice('', '<Salida ejemplo="cap/nota" />\n<Salida ejemplo="cap/nota" paso="clang" />')}`;
    expect(preguntasPendientes(texto, nota)).toEqual([{ pasos: [null, 'clang'] }]);
  });

  it('la ejecución y la medición de la respuesta dicen su ejemplo en id', () => {
    expect(
      preguntasPendientes(`${LISTADO}\n${predice('', '<Ejecucion id="cap/nota" desde={3} />')}`, nota),
    ).toHaveLength(1);
    expect(
      preguntasPendientes(`${LISTADO}\n${predice('', '<Medicion id="cap/nota" />')}`, nota),
    ).toHaveLength(1);
  });

  it('las de antes, las de otro ejemplo y las salidas sueltas no cuentan', () => {
    const texto = [
      predice('ejemplo="cap/nota" paso="ejecutar"'),
      LISTADO,
      predice('ejemplo="cap/notas" paso="ejecutar"'),
      '<Salida ejemplo="cap/nota" paso="ejecutar" />',
      '<PrediceNada ejemplo="cap/nota">',
    ].join('\n\n');
    expect(preguntasPendientes(texto, nota)).toEqual([]);
  });

  it('un listado dentro de la respuesta no está antes de su propia pregunta', () => {
    const texto = predice('ejemplo="cap/nota" paso="ejecutar"', LISTADO);
    expect(preguntasPendientes(texto, nota)).toEqual([]);
  });

  it('distingue los listados del mismo archivo por lo que enseñan', () => {
    const texto = [
      '<Codigo ejemplo="cap/nota" archivo="nota.c" region="pide" />',
      predice('ejemplo="cap/nota" paso="ejecutar"'),
      '<Codigo\n  ejemplo={"cap/nota"}\n  archivo=\'nota.c\'\n  region="suelta"\n  resalta="2"\n/>',
    ].join('\n\n');
    expect(preguntasPendientes(texto, { ...nota, region: 'pide' })).toHaveLength(1);
    expect(preguntasPendientes(texto, { ...nota, region: 'suelta', resalta: '2' })).toEqual([]);
  });

  it('de dos listados iguales, con uno a cada lado de la pregunta, callan los dos', () => {
    const texto = `${LISTADO}\n${predice('ejemplo="cap/nota" paso="ejecutar"')}\n${LISTADO}`;
    expect(preguntasPendientes(texto, nota)).toHaveLength(1);
  });

  it('si el listado no está escrito en el capítulo, cuenta cualquier pregunta', () => {
    expect(preguntasPendientes(predice('ejemplo="cap/nota" paso="ejecutar"'), nota)).toHaveLength(1);
  });

  it('un mito pregunta por su contraejemplo', () => {
    const contraejemplo = (mito: number) => (mito === 6 ? { ejemplo: 'cap/nota', paso: 'mover' } : null);
    expect(preguntasPendientes(`${LISTADO}\n\n<Mito n={6} />`, nota, contraejemplo)).toEqual([
      { pasos: ['mover'] },
    ]);
    expect(preguntasPendientes(`${LISTADO}\n\n<Mito n={7} />`, nota, contraejemplo)).toEqual([]);
  });

  it('un signo de mayor o unas llaves dentro de un atributo no cortan la etiqueta', () => {
    const texto = `${LISTADO}\n<Predice id="q" pregunta={'¿a > b?'} ejemplo="cap/nota" paso="x">\n</Predice>`;
    expect(preguntasPendientes(texto, nota)).toEqual([{ pasos: ['x'] }]);
  });
});
