import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { FichaDeMesa, Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { escenariosDeAlmacen } from './escenarios.ts';
import type { AccionDeAlmacen, ConfiguracionDeAlmacen, EstadoDeAlmacen } from './estado.ts';
import { motorDeAlmacen } from './motor.ts';
import type { SucesoDeAlmacen } from './sucesos.ts';

const ficha: FichaDeMesa = {
  id: 'lab11/almacenamiento',
  titulo: 'Guardar sin perder nada',
  resumen:
    'Las mismas escrituras en un árbol B+ y en un LSM. Se puede cortar la luz a mitad de una página, y siempre están a la vista las tres cuentas: lo que se escribe, lo que se lee y lo que se ocupa.',
  representa: [
    'Un árbol B+ con sus divisiones, una caché de páginas que suelta la que lleva más tiempo sin usarse, un registro de escritura anticipada y la recuperación después de un corte.',
    'Un LSM con su registro, su tabla en memoria, el volcado, los filtros de Bloom, las lápidas y las dos maneras de fundir, por niveles y por tamaños.',
    'Filtros de Bloom de verdad: cada clave enciende los bits que le tocan por su MD5, y a veces se equivocan.',
    'Un corte de luz entre dos pasos cualesquiera, o a mitad de escribir una página.',
    'Las tres cuentas, en bytes y en páginas, con cada escritura del registro, de las páginas y de las tablas.',
  ],
  omite: [
    'Las páginas de casi todas las escenas son de 512 bytes, para que quepan en el dibujo. Lo normal es que sean de 4, 8 o 16 KiB. Un disco promete escribir enteros 512 bytes, así que una página como estas no se quedaría a medias: aquí se rompe para que se vea lo que les pasa a las grandes. Lo que se estaba escribiendo al irse la luz no entra en las cuentas.',
    'Las hojas que se vacían no se juntan ni se reaprovechan. En un árbol con muchos borrados, eso lo hace otro proceso.',
    'Apuntar en el registro y contestar al cliente son aquí un solo paso. En un motor de verdad la luz se puede ir entre los dos: al volver, el cambio está guardado y el cliente no lo sabe. Si lo vuelve a pedir, se hace dos veces.',
    'Del registro se cuentan solo los bytes de cada apunte. Si cada escritura espera a su propio `fsync`, el disco escribe cada vez una página, y entonces el registro cuesta mucho más. Un motor de verdad junta en una los apuntes de varios clientes, y así se acerca a la cuenta de la mesa.',
    'El registro se escribe de una vez. Si se cortara a mitad de un apunte, su suma de comprobación no cuadraría y se descartaría.',
    'Las tablas no se comprimen, y no se cuentan las páginas que se leen para fundirlas ni lo que ocupan sus índices y sus filtros.',
    'Cuando un nivel se llena, baja la tabla que guarda la escritura más antigua. Es una de las maneras de elegirla: RocksDB, si no se le dice otra cosa, baja la que menos pisa en el de abajo para lo que ella ocupa.',
    'Las tablas nuevas miden todas lo mismo. RocksDB procura cortarlas donde empieza o acaba una del nivel de más abajo, y con las mismas claves vuelve a escribir entre un 14 y un 21 % menos.',
    'No hay transacciones: cada escritura va por su cuenta. Con ellas, la recuperación tiene además que deshacer las que no terminaron.',
  ],
  fuentes: [
    {
      recurso: '16_pap_1979_comer_the_ubiquitous_b_tree',
      lugar: 'p. 126 (dividir una hoja), p. 129 (el árbol B+) y p. 133 (cuánto se llenan)',
    },
    {
      recurso: '16_pap_1992_mohan_aries_wal_transaction_recovery',
      lugar: 'p. 97 (el registro por delante) y § 4.2 (p. 113, el número de apunte de cada página)',
    },
    {
      recurso: '03-libro-2023-ostep-42-file-journaling',
      lugar: '§ 42.3 (p. 10 y 11, qué promete el disco al escribir 512 bytes)',
    },
    {
      recurso: '16_pap_1996_oneil_cheng_gawlick_oneil_lsm_tree',
      lugar: '§ 2.3 (p. 8, borrar) y § 3.4 (p. 16 y 17, cuánto mayor es cada nivel)',
    },
    {
      recurso: '16_pap_2006_chang_dean_ghemawat_bigtable_osdi',
      lugar: '§ 5.3, § 5.4 y § 6 (p. 6 y 7)',
    },
    {
      recurso: 'arxiv-2019-luo-carey-lsm-survey',
      lugar: '§ 2.3 (p. 7, qué se gana y qué se pierde al fundir por niveles o por tamaños)',
    },
    {
      recurso: 'cassandra-2022-compaction-4-1',
      lugar: '«Common options», `min_threshold` (esperar a tener cuatro tablas)',
    },
  ],
};

export const mesaDeAlmacen: Mesa<ConfiguracionDeAlmacen, EstadoDeAlmacen, AccionDeAlmacen, SucesoDeAlmacen> =
  {
    ficha,
    motor: motorDeAlmacen,
    escenarios: escenariosDeAlmacen,
  };

export default registrar(mesaDeAlmacen);
