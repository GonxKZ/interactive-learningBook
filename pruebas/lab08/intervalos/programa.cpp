// Las cinco maneras de la mesa de los intervalos, escritas en C++ para grabar sus accesos: el array, la tabla
// de sumas, el árbol de Fenwick, el de segmentos de abajo arriba y el que deja notas.
//
// Lo que se lleva sumado y las casillas por las que se va son variables del programa. El motor supone que
// están en registros, como la pila de las funciones que se llaman a sí mismas, y sus accesos no se comparan.
#include <algorithm>
#include <cstdint>
#include <cstdio>

#include "marcas.hpp"

using u32 = std::uint32_t;
using i64 = std::int64_t;

enum Estrategia : u32 { ARRAY, PREFIJOS, FENWICK, SEGMENTOS, NOTAS };

struct Operacion {
    bool anade;
    u32 desde, hasta;  // el primer elemento y el último, contados desde el 1
    i64 cuanto;
};
struct Caso {
    u32 estrategia, n, primer_valor, primera, cuantas;
};

#include "casos.hpp"  // CASOS, VALORES, OPERACIONES, ELEMENTOS

struct Casilla {
    volatile i64 suma, nota;
};
static_assert(sizeof(Casilla) == 16);

alignas(64) static volatile i64 t[2 * ELEMENTOS];
alignas(64) static Casilla c[2 * ELEMENTOS];
static u32 n;

// ---------------------------------------------------------------------------------------- sin árbol
static i64 preguntar_array(u32 desde, u32 hasta) {
    i64 suma = 0;
    for (u32 i = desde - 1; i < hasta; ++i) suma += t[i];
    return suma;
}
static void anadir_array(u32 desde, u32 hasta, i64 x) {
    for (u32 i = desde - 1; i < hasta; ++i) t[i] = t[i] + x;
}
static i64 preguntar_prefijos(u32 desde, u32 hasta) {
    const i64 todo = t[hasta];
    return todo - t[desde - 1];
}
static void anadir_prefijos(u32 desde, u32 hasta, i64 x) {
    for (u32 k = desde; k <= n; ++k) t[k] = t[k] + x * (std::min(k, hasta) - desde + 1);
}

// ------------------------------------------------------------------------------------------ Fenwick
static i64 los_primeros(u32 k) {
    i64 suma = 0;
    for (; k != 0; k &= k - 1) suma += t[k];
    return suma;
}
static i64 preguntar_fenwick(u32 desde, u32 hasta) {
    const i64 todos = los_primeros(hasta);
    return todos - los_primeros(desde - 1);
}
static void anadir_fenwick(u32 desde, u32 hasta, i64 x) {
    for (u32 i = desde; i <= hasta; ++i)
        for (u32 k = i; k <= n; k += k & -k) t[k] = t[k] + x;
}

// ---------------------------------------------------------------------------------------- segmentos
static i64 preguntar_segmentos(u32 desde, u32 hasta) {
    i64 suma = 0;
    for (u32 l = desde + n - 1, r = hasta + n - 1; l <= r; l >>= 1, r >>= 1) {
        if (l & 1) suma += t[l++];
        if (!(r & 1)) suma += t[r--];
    }
    return suma;
}
static void anadir_segmentos(u32 desde, u32 hasta, i64 x) {
    for (u32 i = desde; i <= hasta; ++i)
        for (u32 k = i + n - 1; k != 0; k >>= 1) t[k] = t[k] + x;
}

// -------------------------------------------------------------------------------------------- notas
static void repartir(u32 k, i64 cuantos) {
    const i64 nota = c[k].nota;
    if (nota == 0) return;
    const i64 mitad = cuantos / 2;
    for (u32 hijo = 2 * k; hijo <= 2 * k + 1; ++hijo) {
        c[hijo].suma = c[hijo].suma + nota * mitad;
        if (mitad > 1) c[hijo].nota = c[hijo].nota + nota;
    }
    c[k].nota = 0;
}
[[gnu::noinline]] static i64 preguntar_notas(u32 k, u32 a, u32 b, u32 desde, u32 hasta) {
    if (desde <= a && b <= hasta) return c[k].suma;
    repartir(k, b - a + 1);
    const u32 medio = (a + b) / 2;
    i64 suma = 0;
    if (desde <= medio) suma += preguntar_notas(2 * k, a, medio, desde, hasta);
    if (hasta > medio) suma += preguntar_notas(2 * k + 1, medio + 1, b, desde, hasta);
    return suma;
}
[[gnu::noinline]] static void anadir_notas(u32 k, u32 a, u32 b, u32 desde, u32 hasta, i64 x) {
    if (desde <= a && b <= hasta) {
        c[k].suma = c[k].suma + x * (b - a + 1);
        if (a != b) c[k].nota = c[k].nota + x;
        return;
    }
    repartir(k, b - a + 1);
    const u32 medio = (a + b) / 2;
    if (desde <= medio) anadir_notas(2 * k, a, medio, desde, hasta, x);
    if (hasta > medio) anadir_notas(2 * k + 1, medio + 1, b, desde, hasta, x);
    const i64 izquierda = c[2 * k].suma;
    c[k].suma = izquierda + c[2 * k + 1].suma;
}

// ---------------------------------------------------------------------------------------------------
static void construir(const Caso& caso) {
    n = caso.n;
    const i64* const v = VALORES + caso.primer_valor;
    for (u32 k = 0; k < 2 * ELEMENTOS; ++k) {
        t[k] = 0;
        c[k].suma = 0;
        c[k].nota = 0;
    }
    switch (caso.estrategia) {
        case ARRAY:
            for (u32 i = 0; i < n; ++i) t[i] = v[i];
            break;
        case PREFIJOS:
            for (u32 k = 1; k <= n; ++k) t[k] = t[k - 1] + v[k - 1];
            break;
        case FENWICK:
            for (u32 i = 1; i <= n; ++i) anadir_fenwick(i, i, v[i - 1]);
            break;
        default:
            for (u32 i = 0; i < n; ++i) {
                t[n + i] = v[i];
                c[n + i].suma = v[i];
            }
            for (u32 k = n - 1; k != 0; --k) {
                t[k] = t[2 * k] + t[2 * k + 1];
                c[k].suma = c[2 * k].suma + c[2 * k + 1].suma;
            }
    }
}

static i64 hacer(const Caso& caso, const Operacion& op) {
    const auto [anade, desde, hasta, x] = op;
    switch (caso.estrategia) {
        case ARRAY:
            return anade ? (anadir_array(desde, hasta, x), 0) : preguntar_array(desde, hasta);
        case PREFIJOS:
            return anade ? (anadir_prefijos(desde, hasta, x), 0) : preguntar_prefijos(desde, hasta);
        case FENWICK:
            return anade ? (anadir_fenwick(desde, hasta, x), 0) : preguntar_fenwick(desde, hasta);
        case SEGMENTOS:
            return anade ? (anadir_segmentos(desde, hasta, x), 0) : preguntar_segmentos(desde, hasta);
        default:
            return anade ? (anadir_notas(1, 1, n, desde, hasta, x), 0) : preguntar_notas(1, 1, n, desde, hasta);
    }
}

int main() {
    for (const Caso& caso : CASOS) {
        construir(caso);
        for (u32 k = caso.primera; k < caso.primera + caso.cuantas; ++k) {
            const Operacion& op = OPERACIONES[k];
            i64 suma;
            {
                Medida medida;
                suma = hacer(caso, op);
            }
            if (op.anade)
                std::printf("anadido ");
            else
                std::printf("%lld ", static_cast<long long>(suma));
        }
        std::printf("\n");
    }
}
