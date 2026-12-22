// El árbol rojinegro, el B-tree y el array ordenado de la mesa, escritos en C++ para grabar sus accesos. Los
// nodos y el array se piden al malloc de la máquina, así que también se comprueba dónde queda cada uno.
//
// Cada caso corre en su propio proceso, con el montón recién estrenado. La raíz y la cuenta viven en
// variables del programa: el motor supone que están en registros, y sus accesos no se comparan.
//
// El árbol rojinegro se compara además con `std::set`: después de cada operación, los dos tienen que tener
// los mismos nodos en las mismas direcciones, con los mismos colores y colgados igual.
#include <sys/wait.h>
#include <unistd.h>

#include <algorithm>
#include <cstddef>
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <set>

#include "marcas.hpp"

using u8 = std::uint8_t;
using u32 = std::uint32_t;
using u64 = std::uint64_t;

enum Estrategia : u8 { ROJINEGRO, B, ORDENADO };
enum Tipo : u8 { PONER, BUSCAR, QUITAR, RECORRER };

struct Operacion {
    u8 tipo;
    u32 clave;
};
struct Caso {
    u8 estrategia;
    u32 hijos;
    u32 primera;
    u32 cuantas;
};

#include "casos.hpp"  // CASOS, OPERACIONES

static u64 vistas[4096];  // las claves del recorrido, en orden
static u32 cuantas_vistas;
static u64 n;

static void* pedir(std::size_t bytes) {
    Pausa pausa;
    return std::malloc(bytes);
}
static void soltar(void* p) {
    Pausa pausa;
    std::free(p);
}

// ---------------------------------------------------------------------------------------- rojinegro
enum Lado : u8 { IZQ, DER };
static Lado otro(Lado l) { return l == IZQ ? DER : IZQ; }
constexpr u32 ROJO = 0, NEGRO = 1;

struct Nodo {
    volatile u32 color;
    Nodo* volatile padre;
    Nodo* volatile hijo[2];
    volatile u64 clave;
};
using DeLaBiblioteca = std::_Rb_tree_node<u64>;
static_assert(sizeof(Nodo) == 40 && sizeof(DeLaBiblioteca) == 40);
static_assert(offsetof(Nodo, padre) == offsetof(std::_Rb_tree_node_base, _M_parent));
static_assert(offsetof(Nodo, hijo) == offsetof(std::_Rb_tree_node_base, _M_left));
static_assert(offsetof(Nodo, clave) == 32 && std::_S_red == 0 && std::_S_black == 1);

static Nodo* raiz;

