/**
 * La máquina tal como la escribe quien lee, un estado por renglón: «verde, dentro de funcionando: tiempo a ámbar».
 * Los que contienen a otros dicen por cuál se empieza: «funcionando, empieza por rojo: avería a averiado».
 */
import { bajada, linaje, type EstadoEscrito, type Maquina, type Transicion } from './maquina.ts';
import { SITIOS } from './simulacion.ts';
import { literal } from '#dominio/texto/marcado.ts';

export const COMO_MUCHO = { estados: 10, transiciones: 24 } as const;
const LETRAS = 12;
const EJEMPLO = 'verde, dentro de funcionando: tiempo a ámbar';

interface Mal {
  readonly error: string;
}
const mal = (error: string): Mal => ({ error });

export function escribirMaquina({ estados, transiciones }: Maquina): string {
  const nombre = (id: string): string => estados.find((estado) => estado.id === id)?.nombre ?? id;
  return estados
    .map(({ id, madre, inicial }) => {
      const suyas = transiciones
        .filter(({ desde }) => desde === id)
        .map(({ evento, hacia }) => `${evento} a ${nombre(hacia)}`);
      return [
        nombre(id),
        madre === null ? '' : `, dentro de ${nombre(madre)}`,
        inicial === null ? '' : `, empieza por ${nombre(inicial)}`,
        suyas.length === 0 ? '' : `: ${suyas.join(', ')}`,
      ].join('');
    })
    .join('\n');
}

interface Renglon {
  readonly nombre: string;
  readonly madre: string | null;
  readonly inicial: string | null;
  readonly transiciones: readonly (readonly [evento: string, hacia: string])[];
}

const NOMBRE = /^\p{L}[\p{L}\d]*(?: [\p{L}\d]+)*$/u;

function leerRenglon(renglon: string): Renglon | Mal {
  const [estado = '', reglas = '', ...sobra] = renglon.split(/ ?: ?/u);
  const [nombre = '', ...datos] = estado.split(/ ?, ?/u);
  const noSeEntiende = mal(`No entiendo «${literal(renglon)}». Escríbelo así: ${EJEMPLO}.`);
  if (!NOMBRE.test(nombre) || sobra.length > 0) return noSeEntiende;
  if (nombre.length > LETRAS)
    return mal(`«${literal(nombre)}» no cabe en el dibujo. Usa ${LETRAS} letras o menos.`);
  let madre: string | null = null;
  let inicial: string | null = null;
  for (const dato of datos) {
    const [, que, cual] = /^(dentro de|empieza por) (.+)$/u.exec(dato) ?? [];
    if (que === undefined || cual === undefined) return noSeEntiende;
    if (que === 'dentro de') madre = cual;
    else inicial = cual;
  }
  const transiciones: (readonly [string, string])[] = [];
  for (const regla of reglas === '' ? [] : reglas.split(/ ?, ?/u)) {
    const [, evento, hacia] = /^(.+?) a (.+)$/u.exec(regla) ?? [];
    if (evento === undefined || hacia === undefined || !NOMBRE.test(evento)) return noSeEntiende;
    if (evento.length > LETRAS)
      return mal(`«${literal(evento)}» no cabe en el dibujo. Usa ${LETRAS} letras o menos.`);
    transiciones.push([evento, hacia]);
  }
  return { nombre, madre, inicial, transiciones };
}

const repetido = (nombres: readonly string[]): string | undefined =>
  nombres.find((nombre, lugar) => nombres.indexOf(nombre) !== lugar);

/** Lo que no cuadra entre unos renglones y otros. */
function loQueNoCuadra(renglones: readonly Renglon[]): string | null {
  const nombres = renglones.map(({ nombre }) => nombre);
  const dos = repetido(nombres);
  if (dos !== undefined) return `Hay dos estados que se llaman «${literal(dos)}».`;
  for (const { nombre, madre, inicial, transiciones } of renglones) {
    const falta = [madre, inicial, ...transiciones.map(([, hacia]) => hacia)].find(
      (otro) => otro !== null && !nombres.includes(otro),
    );
    if (falta !== undefined)
      return `En «${literal(nombre)}» se nombra «${literal(falta ?? '')}», que no está escrito.`;
    const veces = repetido(transiciones.map(([evento]) => evento));
    if (veces !== undefined)
      return `En «${literal(nombre)}» hay dos salidas para «${literal(veces)}». Solo puede haber una.`;
    if (inicial !== null && !renglones.some((otro) => otro.nombre === inicial && otro.madre === nombre)) {
      return `«${literal(nombre)}» no puede empezar por «${literal(inicial)}», que no está directamente dentro.`;
    }
  }
  return null;
}

/** La máquina escrita, o qué hay que corregir. Empieza donde empezaba, si ese estado sigue. */
export function leerMaquina(escrito: string, empezaba: string): Maquina | Mal {
  const renglones: Renglon[] = [];
  for (const suelto of escrito.split('\n')) {
    const renglon = suelto.trim().replaceAll(/\s+/gu, ' ');
    if (renglon === '') continue;
    const leido = leerRenglon(renglon);
    if ('error' in leido) return leido;
    renglones.push(leido);
  }
  const [primero] = renglones;
  if (primero === undefined) return mal(`Escribe al menos un estado, como ${EJEMPLO}.`);
  if (renglones.length > COMO_MUCHO.estados) return mal(`Caben ${COMO_MUCHO.estados} estados como mucho.`);
  const falla = loQueNoCuadra(renglones);
  if (falla !== null) return mal(falla);

  const estados = renglones.map(({ nombre, madre, inicial }): EstadoEscrito => ({
    id: nombre,
    nombre,
    madre,
    // Si no dice por cuál se empieza, por el primero que tenga dentro.
    inicial: inicial ?? renglones.find((otro) => otro.madre === nombre)?.nombre ?? null,
  }));
  const transiciones = renglones.flatMap(({ nombre, transiciones: suyas }) =>
    suyas.map(([evento, hacia]): Transicion => ({ desde: nombre, evento, hacia })),
  );
  if (transiciones.length > COMO_MUCHO.transiciones) {
    return mal(`Caben ${COMO_MUCHO.transiciones} transiciones como mucho.`);
  }
  const inicial = estados.some(({ id }) => id === empezaba) ? empezaba : primero.nombre;
  const maquina: Maquina = { inicial, estados, transiciones };
  const enCirculo = estados.find(({ id, madre }) => madre !== null && linaje(maquina, madre).includes(id));
  if (enCirculo !== undefined) return mal(`«${literal(enCirculo.nombre)}» acaba estando dentro de sí mismo.`);
  return { ...maquina, inicial: bajada(maquina, inicial).at(-1) ?? inicial };
}

export const escribirEventos = (llegan: readonly string[]): string => llegan.join(', ');

export function leerEventos(escrito: string): readonly string[] | Mal {
  const llegan = escrito
    .split(/[,\n]/u)
    .map((evento) => evento.trim().replaceAll(/\s+/gu, ' '))
    .filter((evento) => evento !== '');
  if (llegan.length > SITIOS) return mal(`En la cola caben ${SITIOS} eventos.`);
  const raro = llegan.find((evento) => !NOMBRE.test(evento) || evento.length > LETRAS);
  return raro === undefined
    ? llegan
    : mal(`«${literal(raro)}» no puede ser un evento. Usa letras y números, ${LETRAS} como mucho.`);
}
