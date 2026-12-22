/** Un molde como se escribe en C++: «template <class T> void f(const T &x)». */
import type { Hueco } from '../comun/huecos.ts';
import { escribirParametro } from '../comun/moldes.ts';
import type { Molde } from '../comun/moldes.ts';
import { escribirTipo } from '../comun/tipos.ts';

const escribirHueco = ({ nombre, forma, paquete, porDefecto }: Hueco): string =>
  `${forma === 'tipo' ? 'class' : 'int'}${paquete ? '...' : ''} ${nombre}${porDefecto === null ? '' : ` = ${porDefecto}`}`;

export function escribirMolde({ nombre, huecos, parametros, variadica, devuelve, origen }: Molde): string {
  const conNombre = huecos.filter((uno) => !uno.nombre.startsWith('auto'));
  const plantilla = conNombre.length === 0 ? '' : `template <${conNombre.map(escribirHueco).join(', ')}> `;
  const lista = `(${[...parametros.map(escribirParametro), ...(variadica ? ['...'] : [])].join(', ')})`;
  if (origen === 'guia' || origen === 'copia' || origen === 'agregado')
    return `${plantilla}${nombre}${lista}${devuelve === null ? '' : ` -> ${escribirTipo(devuelve)}`}`;
  if (origen === 'constructor' || devuelve === null) return `${plantilla}${nombre}${lista}`;
  return `${plantilla}${escribirTipo(devuelve, `${nombre}${lista}`)}`;
}
