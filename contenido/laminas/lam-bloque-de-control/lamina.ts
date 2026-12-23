import type { Lamina } from '#dominio/anatomia/lamina.ts';

const cpp23 = (lugar: string) => ({ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar });
const n1450 = (lugar: string) => ({ recurso: '07-paper-2003-dimov-n1450-shared-weak-ptr', lugar });

const lamina: Lamina = {
  id: 'lam-bloque-de-control',
  titulo: 'Lo que hay detrás de un `shared_ptr`',
  pregunta: '¿Dónde está la cuenta de los dueños, y qué cambia al usar `make_shared`?',
  omite: [
    'La disposición es la de la biblioteca de GCC 15 en un procesador de 64 bits. La norma no habla de ningún bloque.',
    'La partícula son dos `double`, 16 bytes. No hay eliminador propio ni otro asignador de memoria, que irían también en el bloque.',
    '`malloc` guarda delante de cada petición unos bytes suyos, que no se dibujan.',
  ],
  fuentes: [n1450('«E. Size and Performance»'), cpp23('§20.3.2.2.7, párr. 7.1')],
  piezas: [
    {
      id: 'puntero',
      padre: null,
      nombre: 'Un `shared_ptr`',
      categoria: 'implementacion',
      queEs: '16 bytes, dos direcciones.',
      porQue: 'Cada copia tiene las suyas, y las dos son iguales en todas las copias.',
      termino: 'propiedad-compartida',
    },
    {
      id: 'puntero/objeto',
      padre: 'puntero',
      nombre: 'Al objeto',
      categoria: 'implementacion',
      queEs: 'Lo que dan `get()`, `*p` y `p->x`.',
      porQue: 'Usar el objeto cuesta lo mismo que con un puntero crudo. El bloque no se toca.',
    },
    {
      id: 'puntero/bloque',
      padre: 'puntero',
      nombre: 'Al bloque de control',
      categoria: 'implementacion',
      queEs: 'Se usa al copiar, al destruir y al crear un `weak_ptr`.',
      porQue: 'Es la manera de llegar a la cuenta común.',
      sinElla: 'Cada copia tendría que llevar su propia cuenta, y no se enteraría de lo que hacen las demás.',
    },
    {
      id: 'junto',
      padre: null,
      nombre: 'Con `make_shared`',
      categoria: 'implementacion',
      queEs: 'Una sola petición de 32 bytes, con la cuenta y el objeto seguidos.',
      porQue: 'La función sabe qué va a crear, y puede pedir sitio para todo a la vez.',
      termino: 'bloque-de-control',
      cita: cpp23('§20.3.2.2.7, párr. 7.1'),
    },
    {
      id: 'junto/tabla',
      padre: 'junto',
      nombre: 'Cómo se destruye',
      ingles: 'vtable pointer',
      categoria: 'implementacion',
      queEs: '8 bytes que llevan a las funciones que destruyen el objeto y devuelven el bloque.',
      porQue:
        'Quien suelte el último puede ser un `shared_ptr<void>`, que no sabe qué hay dentro. El bloque sí.',
    },
    {
      id: 'junto/duenos',
      padre: 'junto',
      nombre: 'Dueños',
      ingles: 'use count',
      categoria: 'implementacion',
      queEs: 'Un entero de 4 bytes. Cuántos `shared_ptr` hay.',
      porQue: 'Cuando llega a cero se destruye el objeto.',
    },
    {
      id: 'junto/observadores',
      padre: 'junto',
      nombre: 'Observadores',
      ingles: 'weak count',
      categoria: 'implementacion',
      queEs: 'Otro entero de 4. Cuántos `weak_ptr` hay, más uno si queda algún dueño.',
      porQue: 'Cuando llega a cero se devuelve el bloque.',
    },
    {
      id: 'junto/objeto',
      padre: 'junto',
      nombre: 'La partícula',
      categoria: 'implementacion',
      queEs: 'Los 16 bytes que se querían guardar.',
      porQue: 'Está pegada a la cuenta, casi siempre en la misma línea de caché.',
    },
    {
      id: 'aparte',
      padre: null,
      nombre: 'Con `new`',
      categoria: 'implementacion',
      queEs: 'Dos peticiones, una de 16 bytes y otra de 24.',
      porQue: 'Cuando se crea el primer `shared_ptr`, el objeto ya estaba en otro sitio.',
    },
    {
      id: 'aparte/objeto',
      padre: 'aparte',
      nombre: 'La partícula',
      categoria: 'implementacion',
      queEs: 'Lo que devolvió `new`.',
      porQue: 'Se devuelve en cuanto muere el último dueño, sin esperar a los observadores.',
    },
    {
      id: 'aparte/bloque',
      padre: 'aparte',
      nombre: 'El bloque',
      categoria: 'implementacion',
      queEs: 'Cómo se destruye, los dos contadores y la dirección de la partícula.',
      porQue: 'Guarda la dirección que hay que liberar, que puede no ser la que tiene cada puntero.',
    },
  ],
  relaciones: [
    {
      tipo: 'apunta',
      desde: 'puntero/objeto',
      hacia: 'junto/objeto',
      explicacion: 'En medio del bloque, detrás de los contadores.',
    },
    { tipo: 'apunta', desde: 'puntero/bloque', hacia: 'junto', explicacion: 'Al principio.' },
    {
      tipo: 'necesita',
      desde: 'junto/duenos',
      hacia: 'puntero/bloque',
      explicacion: 'Cada copia suma uno por este camino.',
    },
    {
      tipo: 'controla',
      desde: 'junto/duenos',
      hacia: 'junto/objeto',
      explicacion: 'A cero dueños, se destruye.',
    },
    {
      tipo: 'controla',
      desde: 'junto/observadores',
      hacia: 'junto',
      explicacion: 'A cero observadores, se devuelve el bloque entero.',
    },
    {
      tipo: 'transforma',
      desde: 'junto/tabla',
      hacia: 'junto/objeto',
      explicacion: 'Por aquí se llega a su destructor.',
    },
    {
      tipo: 'apunta',
      desde: 'aparte/bloque',
      hacia: 'aparte/objeto',
      explicacion: 'Hay que saber qué liberar.',
    },
    {
      tipo: 'compite',
      desde: 'aparte',
      hacia: 'junto',
      explicacion: 'El mismo resultado con dos peticiones o con una.',
    },
  ],
  recorridos: [
    {
      id: 'nacer-y-morir',
      titulo: 'De dos dueños a ninguno',
      pasos: [
        { pieza: 'junto', texto: '`make_shared` pide el bloque y construye la partícula dentro.' },
        { pieza: 'puntero', texto: 'Devuelve un `shared_ptr` con las dos direcciones.' },
        { pieza: 'junto/duenos', texto: 'Al copiarlo pasa de 1 a 2.' },
        { pieza: 'junto/observadores', texto: 'Un `weak_ptr` suma uno aquí, y los dueños siguen siendo 2.' },
        {
          pieza: 'junto/objeto',
          texto: 'Se van los dos dueños, y la partícula se destruye. Sus 16 bytes siguen ocupados.',
        },
        { pieza: 'junto/tabla', texto: 'Cuando se va el observador se devuelve el bloque entero.' },
      ],
    },
    {
      id: 'dos-peticiones',
      titulo: 'Lo mismo con `new`',
      pasos: [
        { pieza: 'aparte/objeto', texto: 'La partícula se crea antes.' },
        { pieza: 'aparte/bloque', texto: 'El primer `shared_ptr` pide otro trozo para la cuenta.' },
        { pieza: 'aparte', texto: 'Son dos sitios, y al acabar hay que devolver los dos.' },
      ],
    },
  ],
};

export default lamina;