static void descolgar(Nodo* viejo, Nodo* padre, Nodo* nuevo) {
    if (!padre) {
        raiz = nuevo;
        return;
    }
    const Lado l = padre->hijo[IZQ] == viejo ? IZQ : DER;
    padre->hijo[l] = nuevo;
}
static Nodo* girar(Nodo* x, Lado l) {
    Nodo* const y = x->hijo[otro(l)];
    Nodo* const nieto = y->hijo[l];
    x->hijo[otro(l)] = nieto;
    if (nieto) nieto->padre = x;
    Nodo* const padre = x->padre;
    y->padre = padre;
    descolgar(x, padre, y);
    y->hijo[l] = x;
    x->padre = y;
    return y;
}
static void arreglar_al_poner(Nodo* x) {
    while (x != raiz) {
        Nodo* const p = x->padre;
        if (p->color != ROJO) return;
        Nodo* const a = p->padre;
        const Lado l = a->hijo[IZQ] == p ? IZQ : DER;
        Nodo* const tio = a->hijo[otro(l)];
        if (tio && tio->color == ROJO) {
            p->color = NEGRO;
            tio->color = NEGRO;
            a->color = ROJO;
            x = a;
            continue;
        }
        Nodo* arriba = p;
        if (p->hijo[otro(l)] == x) arriba = girar(p, l);
        arriba->color = NEGRO;
        a->color = ROJO;
        girar(a, otro(l));
        return;
    }
    x->color = NEGRO;
}
static bool rojo(Nodo* x) { return x && x->color == ROJO; }
static void arreglar_al_quitar(Nodo* x, Nodo* p) {
    while (p && (!x || x->color == NEGRO)) {
        const Lado l = p->hijo[IZQ] == x ? IZQ : DER;
        Nodo* h = p->hijo[otro(l)];
        if (h->color == ROJO) {
            h->color = NEGRO;
            p->color = ROJO;
            girar(p, l);
            h = p->hijo[otro(l)];
        }
        Nodo* const cerca = h->hijo[l];
        Nodo* const lejos = h->hijo[otro(l)];
        const bool lejos_rojo = rojo(lejos);
        if (!lejos_rojo && !rojo(cerca)) {
            h->color = ROJO;
            x = p;
            p = x->padre;
            continue;
        }
        if (!lejos_rojo) {
            cerca->color = NEGRO;
            h->color = ROJO;
            h = girar(h, otro(l));
        }
        h->color = p->color;
        p->color = NEGRO;
        h->hijo[otro(l)]->color = NEGRO;
        girar(p, l);
        return;
    }
    if (x) x->color = NEGRO;
}
static Nodo* el_menor(Nodo* x) {
    while (Nodo* const y = x->hijo[IZQ]) x = y;
    return x;
}
static void sacar(Nodo* z) {
    Nodo* const izq = z->hijo[IZQ];
    Nodo* const der = z->hijo[DER];
    Nodo* const padre = z->padre;
    u32 color = z->color;
    Nodo* sustituto = izq ? izq : der;
    Nodo* x = sustituto;
    Nodo* xp = padre;
    if (izq && der) {
        Nodo* const y = el_menor(der);
        x = y->hijo[DER];
        const u32 suyo = y->color;
        if (y == der) {
            xp = y;
        } else {
            xp = y->padre;
            if (x) x->padre = xp;
            xp->hijo[IZQ] = x;
            y->hijo[DER] = der;
            der->padre = y;
        }
        y->hijo[IZQ] = izq;
        izq->padre = y;
        y->padre = padre;
        y->color = color;
        color = suyo;
        sustituto = y;
    } else if (sustituto) {
        sustituto->padre = padre;
    }
    descolgar(z, padre, sustituto);
    soltar(z);
    --n;
    if (color == NEGRO) arreglar_al_quitar(x, xp);
}
static bool rojinegro(const Operacion& op) {
    if (op.tipo == RECORRER) {
        Nodo* x = raiz ? el_menor(raiz) : nullptr;
        while (x) {
            vistas[cuantas_vistas++] = x->clave;
            Nodo* y = x->hijo[DER];
            if (y) {
                x = el_menor(y);
                continue;
            }
            y = x->padre;
            while (y && y->hijo[DER] == x) {
                x = y;
                y = y->padre;
            }
            x = y;
        }
        return true;
    }
    Nodo* candidato = nullptr;
    Nodo* ultimo = nullptr;
    Lado l = IZQ;
    for (Nodo* x = raiz; x;) {
        l = x->clave < op.clave ? DER : IZQ;
        Nodo* const y = x->hijo[l];
        if (l == IZQ) candidato = x;
        ultimo = x;
        x = y;
    }
    const bool esta = candidato && candidato->clave == op.clave;
    if (op.tipo == BUSCAR) return esta;
    if (op.tipo == QUITAR) {
        if (esta) sacar(candidato);
        return esta;
    }
    if (esta) return false;
    Nodo* const nuevo = static_cast<Nodo*>(pedir(sizeof(Nodo)));
    nuevo->clave = op.clave;
    nuevo->padre = ultimo;
    nuevo->hijo[IZQ] = nullptr;
    nuevo->hijo[DER] = nullptr;
    nuevo->color = ROJO;
    if (ultimo)
        ultimo->hijo[l] = nuevo;
    else
        raiz = nuevo;
    ++n;
    arreglar_al_poner(nuevo);
    return true;
}

// ------------------------------------------------------------------------------------------- B-tree
// Un nodo: cuántas claves tiene (4 bytes), si es hoja (4), las claves y los hijos.
alignas(64) static u8 reserva[1 << 20];
static u8* siguiente_hueco;
static u8* libres[4096];
static u32 cuantos_libres;
static u32 H;  // hijos por nodo
static u8* raiz_b;

static volatile u32& cuenta(u8* p) { return *reinterpret_cast<volatile u32*>(p); }
static volatile u32& hoja(u8* p) { return *reinterpret_cast<volatile u32*>(p + 4); }
static volatile u64& clave(u8* p, u32 i) { return reinterpret_cast<volatile u64*>(p)[1 + i]; }
static u8* volatile& hijo(u8* p, u32 i) { return reinterpret_cast<u8* volatile*>(p)[H + i]; }

