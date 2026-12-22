// El conjunto disperso, el mapa de bits y la tabla hash de la mesa, escritos en C++ para grabar sus
// accesos. Cada campo es `volatile`: el compilador hace cada lectura y cada escritura del código, una
// vez y en su orden, que es justo lo que se quiere comparar con el motor.
#include <cstdint>
#include <cstdio>
#include <cstring>

#include "marcas.hpp"

using u32 = std::uint32_t;
using u8 = std::uint8_t;

struct Operacion {
    u8 tipo;
    u32 valor;
    u8 generacion;
};
struct Caso {
    u8 estructura;  // 0 disperso, 1 bits, 2 hash
    u8 sucia;
    u8 bits_de_generacion;
    u32 semilla;
    u32 primera;
    u32 cuantas;
};

#include "casos.hpp"  // UNIVERSO, CASILLAS, CASOS, OPERACIONES

enum Tipo : u8 { METER, QUITAR, CONTIENE, VACIAR, RECORRER, PARES_ADELANTE, PARES_ATRAS, CREAR, DESTRUIR, USAR };

constexpr u32 VACIA = 0xffffffff;

struct Disperso {
    volatile u32 n;
    alignas(64) volatile u32 denso[UNIVERSO];
    alignas(64) volatile u32 disperso[UNIVERSO];
    alignas(64) volatile u8 generaciones[UNIVERSO];
};
struct Hash {
    volatile u32 n;
    alignas(64) volatile u32 casillas[CASILLAS];
};
struct Bits {
    volatile u32 palabras[UNIVERSO / 32];
};

// Las tres viven en la misma memoria: nunca se usan a la vez.
extern "C" {
alignas(4096) unsigned char memoria[sizeof(Disperso) + sizeof(Hash) + sizeof(Bits)];
}
static Disperso& d = *reinterpret_cast<Disperso*>(memoria);
static Hash& h = *reinterpret_cast<Hash*>(memoria);
static Bits& b = *reinterpret_cast<Bits*>(memoria);

// La misma basura que inventa el motor: la mezcla de 32 bits de Chris Wellons («lowbias32»).
static u32 mezclar(u32 x) {
    x = (x ^ (x >> 16)) * 0x7feb352du;
    x = (x ^ (x >> 15)) * 0x846ca68bu;
    return x ^ (x >> 16);
}
static u32 basura(u32 semilla, u32 byte) { return mezclar(mezclar(semilla) ^ byte) % UNIVERSO; }

struct Resultado {
    u32 codigo;
    u32 suma;  // de lo que ha visto un recorrido, para no guardar la lista entera
};

static u32 generacion_maxima;  // máscara: 2^bits - 1

// ---------------------------------------------------------------------------------- conjunto disperso
static bool contiene(u32 x, u32& i) {
    i = d.disperso[x];
    return i < d.n && d.denso[i] == x;
}
static void sacar(u32 hueco, u32 n) {
    const u32 ultimo = d.denso[n - 1];
    d.denso[hueco] = ultimo;
    d.disperso[ultimo] = hueco;
    d.n = n - 1;
}

static Resultado disperso(const Operacion& op, u32 n) {
    u32 i = 0;
    const u32 x = op.valor;
    switch (op.tipo) {
        case METER:
            if (contiene(x, i)) return {0, 0};
            d.denso[n] = x;
            d.disperso[x] = n;
            d.n = n + 1;
            return {1, 0};
        case QUITAR:
            if (!contiene(x, i)) return {0, 0};
            sacar(i, n);
            return {1, 0};
        case CONTIENE:
            return {contiene(x, i), 0};
        case VACIAR:
            d.n = 0;
            return {1, 0};
        case RECORRER: {
            u32 suma = 0;
            const u32 hasta = d.n;
            for (u32 k = 0; k < hasta; ++k) suma = suma * 31 + d.denso[k] + 1;
            return {1, suma};
        }
        case PARES_ADELANTE:
            for (u32 k = 0;; ++k) {
                const u32 hasta = d.n;
                if (k >= hasta) break;
                if (d.denso[k] % 2 == 0) sacar(k, hasta);
            }
            return {1, 0};
        case PARES_ATRAS: {
            u32 quedan = d.n;
            for (u32 k = quedan; k-- > 0;)
                if (d.denso[k] % 2 == 0) sacar(k, quedan--);
            return {1, 0};
        }
        case CREAR: {
            const u32 g = generacion_maxima ? d.generaciones[x] : 0;
            const u32 donde = d.n;
            d.denso[donde] = x;
            d.disperso[x] = donde;
            d.n = donde + 1;
            return {1, g};
        }
        case DESTRUIR: {
            u8 g = 0;
            if (generacion_maxima && (g = d.generaciones[x]) != op.generacion) return {0, 0};
            if (!contiene(x, i)) return {0, 0};
            sacar(i, n);
            if (generacion_maxima) d.generaciones[x] = (g + 1) & generacion_maxima;
            return {1, 0};
        }
        case USAR:
            if (generacion_maxima && d.generaciones[x] != op.generacion) return {0, 0};
            return {contiene(x, i), 0};
    }
    return {9, 9};
}

