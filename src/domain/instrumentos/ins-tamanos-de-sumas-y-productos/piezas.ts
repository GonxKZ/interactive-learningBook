/** Lo que se puede señalar: la memoria entera y cada trozo que se pone en ella. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import {
  alineacionDe,
  disposicionDe,
  escribir,
  MIDE,
  rellenoDe,
  tamanoDe,
  yaPuestos,
} from './disposicion.ts';
import type { Estado, Trozo } from './estado.ts';
import { enBytes, idDeTrozo } from './textos.ts';

const NORMA = '07-spec-2023-wg21-cpp23-n4950';

export const PRIMER_NIVEL: readonly IdPieza[] = ['memoria'];

const acabado = (estado: Estado): boolean => estado.puestos === disposicionDe(estado).length;

const memoria = (estado: Estado): PiezaViva => ({
  id: 'memoria',
  padre: null,
  nombre: `\`${escribir(estado)}\``,
  categoria: 'implementacion',
  valor: acabado(estado)
    ? enBytes(tamanoDe(estado))
    : `${estado.puestos} de ${disposicionDe(estado).length} trozos puestos`,
  explicacion:
    estado.forma === 'struct' || estado.forma === 'tuple'
      ? 'Lleva todas sus partes a la vez, una al lado de otra.'
      : 'Lleva una cada vez, así que todas comparten el mismo sitio.',
  ...(acabado(estado)
    ? {
        cifras: [
          { nombre: 'Relleno', valor: enBytes(rellenoDe(estado)), categoria: 'implementacion' },
          { nombre: 'Alineación', valor: String(alineacionDe(estado)), categoria: 'implementacion' },
        ],
      }
    : {}),
  termino: estado.forma === 'struct' || estado.forma === 'tuple' ? 'tipo-producto' : 'tipo-suma',
  partes: disposicionDe(estado).map(idDeTrozo),
  relaciones: [],
});

const nombreDe = (trozo: Trozo): string => {
  switch (trozo.clase) {
    case 'parte':
      return `La ${trozo.cual + 1}.ª parte, \`${trozo.tipo}\``;
    case 'indice':
      return 'El índice';
    case 'bandera':
      return 'Si hay algo';
    case 'final':
      return 'El relleno del final';
  }
};

const POR_QUE: Readonly<Record<Exclude<Trozo['clase'], 'parte'>, string>> = {
  indice: 'Sin él no se sabría cuál de las alternativas está guardada.',
  bandera: 'Un `bool`, y con la alineación puede acabar costando más de un byte.',
  final: 'En un array van seguidos, y cada uno tiene que empezar en un múltiplo de la alineación.',
};

function trozoVivo(estado: Estado, trozo: Trozo): PiezaViva {
  const puesto = yaPuestos(estado).some((uno) => idDeTrozo(uno) === idDeTrozo(trozo));
  const hasta = trozo.desde + trozo.mide - 1;
  return {
    id: idDeTrozo(trozo),
    padre: 'memoria',
    nombre: nombreDe(trozo),
    categoria: 'implementacion',
    valor: !puesto
      ? 'por poner'
      : trozo.mide === 0
        ? 'no hace falta'
        : trozo.mide === 1
          ? `el byte ${trozo.desde}`
          : `los bytes ${trozo.desde} a ${hasta}`,
    explicacion:
      trozo.clase === 'parte'
        ? `Ocupa ${enBytes(trozo.mide)} y tiene que empezar en un múltiplo de ${MIDE[trozo.tipo].alineacion}.`
        : POR_QUE[trozo.clase],
    ...(trozo.clase === 'indice' ? { cita: { recurso: NORMA, lugar: '§22.6.3.1, párr. 1' } } : {}),
    ...(trozo.clase === 'bandera' ? { cita: { recurso: NORMA, lugar: '§22.5.3.1, párr. 1' } } : {}),
    ...(trozo.clase === 'final' ? { termino: 'relleno' } : {}),
    partes: [],
    relaciones: [],
  };
}

export function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  if (id === 'memoria') return memoria(estado);
  const trozo = disposicionDe(estado).find((uno) => idDeTrozo(uno) === id);
  return trozo === undefined ? null : trozoVivo(estado, trozo);
}
