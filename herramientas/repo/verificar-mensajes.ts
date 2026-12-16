/**
 * Uso:
 *   node herramientas/repo/verificar-mensajes.ts --archivo .git/COMMIT_EDITMSG   (gancho commit-msg)
 *   node herramientas/repo/verificar-mensajes.ts --rango origin/main..HEAD        (CI)
 */
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { defectosDeMensaje } from './reglas-mensaje.ts';

const { values } = parseArgs({
  options: { archivo: { type: 'string' }, rango: { type: 'string' } },
});

interface MensajeIdentificado {
  readonly origen: string;
  readonly texto: string;
}

function mensajes(): readonly MensajeIdentificado[] {
  if (values.archivo !== undefined) {
    return [{ origen: 'mensaje de commit', texto: readFileSync(values.archivo, 'utf8') }];
  }
  const rango = values.rango ?? 'origin/main..HEAD';
  const salida = execFileSync('git', ['log', '--format=%h%x1f%B%x1e', rango], { encoding: 'utf8' });
  return salida
    .split('\x1e')
    .map((registro) => registro.trim())
    .filter((registro) => registro !== '')
    .map((registro) => {
      const [origen = '?', texto = ''] = registro.split('\x1f');
      return { origen, texto };
    });
}

let fallos = 0;
for (const { origen, texto } of mensajes()) {
  for (const defecto of defectosDeMensaje(texto)) {
    fallos += 1;
    console.error(`✗ ${origen}: ${defecto}`);
  }
}
if (fallos > 0) process.exitCode = 1;
else console.log('✓ Mensajes de commit correctos');