// ---------------------------------------------------------------------------------------- mapa de bits
static Resultado bits(const Operacion& op) {
    const u32 x = op.valor;
    const u32 bit = 1u << (x & 31);
    switch (op.tipo) {
        case METER: {
            const u32 p = b.palabras[x >> 5];
            if (p & bit) return {0, 0};
            b.palabras[x >> 5] = p | bit;
            return {1, 0};
        }
        case QUITAR: {
            const u32 p = b.palabras[x >> 5];
            if (!(p & bit)) return {0, 0};
            b.palabras[x >> 5] = p & ~bit;
            return {1, 0};
        }
        case CONTIENE:
            return {(b.palabras[x >> 5] & bit) != 0, 0};
        case VACIAR:
            for (u32 k = 0; k < UNIVERSO / 32; ++k) b.palabras[k] = 0;
            return {1, 0};
        case RECORRER: {
            u32 suma = 0;
            for (u32 k = 0; k < UNIVERSO / 32; ++k)
                for (u32 p = b.palabras[k]; p; p &= p - 1) suma = suma * 31 + k * 32 + __builtin_ctz(p) + 1;
            return {1, suma};
        }
    }
    return {9, 9};
}

// ------------------------------------------------------------------------- tabla hash, sondeo lineal
static u32 ideal(u32 x) { return (x * 0x9e3779b1u) >> (32 - __builtin_ctz(CASILLAS)); }

static bool buscar(u32 x, u32& i) {
    for (i = ideal(x);; i = (i + 1) % CASILLAS) {
        const u32 v = h.casillas[i];
        if (v == x) return true;
        if (v == VACIA) return false;
    }
}

static Resultado hash(const Operacion& op) {
    u32 i = 0;
    const u32 x = op.valor;
    switch (op.tipo) {
        case METER: {
            if (buscar(x, i)) return {0, 0};
            const u32 n = h.n;
            if (n >= CASILLAS - 1) return {2, 0};
            h.casillas[i] = x;
            h.n = n + 1;
            return {1, 0};
        }
        case CONTIENE:
            return {buscar(x, i), 0};
        case QUITAR: {
            if (!buscar(x, i)) return {0, 0};
            // Mehlhorn y Sanders, §4.3: suben al hueco los que dejarían de encontrarse.
            for (u32 j = (i + 1) % CASILLAS;; j = (j + 1) % CASILLAS) {
                const u32 v = h.casillas[j];
                if (v == VACIA) break;
                // Distancias desde el sitio ideal de v: si el hueco cae entre su sitio y j, v sube.
                const u32 del_hueco = (i - ideal(v)) % CASILLAS;
                const u32 de_j = (j - ideal(v)) % CASILLAS;
                if (del_hueco < de_j) {
                    h.casillas[i] = v;
                    i = j;
                }
            }
            h.casillas[i] = VACIA;
            const u32 n = h.n;
            h.n = n - 1;
            return {1, 0};
        }
        case VACIAR:
            for (u32 k = 0; k < CASILLAS; ++k) h.casillas[k] = VACIA;
            h.n = 0;
            return {1, 0};
        case RECORRER: {
            u32 suma = 0;
            for (u32 k = 0; k < CASILLAS; ++k)
                if (const u32 v = h.casillas[k]; v != VACIA) suma = suma * 31 + v + 1;
            return {1, suma};
        }
    }
    return {9, 9};
}

static Resultado resultados[sizeof(OPERACIONES) / sizeof(OPERACIONES[0])];

int main() {
    for (const Caso& caso : CASOS) {
        std::memset(memoria, 0, sizeof memoria);
        generacion_maxima = (1u << caso.bits_de_generacion) - 1;
        if (caso.estructura == 2)
            for (u32 k = 0; k < CASILLAS; ++k) h.casillas[k] = VACIA;
        if (caso.sucia) {
            volatile u32* palabras = reinterpret_cast<volatile u32*>(memoria);
            for (u32 k = 0; k < 2 * UNIVERSO; ++k) palabras[16 + k] = basura(caso.semilla, 64 + 4 * k);
        }
        for (u32 k = caso.primera; k < caso.primera + caso.cuantas; ++k) {
            const Operacion& op = OPERACIONES[k];
            // El programa que usa el conjunto sabe cuántos hay; volver a leerlo sería un acceso de más.
            const u32 n = d.n;
            Resultado r{};
            {
                Medida medida;
                r = caso.estructura == 0 ? disperso(op, n) : caso.estructura == 1 ? bits(op) : hash(op);
            }
            resultados[k] = r;
        }
    }
    for (const Resultado& r : resultados) std::printf("%u:%u\n", r.codigo, r.suma);
}
