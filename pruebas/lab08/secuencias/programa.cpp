// `std::vector` y `std::list` de la biblioteca de GCC, haciendo lo mismo que el motor de la mesa para grabar sus
// accesos. Los bloques y los nodos los da el malloc de la máquina, así que también se comprueba dónde caen.
//
// `std::vector` dobla cuando se llena. Para los otros dos crecimientos hay un vector escrito aquí, que hace lo
// mismo en el mismo orden y solo cambia en cuánto pide.
//
// Cada caso corre en su propio proceso, con el montón recién estrenado. La suma, los iteradores y el puntero
// guardado son variables del programa: el motor supone que están en registros, y sus accesos no se comparan.
#include <sys/wait.h>
#include <unistd.h>

#include <algorithm>
#include <cstddef>
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <iterator>
#include <list>
#include <new>
#include <utility>
#include <vector>

#include "marcas.hpp"
#include "monton.hpp"

using u8 = std::uint8_t;
using u32 = std::uint32_t;

enum Estrategia : u8 { VECTOR, LISTA };
enum Crecimiento : u8 { DOBLE, MEDIO, SUMANDO };
enum Tipo : u8 { ANADIR, METER, METER_AQUI, QUITAR, RECORRER, APUNTAR, SEGUIR };

struct Operacion {
    u8 tipo;
    long valor;
    u32 numero;  // cuántos se añaden, o la posición
};
struct Caso {
    u8 estrategia, crecimiento;
    bool barajada;
    u32 reserva, primer_valor, n, primera, cuantas;
};

#include "casos.hpp"  // CASOS, VALORES, CREACION, OPERACIONES

// Entre estas dos marcas está lo que hace una copia: se comparan los bytes y no el orden. GCC pone `memcpy` donde
// ve que los dos bloques no se pisan, y `memmove` donde podrían.
extern "C" {
volatile u32 copia_empieza, copia_acaba;
void* __real_memmove(void*, const void*, std::size_t);
void* __real_memcpy(void*, const void*, std::size_t);
void* __wrap_memmove(void* a, const void* de, std::size_t bytes) {
    copia_empieza = 1;
    void* const r = __real_memmove(a, de, bytes);
    copia_acaba = 1;
    return r;
}
void* __wrap_memcpy(void* a, const void* de, std::size_t bytes) {
    copia_empieza = 1;
    void* const r = __real_memcpy(a, de, bytes);
    copia_acaba = 1;
    return r;
}
}

[[gnu::noipa]] void* operator new(std::size_t bytes) {
    Pausa pausa;
    return std::malloc(bytes);
}
[[gnu::noipa]] void operator delete(void* p) noexcept {
    Pausa pausa;
    std::free(p);
}
[[gnu::noipa]] void operator delete(void* p, std::size_t) noexcept {
    Pausa pausa;
    std::free(p);
}

// ------------------------------------------------------------- un vector que no crece como el de GCC
struct Otro {
    using iterator = long*;
    long *inicio = nullptr, *fin = nullptr, *tope = nullptr;
    static inline u8 crecimiento = MEDIO;

    long* begin() { return inicio; }
    long* end() { return fin; }
    static long* copiar(const long* de, const long* hasta, long* a) {
        const std::ptrdiff_t n = hasta - de;
        if (n > 1)
            __builtin_memmove(a, de, n * sizeof(long));
        else if (n == 1)
            *a = *de;
        return a + n;
    }
    // `acaba` es donde acaban los números y también el bloque: está lleno.
    [[gnu::always_inline]] void mudarse(long* viejo, long* donde, long* acaba, long x) {
        const std::size_t cabian = acaba - viejo;
        const std::size_t caben = crecimiento == MEDIO ? std::max(cabian + 1, cabian + cabian / 2) : cabian + 16;
        long* const nuevo = static_cast<long*>(::operator new(caben * sizeof(long)));
        nuevo[donde - viejo] = x;
        long* const hueco = copiar(viejo, donde, nuevo);
        long* const final = copiar(donde, acaba, hueco + 1);
        if (viejo != nullptr) ::operator delete(viejo);
        // Sin esto el compilador guarda los tres punteros en el orden que quiere.
        inicio = nuevo;
        asm volatile("" ::: "memory");
        fin = final;
        asm volatile("" ::: "memory");
        tope = nuevo + caben;
    }
    void push_back(long x) {
        long* const p = fin;
        if (p != tope) {
            *p = x;
            fin = p + 1;
        } else {
            mudarse(inicio, p, p, x);
        }
    }
    void reserve(std::size_t n) {
        if (n == 0) return;
        inicio = fin = static_cast<long*>(::operator new(n * sizeof(long)));
        tope = inicio + n;
    }
};

using Vector = std::vector<long>;
using Lista = std::list<long>;
alignas(64) static Vector vector;
alignas(64) static Otro otro;
alignas(64) static Lista lista;
static_assert(sizeof(Vector) == 24 && sizeof(Otro) == 24 && sizeof(Lista) == 24);

static const long* puntero = nullptr;
static Vector::iterator en_el_vector;
static Lista::iterator en_la_lista;

