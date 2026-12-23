// Las cuatro tablas de la mesa, escritas en C++ para grabar sus accesos. Piden su memoria al malloc de la
// máquina, así que también se comprueba dónde queda cada nodo.
//
// Cada caso corre en su propio proceso, con el montón recién estrenado. La cabecera de la tabla vive en
// variables del programa: el motor supone que está en registros, y sus accesos no se comparan.
#include <emmintrin.h>
#include <sys/wait.h>
#include <unistd.h>

#include <algorithm>
#include <cstdint>
#include <cstdio>
#include <cstdlib>

#include "marcas.hpp"

using u8 = std::uint8_t;
using u32 = std::uint32_t;
using u64 = std::uint64_t;

enum Estrategia : u8 { LISTAS, LINEAL, ROBIN_HOOD, CONTROL };
enum Borrado : u8 { LAPIDAS, DESPLAZAR, A_LO_BRUTO };
enum Tipo : u8 { PONER, BUSCAR, QUITAR };

struct Operacion {
    u8 tipo;
    u32 clave;
};
struct Caso {
    u8 estrategia;
    u8 borrado;
    u8 de_un_vistazo;
    u8 bits;
    u8 usado;
    u32 capacidad;
    u32 decimas;  // carga máxima en décimas de tanto por ciento: 875 es siete de cada ocho
    u32 semilla;
    u32 primera;
    u32 cuantas;
};

#include "casos.hpp"  // CASOS, OPERACIONES, MAXIMO_DE_OPERACIONES

constexpr u64 VACIA = 0xffffffff, LAPIDA = 0xfffffffe;
constexpr u8 CTRL_VACIA = 0x80, CTRL_LAPIDA = 0xfe;

struct Nodo {
    Nodo* volatile siguiente;
    volatile u64 clave;
};

static Caso forma;
static u32 capacidad;
static u32 n;
static u32 libres;
static volatile u64* casillas;      // o los cubos, si hay listas
static volatile u8* control;

static u32 mezclar(u32 x) {
    x = (x ^ (x >> 16)) * 0x7feb352du;
    x = (x ^ (x >> 15)) * 0x846ca68bu;
    return x ^ (x >> 16);
}
static u32 huella(u32 clave) { return mezclar(clave ^ forma.semilla); }
static u32 sitio(u32 clave, u32 cap) {
    return forma.estrategia == CONTROL ? (huella(clave) >> 7) & (cap / 16 - 1) : huella(clave) & (cap - 1);
}
static u8 etiqueta(u32 clave) { return huella(clave) & ((1u << forma.bits) - 1); }
static u32 distancia(u32 clave, u32 cap, u32 casilla) { return (casilla - sitio(clave, cap)) & (cap - 1); }
static u32 maximo(u32 cap) {
    u32 caben = cap * forma.decimas / 1000;
    if (forma.estrategia != LISTAS) caben = std::min(caben, cap - 1);
    return std::max(1u, caben);
}

static void* pedir(std::size_t bytes) {
    Pausa pausa;
    return std::malloc(bytes);
}
static void soltar(void* p) {
    Pausa pausa;
    std::free(p);
}

static void estrenar(u32 cap) {
    capacidad = cap;
    libres = maximo(cap);
    if (forma.estrategia == CONTROL) {
        control = static_cast<u8*>(pedir(cap * 9));
        casillas = reinterpret_cast<volatile u64*>(const_cast<u8*>(control) + cap);
        for (u32 g = 0; g < cap; g += 16)
            *reinterpret_cast<volatile __m128i*>(control + g) = _mm_set1_epi8(static_cast<char>(CTRL_VACIA));
        return;
    }
    casillas = static_cast<u64*>(pedir(cap * 8));
    for (u32 i = 0; i < cap; ++i) casillas[i] = forma.estrategia == LISTAS ? 0 : VACIA;
}

static bool basta_limpiar() { return 2 * (n + 1) <= maximo(capacidad); }

// ------------------------------------------------------------------------------------------- listas
static Nodo* al_nodo(u64 p) { return reinterpret_cast<Nodo*>(p); }
static u64 al_numero(Nodo* p) { return reinterpret_cast<u64>(p); }

static void crecer_listas() {
    volatile u64* const viejos = casillas;
    const u32 antes = capacidad;
    estrenar(2 * antes);
    for (u32 c = 0; c < antes; ++c) {
        for (Nodo* p = al_nodo(viejos[c]); p;) {
            const u32 clave = p->clave;
            Nodo* const siguiente = p->siguiente;
            volatile u64& destino = casillas[sitio(clave, capacidad)];
            p->siguiente = al_nodo(destino);
            destino = al_numero(p);
            --libres;
            p = siguiente;
        }
    }
    soltar(const_cast<u64*>(viejos));
}

