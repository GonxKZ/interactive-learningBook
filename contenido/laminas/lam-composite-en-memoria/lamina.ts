import type { Lamina } from '#dominio/anatomia/lamina.ts';

const GAMMA = '16_pap_1993_gamma_helm_johnson_vlissides_design_patterns_ecoop';
const FABIAN = '15_lib_2018_fabian_dodbook_08_optimisations';
const DREPPER = 'drepper-2007-memory';
const ABI = '06-2026-itanium-cxx-abi';
const CPP = '07-spec-2023-wg21-cpp23-n4950';

const lamina: Lamina = {
  id: 'lam-composite-en-memoria',
  titulo: 'Una casa con dos ventanas, en objetos y en un array',
  pregunta: '¿Cuántas veces hay que ir a la memoria para colocar los cuatro dibujos?',
  omite: [
    'El montón añade a cada petición su propia cabecera. Los 256 bytes son los que se piden.',
    'En el dibujo los objetos salen uno al lado del otro. Donde caen de verdad depende de cuándo se crearon.',
    'Una escena real guarda además el giro, el tamaño y la imagen de cada pieza.',
  ],
  fuentes: [
    { recurso: GAMMA, lugar: '§3.3, p. 7' },
    { recurso: ABI, lugar: '§2.5.2' },
    { recurso: CPP, lugar: '§7.6.2.9, párr. 3' },
    { recurso: CPP, lugar: '§24.3.11.5, párr. 2' },
    { recurso: FABIAN, lugar: '«Lazy evaluation for the masses»' },
    { recurso: DREPPER, lugar: '§3.2, p. 16' },
  ],
  piezas: [
    {
      id: 'objetos',
      padre: null,
      nombre: 'Con objetos',
      categoria: 'implementacion',
      queEs: 'Siete objetos y tres arrays de punteros, cada uno pedido aparte.',
      porQue: 'Es lo que sale de escribir una clase para el grupo y otra para el dibujo.',
      sinElla: 'No habría con qué comparar.',
      cifras: [
        { nombre: 'Peticiones de memoria', valor: '13', categoria: 'implementacion' },
        { nombre: 'Bytes pedidos', valor: '256', categoria: 'implementacion' },
      ],
      termino: 'composite',
    },
    {
      id: 'objetos/casa',
      padre: 'objetos',
      nombre: 'El grupo de fuera',
      categoria: 'implementacion',
      queEs: '40 bytes. La dirección de su tabla, su sitio y un vector.',
      porQue: 'Se usa igual que un dibujo, y por dentro reparte el trabajo.',
      sinElla: 'No habría por dónde empezar.',
      cifras: [
        { nombre: 'Dirección de la tabla', valor: '8 bytes', categoria: 'implementacion' },
        { nombre: 'Su sitio', valor: '8 bytes', categoria: 'implementacion' },
        { nombre: 'El vector', valor: '24 bytes', categoria: 'implementacion' },
      ],
    },
    {
      id: 'objetos/hijos',
      padre: 'objetos',
      nombre: 'El array de sus hijos',
      categoria: 'implementacion',
      queEs: 'Dos punteros en otra petición de memoria.',
      porQue: 'El vector crece fuera del grupo, porque no se sabe cuántos hijos va a tener.',
      sinElla: 'El grupo no encontraría a los suyos.',
      cabida: [{ cuantos: 16, de: 'bytes' }],
    },
    {
      id: 'objetos/ventana',
      padre: 'objetos',
      nombre: 'Un grupo dentro de otro',
      categoria: 'implementacion',
      queEs: 'Otros 40 bytes, y su propio array de punteros.',
      porQue: 'Para el de fuera es un hijo más. No sabe que tiene hijos.',
      sinElla: 'Solo habría un nivel.',
      cabida: [{ cuantos: 40, de: 'bytes' }],
    },
    {
      id: 'objetos/dibujo',
      padre: 'objetos',
      nombre: 'Un dibujo',
      categoria: 'implementacion',
      queEs: '16 bytes. La mitad es la dirección de la tabla.',
      porQue: 'Es donde se acaba el árbol.',
      sinElla: 'Se recorrería todo sin dibujar nada.',
      cifras: [
        { nombre: 'Dirección de la tabla', valor: '8 bytes', categoria: 'implementacion' },
        { nombre: 'Su sitio', valor: '8 bytes', categoria: 'implementacion' },
      ],
      cabida: [{ cuantos: 16, de: 'bytes' }],
    },
    {
      id: 'objetos/tabla',
      padre: 'objetos',
      nombre: 'La tabla de `Dibujo`',
      categoria: 'implementacion',
      queEs: 'Una para todos los dibujos.',
      porQue: 'Con ella se sabe que al llegar aquí hay que dibujar y no seguir bajando.',
      sinElla: 'No se distinguiría un dibujo de un grupo.',
    },
    {
      id: 'array',
      padre: null,
      nombre: 'En un array',
      categoria: 'implementacion',
      queEs: 'Las siete piezas seguidas, en 112 bytes y con una petición.',
      porQue: 'Se recorren en el orden en que están guardadas.',
      sinElla: 'Solo quedaría la otra manera.',
      cifras: [
        { nombre: 'Peticiones de memoria', valor: '1', categoria: 'implementacion' },
        { nombre: 'Bytes del árbol', valor: '112', categoria: 'implementacion' },
      ],
    },
    {
      id: 'array/casa',
      padre: 'array',
      nombre: 'La casa, en el sitio 0',
      categoria: 'implementacion',
      queEs: '16 bytes. Su padre es −1, que quiere decir que no tiene.',
      porQue: 'Va la primera porque todos los demás la necesitan.',
      sinElla: 'No habría desde dónde contar.',
      cabida: [{ cuantos: 16, de: 'bytes' }],
    },
    {
      id: 'array/ventana',
      padre: 'array',
      nombre: 'Una ventana del array',
      categoria: 'implementacion',
      queEs: 'Su padre es el 0.',
      porQue: 'El array está ordenado para que cada padre vaya antes que sus hijos.',
      sinElla: 'Los dibujos no sabrían respecto a quién están.',
      cabida: [{ cuantos: 16, de: 'bytes' }],
    },
    {
      id: 'array/dibujo',
      padre: 'array',
      nombre: 'Un dibujo del array',
      categoria: 'implementacion',
      queEs: 'Su padre es una de las ventanas, y un byte dice que es un dibujo.',
      porQue: 'Cuando se llega a él, su padre ya está colocado.',
      sinElla: 'No se vería nada.',
      cabida: [{ cuantos: 16, de: 'bytes' }],
    },
    {
      id: 'array/padre',
      padre: 'array',
      nombre: 'El número del padre',
      categoria: 'implementacion',
      queEs: '4 bytes con un sitio del array.',
      porQue:
        'Hace de puntero y ocupa la mitad. Además sigue valiendo si el array cambia de sitio o se guarda en un archivo.',
      sinElla: 'El árbol sería una lista.',
      cabida: [{ cuantos: 4, de: 'bytes' }],
    },
    {
      id: 'array/pantalla',
      padre: 'array',
      nombre: 'Dónde ha caído cada una',
      categoria: 'implementacion',
      queEs: 'Otro array, con 8 bytes por pieza, que se vuelve a escribir en cada fotograma.',
      porQue: 'Las posiciones respecto al padre no se tocan, y así sirven para el fotograma siguiente.',
      sinElla: 'Cada fotograma sumaría otra vez lo del padre, y la casa se iría deshaciendo.',
      cabida: [{ cuantos: 56, de: 'bytes' }],
    },
    {
      id: 'linea',
      padre: null,
      nombre: 'Una línea de caché',
      categoria: 'implementacion',
      queEs: 'Los 64 bytes que se traen de la memoria de una vez.',
      porQue:
        'Con las piezas seguidas caben cuatro. Con objetos creados sin orden, cada una es una línea distinta.',
      sinElla: 'Daría igual dónde estuviera cada cosa.',
      cabida: [{ cuantos: 64, de: 'bytes' }],
      termino: 'linea-de-cache',
    },
  ],
  relaciones: [
    {
      tipo: 'apunta',
      desde: 'objetos/casa',
      hacia: 'objetos/hijos',
      explicacion: 'El vector guarda dónde está su array.',
    },
    {
      tipo: 'apunta',
      desde: 'objetos/hijos',
      hacia: 'objetos/ventana',
      explicacion: 'Una dirección por hijo.',
    },
    {
      tipo: 'posee',
      desde: 'objetos/ventana',
      hacia: 'objetos/dibujo',
      explicacion: 'Al destruirla se destruyen sus dibujos.',
    },
    { tipo: 'apunta', desde: 'objetos/dibujo', hacia: 'objetos/tabla', explicacion: 'Los primeros 8 bytes.' },
    {
      tipo: 'necesita',
      desde: 'array/ventana',
      hacia: 'array/casa',
      explicacion: 'Su sitio en la pantalla se suma al de la casa.',
    },
    {
      tipo: 'necesita',
      desde: 'array/dibujo',
      hacia: 'array/ventana',
      explicacion: 'Y el del dibujo, al de la ventana.',
    },
    {
      tipo: 'describe',
      desde: 'array/padre',
      hacia: 'array/ventana',
      explicacion: 'En los dos dibujos de la primera ventana pone un 1.',
    },
    {
      tipo: 'alimenta',
      desde: 'array/pantalla',
      hacia: 'array/dibujo',
      explicacion: 'De aquí sale dónde ha caído la ventana.',
    },
    {
      tipo: 'precede',
      desde: 'array/casa',
      hacia: 'array/ventana',
      explicacion: 'Con una sola pasada de principio a fin basta.',
    },
    {
      tipo: 'precede',
      desde: 'array/ventana',
      hacia: 'array/dibujo',
      explicacion: 'Al llegar al dibujo ya se sabe dónde ha caído la ventana.',
    },
    {
      tipo: 'copia',
      desde: 'linea',
      hacia: 'array/dibujo',
      explicacion: 'Trae también a los que van detrás.',
    },
    {
      tipo: 'equivale',
      desde: 'objetos',
      hacia: 'array',
      explicacion: 'Es el mismo árbol, y los dibujos caen en los mismos sitios.',
    },
  ],
  recorridos: [
    {
      id: 'de-puntero-en-puntero',
      titulo: 'Colocar los dos primeros dibujos, con objetos',
      pasos: [
        {
          pieza: 'objetos/casa',
          texto: 'Se llama a la casa con 0, 0. Le suma lo suyo y se queda en 100, 50.',
        },
        {
          pieza: 'objetos/hijos',
          texto: 'Con ese 100, 50 va a su array, a por la dirección del primer hijo.',
        },
        {
          pieza: 'objetos/ventana',
          texto: 'Le ha tocado una ventana, que le suma su 0, 10. Para la casa es un hijo como otro.',
        },
        { pieza: 'objetos/dibujo', texto: 'Al cristal le llega 100, 60. No tiene hijos, así que se dibuja.' },
        {
          pieza: 'objetos/tabla',
          texto: 'Que era un dibujo se ha sabido aquí, al mirar qué `coloca` le toca.',
        },
        {
          pieza: 'objetos/dibujo',
          texto: 'A la cortina le llega el mismo 100, 60. Con su 2, 2 cae en 102, 62.',
        },
      ],
    },
    {
      id: 'de-principio-a-fin',
      titulo: 'Colocar los siete, en el array',
      pasos: [
        { pieza: 'array/casa', texto: 'El sitio 0. No tiene padre y se queda donde está.' },
        { pieza: 'array/ventana', texto: 'El 1. Su padre es el 0, y se suma lo suyo a lo de la casa.' },
        { pieza: 'array/dibujo', texto: 'El 2. Su padre es el 1, que se acaba de colocar.' },
        { pieza: 'linea', texto: 'Los cuatro primeros han venido en una sola línea.' },
      ],
    },
    {
      id: 'cuantas-lineas',
      titulo: 'Lo que hay que traer de la memoria',
      pasos: [
        {
          pieza: 'objetos',
          texto: 'Diez trozos sueltos, y para saber dónde está uno hay que haber leído el anterior.',
        },
        { pieza: 'linea', texto: 'Los mismos siete, en dos líneas. En la segunda sobra un sitio.' },
      ],
    },
    {
      id: 'se-mueve-la-casa',
      titulo: 'Alguien arrastra la casa',
      pasos: [
        { pieza: 'objetos/casa', texto: 'Con objetos cambia un número, el 100, que ahora es 106.' },
        { pieza: 'array/casa', texto: 'En el array también se escribe uno solo.' },
        { pieza: 'array/pantalla', texto: 'En el fotograma siguiente las siete caen 6 más a la derecha.' },
      ],
    },
    {
      id: 'otro-hijo',
      titulo: 'Un dibujo donde había un grupo',
      pasos: [
        {
          pieza: 'objetos/dibujo',
          texto: 'En vez de la segunda ventana, un ojo de buey. Es un dibujo suelto, sin nada dentro.',
        },
        {
          pieza: 'objetos/hijos',
          texto: 'La casa hace la misma llamada con el mismo 100, 50. No sabe que ha cambiado nada.',
        },
        { pieza: 'array/pantalla', texto: 'En el array son dos piezas menos, y el recorrido es el mismo.' },
      ],
    },
    {
      id: 'una-maceta',
      titulo: 'Una maceta en la primera ventana',
      pasos: [
        { pieza: 'objetos/dibujo', texto: 'Se pide su objeto. De momento no lo señala nadie.' },
        {
          pieza: 'objetos/ventana',
          texto: 'En el array de la ventana no cabía otro puntero. Se ha pedido uno de cuatro.',
        },
        {
          pieza: 'array/pantalla',
          texto: 'En el array va al final, en el sitio 7. Su padre es el 1, que está bastante antes.',
        },
      ],
    },
    {
      id: 'se-quita-una-ventana',
      titulo: 'Se quita la primera ventana',
      pasos: [
        {
          pieza: 'objetos/hijos',
          texto: 'Al borrarla del array se destruye ella, y ella destruye su cristal y su cortina.',
        },
        {
          pieza: 'array/padre',
          texto: 'Aquí se han corrido tres sitios las de detrás, y dos dicen que su padre es el 4. No hay 4.',
        },
        { pieza: 'array/padre', texto: 'A esos números hay que restarles 3, que es lo que se han corrido.' },
      ],
    },
    {
      id: 'hijo-antes-que-padre',
      titulo: 'El cristal y la cortina, antes que su ventana',
      pasos: [
        {
          pieza: 'array/pantalla',
          texto: 'Cuando les toca, su padre no está colocado. Leen un 0, 0 y caen fuera de la casa.',
        },
        {
          pieza: 'array/pantalla',
          texto: 'En el segundo fotograma leen lo que quedó escrito en el primero, y parece arreglado.',
        },
        { pieza: 'array/pantalla', texto: 'Se mueve la casa, y el cristal y la cortina llegan tarde.' },
      ],
    },
    {
      id: 'dentro-de-si-misma',
      titulo: 'La casa, metida en su ventana',
      pasos: [
        {
          pieza: 'objetos/ventana',
          texto:
            'En el array de la ventana hay ahora un puntero más, y es el de la casa en la que está. El compilador lo da por bueno.',
        },
        {
          pieza: 'objetos/casa',
          texto:
            'La ventana llama a la casa con 100, 60, y la casa vuelve a llamar a su ventana, ahora con 200, 110. Ninguna de las cuatro llamadas ha terminado.',
        },
        {
          pieza: 'objetos/casa',
          texto:
            'Cada una que espera gasta 64 bytes de la pila. Tras unas 65 000 vueltas no queda sitio, y el sistema para el programa.',
        },
        {
          pieza: 'array/pantalla',
          texto:
            'En el array basta con poner un 1 en el padre de la casa. El bucle termina como siempre, pero en cada fotograma ella cae 100 más a la derecha y 60 más abajo, y ya no está en la hoja.',
        },
      ],
    },
    {
      id: 'escribir-encima',
      titulo: 'Sin la otra tira, escribiendo encima',
      pasos: [
        { pieza: 'array/pantalla', texto: 'El primer fotograma sale bien. Pero se ha perdido el 0, 10.' },
        {
          pieza: 'array/pantalla',
          texto: 'En el segundo, a cada pieza se le suma otra vez lo de su padre. La casa se queda vacía.',
        },
      ],
    },
  ],
};

export default lamina;
