/**
 * El explorador, vivo: pide `/biblioteca/catalogo.json` solo cuando hace falta (al filtrar, buscar,
 * ordenar, llegar con parámetros en la dirección o acercarse al final de las filas iniciales), cruza
 * conjuntos en microsegundos y sincroniza la dirección, el mapa, los recuentos y la lista virtual.
 */
import { escribirDireccion, leerDireccion, leerObra } from '#aplicacion/biblioteca/direccion.ts';
import { explorar } from '#aplicacion/biblioteca/explorar.ts';
import type { Resultado } from '#aplicacion/biblioteca/explorar.ts';
import { filaDe } from '#aplicacion/biblioteca/fila.ts';
import {
  alternar,
  condicionesActivas,
  FACETAS,
  FILTRO_INICIAL,
  ORDENES,
  quitar,
} from '#aplicacion/biblioteca/filtro.ts';
import type { Faceta, Filtro, Orden } from '#aplicacion/biblioteca/filtro.ts';
import type { Indice } from '#aplicacion/biblioteca/indice.ts';
import {
  cifra,
  cuantasObras,
  etiquetaDeCondicion,
  NOMBRE_DE_FACETA,
} from '#aplicacion/biblioteca/nombres.ts';
import { direccionDe } from '#aplicacion/direcciones.ts';
import type { IdRecurso } from '#dominio/compartido/identificadores.ts';
import { cargarIndice } from './carga.ts';
import { EleccionEnElMapa } from './eventos-del-mapa.ts';
import type { Eleccion } from './eventos-del-mapa.ts';
import { ListaVirtual } from './lista-virtual.ts';
import { MapaDeLaBiblioteca } from './mapa-vivo.ts';

const esFaceta = (valor: string): valor is Faceta => FACETAS.some((faceta) => faceta === valor);
const esOrden = (valor: string): valor is Orden => ORDENES.some((orden) => orden === valor);

class ExploradorDeObras extends HTMLElement {
  #indice: Indice | null = null;
  #filtro: Filtro = FILTRO_INICIAL;
  /** La que se mira en el mapa. No filtra la lista. */
  #obra: IdRecurso | null = null;
  #lista: ListaVirtual | null = null;
  #base = '/';
  #urlCatalogo = '';
  #controlador: AbortController | null = null;
  #interactuado = false;

  connectedCallback(): void {
    this.#base = this.dataset['base'] ?? '/';
    this.#urlCatalogo = this.dataset['catalogo'] ?? '';
    this.#controlador = new AbortController();
    const { signal } = this.#controlador;

    // En pantallas estrechas el cajón de filtros empieza plegado para dejar la búsqueda y la lista a la vista.
    const filtros = this.querySelector<HTMLDetailsElement>('.explorador__filtros');
    if (filtros !== null && matchMedia('(max-width: 63.99rem)').matches) {
      filtros.open = false;
    }

    const busqueda = this.querySelector<HTMLInputElement>('[data-busqueda]');
    busqueda?.addEventListener(
      'input',
      () => {
        void this.#cambiar((actual) => ({ ...actual, texto: busqueda.value }), 'reemplazar');
      },
      { signal },
    );

    const orden = this.querySelector<HTMLSelectElement>('[data-orden]');
    orden?.addEventListener(
      'change',
      () => {
        if (!esOrden(orden.value)) return;
        const elegido = orden.value;
        void this.#cambiar((actual) => ({ ...actual, orden: elegido }), 'empujar');
      },
      { signal },
    );

    for (const casilla of this.querySelectorAll<HTMLInputElement>('input[type="checkbox"][data-faceta]')) {
      casilla.addEventListener(
        'change',
        () => {
          const faceta = casilla.dataset['faceta'] ?? '';
          const clave = casilla.dataset['clave'] ?? '';
          if (!esFaceta(faceta) || clave === '') return;
          void this.#cambiar((actual, indice) => alternar(actual, faceta, clave, indice.universo), 'empujar');
        },
        { signal },
      );
    }

    this.addEventListener(
      EleccionEnElMapa.tipo,
      (evento) => {
        if (evento instanceof EleccionEnElMapa) this.#atender(evento.eleccion);
      },
      { signal },
    );

    addEventListener(
      'popstate',
      () => {
        void this.#desdeDireccion();
      },
      { signal },
    );

    // Solo pedimos el índice si la dirección trae filtro o el lector se acerca al final de las 40 filas iniciales.
    if (location.search !== '') {
      void this.#desdeDireccion();
    } else {
      const centinela = this.querySelector<HTMLElement>('[data-centinela]');
      if (centinela !== null && 'IntersectionObserver' in globalThis) {
        const observador = new IntersectionObserver(
          (entradas) => {
            if (entradas.some((entrada) => entrada.isIntersecting)) {
              observador.disconnect();
              void this.#activar();
            }
          },
          { rootMargin: '600px' },
        );
        observador.observe(centinela);
        signal.addEventListener('abort', () => observador.disconnect());
      }
    }
  }

