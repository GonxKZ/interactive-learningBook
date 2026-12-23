/** Lo que un protocolo de coherencia promete, comprobado en cada paso. */
import type { Invariante } from '#dominio/laboratorios/nucleo/motor.ts';
import { duenoDe, enMemoria, variablesDeLaLinea } from './protocolo.ts';
import { estaSola, responde, sePuedeLeer } from './tabla.ts';
import type { Copia, Dato, Estado } from './tipos.ts';

const enCadaLinea =
  (comprobar: (estado: Estado, linea: number, copias: readonly Copia[]) => boolean) =>
  (estado: Estado): boolean =>
    estado.sistema.memoria.every((_, linea) =>
      comprobar(
        estado,
        linea,
        estado.sistema.copias.flatMap((suyas) => suyas[linea] ?? []),
      ),
    );

/** Si unos datos son lo último que se ha escrito en cada variable de la línea. */
function alDia(
  { configuracion: { variables }, sistema: { vigente } }: Estado,
  linea: number,
  datos: readonly Dato[] | null,
): boolean {
  return (
    datos !== null &&
    variablesDeLaLinea(variables, linea).every((variable, sitio) => {
      const [suyo, ultimo] = [datos[sitio], vigente[variable]];
      return suyo?.version === ultimo?.version && suyo?.valor === ultimo?.valor;
    })
  );
}

export const invariantes: readonly Invariante<Estado>[] = [
  {
    // De cada línea hay un solo escritor o muchos lectores.
    nombre: 'o uno escribe o varios leen',
    seCumple: enCadaLinea((_, _linea, copias) => {
      const validas = copias.filter(({ estado }) => sePuedeLeer(estado));
      return !validas.some(({ estado }) => estaSola(estado)) || validas.length === 1;
    }),
  },
  {
    // No hay dos cachés que se crean dueñas de la misma línea.
    nombre: 'como mucho responde una',
    seCumple: enCadaLinea((_, _linea, copias) => copias.filter(({ estado }) => responde(estado)).length <= 1),
  },
  {
    // La copia que se puede leer tiene lo último que se escribió en la línea.
    nombre: 'quien lee ve lo último',
    seCumple: enCadaLinea((estado, linea, copias) =>
      copias.every((copia) => !sePuedeLeer(copia.estado) || alDia(estado, linea, copia.datos)),
    ),
  },
  {
    // Está siempre en alguna caché, en la memoria o de camino.
    nombre: 'lo último no se pierde',
    seCumple: enCadaLinea((estado, linea, copias) => {
      const { mensajes, enCurso } = estado.sistema;
      const deCamino = mensajes.flatMap((mensaje) => (mensaje.linea === linea ? [mensaje.datos] : []));
      const recibidos = enCurso?.linea === linea ? [enCurso.datos] : [];
      const validas = copias.flatMap(({ estado: suyo, datos }) => (sePuedeLeer(suyo) ? [datos] : []));
      return [enMemoria(estado.sistema, linea).datos, ...validas, ...deCamino, ...recibidos].some((datos) =>
        alDia(estado, linea, datos),
      );
    }),
  },
  {
    // Si ninguna caché responde de una línea, la memoria tiene lo último que se escribió.
    nombre: 'sin dueño, vale la memoria',
    seCumple: enCadaLinea((estado, linea) => {
      const { enCurso } = estado.sistema;
      if (enCurso?.linea === linea || duenoDe(estado.sistema, linea) !== null) return true;
      return alDia(estado, linea, enMemoria(estado.sistema, linea).datos);
    }),
  },
  {
    // Tiene apuntado quién tiene cada línea, y a nadie más.
    nombre: 'el directorio está al día',
    seCumple: enCadaLinea((estado, linea) => {
      const { configuracion, sistema } = estado;
      if (configuracion.protocolo !== 'directorio' || sistema.enCurso?.linea === linea) return true;
      const { dueno, lectores } = enMemoria(sistema, linea);
      const con = (tiene: (copia: Copia) => boolean): string =>
        sistema.copias
          .flatMap((suyas, nucleo) => (suyas[linea] !== undefined && tiene(suyas[linea]) ? [nucleo] : []))
          .join();
      return (
        con(({ estado: suyo }) => suyo === 'S') === lectores.join() &&
        con(({ estado: suyo }) => responde(suyo)) === (dueno === null ? '' : String(dueno))
      );
    }),
  },
];
