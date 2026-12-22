/** Cinco maneras de guardar y mover las mismas partículas, y la memoria que recorre cada una. */
import { registrar } from '../../nucleo/motor.ts';
import type { FichaDeMesa, Mesa } from '../../nucleo/motor.ts';
import { escenas } from './escenas.ts';
import type { Accion, Configuracion, Estado, Suceso } from './estado.ts';
import { motor } from './motor.ts';

const ficha: FichaDeMesa = {
  id: 'lab10/arquitecturas',
  titulo: 'Cinco programas para una pecera',
  resumen:
    'Una pecera con chispas, humo y metralla. La mueven cinco programas que dan los mismos bits y recorren la memoria de cinco maneras.',
  representa: [
    'Los cinco programas corren enteros, cada uno sobre su memoria: objetos con método virtual, tabla de funciones en C, `std::variant`, un array por campo y un ECS con tablas por combinación de componentes.',
    'Las partículas son las de la primera página del libro. Con una sola clase, los cinco programas dan su misma huella.',
    'Los tamaños, el relleno y las direcciones son los que salen de GCC 15.2 y la `malloc` de glibc 2.43 en x86-64.',
    'Cada lectura y cada escritura es una de las que hacen los programas de C y C++ del ejemplo `cinco-arquitecturas/pecera`, en el mismo orden que compilados sin optimizar. Está comprobado con lackey, de Valgrind, en mil peceras al azar.',
    'Compilados con `-O2`, esos programas tocan exactamente los mismos bytes de las mismas líneas en cada fotograma.',
    'La escala de la caché usa los tamaños de un Zen 4: 32 KiB de L1, 1 MiB de L2 y 16 MiB de una L3 que no repite lo que ya está en L2.',
  ],
  omite: [
    'Lo que se empujan las partículas se calcula antes de moverlas, con la misma cuenta para los cinco programas, y no se ve qué memoria toca. En un motor de verdad, buscar a las vecinas también depende de cómo estén puestos los datos. De eso trata el volumen 6.',
    'La caché de la pecera es una miniatura con las proporciones de la de Zen 4. Con la de verdad, las 96 que admite esta mesa cabrían siempre y no se vería ningún fallo a partir del segundo fotograma.',
    'El modelo no dice cuánto tarda nada. El procesador adelanta lecturas cuando el camino es regular y hace varias cosas a la vez, así que dos programas que tocan las mismas líneas pueden tardar muy distinto. Para saberlo hay que cronometrar los programas de C++.',
    'No se cuentan la pila, las constantes que el compilador guarda en el ejecutable ni las cabeceras que dicen dónde empieza cada array: unas pocas líneas que no crecen con las partículas.',
    'La escala cuenta líneas. Una L1 de verdad las reparte en 64 conjuntos de ocho, y si a uno le tocan más, echa alguna aunque quede sitio en otros. A los arrays por campo les pasa desde 1015 partículas.',
    'La dirección de las tablas de funciones es la de un ejecutable concreto. En otro puede salir una línea más.',
    'Con muchas partículas, `malloc` pide los bloques grandes directamente al sistema y los pone al principio de una página. La escala los supone seguidos; la diferencia es de una línea por bloque como mucho.',
  ],
  fuentes: [
    { recurso: '15_lib_2014_nystrom_gpp_data_locality', lugar: '§ Contiguous arrays y § Hot/cold splitting' },
    {
      recurso: '15_pap_2018_nikolov_oop_is_dead_long_live_dod_cppcon',
      lugar: 'p. 26-36, el rediseño por campos',
    },
    { recurso: '15_lib_2018_fabian_dodbook_04_component_based_objects', lugar: '§ There is no entity' },
    { recurso: '06-2026-itanium-cxx-abi', lugar: '§ 2.5 Virtual Table Layout' },
    { recurso: 'amd-2023-sog-zen4-57647', lugar: '§ 2.6.2 a § 2.6.4, las cachés L1, L2 y L3' },
  ],
};

export const mesaDeArquitecturas: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha,
  motor,
  escenarios: escenas,
};

export default registrar(mesaDeArquitecturas);
