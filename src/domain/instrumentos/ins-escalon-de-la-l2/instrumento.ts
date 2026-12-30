import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { escritor } from '#dominio/texto/numeros.ts';
import { CAUDAL } from './lecturas.ts';
import { entero, motor, tarda } from './motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './motor.ts';

const conUnDecimal = escritor({ maximumFractionDigits: 1 });

export const mesaDelEscalon: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-escalon-de-la-l2',
    titulo: 'Leer lo mismo varias veces',
    resumen:
      'Un kernel lee un trozo de memoria de principio a fin, y otra vez, y otra. Se ve qué queda en la L2 y qué ha tenido que irse.',
    representa: [
      'Qué guarda en cada momento una caché que echa lo que hace más que no se usa.',
      'Por qué un trozo un poco mayor que ella se lee como si no estuviera.',
      'Lo que se gana partiéndolo y dando todas las pasadas a cada parte.',
    ],
    omite: [
      'La L2 trabaja con líneas de 128 bytes. Aquí se mira de cuatro en cuatro mebibytes, para que quepa en la página.',
      `A quién echa la de verdad. NVIDIA no lo publica, y esta manera es la que cuadra con lo medido.`,
      `Los tiempos salen de dos medidas del capítulo, ${String(CAUDAL.l2)} GB/s desde la L2 y ${String(CAUDAL.dram)} desde la DRAM.`,
      `Que lanzar cada pasada cuesta unos cinco microsegundos. Los ${String(CAUDAL.l2)} GB/s ya los llevan dentro, y son de leer 32 MiB. Con un trozo pequeño pesan más, y con 8 MiB lo medido son 1126.`,
    ],
    fuentes: [{ recurso: '17-2026-nvidia-ada-tuning-guide-13-5', lugar: '§1.4.2.1' }],
  },
  motor,
  escenarios: [
    {
      id: 'un-poco-mas',
      titulo: 'Cuatro mebibytes de más',
      invitacion:
        'La L2 tiene ocho huecos de 4 MiB. En la primera historia se leen 32 MiB tres veces, y en la segunda, 36. Mira qué se va cuando entra la novena parte.',
      configuracion: { mib: 32, pasadas: 3, partido: false },
      comparar: {
        rotulos: ['32 MiB', '36 MiB'],
        configuracion: { mib: 36, pasadas: 3, partido: false },
      },
      horizonte: 28,
      prediccion: {
        segun: 'las-dos-historias',
        pregunta: '¿Cuánto más tarda el de 36?',
        opciones: ['Un 12 % más, lo que mide de más', 'Dos veces y media', 'Diez veces más'],
        correcta: ([justo, pasado]) => {
          const veces = tarda(pasado.estado) / tarda(justo.estado);
          return veces < 1.5 ? 0 : veces < 5 ? 1 : 2;
        },
        explicacion: ([{ estado: justo }, { estado: pasado }]) =>
          `Tardan ${entero(tarda(justo))} y ${entero(tarda(pasado))} microsegundos, ${conUnDecimal(tarda(pasado) / tarda(justo))} veces más. Con 36 no sale de la L2 ni una de las veintisiete lecturas. Cada parte que entra echa a la que se va a pedir a continuación. Con más pasadas la diferencia crece, hasta unas seis veces y media.`,
      },
      fotogramas: [9, 10, 24],
    },
    {
      id: 'partirlo',
      titulo: 'Primero una mitad y luego la otra',
      invitacion:
        'Hay que leer 48 MiB tres veces. En la segunda historia se dan las tres pasadas a la primera mitad, y después las tres a la otra.',
      configuracion: { mib: 48, pasadas: 3, partido: false },
      comparar: {
        rotulos: ['De principio a fin', 'En dos mitades'],
        configuracion: { mib: 48, pasadas: 3, partido: true },
      },
      horizonte: 38,
      prediccion: {
        segun: 'las-dos-historias',
        pregunta: '¿Cuánto tarda la que lo parte, comparada con la otra?',
        opciones: ['Lo mismo, porque se lee lo mismo', 'Un poco menos', 'Menos de la mitad'],
        correcta: ([seguido, partido]) => {
          const parte = tarda(partido.estado) / tarda(seguido.estado);
          return parte > 0.95 ? 0 : parte > 0.5 ? 1 : 2;
        },
        explicacion: ([{ estado: seguido }, { estado: partido }]) =>
          `Tarda ${entero(tarda(partido))} microsegundos y la otra ${entero(tarda(seguido))}. Las dos leen tres veces las mismas doce partes, treinta y seis lecturas. Partido, a la DRAM se va una vez por cada parte, y las otras veinticuatro salen de la L2.`,
      },
      fotogramas: [6, 7, 36],
    },
    {
      id: 'libre',
      titulo: 'Tu trozo y tus pasadas',
      invitacion: 'Elige cuánto se lee, cuántas veces y si se parte. Lo que se tarda está debajo.',
      configuracion: { mib: 40, pasadas: 3, partido: false },
      horizonte: 40,
      fotogramas: [8, 16, 30],
    },
  ],
};

export default registrar(mesaDelEscalon);