static u8* tomar() {
    Pausa pausa;
    if (cuantos_libres) return libres[--cuantos_libres];
    u8* const p = siguiente_hueco;
    siguiente_hueco += 16 * H;
    return p;
}
static void dejar(u8* p) {
    Pausa pausa;
    libres[cuantos_libres++] = p;
}
static u8* estrenar(bool es_hoja) {
    u8* const p = tomar();
    hoja(p) = es_hoja;
    return p;
}
static void abrir_claves(u8* p, u32 i, u32 k) {
    for (; k > i; --k) clave(p, k) = clave(p, k - 1);
}
static void cerrar_claves(u8* p, u32 i, u32 k) {
    for (; i + 1 < k; ++i) clave(p, i) = clave(p, i + 1);
}
static void abrir_hijos(u8* p, u32 i, u32 k) {
    for (++k; k > i; --k) hijo(p, k) = hijo(p, k - 1);
}
static void cerrar_hijos(u8* p, u32 i, u32 k) {
    for (; i < k; ++i) hijo(p, i) = hijo(p, i + 1);
}

struct Parada {
    u8* nodo;
    u32 orden;
};
static Parada camino[32];

// Parte el nodo lleno de `camino[nivel]` y dice en cuál de las dos mitades sigue el sitio.
static Parada partir(int nivel) {
    const auto [p, orden] = camino[nivel];
    Parada arriba;
    if (nivel == 0) {
        u8* const nueva = estrenar(false);
        cuenta(nueva) = 0;
        hijo(nueva, 0) = p;
        raiz_b = nueva;
        arriba = {nueva, 0};
    } else {
        arriba = cuenta(camino[nivel - 1].nodo) == H - 1 ? partir(nivel - 1) : camino[nivel - 1];
    }
    const u32 lleno = H - 1, medio = H / 2 - 1;
    const bool es_hoja = hoja(p);
    u8* const q = estrenar(es_hoja);
    for (u32 i = medio + 1; i < lleno; ++i) clave(q, i - medio - 1) = clave(p, i);
    if (!es_hoja)
        for (u32 i = medio + 1; i <= lleno; ++i) hijo(q, i - medio - 1) = hijo(p, i);
    cuenta(q) = lleno - medio - 1;
    const u64 sube = clave(p, medio);
    cuenta(p) = medio;
    const u32 k = cuenta(arriba.nodo);
    abrir_claves(arriba.nodo, arriba.orden, k);
    abrir_hijos(arriba.nodo, arriba.orden + 1, k);
    clave(arriba.nodo, arriba.orden) = sube;
    hijo(arriba.nodo, arriba.orden + 1) = q;
    cuenta(arriba.nodo) = k + 1;
    return orden <= medio ? Parada{p, orden} : Parada{q, orden - medio - 1};
}
static void prestar(u8* padre, u32 orden, u8* p, u8* h, bool de_la_izquierda) {
    const u32 k = cuenta(p);
    const u32 suyas = cuenta(h);
    const bool es_hoja = hoja(p);
    const u32 separa = de_la_izquierda ? orden - 1 : orden;
    const u64 baja = clave(padre, separa);
    const u64 sube = clave(h, de_la_izquierda ? suyas - 1 : 0);
    if (de_la_izquierda) {
        abrir_claves(p, 0, k);
        clave(p, 0) = baja;
        if (!es_hoja) {
            abrir_hijos(p, 0, k);
            hijo(p, 0) = hijo(h, suyas);
        }
    } else {
        clave(p, k) = baja;
        if (!es_hoja) hijo(p, k + 1) = hijo(h, 0);
        cerrar_claves(h, 0, suyas);
        if (!es_hoja) cerrar_hijos(h, 0, suyas);
    }
    clave(padre, separa) = sube;
    cuenta(p) = k + 1;
    cuenta(h) = suyas - 1;
}
static u32 fundir(u8* padre, u32 separa, u8* p, u8* q) {
    const u32 k = cuenta(p);
    const u32 suyas = cuenta(q);
    const bool es_hoja = hoja(p);
    clave(p, k) = clave(padre, separa);
    for (u32 i = 0; i < suyas; ++i) clave(p, k + 1 + i) = clave(q, i);
    if (!es_hoja)
        for (u32 i = 0; i <= suyas; ++i) hijo(p, k + 1 + i) = hijo(q, i);
    cuenta(p) = k + 1 + suyas;
    const u32 del_padre = cuenta(padre);
    cerrar_claves(padre, separa, del_padre);
    cerrar_hijos(padre, separa + 1, del_padre);
    cuenta(padre) = del_padre - 1;
    dejar(q);
    return del_padre - 1;
}
static void rellenar(int nivel, u32 quedan) {
    const u32 minimo = H / 2 - 1;
    for (; nivel > 0; --nivel) {
        if (quedan >= minimo) return;
        const auto [padre, orden] = camino[nivel - 1];
        u8* const p = camino[nivel].nodo;
        u8* const izq = orden > 0 ? hijo(padre, orden - 1) : nullptr;
        if (izq && cuenta(izq) > minimo) return prestar(padre, orden, p, izq, true);
        u8* const der = orden < cuenta(padre) ? hijo(padre, orden + 1) : nullptr;
        if (der && cuenta(der) > minimo) return prestar(padre, orden, p, der, false);
        quedan = izq ? fundir(padre, orden - 1, izq, p) : fundir(padre, orden, p, der);
    }
    if (quedan) return;
    u8* const vieja = raiz_b;
    raiz_b = hoja(vieja) ? nullptr : hijo(vieja, 0);
    dejar(vieja);
}
static void recorrer_b(u8* p) {
    const u32 k = cuenta(p);
    if (hoja(p)) {
        for (u32 i = 0; i < k; ++i) vistas[cuantas_vistas++] = clave(p, i);
        return;
    }
    for (u32 i = 0; i <= k; ++i) {
        recorrer_b(hijo(p, i));
        if (i < k) vistas[cuantas_vistas++] = clave(p, i);
    }
}
static bool con_b(const Operacion& op) {
    if (op.tipo == RECORRER) {
        if (raiz_b) recorrer_b(raiz_b);
        return true;
    }
    int nivel = -1;
    bool esta = false;
    for (u8* p = raiz_b; p;) {
        const u32 k = cuenta(p);
        u32 i = 0;
        for (; i < k; ++i) {
            const u64 suya = clave(p, i);
            if (suya < op.clave) continue;
            esta = suya == op.clave;
            break;
        }
        camino[++nivel] = {p, i};
        if (esta || hoja(p)) break;
        p = hijo(p, i);
    }
    if (op.tipo == BUSCAR) return esta;
    if (op.tipo == PONER) {
        if (esta) return false;
        ++n;
        if (nivel < 0) {
            raiz_b = estrenar(true);
            clave(raiz_b, 0) = op.clave;
            cuenta(raiz_b) = 1;
            return true;
        }
        const Parada sitio = cuenta(camino[nivel].nodo) == H - 1 ? partir(nivel) : camino[nivel];
        const u32 k = cuenta(sitio.nodo);
        abrir_claves(sitio.nodo, sitio.orden, k);
        clave(sitio.nodo, sitio.orden) = op.clave;
        cuenta(sitio.nodo) = k + 1;
        return true;
    }
    if (!esta) return false;
    --n;
    const auto [dentro, orden] = camino[nivel];
    if (!hoja(dentro)) {
        u8* p = hijo(dentro, orden);
        u32 k = cuenta(p);
        while (!hoja(p)) {
            camino[++nivel] = {p, k};
            p = hijo(p, k);
            k = cuenta(p);
        }
        clave(dentro, orden) = clave(p, k - 1);
        camino[++nivel] = {p, k - 1};
    }
    const auto [p, i] = camino[nivel];
    const u32 k = cuenta(p);
    cerrar_claves(p, i, k);
    cuenta(p) = k - 1;
    rellenar(nivel, k - 1);
    return true;
}

