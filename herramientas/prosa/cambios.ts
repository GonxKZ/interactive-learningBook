/**
 * Qué archivos cambia esta rama: los de sus commits desde que se separó de `main`, lo que está sin confirmar
 * y los nuevos que git todavía no sigue. Lo que solo ha cambiado en `main` no cuenta.
 */
import { spawnSync } from 'node:child_process';

export type Cambios = { readonly rutas: readonly string[] } | { readonly problema: string };

/** De dónde sale una rama, por orden de preferencia. La copia local de `main` puede llevar días parada. */
const TRONCOS = ['origin/main', 'main'];

type Salida =
  { readonly bien: true; readonly texto: string } | { readonly bien: false; readonly motivo: string };

function git(raiz: string, ...argumentos: readonly string[]): Salida {
  const { status, stdout, stderr, error } = spawnSync('git', argumentos, {
    cwd: raiz,
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  });
  if (status === 0) return { bien: true, texto: stdout };
  const [motivo = ''] = (error?.message ?? stderr).trim().split('\n');
  return { bien: false, motivo };
}

const enLista = (texto: string): string[] => texto.split('\0').filter((ruta) => ruta !== '');

/**
 * Las rutas desde `raiz`, también las de lo que se ha borrado. Si git no contesta se dice por qué: no saber
 * qué ha cambiado no es lo mismo que no haber cambiado nada.
 */
export function cambiosDeLaRama(raiz: string): Cambios {
  const motivos: string[] = [];
  for (const tronco of TRONCOS) {
    const base = git(raiz, 'merge-base', tronco, 'HEAD');
    if (!base.bien) {
      motivos.push(
        `${tronco}: ${base.motivo === '' ? 'no tiene ningún commit en común con esta rama' : base.motivo}`,
      );
      continue;
    }
    // Contra el árbol de trabajo, así que entra también lo que está sin confirmar.
    const cambiados = git(
      raiz,
      ...['diff', '--name-only', '--no-renames', '--relative', '-z', base.texto.trim(), '--'],
    );
    const nuevos = git(raiz, 'ls-files', '--others', '--exclude-standard', '-z');
    if (!cambiados.bien) return { problema: cambiados.motivo };
    if (!nuevos.bien) return { problema: nuevos.motivo };
    return { rutas: [...new Set([...enLista(cambiados.texto), ...enLista(nuevos.texto)])].sort() };
  }
  return { problema: motivos.join('; ') };
}
