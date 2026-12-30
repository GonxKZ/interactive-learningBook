import { registrar } from '../../laboratorios/nucleo/motor.ts';
import type { FichaDeMesa, Mesa } from '../../laboratorios/nucleo/motor.ts';
import type { Miembro } from './clase.ts';
import { motor, objetoDe } from './motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './motor.ts';
import { huecosDe } from './clase.ts';

const ficha: FichaDeMesa = {
  id: 'ins-disposicion-de-una-clase',
  titulo: 'Lo que hay dentro de un objeto',
  resumen:
    'Una clase con cuatro o cinco miembros y el sitio que ocupa cada uno, con los bytes que se quedan sin usar.',
  representa: [
    'Dónde cae cada miembro y cuánto mide la clase en x86-64, con las reglas de los ABI de System V y de Itanium. Coincide con GCC 15.2 y con Clang 21.1 en 5201 clases hechas con estos tipos.',
    'Que las funciones y los miembros estáticos no están en los objetos.',
    'La `Vacia` que se lleva un byte, y la que lo comparte con `[[no_unique_address]]`.',
  ],
  omite: [
    'Las funciones virtuales y las clases base, que son de otro capítulo. Con una función virtual, cada objeto lleva además un puntero.',
    'Los permisos. Que un miembro sea público o privado no cambia dónde está.',
    'Los demás tipos. Lo que se cuenta aquí vale para cualquiera, con su tamaño y su alineación.',
  ],
  fuentes: [
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§11.4.1, párr. 20' },
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§9.12.11' },
    { recurso: '06-2026-itanium-cxx-abi', lugar: '§2.4' },
  ],
};

const VIVA: Miembro = { nombre: 'viva', tipo: 'bool' };
const X: Miembro = { nombre: 'x', tipo: 'double' };
const LUZ: Miembro = { nombre: 'luz', tipo: 'short' };
const VAN: Miembro = { nombre: 'van', tipo: 'int', estatico: true };
const AZAR: Miembro = { nombre: 'azar', tipo: 'Vacia' };
const ID: Miembro = { nombre: 'id', tipo: 'int' };

const mide = (estado: Estado): number => objetoDe(estado).mide ?? 0;

export const insDisposicionDeUnaClase: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha,
  motor,
  escenarios: [
    {
      id: 'como-se-escribio',
      titulo: 'Once bytes de datos',
      invitacion:
        'Avanza y mira dónde cae cada miembro. Después toca las flechas para cambiarlos de orden, y busca el que ocupe menos.',
      configuracion: { miembros: [VIVA, X, LUZ, VAN] },
      horizonte: 20,
      fotogramas: [0, 2, 5],
      prediccion: {
        pregunta: '¿Cuánto mide la clase, si `viva`, `x` y `luz` suman 11 bytes y `van` es estático?',
        opciones: ['11 bytes', '15 bytes', '16 bytes', '24 bytes'],
        segun: 'esta-historia',
        correcta: ([{ estado }]) => [11, 15, 16, 24].indexOf(mide(estado)),
        explicacion: ([{ estado }]) => {
          const huecos = huecosDe(objetoDe(estado)).map(({ bytes }) => bytes);
          return `Mide ${mide(estado)}. Hay ${huecos[0] ?? 0} bytes vacíos delante de \`x\`, que tiene que empezar en un múltiplo de 8, y ${huecos[1] ?? 0} al final. \`van\` no está en los objetos.`;
        },
      },
    },
    {
      id: 'otro-orden',
      titulo: 'Los mismos, en otro orden',
      invitacion:
        'Los cuatro miembros son iguales en las dos. A la derecha van de mayor a menor, y los huecos se juntan al final.',
      configuracion: { miembros: [VIVA, X, LUZ, VAN] },
      comparar: {
        rotulos: ['Como se escribió', 'De mayor a menor'],
        configuracion: { miembros: [X, LUZ, VIVA, VAN] },
      },
      horizonte: 20,
      fotogramas: [0, 5],
    },
    {
      id: 'una-vacia',
      titulo: 'Un miembro que no guarda nada',
      invitacion:
        '`azar` es de una clase sin nada dentro. A la izquierda pide un byte para tener su dirección, y a la derecha renuncia a él.',
      configuracion: { miembros: [AZAR, ID] },
      comparar: {
        rotulos: ['Con su dirección', 'Sin ella'],
        configuracion: { miembros: [{ ...AZAR, sinSitio: true }, ID] },
      },
      horizonte: 20,
      fotogramas: [0, 3],
      prediccion: {
        pregunta: '¿Cuánto ahorra `[[no_unique_address]]`, si `id` es un `int`?',
        opciones: ['Nada', '1 byte', '4 bytes', '8 bytes'],
        segun: 'las-dos-historias',
        correcta: ([con, sin]) => [0, 1, 4, 8].indexOf(mide(con.estado) - mide(sin.estado)),
        explicacion: ([con, sin]) =>
          `La clase pasa de ${mide(con.estado)} bytes a ${mide(sin.estado)}. El byte de \`azar\` obligaba a saltarse otros ${huecosDe(objetoDe(con.estado))[0]?.bytes ?? 0} para que \`id\` empezara en un múltiplo de 4.`,
      },
    },
    {
      id: 'tu-clase',
      titulo: 'Tu clase',
      invitacion:
        'Toca un tipo para cambiarlo por el siguiente, una flecha para subir la línea, y lo que va delante para ponerlo o quitarlo.',
      configuracion: { miembros: [VIVA, X, LUZ, AZAR, VAN] },
      horizonte: 40,
      fotogramas: [0, 6],
    },
  ],
};

export default registrar(insDisposicionDeUnaClase);