static bool listas(const Operacion& op) {
    volatile u64* enlace = &casillas[sitio(op.clave, capacidad)];
    Nodo* p = al_nodo(*enlace);
    while (p && p->clave != op.clave) {
        enlace = reinterpret_cast<volatile u64*>(&p->siguiente);
        p = p->siguiente;
    }
    if (op.tipo == BUSCAR) return p;
    if (op.tipo == PONER) {
        if (p) return false;
        if (n >= maximo(capacidad)) crecer_listas();
        volatile u64& cubo = casillas[sitio(op.clave, capacidad)];
        Nodo* const nuevo = static_cast<Nodo*>(pedir(sizeof(Nodo)));
        nuevo->siguiente = al_nodo(cubo);
        nuevo->clave = op.clave;
        cubo = al_numero(nuevo);
        ++n, --libres;
        return true;
    }
    if (!p) return false;
    *enlace = al_numero(p->siguiente);
    soltar(p);
    --n, ++libres;
    return true;
}

// ---------------------------------------------------------------------- sondeo lineal y Robin Hood
static bool para(u64 contenido, u32 clave, u32 i) {
    if (contenido == clave || contenido == VACIA) return true;
    return forma.estrategia == ROBIN_HOOD && distancia(contenido, capacidad, i) < distancia(clave, capacidad, i);
}
static u32 sig(u32 i) { return (i + 1) & (capacidad - 1); }

static void colocar(u64 lleva, u32 i, u64 habia) {
    casillas[i] = lleva;
    while (habia != VACIA) {
        lleva = habia;
        do {
            i = sig(i);
            habia = casillas[i];
        } while (!para(habia, lleva, i));
        casillas[i] = lleva;
    }
}
static void crecer_sondeo() {
    volatile u64* const viejas = casillas;
    const u32 antes = capacidad;
    estrenar(basta_limpiar() ? antes : std::min(256u, 2 * antes));
    for (u32 c = 0; c < antes; ++c) {
        const u64 clave = viejas[c];
        if (clave >= LAPIDA) continue;
        u32 i = sitio(clave, capacidad);
        u64 habia;
        while (!para(habia = casillas[i], clave, i)) i = sig(i);
        colocar(clave, i, habia);
        --libres;
    }
    soltar(const_cast<u64*>(viejas));
}

static bool sondeo(const Operacion& op) {
    const u32 clave = op.clave;
    u32 i = sitio(clave, capacidad);
    u32 lapida = ~0u;
    u64 habia;
    while (!para(habia = casillas[i], clave, i)) {
        if (habia == LAPIDA && lapida == ~0u) lapida = i;
        i = sig(i);
    }
    const bool esta = habia == clave;
    if (op.tipo == BUSCAR) return esta;
    if (op.tipo == PONER) {
        if (esta) return false;
        ++n;
        if (lapida != ~0u) {
            casillas[lapida] = clave;
            return true;
        }
        if (libres == 0) {
            --n;
            crecer_sondeo();
            ++n;
            i = sitio(clave, capacidad);
            while (!para(habia = casillas[i], clave, i)) i = sig(i);
        }
        colocar(clave, i, habia);
        --libres;
        return true;
    }
    if (!esta) return false;
    --n;
    if (forma.borrado != DESPLAZAR) {
        casillas[i] = forma.borrado == LAPIDAS ? LAPIDA : VACIA;
        libres += forma.borrado != LAPIDAS;
        return true;
    }
    ++libres;
    u32 hueco = i;
    for (u32 j = sig(i);; j = sig(j)) {
        const u64 otra = casillas[j];
        if (otra == VACIA) break;
        const u32 lejos = distancia(otra, capacidad, j);
        if (forma.estrategia == ROBIN_HOOD && lejos == 0) break;
        if (lejos >= ((j - hueco) & (capacidad - 1))) {
            casillas[hueco] = otra;
            hueco = j;
        }
    }
    casillas[hueco] = VACIA;
    return true;
}

