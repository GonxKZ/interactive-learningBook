/** Lo que dice la mesa, con el mismo formato con el que se lee de `javac`, `javap` y la máquina virtual. */
import { compilarLinea } from '#dominio/laboratorios/lab06/el-puente/compilar.ts';
import type { Resultado } from '#dominio/laboratorios/lab06/el-puente/estado.ts';
import { motor } from '#dominio/laboratorios/lab06/el-puente/motor.ts';
import { VALORES } from '#dominio/laboratorios/lab06/el-puente/programas.ts';
import type { Configuracion } from '#dominio/laboratorios/lab06/el-puente/tipos.ts';
import type { LineaSuelta } from './casos.ts';

/** Las instrucciones de una línea, con el aviso de `javac` si lo hay, o el error si no compila. */
export function lineaDelModelo({ programa, linea }: LineaSuelta): string {
  const compilada = compilarLinea(programa, linea);
  if (compilada === null) return 'no existe';
  if (!compilada.compila) return `error: ${compilada.error}`;
  const { instruccion, alVolver, sinComprobar } = compilada.llamada;
  return [
    instruccion,
    ...(alVolver === null ? [] : [`checkcast ${alVolver}`]),
    ...(sinComprobar ? ['aviso'] : []),
  ].join('; ');
}

function escribir(resultado: Resultado): string {
  switch (resultado.acaba) {
    case 'bien':
      return `bien ${resultado.da ?? 'hecha'}`;
    case 'sin-compilar':
      return 'no compila';
    case 'mal':
      return `${resultado.excepcion}: ${resultado.mensaje} (${resultado.donde})`;
  }
}

/** Cómo acaba cada línea y qué queda en el objeto. */
export function ejecucionDelModelo(configuracion: Configuracion): readonly string[] {
  let estado = motor.iniciar(configuracion);
  for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
    ({ estado } = motor.reducir(estado, accion));
  }
  const { dentro, cuenta, resultados } = estado;
  return [
    ...resultados.map(escribir),
    `queda ${dentro === null ? 'null' : VALORES[dentro].escrito} ${cuenta}`,
  ];
}
