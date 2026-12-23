/**
 * Lo que un capítulo ya cita y todavía no se ha generado: unos rayos X sin sus capas, una medición sin sus medidas.
 *
 * No es un dato malo, es un dato que falta. Mientras el libro se escribe, la página deja su sitio y avisa; para
 * publicar es un error, como lo dice `pnpm contenido:comprobar --publicar`.
 */
export class EvidenciaPendiente extends Error {
  override readonly name = 'EvidenciaPendiente';
}