// ---------------------------------------------------------------------------------- bytes de control
struct Grupo {
    alignas(16) u8 bytes[16];
    u32 de(u8 byte) const {
        return _mm_movemask_epi8(_mm_cmpeq_epi8(_mm_load_si128(reinterpret_cast<const __m128i*>(bytes)),
                                                _mm_set1_epi8(static_cast<char>(byte))));
    }
    u32 sin_clave() const {  // el bit alto de cada byte
        return _mm_movemask_epi8(_mm_load_si128(reinterpret_cast<const __m128i*>(bytes)));
    }
};
static Grupo leer_grupo(volatile u8* desde) {
    Grupo g;
    if (forma.de_un_vistazo) {
        _mm_store_si128(reinterpret_cast<__m128i*>(g.bytes), *reinterpret_cast<volatile __m128i*>(desde));
    } else {
        for (u32 i = 0; i < 16; ++i) g.bytes[i] = desde[i];
    }
    return g;
}
static u32 hueco_en_control(u32 clave) {
    const u32 mascara = capacidad / 16 - 1;
    u32 g = sitio(clave, capacidad);
    for (u32 vuelta = 1;; g = (g + vuelta++) & mascara)
        if (const u32 sin = leer_grupo(control + 16 * g).sin_clave()) return 16 * g + __builtin_ctz(sin);
}
static void escribir(u32 i, u32 clave) {
    control[i] = etiqueta(clave);
    casillas[i] = clave;
}
static void crecer_control() {
    volatile u8* const viejo = control;
    volatile u64* const viejas = casillas;
    const u32 antes = capacidad;
    estrenar(basta_limpiar() ? antes : std::min(256u, 2 * antes));
    for (u32 g = 0; g < antes; g += 16) {
        const Grupo grupo = leer_grupo(viejo + g);
        for (u32 llenas = ~grupo.sin_clave() & 0xffff; llenas; llenas &= llenas - 1) {
            const u32 clave = viejas[g + __builtin_ctz(llenas)];
            escribir(hueco_en_control(clave), clave);
            --libres;
        }
    }
    soltar(const_cast<u8*>(viejo));
}

static bool con_control(const Operacion& op) {
    const u32 clave = op.clave;
    const u32 mascara = capacidad / 16 - 1;
    u32 hueco = ~0u;
    u8 habia = 0;
    u32 g = sitio(clave, capacidad);
    for (u32 vuelta = 1;; g = (g + vuelta++) & mascara) {
        const Grupo grupo = leer_grupo(control + 16 * g);
        const bool hay_vacia = grupo.de(CTRL_VACIA);
        for (u32 quedan = grupo.de(etiqueta(clave)); quedan; quedan &= quedan - 1) {
            const u32 i = 16 * g + __builtin_ctz(quedan);
            if (casillas[i] != clave) continue;
            if (op.tipo == BUSCAR) return true;
            if (op.tipo == PONER) return false;
            const bool vacia = hay_vacia || forma.borrado == A_LO_BRUTO;
            control[i] = vacia ? CTRL_VACIA : CTRL_LAPIDA;
            --n;
            libres += vacia;
            return true;
        }
        if (const u32 sin = grupo.sin_clave(); sin && hueco == ~0u) {
            hueco = 16 * g + __builtin_ctz(sin);
            habia = grupo.bytes[hueco % 16];
        }
        if (hay_vacia) break;
    }
    if (op.tipo != PONER) return false;
    if (habia == CTRL_VACIA && libres == 0) {
        crecer_control();
        hueco = hueco_en_control(clave);
    }
    escribir(hueco, clave);
    ++n;
    libres -= habia == CTRL_VACIA;
    return true;
}

// ---------------------------------------------------------------------------------------------------
// 48 nodos pedidos y dos de cada tres devueltos en desorden, igual que hace el motor.
static void usar_el_monton() {
    static void* nodos[48];
    static u32 orden[48];
    for (void*& nodo : nodos) nodo = std::malloc(sizeof(Nodo));
    for (u32 k = 0; k < 48; ++k) orden[k] = k;
    std::sort(orden, orden + 48, [](u32 a, u32 b) { return mezclar(a) < mezclar(b); });
    for (const u32 k : orden)
        if (mezclar(k) % 3 != 0) std::free(nodos[k]);
}

static void hacer(const Caso& caso) {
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
    const char* const origen = static_cast<char*>(sonda);
    std::free(sonda);

    forma = caso;
    if (caso.usado) usar_el_monton();
    estrenar(caso.capacidad);
    static char texto[MAXIMO_DE_OPERACIONES + 32];
    int largo = std::snprintf(texto, sizeof texto, "%lu ", reinterpret_cast<unsigned long>(origen));
    for (u32 k = caso.primera; k < caso.primera + caso.cuantas; ++k) {
        const Operacion& op = OPERACIONES[k];
        bool r;
        {
            Medida medida;
            r = caso.estrategia == LISTAS ? listas(op) : caso.estrategia == CONTROL ? con_control(op) : sondeo(op);
        }
        texto[largo++] = r ? '1' : '0';
    }
    texto[largo++] = '\n';
    if (write(1, texto, largo) != largo) _exit(1);
}

int main() {
    for (const Caso& caso : CASOS) {
        const pid_t hijo = fork();
        if (hijo == 0) {
            hacer(caso);
            _exit(0);
        }
        int estado = 0;
        waitpid(hijo, &estado, 0);
        if (estado != 0) return 1;
    }
}
