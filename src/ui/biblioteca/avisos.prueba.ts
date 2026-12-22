import { expect, it } from 'vitest';
import { avisoDeAnadida } from './avisos.ts';

it('dice que no está descargada, qué edición es y qué día se abrió', () => {
  expect(
    avisoDeAnadida({
      edicion: 'documentación de Python 3.15.3',
      abierta: '2026-12-22',
      capitulos: ['enteros'],
    }),
  ).toBe(
    'No está descargada: se consulta en su sitio. Edición: documentación de Python 3.15.3. La abrimos el 22 de diciembre de 2026.',
  );
});
