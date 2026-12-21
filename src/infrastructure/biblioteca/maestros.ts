/**
 * Los dos archivos maestros, leídos de la biblioteca tal como están y validados con su esquema. Su
 * huella es la de los bytes en disco: es la que guarda el sello de la instantánea.
 */
import { join } from 'node:path';
import { leerBytes } from './disco.ts';
import { esquemaDelCatalogo, esquemaDelGrafo } from './esquemas.ts';
import type { CatalogoOriginal, GrafoOriginal } from './esquemas.ts';
import { huella, MAESTRO_DEL_CATALOGO, MAESTRO_DEL_GRAFO } from './instantanea.ts';
import type { Huella, HuellasDeLosMaestros } from './instantanea.ts';
import { validar } from './problemas.ts';
import type { Validacion } from './problemas.ts';

export interface Maestros {
  readonly catalogo: CatalogoOriginal;
  readonly grafo: GrafoOriginal;
  readonly huellas: HuellasDeLosMaestros;
}

const UTF8 = new TextDecoder('utf-8', { fatal: true });

async function leerJson(
  raiz: string,
  nombre: string,
  problemas: string[],
): Promise<{ datos: unknown; huella: Huella } | null> {
  const bytes = await leerBytes(join(raiz, nombre));
  if (bytes === null) {
    problemas.push(`Falta ${nombre} en la biblioteca.`);
    return null;
  }
  let texto: string;
  try {
    texto = UTF8.decode(bytes);
  } catch {
    problemas.push(`${nombre} no está en UTF-8.`);
    return null;
  }
  try {
    return { datos: JSON.parse(texto), huella: huella(bytes) };
  } catch {
    problemas.push(`${nombre} no es JSON válido.`);
    return null;
  }
}

export async function leerMaestros(raiz: string): Promise<Validacion<Maestros>> {
  const problemas: string[] = [];
  const catalogo = await leerJson(raiz, MAESTRO_DEL_CATALOGO, problemas);
  const grafo = await leerJson(raiz, MAESTRO_DEL_GRAFO, problemas);
  if (catalogo === null || grafo === null) return { ok: false, problemas };
  const catalogoValido = validar(esquemaDelCatalogo, catalogo.datos, MAESTRO_DEL_CATALOGO);
  const grafoValido = validar(esquemaDelGrafo, grafo.datos, MAESTRO_DEL_GRAFO);
  if (!catalogoValido.ok || !grafoValido.ok) {
    return {
      ok: false,
      problemas: [
        ...(catalogoValido.ok ? [] : catalogoValido.problemas),
        ...(grafoValido.ok ? [] : grafoValido.problemas),
      ],
    };
  }
  return {
    ok: true,
    valor: {
      catalogo: catalogoValido.valor,
      grafo: grafoValido.valor,
      huellas: { [MAESTRO_DEL_CATALOGO]: catalogo.huella, [MAESTRO_DEL_GRAFO]: grafo.huella },
    },
  };
}
