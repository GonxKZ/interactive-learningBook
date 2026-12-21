import { describe, expect, it } from 'vitest';
import { alinear } from './alinear.ts';

describe('alinear lo que se ve con lo que está escrito', () => {
  it('un texto escrito tal cual es un solo tramo en su sitio', () => {
    expect(alinear('hola mundo', 'xx hola mundo', 3)).toEqual([{ texto: 'hola mundo', inicio: 3 }]);
  });

  it('parte el texto donde el archivo tiene algo que no se ve, como un escape', () => {
    expect(alinear('a * b', 'a \\* b', 0)).toEqual([
      { texto: 'a ', inicio: 0 },
      { texto: '* b', inicio: 3 },
    ]);
  });

  it('salta la sangría de las líneas de continuación', () => {
    expect(alinear('uno\ndos', '0123456789uno\n   dos', 10)).toEqual([
      { texto: 'uno\n', inicio: 10 },
      { texto: 'dos', inicio: 17 },
    ]);
  });

  it('si un carácter no aparece cerca, lo coloca donde iba y sigue', () => {
    expect(alinear('a<b', 'a&lt;b', 0)).toEqual([
      { texto: 'a<', inicio: 0 },
      { texto: 'b', inicio: 5 },
    ]);
  });

  it('un texto vacío no da tramos', () => {
    expect(alinear('', 'algo', 0)).toEqual([]);
  });
});
