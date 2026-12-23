import type { Lamina } from '#dominio/anatomia/lamina.ts';

const guia = (lugar: string) => ({ recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar });
const SECTORES = guia('§2.3.4.1');

const lamina: Lamina = {
  id: 'lam-aos-frente-a-soa-en-la-gpu',
  titulo: 'Las mismas partículas, guardadas de dos maneras',
  pregunta: '¿Cuántos sectores hacen falta para que 32 hilos lean la x de su partícula?',
  omite: [
    'Las formas intermedias, como dos vectores de `float4` o grupos de ocho partículas.',
    'Lo que se escribe. Los sectores se cuentan igual.',
    'Las structs con relleno, que además traen bytes que no son de ningún campo.',
  ],
  fuentes: [SECTORES],
  piezas: [
    {
      id: 'juntas',
      padre: null,
      nombre: 'Un array de structs',
      ingles: 'array of structures, AoS',
      categoria: 'implementacion',
      queEs: 'Las partículas una detrás de otra, cada una con sus ocho campos seguidos.',
      porQue:
        'Es como sale al escribir `Particula p[n]`, y a quien necesita una partícula entera le va bien.',
      cita: SECTORES,
    },
    {
      id: 'juntas/particula',
      padre: 'juntas',
      nombre: 'Una partícula',
      categoria: 'implementacion',
      queEs: 'Ocho `float`, 32 bytes. Ocupa justo un sector.',
      porQue: 'Al pedir la x viajan también los otros siete campos.',
      sinElla: 'Habría que leer cada campo en un sitio distinto.',
      familia: { cuantas: 32, seDistinguenPor: 'el carril que la lee' },
      termino: 'sector-de-cache',
      cita: SECTORES,
    },
    {
      id: 'juntas/particula/equis',
      padre: 'juntas/particula',
      nombre: 'Su x',
      categoria: 'implementacion',
      queEs: 'Cuatro de los 32 bytes.',
      porQue: 'Es lo único que quería el carril. El resto del sector ha viajado para nada.',
      cita: SECTORES,
    },
    {
      id: 'aparte',
      padre: null,
      nombre: 'Un vector por campo',
      ingles: 'structure of arrays, SoA',
      categoria: 'implementacion',
      queEs: 'Ocho vectores. En uno están todas las x, en otro todas las y, y así.',
      porQue: 'Quien solo necesita un campo no toca los demás.',
      cita: SECTORES,
    },
    {
      id: 'aparte/equis',
      padre: 'aparte',
      nombre: 'El vector de las x',
      categoria: 'implementacion',
      queEs: 'Las x de todas las partículas, seguidas. Las de un warp son 128 bytes.',
      porQue: 'En cada sector caben ocho, una para cada uno de ocho carriles.',
      sinElla: 'Para leer solo las x habría que saltar de partícula en partícula.',
      termino: 'acceso-agrupado',
      cita: SECTORES,
    },
    {
      id: 'aparte/los-demas',
      padre: 'aparte',
      nombre: 'Los otros siete vectores',
      categoria: 'implementacion',
      queEs: 'La y, la z, la masa, las tres velocidades y la carga.',
      porQue: 'No se leen hasta que alguien los pide, y entonces cuesta cuatro sectores cada uno.',
      cita: SECTORES,
    },
    {
      id: 'warp',
      padre: null,
      nombre: 'El warp',
      categoria: 'implementacion',
      queEs: 'Los 32 carriles que leen la x de 32 partículas seguidas.',
      porQue: 'El código es casi el mismo, `p[i].x` o `x[i]`, y lo que cambia son las direcciones.',
      termino: 'warp',
      cita: SECTORES,
    },
  ],
  relaciones: [
    {
      tipo: 'alimenta',
      desde: 'juntas/particula',
      hacia: 'warp',
      explicacion: 'Un sector por carril, 32 en total y 1024 bytes.',
    },
    {
      tipo: 'alimenta',
      desde: 'aparte/equis',
      hacia: 'warp',
      explicacion: 'Un sector para cada ocho carriles, cuatro en total y 128 bytes.',
    },
    {
      tipo: 'necesita',
      desde: 'juntas/particula/equis',
      hacia: 'juntas/particula',
      explicacion: 'No se puede traer sola. Comparte sector con los otros siete campos.',
    },
    {
      tipo: 'alimenta',
      desde: 'aparte/los-demas',
      hacia: 'warp',
      explicacion:
        'Solo si el kernel usa esos campos. Leídos los ocho, son 32 sectores, igual que con las structs.',
    },
  ],
  recorridos: [
    {
      id: 'solo-la-equis',
      titulo: 'Leer solo la x',
      pasos: [
        { pieza: 'warp', texto: 'Cada carril quiere 4 bytes, 128 entre todos.' },
        { pieza: 'juntas/particula', texto: 'Con structs, cada x está en un sector distinto. Viajan 32.' },
        { pieza: 'juntas/particula/equis', texto: 'De cada uno se usan 4 bytes.' },
        {
          pieza: 'aparte/equis',
          texto: 'Con un vector por campo, las 32 están en cuatro sectores seguidos.',
        },
      ],
    },
    {
      id: 'los-ocho-campos',
      titulo: 'Leer la partícula entera',
      pasos: [
        { pieza: 'juntas/particula', texto: 'Los mismos 32 sectores de antes, y ahora se usan enteros.' },
        { pieza: 'aparte/equis', texto: 'Cuatro sectores para las x.' },
        {
          pieza: 'aparte/los-demas',
          texto: 'Y otros cuatro para cada uno de los siete. En total, también 32.',
        },
      ],
    },
  ],
};

export default lamina;
