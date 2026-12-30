/** Lo que se puede señalar: la máquina escrita, la cola de eventos y cada uno de sus estados. */
import type { Cifra } from '#dominio/anatomia/anatomia.ts';
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import {
  aplanar,
  bajada,
  cambio,
  esHoja,
  estadoDe,
  nombreDe,
  type EstadoEscrito,
  type Maquina,
  type Transicion,
} from './maquina.ts';
import { hojaActiva, recibidosDe, SITIOS, type Estado, type Recibido } from './simulacion.ts';

const PREFIJO = 'estado-';
export const idDeEstado = (id: string): string => `${PREFIJO}${id}`;
/** Los eventos se cuentan desde el 1, en el orden en que llegan. */
export const idDeEvento = (numero: number): string => `evento-${numero}`;
export const idDeTransicion = (desde: string, numero: number): string =>
  `${idDeEstado(desde)}/transicion-${numero}`;

/** Las transiciones que tiene escritas un estado. */
export const suyasDe = ({ transiciones }: Maquina, id: string): readonly Transicion[] =>
  transiciones.filter(({ desde }) => desde === id);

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
    partes: recibidosDe(estado).map((_, lugar) => idDeEvento(lugar + 1)),
    relaciones: [],
  };
}

const EN_QUE_HA_QUEDADO: Readonly<Record<Exclude<Recibido['como'], 'atendido'>, string>> = {
  pregunta: 'se está preguntando por él',
  espera: 'espera en la cola',
};

function elEvento({ maquina }: Estado, recibido: Recibido, numero: number): PiezaViva {
  const contar = (valor: string, explicacion: string): PiezaViva => ({
    id: idDeEvento(numero),
    padre: 'cola',
    nombre: `Evento ${numero}: ${comillas(recibido.evento)}`,
    valor,
    explicacion,
    partes: [],
    relaciones: [],
  });
  if (recibido.como !== 'atendido') {
    return contar(
      EN_QUE_HA_QUEDADO[recibido.como],
      recibido.como === 'espera'
        ? 'No se saca de la cola hasta que se haya acabado con los de antes.'
        : 'Se pregunta de dentro afuera hasta que alguno sepa qué hacer con él.',
    );
  }
  const { por } = recibido;
  return por === null
    ? contar('olvidado', 'Se ha preguntado a todos los estados activos y ninguno lo tenía escrito.')
    : contar(`lo trató ${llamar(maquina, por)}`, 'Fue el primero, de dentro afuera, que lo tenía escrito.');
}

/** Lo que pasa si llega ese evento, con los estados en el orden en que se sale y se entra. */
function transicion(estado: Estado, { desde, evento, hacia }: Transicion, numero: number): PiezaViva {
  const { maquina, activos, fase } = estado;
  const suya = fase.tipo !== 'cambia' && activos.includes(desde);
  const hoja = suya ? hojaActiva(estado) : (bajada(maquina, desde).at(-1) ?? desde);
  const { salen, entran } = cambio(maquina, hoja, hacia);
  const nombrar = (ids: readonly string[]): string => lista(ids.map((id) => llamar(maquina, id)));
  const pasos = [
    ...(salen.length === 0 ? [] : [`se sale de ${nombrar(salen)}`]),
    ...(entran.length === 0 ? [] : [`se entra en ${nombrar(entran)}`]),
  ];
  return {
    id: idDeTransicion(desde, numero),
    padre: idDeEstado(desde),
    nombre: `Con ${comillas(evento)}`,
    valor: `se pasa a ${llamar(maquina, hacia)}`,
    explicacion:
      pasos.length === 0
        ? `Estando en ${llamar(maquina, hoja)}, no se mueve de donde está.`
        : `Estando en ${llamar(maquina, hoja)}, ${pasos.join(' y ')}, en ese orden.`,
    partes: [],
    relaciones: [],
  };
}

function queHace(maquina: Maquina, { id }: EstadoEscrito): string {
  const suyos = suyasDe(maquina, id).map(({ evento }) => comillas(evento));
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
    partes: [
      ...suyasDe(maquina, id).map((_, lugar) => idDeTransicion(id, lugar + 1)),
      ...maquina.estados.filter((otro) => otro.madre === id).map((otro) => idDeEstado(otro.id)),
    ],
    relaciones: suyasDe(maquina, id).map(({ evento, hacia }) => ({
      tipo: 'precede',
      hacia: idDeEstado(hacia),
      explicacion: `Con ${comillas(evento)} se pasa a ${llamar(maquina, hacia)}.`,
    })),
  };
}

export function examinar(estado: Estado, id: string): PiezaViva | null {
  if (id === 'maquina') return laMaquina(estado);
  if (id === 'cola') return laCola(estado);
  const evento = /^evento-([1-9]\d*)$/u.exec(id)?.[1];
  if (evento !== undefined) {
    const recibido = recibidosDe(estado)[Number(evento) - 1];
    return recibido === undefined ? null : elEvento(estado, recibido, Number(evento));
  }
  if (!id.startsWith(PREFIJO)) return null;
  const [cual = '', parte] = id.slice(PREFIJO.length).split('/');
  const escrito = estadoDe(estado.maquina, cual);
  if (escrito === undefined || parte === undefined)
    return escrito === undefined ? null : ficha(estado, escrito);
  const numero = Number(/^transicion-([1-9]\d*)$/u.exec(parte)?.[1]);
  const suya = suyasDe(estado.maquina, cual)[numero - 1];
  return suya === undefined ? null : transicion(estado, suya, numero);
}

/** Si está en uno que no contiene a ninguno, en todos los que lo contienen y en ninguno más. */
export function enUnaSolaHoja(estado: Estado): boolean {
  const { maquina, activos } = estado;
  return (
    esHoja(maquina, hojaActiva(estado)) &&
    activos.every((id, i) => estadoDe(maquina, id)?.madre === (activos[i - 1] ?? null))
  );
}
