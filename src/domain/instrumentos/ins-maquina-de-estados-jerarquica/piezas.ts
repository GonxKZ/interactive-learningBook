/** Lo que se puede señalar: la máquina escrita, la cola de eventos y cada uno de sus estados. */
import type { Cifra } from '#dominio/anatomia/anatomia.ts';
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { aplanar, bajada, esHoja, estadoDe, nombreDe, type EstadoEscrito, type Maquina } from './maquina.ts';
import { hojaActiva, SITIOS, type Estado } from './simulacion.ts';

const PREFIJO = 'estado-';
export const idDeEstado = (id: string): string => `${PREFIJO}${id}`;

const cifra = (nombre: string, valor: number): Cifra => ({
  nombre,
  valor: String(valor),
  categoria: 'ilustracion',
});

const comillas = (texto: string): string => `«${texto}»`;
const llamar = (maquina: Maquina, id: string): string => comillas(nombreDe(maquina, id));

const lista = (nombres: readonly string[]): string =>
  nombres.length < 2 ? nombres.join('') : `${nombres.slice(0, -1).join(', ')} y ${nombres.at(-1) ?? ''}`;

export const piezas = ({ maquina }: Estado): readonly string[] => [
  'maquina',
  'cola',
  ...maquina.estados.filter(({ madre }) => madre === null).map(({ id }) => idDeEstado(id)),
];

/** Cuántas transiciones hay escritas y cuántas harían falta sin estados dentro de otros. */
export const cuentaDeTransiciones = (maquina: Maquina): readonly [number, number] => [
  maquina.transiciones.length,
  aplanar(maquina).transiciones.length,
];

function laMaquina({ maquina, activos }: Estado): PiezaViva {
  const [escritas, planas] = cuentaDeTransiciones(maquina);
  return {
    id: 'maquina',
    padre: null,
    nombre: 'La máquina',
    valor:
      activos.length === 0
        ? 'entre un estado y otro'
        : `está en ${lista(activos.map((id) => llamar(maquina, id)))}`,
    explicacion:
      escritas === planas
        ? 'Tiene escritas las mismas transiciones que tendría sin estados dentro de otros.'
        : `Sin estados dentro de otros harían falta ${planas} transiciones escritas para que hiciera lo mismo.`,
    termino: 'maquina-de-estados-jerarquica',
    cifras: [cifra('Transiciones escritas', escritas), cifra('Sin estados dentro de otros', planas)],
    partes: [],
    relaciones: [],
  };
}

function ultimoAtendido({ maquina, atendidos }: Estado): string {
  const ultimo = atendidos.at(-1);
  if (ultimo === undefined) return 'Todavía no se ha atendido ninguno.';
  const { evento, por } = ultimo;
  return por === null
    ? `El último, ${comillas(evento)}, no lo ha querido nadie.`
    : `Del último, ${comillas(evento)}, se ha hecho cargo ${llamar(maquina, por)}.`;
}

function laCola(estado: Estado): PiezaViva {
  const { cola, fase } = estado;
  return {
    id: 'cola',
    padre: null,
    nombre: 'La cola de eventos',
    valor: cola.length === 0 ? 'vacía' : cola.map(comillas).join(', '),
    explicacion:
      fase.tipo === 'quieta'
        ? ultimoAtendido(estado)
        : `Hasta que no se acabe con ${comillas(fase.evento)} no se saca otro.`,
    cifras: [cifra('Sitios', SITIOS)],
    partes: [],
    relaciones: [],
  };
}

function queHace({ transiciones }: Maquina, { id }: EstadoEscrito): string {
  const suyos = transiciones.filter(({ desde }) => desde === id).map(({ evento }) => comillas(evento));
  return suyos.length === 0
    ? 'No tiene escrita ninguna transición.'
    : `Tiene escrito qué hacer con ${lista(suyos)}.`;
}

function comoEsta({ activos, fase }: Estado, id: string): string {
  if (fase.tipo === 'pregunta' && fase.quien === id) return `le preguntan por ${comillas(fase.evento)}`;
  return activos.includes(id) ? 'activo' : 'no activo';
}

function ficha(estado: Estado, escrito: EstadoEscrito): PiezaViva {
  const { maquina } = estado;
  const { id, nombre, madre } = escrito;
  const [, dentro] = bajada(maquina, id);
  const loDemas =
    madre === null
      ? 'Lo demás se olvida, porque no lo contiene nadie.'
      : `Lo demás lo pasa a ${llamar(maquina, madre)}, que lo contiene.`;
  const empieza = dentro === undefined ? '' : ` Al llegar a él se empieza por ${llamar(maquina, dentro)}.`;
  return {
    id: idDeEstado(id),
    padre: madre === null ? null : idDeEstado(madre),
    nombre: `Estado ${comillas(nombre)}`,
    valor: comoEsta(estado, id),
    explicacion: `${queHace(maquina, escrito)} ${loDemas}${empieza}`,
    termino: esHoja(maquina, id) ? 'maquina-de-estados' : 'maquina-de-estados-jerarquica',
    partes: maquina.estados.filter((otro) => otro.madre === id).map((otro) => idDeEstado(otro.id)),
    relaciones: maquina.transiciones
      .filter(({ desde }) => desde === id)
      .map(({ evento, hacia }) => ({
        tipo: 'precede',
        hacia: idDeEstado(hacia),
        explicacion: `Con ${comillas(evento)} se pasa a ${llamar(maquina, hacia)}.`,
      })),
  };
}

export function examinar(estado: Estado, id: string): PiezaViva | null {
  if (id === 'maquina') return laMaquina(estado);
  if (id === 'cola') return laCola(estado);
  const escrito = id.startsWith(PREFIJO) ? estadoDe(estado.maquina, id.slice(PREFIJO.length)) : undefined;
  return escrito === undefined ? null : ficha(estado, escrito);
}

/** Si está en uno que no contiene a ninguno, en todos los que lo contienen y en ninguno más. */
export function enUnaSolaHoja(estado: Estado): boolean {
  const { maquina, activos } = estado;
  return (
    esHoja(maquina, hojaActiva(estado)) &&
    activos.every((id, i) => estadoDe(maquina, id)?.madre === (activos[i - 1] ?? null))
  );
}
