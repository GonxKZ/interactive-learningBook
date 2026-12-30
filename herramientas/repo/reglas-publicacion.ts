/**
 * Reglas de lo que puede vivir en el repositorio público. Puras.
 *
 * La biblioteca primaria contiene obras de terceros sin permiso de redistribución y documentos
 * personales: no se publica nunca. Esta guardia lo comprueba en cada commit y en CI, porque un
 * descuido en un repositorio público no se deshace borrando el archivo.
 */

export interface ArchivoInspeccionable {
  readonly ruta: string;
  readonly bytes: number;
  /** Contenido textual, o null si el archivo es binario. */
  readonly texto: string | null;
}

const MEBIBYTE = 1024 * 1024;
const TAMANO_MAXIMO = 4 * MEBIBYTE;
const EXTENSIONES_PROHIBIDAS = /\.(?:pdf|epub|djvu|mobi|zip|tgz|tar|gz|bz2|xz|7z|rar|pptx?|docx?)$/iu;
const CARPETA_DE_BIBLIOTECA = /^(?:0\d|1[0-7])_[a-z]/u;
const DOMINIOS_DE_CORREO_PERMITIDOS =
  /@(?:users\.noreply\.github\.com|noreply\.github\.com|example\.(?:com|org|net))$/iu;
const CORREO = /\b[\w.+-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,}\b/giu;
/**
 * Así llama rustc a una clausura, con el sitio donde está escrita: «{closure@pila.rs:22:71: 22:74}». A un bloque asíncrono
 * y a una corutina, igual: «{async block@pila.rs:2:61: 2:66}», «{coroutine@pila.rs:1:36: 1:45 (#0)}». Parecen correos de
 * Serbia. Solo se descarta esta forma entera, y el nombre del archivo no puede llevar puntos ni otra arroba.
 */
const CLAUSURA_DE_RUST =
  /\{(?:closure|async closure(?: body)?|async block|coroutine)@[\w-]+\.rs:\d+:\d+: \d+:\d+(?: \(#\d+\))?\}/gu;

/**
 * Dirección de un servidor ajeno, hasta donde empiezan sus parámetros. «/home/…» dentro de ella es una
 * carpeta de ese servidor. Las del servidor de desarrollo no cuentan: «localhost/@fs/home/…» sí descubre
 * una ruta nuestra.
 */
const DIRECCION_WEB_AJENA = /https?:\/\/(?!localhost\b|127\.|\[::1\])[^\s"'`<>\\(),;|?#]+/iu;
const RUTA_PERSONAL = /\/(?:home|Users)\/(?!runner\b|usuario\b)[a-z]/u;

const PATRONES_PROHIBIDOS: readonly { readonly patron: RegExp; readonly motivo: string }[] = [
  { patron: /data-theme-(?:account|user)-id/u, motivo: 'identificador de cuenta de terceros' },
  { patron: /\bgh[pousr]_[A-Za-z0-9]{30,}\b/u, motivo: 'credencial de GitHub' },
  { patron: /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/u, motivo: 'clave privada' },
];

/** Archivos que nombran los patrones para poder prohibirlos. */
const EXENTOS_DE_PATRONES = new Set([
  'herramientas/repo/reglas-publicacion.ts',
  'herramientas/repo/reglas-publicacion.prueba.ts',
]);

export function defectosDePublicacion(archivo: ArchivoInspeccionable): readonly string[] {
  const defectos: string[] = [];
  if (EXTENSIONES_PROHIBIDAS.test(archivo.ruta)) {
    defectos.push('formato propio de la biblioteca primaria, que no se redistribuye');
  }
  if (archivo.ruta.split('/').some((tramo) => CARPETA_DE_BIBLIOTECA.test(tramo))) {
    defectos.push('ruta que replica una carpeta de la biblioteca primaria');
  }
  if (archivo.bytes > TAMANO_MAXIMO) {
    defectos.push(`pesa ${(archivo.bytes / MEBIBYTE).toFixed(1)} MiB (máximo ${TAMANO_MAXIMO / MEBIBYTE})`);
  }
  if (archivo.texto !== null && !EXENTOS_DE_PATRONES.has(archivo.ruta)) {
    if (archivo.texto.split(DIRECCION_WEB_AJENA).some((trozo) => RUTA_PERSONAL.test(trozo))) {
      defectos.push('contiene ruta absoluta de un equipo personal');
    }
    for (const { patron, motivo } of PATRONES_PROHIBIDOS) {
      if (patron.test(archivo.texto)) defectos.push(`contiene ${motivo}`);
    }
    const correos = archivo.texto.replaceAll(CLAUSURA_DE_RUST, '{}').match(CORREO) ?? [];
    const expuestos = correos.filter((correo) => !DOMINIOS_DE_CORREO_PERMITIDOS.test(correo));
    if (expuestos.length > 0) defectos.push(`contiene ${expuestos.length} correo(s) electrónico(s)`);
  }
  return defectos;
}