// ----------------------------------------------------------------------------------- array ordenado
static volatile u64* casillas;
static u32 capacidad;

static bool ordenado(const Operacion& op) {
    const u32 k = n;
    if (op.tipo == RECORRER) {
        for (u32 i = 0; i < k; ++i) vistas[cuantas_vistas++] = casillas[i];
        return true;
    }
    u32 desde = 0, hasta = k;
    while (desde < hasta) {
        const u32 medio = (desde + hasta) / 2;
        if (casillas[medio] < op.clave)
            desde = medio + 1;
        else
            hasta = medio;
    }
    const bool esta = desde < k && casillas[desde] == op.clave;
    if (op.tipo == BUSCAR) return esta;
    if (op.tipo == QUITAR) {
        if (!esta) return false;
        for (u32 i = desde; i + 1 < k; ++i) casillas[i] = casillas[i + 1];
        n = k - 1;
        return true;
    }
    if (esta) return false;
    if (k == capacidad) {
        capacidad = std::max(8u, 2 * capacidad);
        volatile u64* const nuevas = static_cast<u64*>(pedir(capacidad * 8));
        for (u32 i = 0; i < k; ++i) nuevas[i] = casillas[i];
        if (casillas) soltar(const_cast<u64*>(casillas));
        casillas = nuevas;
    }
    for (u32 i = k; i > desde; --i) casillas[i] = casillas[i - 1];
    casillas[desde] = op.clave;
    n = k + 1;
    return true;
}

