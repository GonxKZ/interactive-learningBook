import { describe, expect, it } from 'vitest';
import { documento } from './_pruebas/documentos.ts';
import { fragmentosDe, hallazgosDe } from './_pruebas/revision.ts';
import { anglicismo, bajoElCapo } from './jerga.ts';
import { revisar } from './revisar.ts';

describe('bajo el capó', () => {
  it('señala las metáforas de motor y de tripas', () => {
    expect(
      fragmentosDe(
        bajoElCapo,
        'Veamos qué pasa bajo el capó. Mira en las tripas del núcleo y en sus tripas. Por debajo, el núcleo copia.',
      ),
    ).toEqual(['bajo el capó', 'en las tripas', 'en sus tripas', 'Por debajo']);
    expect(hallazgosDe(bajoElCapo, 'Bajo el capó hay un bucle.')[0]?.gravedad).toBe('error');
  });

  it('deja «por debajo de» y el capó de un coche', () => {
    expect(
      hallazgosDe(
        bajoElCapo,
        'La latencia queda por debajo de 10 ms. Por debajo de la pila está el montón. El capó del coche.',
      ),
    ).toEqual([]);
  });
});

describe('anglicismos', () => {
  it('avisa del anglicismo y dice la palabra en español', () => {
    const [hallazgo, ...resto] = hallazgosDe(anglicismo, 'El overhead de la llamada es pequeño.');
    expect(resto).toEqual([]);
    expect(hallazgo?.gravedad).toBe('aviso');
    expect(hallazgo?.fragmento).toBe('overhead');
    expect(hallazgo?.mensaje).toBe(
      '«overhead» es un anglicismo: en español, «sobrecoste» o «coste añadido».',
    );
  });

  it('reconoce los verbos conjugados y con pronombre', () => {
    expect(
      fragmentosDe(
        anglicismo,
        'Hay un trade-off. Tienes que setear la variable, testearla y debuggear. Lo deployaron con su performance.',
      ),
    ).toEqual(['trade-off', 'setear', 'testearla', 'debuggear', 'deployaron', 'performance']);
  });

  it('deja la palabra en español, la cursiva del término inglés, el código y lo que se cita', () => {
    expect(
      hallazgosDe(
        anglicismo,
        'El rendimiento y el *overhead* de `performance` según el informe «best practices».',
      ),
    ).toEqual([]);
  });

  it('deja las palabras que presenta la ontología del libro', () => {
    const conOntologia = revisar(documento('Mide la performance.'), {
      reglas: [anglicismo],
      terminos: new Set(['performance']),
    });
    expect(conOntologia).toEqual([]);
  });
});
