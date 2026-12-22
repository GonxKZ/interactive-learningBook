/** Cómo se cuenta cada cosa que pasa en la mesa. */
import { esUnaLetra, siguienteMovimiento, sucias } from './archivo.ts';
import type { Acceso, EnCurso, Estado, Hecho, Movimiento, Paso, Quien } from './archivo.ts';

export const NOMBRES: Readonly<Record<Quien, string>> = { a: 'A', b: 'B' };

/** La llamada que lleva lo sucio al disco: `fsync` para un descriptor, `msync` para una proyección. */
export const llamadaDeGuardar = (acceso: Acceso): string => (acceso === 'read' ? '`fsync`' : '`msync`');

const enumerar = (paginas: readonly number[]): string => {
  const ultima = paginas.at(-1);
  const otras = paginas.slice(0, -1);
  return otras.length === 0 ? `la página ${ultima}` : `las páginas ${otras.join(', ')} y ${ultima}`;
};

function contarFallo({ quien, pagina, alEscribir, sinPermiso }: Extract<Hecho, { tipo: 'falla' }>): string {
  const intento = `${NOMBRES[quien]} ${alEscribir ? 'escribe en' : 'lee'} la página ${pagina}`;
  const motivo = sinPermiso
    ? 'y su tabla lleva hasta ella sin permiso de escritura'
    : 'y su tabla no lleva a ningún sitio';
  return `${intento}, ${motivo}. Es un fallo de página, y entra el sistema operativo.`;
}

const contarApagon = (perdidas: readonly number[]): string =>
  perdidas.length === 0
    ? 'Se va la luz. La memoria se borra, y no se pierde nada porque el disco ya lo tenía todo.'
    : `Se va la luz. La memoria se borra, y con ella lo que se había escrito en ${enumerar(perdidas)}.`;

export function contar(hecho: Hecho): string {
  switch (hecho.tipo) {
    case 'falla':
      return contarFallo(hecho);
    case 'trae':
      return `La página ${hecho.pagina} no está en la caché. El sistema la lee del disco y la deja allí.`;
    case 'proyecta':
      return `La entrada ${hecho.pagina} de la tabla de ${NOMBRES[hecho.quien]} lleva ahora a la página de la caché, sin permiso de escritura.`;
    case 'da-permiso':
      return `La proyección es compartida. El sistema apunta que la página ${hecho.pagina} está sucia, y ${NOMBRES[hecho.quien]} recibe permiso para escribir en ella.`;
    case 'copia-la-pagina':
      return `La proyección es privada. El sistema copia la página ${hecho.pagina} en otro marco, y la tabla de ${NOMBRES[hecho.quien]} lleva ahora a la copia.`;
    case 'copia-al-programa':
      return `\`read\` copia la página ${hecho.pagina} de la caché en la memoria de ${NOMBRES[hecho.quien]}, que lee \`${hecho.valor}\`.`;
    case 'write':
      return `\`write\` copia la \`${hecho.valor}\` de ${NOMBRES[hecho.quien]} en la página ${hecho.pagina} de la caché y la apunta como sucia. Al disco no ha llegado.`;
    case 'lee':
      return `${NOMBRES[hecho.quien]} lee \`${hecho.valor}\` en la página ${hecho.pagina}.`;
    case 'escribe':
      return hecho.enSuCopia
        ? `${NOMBRES[hecho.quien]} escribe \`${hecho.valor}\` en su copia de la página ${hecho.pagina}. No lo ve nadie más.`
        : `${NOMBRES[hecho.quien]} escribe \`${hecho.valor}\` en la página ${hecho.pagina} de la caché. Lo ve cualquiera que lea el archivo.`;
    case 'guarda':
      return `${NOMBRES[hecho.quien]} ha llamado a ${llamadaDeGuardar(hecho.acceso)}. La página ${hecho.pagina} llega al disco y deja de estar sucia.`;
    case 'termina':
      return `${NOMBRES[hecho.quien]} termina y su memoria desaparece. La caché se queda como estaba.`;
    case 'apagon':
      return contarApagon(hecho.perdidas);
    case 'privada-no-guarda':
      return `${NOMBRES[hecho.quien]} llama a \`msync\` y no pasa nada, porque lo que escribe en una proyección privada no va al archivo.`;
    case 'ya-terminado':
      return `${NOMBRES[hecho.quien]} ya ha terminado.`;
    case 'nada-que-guardar':
      return 'No hay ninguna página sucia, así que no hay nada que llevar al disco.';
    case 'fuera-del-archivo':
      return 'El archivo tiene cuatro páginas, de la 0 a la 3, y esa no es ninguna de ellas.';
    case 'valor-raro':
      return 'De cada página se sigue una letra. Escribe una mayúscula, de la `A` a la `Z`.';
    case 'sin-luz':
      return 'No hay luz. Lo único que queda del archivo es lo que hay en el disco.';
    case 'ocupado':
      return 'Antes hay que acabar lo que está a medias.';
    case 'nada-por-hacer':
      return 'No queda nada por hacer.';
  }
}

export function describirPaso(paso: Paso, { procesos }: Estado): string {
  if (paso.tipo === 'apagon') return 'Se va la luz';
  const nombre = NOMBRES[paso.quien];
  switch (paso.tipo) {
    case 'leer':
      return `${nombre} lee la página ${paso.pagina}`;
    case 'escribir':
      return `${nombre} escribe ${esUnaLetra(paso.valor) ? `\`${paso.valor}\` ` : ''}en la página ${paso.pagina}`;
    case 'guardar':
      return `${nombre} llama a ${llamadaDeGuardar(procesos[paso.quien].acceso)}`;
    case 'terminar':
      return `${nombre} termina`;
  }
}

const TROZOS: Readonly<Record<Movimiento, (nombre: string, pagina: number) => string>> = {
  falla: (nombre, pagina) => `Fallo de página de ${nombre} en la página ${pagina}`,
  trae: (_, pagina) => `La página ${pagina} viene del disco`,
  proyecta: (nombre, pagina) => `La tabla de ${nombre} lleva a la página ${pagina} de la caché`,
  'da-permiso': (nombre, pagina) => `${nombre} recibe permiso para escribir en la página ${pagina}`,
  'copia-la-pagina': (nombre, pagina) => `El sistema copia la página ${pagina} para ${nombre}`,
  'copia-al-programa': (nombre, pagina) => `${nombre} recibe de \`read\` la página ${pagina}`,
  write: (nombre, pagina) => `\`write\` deja en la caché la página ${pagina} de ${nombre}`,
  lee: (nombre, pagina) => `${nombre} lee por fin la página ${pagina}`,
  escribe: (nombre, pagina) => `${nombre} escribe por fin en la página ${pagina}`,
};

/** El siguiente trozo de lo que está a medias. */
export function describirTrozo(estado: Estado, { paso, fallado }: EnCurso): string {
  if (paso.tipo === 'guardar') return `La página ${sucias(estado)[0] ?? 0} llega al disco`;
  return TROZOS[siguienteMovimiento(estado, { paso, fallado })](NOMBRES[paso.quien], paso.pagina);
}
