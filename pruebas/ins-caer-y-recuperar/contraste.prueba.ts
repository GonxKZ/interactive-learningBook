/** El motor, renglón a renglón, contra lo que imprime `ver.py`: la historia, la recuperación y el segundo corte. */
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import {
  analizar,
  apunteDe,
  cortar,
  CUENTAS,
  deshacer,
  elFinal,
  empiezaARehacer,
  empiezaElAnalisis,
  hacer,
  HISTORIAS,
  motorNuevo,
  POR_PAGINA,
  rehacer,
  saldosDe,
} from '#dominio/instrumentos/ins-caer-y-recuperar/aries.ts';
import type { Apunte, Motor } from '#dominio/instrumentos/ins-caer-y-recuperar/aries.ts';

const RESULTADOS = readFileSync('ejemplos/registro-y-recuperacion/motor/resultados.json', 'utf8').replaceAll(
  '\\n',
  '\n',
);
/** Lo que imprime un paso, sin los renglones de lo que llega al disco, que aquí no se escriben a la vez. */
const salidaDe = (orden: string): readonly string[] => {
  const desde = RESULTADOS.indexOf('"salida": "', RESULTADOS.indexOf(`"python3 ver.py ${orden}"`)) + 11;
  return RESULTADOS.slice(desde, RESULTADOS.indexOf('"', desde))
    .split('\n')
    .filter((renglon) => !renglon.startsWith(' '.repeat(44)) && renglon.trim() !== '');
};

/** Un apunte escrito como lo escribe `cuento`. */
function cuento({ lsn, clase, tx, anterior, pagina, hueco, viejo, nuevo, sigue }: Apunte): string {
  const quien = `${String(lsn).padStart(3)}  ${tx === 0 ? '' : `T${tx}  `}`;
  const cambio = `página ${pagina}  ${CUENTAS[pagina * POR_PAGINA + hueco] ?? ''} ${viejo} → ${nuevo}`;
  switch (clase) {
    case 'cambio':
      return `${quien}${cambio}`;
    case 'compensa':
      return `${quien}${cambio}  (deshecho, sigue por ${sigue})`;
    case 'activa':
      return `${quien}activa, su último es ${anterior}`;
    case 'sucia':
      return `${quien}página ${pagina} sucia desde ${sigue}`;
    case 'confirma':
    case 'fin':
    case 'punto':
    case 'fin-punto':
      return `${quien}${clase.replace('-', ' ')}`;
  }
}
const nombra = (saldos: readonly number[]): string =>
  `queda ${CUENTAS.map((cuenta, i) => `${cuenta} ${saldos[i] ?? NaN}`).join(', ')}`;

const historia = (): Motor => HISTORIAS.capitulo.reduce<Motor>(hacer, motorNuevo);

/** Las tres pasadas, escribiendo lo mismo que el programa. Para después de `cuantas` compensaciones, si se dice. */
function recuperar(
  apagado: Motor,
  cuantas = Infinity,
): { readonly renglones: readonly string[]; readonly motor: Motor } {
  let motor = apagado;
  const renglones: string[] = ['análisis'];
  for (let lsn = empiezaElAnalisis(motor); lsn <= elFinal(motor); lsn += 1) motor = analizar(motor, lsn);
  renglones.push(
    ...motor.activas.map(({ cual, lsn }) => `T${cual} sigue activa, y su último cambio es ${lsn}`),
    ...motor.sucias.map(({ cual, lsn }) => `página ${cual} sucia desde ${lsn}`),
    'rehacer',
  );
  const { sucias } = motor;
  motor = { ...motor, sucias: [] };
  const final = elFinal(motor);
  for (let lsn = empiezaARehacer(sucias, final); lsn <= final; lsn += 1) {
    const da = rehacer(motor, sucias, lsn);
    motor = da.motor;
    const apunte = apunteDe(motor, lsn);
    if (da.no === null && apunte !== undefined) renglones.push(cuento(apunte));
  }
  renglones.push('deshacer');
  let quedan = motor.activas;
  for (let van = 0; quedan.length > 0 && van < cuantas;) {
    const antes = elFinal(motor);
    ({ motor, quedan } = deshacer(motor, quedan));
    const nuevos = motor.registro.slice(antes);
    van += nuevos.filter(({ clase }) => clase === 'compensa').length;
    renglones.push(...nuevos.map(cuento));
  }
  if (quedan.length === 0) renglones.push(nombra(saldosDe(motor)));
  return { renglones, motor };
}

it('la historia deja los mismos apuntes, en el mismo orden', () => {
  const impresos = salidaDe('historia').slice(1);
  expect(historia().registro.map(cuento)).toEqual(impresos);
});

it('y el disco queda como en el programa', () => {
  const { disco } = cortar(historia());
  expect(
    disco.map(({ numero, lsn, saldos }) => {
      const [una = '', otra = ''] = CUENTAS.slice(numero * POR_PAGINA);
      return `página ${numero}, LSN ${String(lsn).padStart(2)}  ${una} ${saldos[0]}  ${otra} ${saldos[1]} `;
    }),
  ).toEqual(salidaDe('disco'));
});

it('la recuperación hace lo mismo que la del programa', () => {
  expect(recuperar(cortar(historia())).renglones).toEqual(salidaDe('recupera'));
});

it('si se corta con dos compensaciones escritas, el segundo intento solo escribe la que falta', () => {
  const impresos = salidaDe('otra-vez');
  const primero = recuperar(cortar(historia()), 2);
  const segundo = recuperar(cortar(primero.motor));
  expect(segundo.renglones).toEqual(impresos.slice(impresos.lastIndexOf('análisis')));
});
