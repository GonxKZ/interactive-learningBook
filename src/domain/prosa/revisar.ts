/**
 * Revisión de un documento: se lee cada bloque, se pasan las reglas, cada marca se traduce a una
 * posición del archivo y se aplican las excepciones declaradas.
 */
import { DESCRIPCIONES, REGLAS } from './catalogo.ts';
import type { ComentarioDeRevision, Documento, Hallazgo } from './documento.ts';
import { leerComentario } from './excepciones.ts';
import { frases } from './frases.ts';
import { leer } from './lectura.ts';
import type { BloqueLeido, Regla } from './regla.ts';

export interface Opciones {
  readonly reglas?: readonly Regla[];
  /** Todas las reglas que existen, también las que no se ejecutan en esta pasada. */
  readonly conocidas?: ReadonlySet<string>;
  /** Palabras que presenta la ontología, en minúsculas. */
  readonly terminos?: ReadonlySet<string>;
}

const TODAS: ReadonlySet<string> = new Set(DESCRIPCIONES.map((descripcion) => descripcion.id));

interface Permiso {
  readonly comentario: ComentarioDeRevision;
  readonly reglas: readonly string[];
  readonly usadas: Set<string>;
}

function hallazgoDeComentario(comentario: ComentarioDeRevision, regla: string, mensaje: string): Hallazgo {
  return {
    regla,
    gravedad: 'error',
    inicio: comentario.inicio,
    fin: comentario.fin,
    fragmento: comentario.texto,
    mensaje,
  };
}

/** Los permisos válidos y los errores de los comentarios mal escritos. */
function leerPermisos(
  comentarios: readonly ComentarioDeRevision[],
  conocidas: ReadonlySet<string>,
): { readonly permisos: readonly Permiso[]; readonly errores: readonly Hallazgo[] } {
  const permisos: Permiso[] = [];
  const errores: Hallazgo[] = [];
  for (const comentario of comentarios) {
    const leido = leerComentario(comentario.texto);
    if (leido.clase === 'orden-desconocida') {
      errores.push(
        hallazgoDeComentario(
          comentario,
          'excepcion-desconocida',
          `«prosa-${leido.orden}» no es una orden de la revisión: se escribe «prosa-permite regla: motivo».`,
        ),
      );
    } else if (leido.clase === 'permiso') {
      const desconocidas = leido.reglas.filter((regla) => !conocidas.has(regla));
      if (leido.reglas.length === 0) {
        errores.push(
          hallazgoDeComentario(comentario, 'excepcion-desconocida', 'El permiso no dice qué regla permite.'),
        );
      }
      for (const regla of desconocidas) {
        errores.push(
          hallazgoDeComentario(
            comentario,
            'excepcion-desconocida',
            `«${regla}» no es ninguna regla de la revisión.`,
          ),
        );
      }
      if (leido.motivo === '') {
        errores.push(
          hallazgoDeComentario(
            comentario,
            'excepcion-sin-motivo',
            'Falta el motivo: escríbelo después de los dos puntos.',
          ),
        );
      } else {
        permisos.push({ comentario, reglas: leido.reglas, usadas: new Set() });
      }
    }
  }
  return { permisos, errores };
}

function permitido(hallazgo: Hallazgo, permisos: readonly Permiso[]): boolean {
  const permiso = permisos.find(
    ({ comentario: { alcance }, reglas }) =>
      reglas.includes(hallazgo.regla) && alcance.inicio <= hallazgo.inicio && hallazgo.fin <= alcance.fin,
  );
  permiso?.usadas.add(hallazgo.regla);
  return permiso !== undefined;
}

export function revisar(documento: Documento, opciones: Opciones = {}): Hallazgo[] {
  const reglas = opciones.reglas ?? REGLAS;
  const contexto = {
    nivelDePartida: documento.nivelDePartida,
    terminos: opciones.terminos ?? new Set<string>(),
  };
  const bloques: BloqueLeido[] = documento.bloques.map((bloque, indice) => {
    const lectura = leer(bloque);
    return { ...lectura, indice, bloque, frases: frases(lectura.voz) };
  });

  const encontrados = reglas.flatMap((regla) =>
    regla.buscar(bloques, contexto).map(({ bloque, inicio, fin, mensaje }): Hallazgo => ({
      regla: regla.id,
      gravedad: regla.gravedad,
      inicio: bloque.enArchivo(inicio),
      fin: bloque.finEnArchivo(fin),
      fragmento: bloque.original.slice(inicio, fin),
      mensaje,
    })),
  );

  const { permisos, errores } = leerPermisos(documento.comentarios, opciones.conocidas ?? TODAS);
  const quedan = encontrados.filter((hallazgo) => !permitido(hallazgo, permisos));
  const ejecutadas = new Set(reglas.map((regla) => regla.id));
  const innecesarias = permisos.flatMap((permiso) =>
    permiso.reglas
      .filter((regla) => ejecutadas.has(regla) && !permiso.usadas.has(regla))
      .map((regla) =>
        hallazgoDeComentario(
          permiso.comentario,
          'excepcion-innecesaria',
          `Aquí ya no hay nada que permitir de «${regla}»: quita esa regla del comentario.`,
        ),
      ),
  );

  return [...quedan, ...errores, ...innecesarias].sort(
    (a, b) => a.inicio - b.inicio || a.fin - b.fin || a.regla.localeCompare(b.regla),
  );
}
