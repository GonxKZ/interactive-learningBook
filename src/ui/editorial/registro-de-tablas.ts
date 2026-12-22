/**
 * Las explicaciones de las tablas del libro, por su identificador. Basta con dejar el archivo en
 * `contenido/tablas/`. Lo usan los componentes al construir; el navegador recibe solo el HTML.
 */
import type { TablaExplicada } from '#dominio/explicaciones/tabla.ts';

const archivos = import.meta.glob<TablaExplicada>('/contenido/tablas/tab-*.ts', {
  eager: true,
  import: 'default',
});

export const tablas: ReadonlyMap<string, TablaExplicada> = new Map(
  Object.values(archivos).map((tabla) => [tabla.id, tabla]),
);