  disconnectedCallback(): void {
    this.#controlador?.abort();
  }

  async #cargar(): Promise<Indice | null> {
    if (this.#indice !== null) return this.#indice;
    this.#indice = await cargarIndice(this.#urlCatalogo);
    if (this.#indice === null) {
      this.#mostrarAviso(
        'No se ha podido cargar el índice completo de obras. Puedes recorrer la biblioteca desde las carpetas de abajo.',
      );
    } else {
      this.#ocultarAviso();
    }
    return this.#indice;
  }

  #asegurarLista(indice: Indice): ListaVirtual | null {
    if (this.#lista !== null) return this.#lista;
    const lista = this.querySelector<HTMLOListElement>('[data-lista]');
    const plantilla = this.querySelector<HTMLTemplateElement>('[data-molde]');
    if (lista === null || plantilla === null) return null;
    const base = this.#base;
    this.#lista = new ListaVirtual(lista, {
      crear: () => {
        const clon = plantilla.content.firstElementChild?.cloneNode(true);
        if (clon instanceof HTMLLIElement) return clon;
        return document.createElement('li');
      },
      rellenar: (elemento, posicion, lugar, total) => {
        const fila = filaDe(indice, posicion);
        if (fila === null) return;
        elemento.dataset['obra'] = String(fila.posicion);
        elemento.dataset['lugar'] = String(lugar);
        elemento.toggleAttribute('data-de-pago', fila.dePago);
        elemento.setAttribute('aria-setsize', String(total));
        elemento.setAttribute('aria-posinset', String(lugar + 1));

        const anio = elemento.querySelector('.obra__anio');
        if (anio !== null) anio.textContent = String(fila.anio);
        const titulo = elemento.querySelector<HTMLAnchorElement>('.obra__titulo');
        if (titulo !== null) {
          titulo.textContent = fila.titulo;
          titulo.href = direccionDe(`recurso:${fila.id}`, base);
        }
        const autores = elemento.querySelector<HTMLElement>('.obra__autores');
        if (autores !== null) {
          autores.textContent = fila.autores;
          autores.hidden = fila.autores === '';
        }
        const pago = elemento.querySelector<HTMLElement>('.obra__pago');
        if (pago !== null) pago.hidden = !fila.dePago;
        const tipo = elemento.querySelector<HTMLElement>('.obra__tipo');
        if (tipo !== null) {
          tipo.textContent = fila.tipo;
          tipo.hidden = fila.tipo === null;
        }
        const carpeta = elemento.querySelector('.obra__carpeta');
        if (carpeta !== null) carpeta.textContent = fila.carpeta;
        const edicion = elemento.querySelector<HTMLElement>('.obra__edicion');
        if (edicion !== null) {
          edicion.textContent = fila.edicion === null ? '' : `edición de ${String(fila.edicion)}`;
          edicion.hidden = fila.edicion === null;
        }
      },
    });
    return this.#lista;
  }

  async #activar(): Promise<void> {
    const indice = await this.#cargar();
    if (indice === null || this.#interactuado) return;
    this.#filtro = leerDireccion(location.search, indice.universo);
    this.#obra = leerObra(location.search);
    this.#pintar(indice, explorar(indice, this.#filtro));
  }

  async #desdeDireccion(): Promise<void> {
    this.#interactuado = true;
    const indice = await this.#cargar();
    if (indice === null) return;
    this.#filtro = leerDireccion(location.search, indice.universo);
    this.#obra = leerObra(location.search);
    this.#pintar(indice, explorar(indice, this.#filtro));
  }

  /** Lo que se elige en el mapa. Una pregunta o una capa cambian el filtro; una obra, solo lo que se cuenta. */
  #atender(eleccion: Eleccion): void {
    switch (eleccion.tipo) {
      case 'anios':
        void this.#cambiar((actual) => ({ ...actual, anios: eleccion.anios }), 'empujar');
        break;
      case 'obra':
        void this.#cambiar((actual) => actual, 'empujar', eleccion.obra);
        break;
      case 'pregunta': {
        const capitulo = eleccion.pregunta === null ? [] : [eleccion.pregunta];
        void this.#cambiar(
          (actual) => ({ ...actual, selecciones: { ...actual.selecciones, capitulo } }),
          'empujar',
          null,
        );
        break;
      }
      case 'capa':
        void this.#cambiar((actual) => {
          const { carpeta } = actual.selecciones;
          const yaEstaba =
            carpeta.length === eleccion.carpetas.length &&
            carpeta.every((una) => eleccion.carpetas.includes(una));
          return {
            ...actual,
            selecciones: { ...actual.selecciones, carpeta: yaEstaba ? [] : eleccion.carpetas },
          };
        }, 'empujar');
    }
  }

  async #cambiar(
    transformar: (actual: Filtro, indice: Indice) => Filtro,
    historia: 'empujar' | 'reemplazar',
    obra: IdRecurso | null = this.#obra,
  ): Promise<void> {
    this.#interactuado = true;
    const indice = await this.#cargar();
    if (indice === null) return;
    const siguiente = transformar(this.#filtro, indice);
    const destino = escribirDireccion(siguiente, obra);
    const nuevaUrl = `${location.pathname}${destino}${location.hash}`;
    if (destino !== location.search) {
      if (historia === 'empujar') history.pushState(null, '', nuevaUrl);
      else history.replaceState(null, '', nuevaUrl);
    }
    this.#filtro = leerDireccion(destino, indice.universo);
    this.#obra = obra;
    this.#pintar(indice, explorar(indice, this.#filtro));
  }

  #pintar(indice: Indice, resultado: Resultado): void {
    const lista = this.#asegurarLista(indice);
    lista?.mostrar(resultado.obras);
    this.querySelector('[data-lista]')?.toggleAttribute('data-vacia', resultado.obras.length === 0);

    const estado = this.querySelector<HTMLElement>('[data-estado]');
    if (estado !== null) estado.textContent = cuantasObras(resultado.obras.length);

    const busqueda = this.querySelector<HTMLInputElement>('[data-busqueda]');
    if (busqueda !== null && document.activeElement !== busqueda) {
      busqueda.value = this.#filtro.texto;
    }

    const orden = this.querySelector<HTMLSelectElement>('[data-orden]');
    if (orden !== null) orden.value = this.#filtro.orden;

    const mapa = this.querySelector('mapa-de-la-biblioteca');
    if (mapa instanceof MapaDeLaBiblioteca) {
      const { carpeta, capitulo } = this.#filtro.selecciones;
      const [pregunta = null] = capitulo;
      mapa.mostrar({
        encendidas: condicionesActivas(this.#filtro).length === 0 ? null : resultado.obras,
        porAnio: resultado.porAnio,
        anios: this.#filtro.anios,
        carpetas: carpeta,
        // Con dos preguntas a la vez no hay un capítulo del que hablar.
        pregunta: capitulo.length === 1 ? pregunta : null,
        obra: this.#obra,
      });
    }

    for (const faceta of FACETAS) {
      const seccion = this.querySelector<HTMLElement>(`.faceta[data-faceta="${faceta}"]`);
      if (seccion === null) continue;
      const opciones = indice.catalogo.opciones[faceta];
      const cuentas = resultado.recuentos[faceta];
      opciones.forEach((opcion, i) => {
        const recuento = cuentas[i];
        if (recuento === undefined) return;
        const claveSegura = CSS.escape(opcion.clave);
        const casilla = seccion.querySelector<HTMLInputElement>(`input[data-clave="${claveSegura}"]`);
        if (casilla !== null) casilla.checked = recuento.elegida;
        const etiqueta = casilla?.closest<HTMLElement>('.faceta__opcion');
        etiqueta?.toggleAttribute('data-vacia', !recuento.elegida && recuento.con === 0);
        const contador = seccion.querySelector<HTMLElement>(`[data-cuenta="${claveSegura}"]`);
        if (contador !== null) contador.textContent = cifra(recuento.quedarian);
      });
    }

    const activas = condicionesActivas(this.#filtro);
    const contadorFiltros = this.querySelector<HTMLElement>('[data-filtros-activos]');
    if (contadorFiltros !== null) {
      contadorFiltros.textContent =
        activas.length === 0 ? '' : activas.length === 1 ? '1 activo' : `${String(activas.length)} activos`;
      contadorFiltros.hidden = activas.length === 0;
    }

    const chips = this.querySelector<HTMLElement>('[data-chips]');
    if (chips !== null) {
      if (activas.length === 0) {
        chips.hidden = true;
        chips.replaceChildren();
      } else {
        const botones = activas.map((condicion) => {
          const boton = document.createElement('button');
          boton.type = 'button';
          boton.className = 'chip';
          const nombre =
            condicion.tipo === 'faceta'
              ? `${NOMBRE_DE_FACETA[condicion.faceta]} (${String(this.#filtro.selecciones[condicion.faceta].length)})`
              : etiquetaDeCondicion(condicion, this.#filtro);
          boton.textContent = `Quitar ${nombre} ×`;
          boton.addEventListener('click', () => {
            void this.#cambiar((actual) => quitar(actual, condicion), 'empujar');
          });
          return boton;
        });
        const limpiar = document.createElement('button');
        limpiar.type = 'button';
        limpiar.className = 'chip';
        limpiar.textContent = 'Limpiar todo';
        limpiar.addEventListener('click', () => {
          void this.#cambiar((actual) => ({ ...FILTRO_INICIAL, orden: actual.orden }), 'empujar');
        });
        chips.replaceChildren(...botones, limpiar);
        chips.hidden = false;
      }
    }

    const vacio = this.querySelector<HTMLElement>('[data-vacio]');
    const salidas = this.querySelector<HTMLElement>('[data-salidas]');
    if (vacio !== null && salidas !== null) {
      if (resultado.obras.length > 0) {
        vacio.hidden = true;
        salidas.replaceChildren();
      } else {
        const utiles = resultado.sinCadaCondicion.filter(({ quedarian }) => quedarian > 0);
        const botones = utiles.map(({ condicion, quedarian }) => {
          const boton = document.createElement('button');
          boton.type = 'button';
          boton.className = 'boton';
          boton.textContent = `Quitar ${etiquetaDeCondicion(condicion, this.#filtro)} (${cuantasObras(quedarian).toLowerCase()})`;
          boton.addEventListener('click', () => {
            void this.#cambiar((actual) => quitar(actual, condicion), 'empujar');
          });
          return boton;
        });
        if (botones.length === 0) {
          const limpiar = document.createElement('button');
          limpiar.type = 'button';
          limpiar.className = 'boton';
          limpiar.textContent = 'Limpiar todos los filtros';
          limpiar.addEventListener('click', () => {
            void this.#cambiar((actual) => ({ ...FILTRO_INICIAL, orden: actual.orden }), 'empujar');
          });
          botones.push(limpiar);
        }
        salidas.replaceChildren(...botones);
        vacio.hidden = false;
      }
    }
  }

  #mostrarAviso(texto: string): void {
    const aviso = this.querySelector<HTMLElement>('[data-aviso]');
    if (aviso === null) return;
    aviso.textContent = texto;
    aviso.hidden = false;
  }

  #ocultarAviso(): void {
    const aviso = this.querySelector<HTMLElement>('[data-aviso]');
    if (aviso === null) return;
    aviso.textContent = '';
    aviso.hidden = true;
  }
}

if (customElements.get('explorador-de-obras') === undefined) {
  customElements.define('explorador-de-obras', ExploradorDeObras);
}
