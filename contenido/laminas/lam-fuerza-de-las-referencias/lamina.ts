import type { Pieza } from '#dominio/anatomia/anatomia.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import type { Cita } from '#dominio/compartido/identificadores.ts';

const alcance: Cita = { recurso: '09-2026-java-lang-ref-package-javadoc', lugar: '«Reachability»' };
const avisos: Cita = { recurso: '09-2026-java-lang-ref-package-javadoc', lugar: '«Notification»' };
const clases: Cita = {
  recurso: '09-2026-java-lang-ref-package-javadoc',
  lugar: '«Classes and Interfaces»',
};

const lasFlechas: readonly Pieza[] = [
  {
    id: 'flechas',
    padre: null,
    nombre: 'Cuatro maneras de apuntar',
    categoria: 'norma',
    queEs: 'La misma foto, a la que se llega por cuatro sitios distintos.',
    porQue: 'El recolector mira por qué clase de flecha se llega, y según eso se la lleva o la deja.',
    cita: alcance,
  },
  {
    id: 'fuerte',
    padre: 'flechas',
    nombre: 'Fuerte',
    categoria: 'norma',
    queEs: 'Una variable o un campo corrientes.',
    porQue: 'Mientras haya un camino hecho solo con flechas de estas, la foto se queda.',
    cita: alcance,
  },
  {
    id: 'blanda',
    padre: 'flechas',
    nombre: 'Blanda',
    categoria: 'norma',
    queEs: 'Un `SoftReference`. Se borra cuando falta memoria.',
    porQue:
      'Permite guardar algo que se puede volver a calcular y perderlo si el sitio hace falta para otra cosa.',
    cita: clases,
  },
  {
    id: 'debil',
    padre: 'flechas',
    nombre: 'Débil',
    categoria: 'norma',
    queEs: 'Un `WeakReference`. Se borra en la primera recolección que no encuentre un camino mejor.',
    porQue: 'Permite saber algo de un objeto sin ser quien lo mantiene.',
    cita: alcance,
  },
  {
    id: 'fantasma',
    padre: 'flechas',
    nombre: 'Fantasma',
    categoria: 'norma',
    queEs: 'Un `PhantomReference`. `get()` devuelve `null` desde el primer momento.',
    porQue: 'Sirve para enterarse de que la foto se ha ido sin poder impedirlo.',
    cita: alcance,
  },
];

const loDemas: readonly Pieza[] = [
  {
    id: 'foto',
    padre: null,
    nombre: 'La foto',
    categoria: 'ilustracion',
    queEs: 'Un objeto de un megabyte.',
    porQue: 'Es tan fácil de alcanzar como su mejor camino. Con una flecha fuerte y tres débiles, es fuerte.',
    cita: alcance,
  },
  {
    id: 'cola',
    padre: null,
    nombre: 'La cola',
    categoria: 'implementacion',
    queEs: 'Una lista en la que el recolector deja las referencias que acaba de borrar.',
    porQue: 'El programa la mira cuando le viene bien, y así se entera sin que nadie lo interrumpa.',
    sinElla: 'Habría que preguntar a cada referencia, una por una, si sigue dando su objeto.',
    cita: avisos,
  },
  {
    id: 'cleaner',
    padre: null,
    nombre: 'El hilo del `Cleaner`',
    categoria: 'implementacion',
    queEs: 'Espera en la cola y ejecuta la acción que se registró con cada objeto.',
    porQue: 'Cierra el archivo cuando la foto ya no está. No la recibe, y no puede devolverla a la vida.',
    cita: avisos,
  },
];

const lamina: Lamina = {
  id: 'lam-fuerza-de-las-referencias',
  titulo: 'Qué sujeta cada referencia',
  pregunta: 'Si se corta la flecha fuerte, ¿cuándo se va la foto con cada una de las otras tres?',
  omite: [
    'Los finalizadores, que se ejecutan entre la débil y la fantasma.',
    'Con cuánta memoria libre se borra una blanda, que lo decide cada máquina virtual.',
  ],
  fuentes: [alcance, avisos, clases],
  piezas: [...lasFlechas, ...loDemas],
  relaciones: [
    { tipo: 'protege', desde: 'fuerte', hacia: 'foto', explicacion: 'El recolector no puede llevársela.' },
    {
      tipo: 'protege',
      desde: 'blanda',
      hacia: 'foto',
      explicacion: 'Solo mientras haya memoria.',
    },
    {
      tipo: 'apunta',
      desde: 'debil',
      hacia: 'foto',
      explicacion: 'La da mientras exista, y no hace nada para que exista.',
    },
    {
      tipo: 'apunta',
      desde: 'fantasma',
      hacia: 'foto',
      explicacion: 'El recolector sabe a cuál. El programa no puede pedírsela.',
    },
    {
      tipo: 'alimenta',
      desde: 'fantasma',
      hacia: 'cola',
      explicacion: 'Va a parar ahí cuando ya no se llega a la foto.',
    },
    {
      tipo: 'necesita',
      desde: 'cleaner',
      hacia: 'cola',
      explicacion: 'De ella saca qué objeto se ha ido y qué acción le toca.',
    },
  ],
  recorridos: [
    {
      id: 'de-mas-a-menos',
      titulo: 'De la que más sujeta a la que menos',
      pasos: [
        { pieza: 'fuerte', texto: 'Con ella, la foto está segura.' },
        { pieza: 'blanda', texto: 'Se corta la fuerte. La foto aguanta mientras sobre sitio.' },
        { pieza: 'debil', texto: 'Sin la blanda, la primera recolección se la lleva y aquí queda `null`.' },
        { pieza: 'fantasma', texto: 'Esta se entera la última.' },
        { pieza: 'cola', texto: 'El recolector la deja aquí.' },
        { pieza: 'cleaner', texto: 'Y un hilo hace lo que se encargó.' },
      ],
    },
  ],
};

export default lamina;
