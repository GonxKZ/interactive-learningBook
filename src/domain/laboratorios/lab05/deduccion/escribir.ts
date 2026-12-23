/** Un molde como se escribe en C++: «template <class T> void f(const T &x)», o «auto *x» si es una variable. */
import type { Hueco } from '../comun/huecos.ts';
import { escribirParametro } from '../comun/moldes.ts';
import type { Molde } from '../comun/moldes.ts';
import { escribirTipo } from '../comun/tipos.ts';

const escribirHueco = ({ nombre, forma, tipo, paquete, porDefecto }: Hueco): string =>
  `${forma === 'tipo' ? 'class' : (tipo ?? 'auto')}${paquete ? '...' : ''} ${nombre}${porDefecto === null ? '' : ` = ${porDefecto}`}`;

export function escribirMolde({ nombre, huecos, parametros, variadica, devuelve, origen }: Molde): string {
  if (origen === 'variable') return parametros.map(escribirParametro).join(', ');
  const conNombre = huecos.filter((uno) => !uno.nombre.startsWith('auto'));
  const plantilla = conNombre.length === 0 ? '' : `template <${conNombre.map(escribirHueco).join(', ')}> `;
  const lista = `(${[...parametros.map(escribirParametro), ...(variadica ? ['...'] : [])].join(', ')})`;
  if (origen === 'guia' || origen === 'copia' || origen === 'agregado')
    return `${plantilla}${nombre}${lista}${devuelve === null ? '' : ` -> ${escribirTipo(devuelve)}`}`;
  if (origen === 'constructor' || devuelve === null) return `${plantilla}${nombre}${lista}`;
  return `${plantilla}${escribirTipo(devuelve, `${nombre}${lista}`)}`;
}