// ---------------------------------------------------------------------------------------------------
static const char* origen;

static void preparar_el_monton() {
    // La caché del hilo se crea con la primera liberación: véase pruebas/lab08/asignador.
    void* volatile antes = std::malloc(700);
    std::free(antes);
    antes = std::malloc(700);
    // El arranque de un programa estático deja huecos libres de varios tamaños. Se gastan todos.
    void* volatile ultimo = antes;
    for (std::size_t bytes = 24; bytes <= 1032; bytes += 16) {
        for (bool hueco = true; hueco;) {
            void* volatile trozo = std::malloc(bytes);
            hueco = trozo < ultimo;
            if (!hueco) ultimo = trozo;
        }
    }
    // Un trozo grande no cabe en la caché del hilo: al devolverlo se junta con la cima, y lo siguiente que
    // se pida quedará donde estaba él.
    void* volatile sonda = std::malloc(5000);
    origen = static_cast<char*>(sonda);
    std::free(sonda);
}

static char texto[1 << 20];
static int largo;

static void escribir(const char* formato, auto valor) {
    largo += std::snprintf(texto + largo, sizeof texto - largo, formato, valor);
}
static void entregar() {
    texto[largo++] = '\n';
    for (int hechos = 0; hechos < largo;) {
        const auto van = write(1, texto + hechos, largo - hechos);
        if (van <= 0) _exit(1);
        hechos += van;
    }
}

// La forma de un árbol rojinegro: dónde está cada nodo, de qué color es, qué guarda y de quién cuelga.
static u64 forma(const Nodo* x, const Nodo* padre, u64 h = 0xcbf29ce484222325) {
    const auto mezclar = [&h](u64 valor) { h = (h ^ valor) * 0x100000001b3; };
    if (!x) {
        mezclar(1);
        return h;
    }
    if (x->padre != padre) return 0;
    mezclar(reinterpret_cast<const char*>(x) - origen);
    mezclar(x->color);
    mezclar(x->clave);
    return forma(x->hijo[DER], x, forma(x->hijo[IZQ], x, h));
}

static void hacer(const Caso& caso) {
    preparar_el_monton();
    H = caso.hijos;
    siguiente_hueco = reserva;
    escribir("%lu", reinterpret_cast<unsigned long>(caso.estrategia == B ? reinterpret_cast<char*>(reserva) : origen));
    u64 formas = 0;
    for (u32 k = caso.primera; k < caso.primera + caso.cuantas; ++k) {
        const Operacion& op = OPERACIONES[k];
        cuantas_vistas = 0;
        bool r;
        {
            Medida medida;
            r = caso.estrategia == ROJINEGRO ? rojinegro(op) : caso.estrategia == B ? con_b(op) : ordenado(op);
        }
        escribir(" %d", r);
        if (op.tipo == RECORRER)
            for (u32 i = 0; i < cuantas_vistas; ++i) escribir(",%lu", static_cast<unsigned long>(vistas[i]));
        formas = formas * 31 + forma(raiz, nullptr);
    }
    escribir(" %lu", static_cast<unsigned long>(formas));
    entregar();
}

// Las mismas operaciones con `std::set`. La forma se lee de sus nodos, que tienen los campos en el mismo sitio.
static void hacer_con_set(const Caso& caso) {
    preparar_el_monton();
    std::set<u64> claves;
    u64 formas = 0;
    for (u32 k = caso.primera; k < caso.primera + caso.cuantas; ++k) {
        const Operacion& op = OPERACIONES[k];
        if (op.tipo == PONER) claves.insert(op.clave);
        if (op.tipo == QUITAR) claves.erase(op.clave);
        // El padre de la raíz es la cabecera de la biblioteca, que está dentro del propio `std::set`.
        const auto* const cabeza = claves.end()._M_node;
        const auto* const arriba = reinterpret_cast<const Nodo*>(cabeza->_M_parent);
        formas = formas * 31 + forma(arriba, arriba ? reinterpret_cast<const Nodo*>(cabeza) : nullptr);
    }
    escribir("set %lu", static_cast<unsigned long>(formas));
    entregar();
}

int main() {
    for (const Caso& caso : CASOS) {
        for (const auto trabajo : {hacer, hacer_con_set}) {
            if (trabajo == hacer_con_set && caso.estrategia != ROJINEGRO) continue;
            const pid_t hijo = fork();
            if (hijo == 0) {
                trabajo(caso);
                _exit(0);
            }
            int estado = 0;
            waitpid(hijo, &estado, 0);
            if (estado != 0) return 1;
        }
    }
}