// ------------------------------------------------------------------- lo mismo para los dos primeros
template <class V>
[[gnu::noipa, gnu::flatten]] static void anadir(V& v, long x) {
    v.push_back(x);
}
template <class S>
[[gnu::noipa, gnu::flatten]] static long recorrer(const S& s) {
    long suma = 0;
    for (const long x : s) suma += x;
    return suma;
}
[[gnu::noipa, gnu::flatten]] static long recorrer(const Otro& v) {
    long suma = 0;
    for (const long *p = v.inicio, *const fin = v.fin; p != fin; ++p) suma += *p;
    return suma;
}
template <class S>
[[gnu::noipa, gnu::flatten]] static void meter(S& s, u32 k, long x) {
    s.insert(std::next(s.begin(), k), x);
}
template <class S>
[[gnu::noipa, gnu::flatten]] static void quitar(S& s, u32 k) {
    s.erase(std::next(s.begin(), k));
}
template <class S, class I>
[[gnu::noipa, gnu::flatten]] static void apuntar(S& s, u32 k, I& guardado) {
    const auto donde = std::next(s.begin(), k);
    guardado = donde;
    puntero = std::addressof(*donde);
}
[[gnu::noipa, gnu::flatten]] static long seguir(const long* p) { return *p; }

// Mete delante del guardado, que sigue señalando al mismo número. `insert` devuelve dónde ha quedado el nuevo.
[[gnu::noipa, gnu::flatten]] static void meter_aqui(Vector& v, Vector::iterator& guardado, long x) {
    guardado = v.insert(guardado, x) + 1;
    puntero = std::addressof(*guardado);
}
[[gnu::noipa, gnu::flatten]] static void meter_aqui(Lista& l, Lista::iterator& guardado, long x) { l.insert(guardado, x); }

// `Otro` no tiene `insert` ni `erase`: se escriben aquí, con los mismos accesos que los de GCC.
[[gnu::noipa, gnu::flatten]] static void meter(Otro& v, u32 k, long x) {
    long *const inicio = v.inicio, *const donde = inicio + k, *const p = v.fin;
    if (p == v.tope) {
        v.mudarse(inicio, donde, p, x);
        return;
    }
    if (donde == p) {
        *p = x;
        v.fin = p + 1;
        return;
    }
    *p = p[-1];
    v.fin = p + 1;
    const std::ptrdiff_t n = p - 1 - donde;
    if (n > 1)
        __builtin_memmove(donde + 1, donde, n * sizeof(long));
    else if (n == 1)
        donde[1] = *donde;
    *donde = x;
}

static long hacer(const Caso& caso, const Operacion& op) {
    const auto [tipo, x, numero] = op;
    const bool es_lista = caso.estrategia == LISTA, es_de_gcc = caso.crecimiento == DOBLE;
    switch (tipo) {
        case ANADIR:
            for (u32 i = 0; i < numero; ++i) {
                if (es_lista)
                    anadir(lista, x + i);
                else if (es_de_gcc)
                    anadir(vector, x + i);
                else
                    anadir(otro, x + i);
            }
            return 0;
        case METER:
            if (es_lista)
                meter(lista, numero, x);
            else if (es_de_gcc)
                meter(vector, numero, x);
            else
                meter(otro, numero, x);
            return 0;
        case METER_AQUI:
            if (es_lista)
                meter_aqui(lista, en_la_lista, x);
            else
                meter_aqui(vector, en_el_vector, x);
            return 0;
        case QUITAR:
            if (es_lista)
                quitar(lista, numero);
            else
                quitar(vector, numero);
            return 0;
        case RECORRER:
            return es_lista ? recorrer(lista) : es_de_gcc ? recorrer(vector) : recorrer(otro);
        case APUNTAR:
            if (es_lista)
                apuntar(lista, numero, en_la_lista);
            else
                apuntar(vector, numero, en_el_vector);
            return 0;
        default:
            return seguir(puntero);
    }
}

static void montar(const Caso& caso) {
    const long* const v = VALORES + caso.primer_valor;
    if (caso.estrategia == VECTOR) {
        Otro::crecimiento = caso.crecimiento;
        if (caso.crecimiento == DOBLE) {
            vector.reserve(caso.reserva);
            for (u32 i = 0; i < caso.n; ++i) anadir(vector, v[i]);
        } else {
            otro.reserve(caso.reserva);
            for (u32 i = 0; i < caso.n; ++i) anadir(otro, v[i]);
        }
        return;
    }
    // Cada nodo guarda primero el puesto que le toca. `sort` los ordena sin moverlos de donde están.
    for (u32 i = 0; i < caso.n; ++i) lista.push_back(CREACION[caso.primer_valor + i]);
    lista.sort();
    for (long& x : lista) x = v[x];
}

static long resultados[4096];

int main() {
    for (const Caso& caso : CASOS) {
        const pid_t hijo = fork();
        if (hijo == 0) {
            const char* const origen = preparar_el_monton();
            montar(caso);
            for (u32 k = 0; k < caso.cuantas; ++k) {
                long r;
                {
                    Medida medida;
                    r = hacer(caso, OPERACIONES[caso.primera + k]);
                }
                resultados[k] = r;
            }
            std::printf("%p", static_cast<const void*>(origen));
            for (u32 k = 0; k < caso.cuantas; ++k) std::printf(" %ld", resultados[k]);
            std::printf("\n");
            std::fflush(stdout);
            _exit(0);
        }
        int estado = 0;
        waitpid(hijo, &estado, 0);
        if (estado != 0) return 1;
    }
}
