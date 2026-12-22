/**
 * Lo que `<Bytes>` comprueba antes de dibujar. Lo usan el componente y la orden que revisa los capítulos sin
 * construirlos, para que las dos digan lo mismo.
 */
import { esTexto, esTipoDeBytes, TIPOS_DE_BYTES } from '#dominio/explicaciones/bytes/formatos.ts';
import { patronDe, patronDeBytes } from '#dominio/explicaciones/bytes/valores.ts';
import { esperado } from '../alcance.ts';
import type { Alcance } from '../alcance.ts';
import type { Estado } from './dibujo.ts';
import { escritoDe } from './escrito.ts';

/** Los atributos de `<Bytes>`, tal como se han escrito. */
export interface PeticionDeBytes {
  readonly valor?: string | number | undefined;
  readonly bytes?: string | undefined;
  readonly tipo: string;
  readonly orden?: string | undefined;
  readonly editable?: boolean | undefined;
}

/** `null` si no hay nada que dibujar: el defecto ya está anotado. Sin un libro donde anotarlo, lanza. */
export function prepararBytes(
  alcance: Pick<Alcance, 'anotar'> | null,
  { valor, bytes, tipo, orden = 'little', editable = false }: PeticionDeBytes,
): Estado | null {
  const fallar = (atributo: string, malo: string, problema: string, que: string): null => {
    if (alcance === null) throw new Error(`<Bytes ${atributo}="${malo}">: ${problema}. ${que}`);
    alcance.anotar({ componente: 'Bytes', atributo, valor: malo, problema, esperado: que });
    return null;
  };

  if (!esTipoDeBytes(tipo))
    return fallar(
      'tipo',
      tipo,
      `no hay ningún tipo «${tipo}»`,
      esperado('uno de los de la guía', tipo, TIPOS_DE_BYTES),
    );
  if (orden !== 'little' && orden !== 'big')
    return fallar('orden', orden, 'no es un orden de bytes', 'Se esperaba little o big.');
  if (bytes !== undefined) {
    if (valor !== undefined || !esTexto(tipo))
      return fallar(
        'bytes',
        bytes,
        valor === undefined
          ? `los bytes sueltos son para los textos, y el tipo ${tipo} no lo es`
          : 'sobra uno de los dos',
        'Se esperaba `bytes` con utf8 o utf16, o bien `valor`.',
      );
    const patron = patronDeBytes(tipo, bytes);
    return 'error' in patron
      ? fallar('bytes', bytes, patron.error.replace(/\.$/u, ''), 'Se esperaba algo como «c0 ae».')
      : { tipo, orden, escrito: null, patron, editable, doblada: false };
  }
  if (valor === undefined)
    return fallar('valor', '', 'falta el valor', 'Se esperaba `valor`, o `bytes` en un texto.');
  const escrito = escritoDe(valor);
  if (escrito === null)
    return fallar(
      'valor',
      String(valor),
      'JavaScript ya ha redondeado este número',
      'Se esperaba entre comillas, para guardarlo con todas sus cifras.',
    );
  const patron = patronDe(tipo, escrito);
  if ('error' in patron)
    return fallar(
      'valor',
      escrito,
      patron.error.replace(/\.$/u, ''),
      `Se esperaba un valor que se pueda guardar en ${tipo}.`,
    );
  return { tipo, orden, escrito, patron, editable, doblada: false };
}
