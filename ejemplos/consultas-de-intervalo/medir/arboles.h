// Lo mismo guardado de varias maneras, con enteros de 32 bits. Todas
// cuentan desde 0, y `hasta(k)` suma las k primeras, con k menor que n.
#include <immintrin.h>
#include <stdint.h>

#include <vector>

// region: lista
struct Lista { // los números y nada más
    std::vector<int> a;
    explicit Lista(int n) : a(n) {}
    void cambia(int k, int x) {
        a[k] += x;
    }
    int hasta(int k) {
        int total = 0;
#pragma omp simd reduction(+ : total)
        for (int i = 0; i < k; i++)
            total += a[i];
        return total;
    }
};
// endregion

// region: fenwick
struct Fenwick {
    int n;
    std::vector<int> t;
    explicit Fenwick(int n) : n(n), t(n + 1) {}
    void cambia(int k, int x) {
        for (k++; k <= n; k += k & -k)
            t[k] += x;
    }
    int hasta(int k) {
        int total = 0;
        for (; k > 0; k &= k - 1)
            total += t[k];
        return total;
    }
};
// endregion

// region: huecos
// Deja una casilla vacía después de cada 1024.
static inline int hueco(int k) {
    return k + (k >> 10);
}

struct ConHuecos {
    int n;
    std::vector<int> t;
    explicit ConHuecos(int n) : n(n), t(hueco(n) + 1) {}
    void cambia(int k, int x) {
        for (k++; k <= n; k += k & -k)
            t[hueco(k)] += x;
    }
    int hasta(int k) {
        int total = 0;
        for (; k > 0; k &= k - 1)
            total += t[hueco(k)];
        return total;
    }
};
// endregion

// region: segmentos
struct Segmentos { // n, potencia de dos
    int n;
    std::vector<int> t;
    explicit Segmentos(int n) : n(n), t(2 * n) {}
    void cambia(int k, int x) {
        for (k += n; k > 0; k >>= 1)
            t[k] += x;
    }
    int hasta(int k) {
        int total = 0;
        for (int l = n, r = k + n; l < r; l >>= 1, r >>= 1) {
            if (l & 1)
                total += t[l++];
            if (r & 1)
                total += t[--r];
        }
        return total;
    }
};
// endregion

// region: sin-saltos
struct SinSaltos : Segmentos {
    using Segmentos::Segmentos;
    int hasta(int k) {
        int total = 0;
        for (k += n; k > 1; k >>= 1)
            total += t[k - 1] & -(k & 1); // con k par suma 0
        return total;
    }
};
// endregion

// region: ancho
// Cada nodo es una línea de caché con 16 sumas. La casilla i de un nodo
// tiene lo que suman sus hijos 0, 1… i - 1.
struct Ancho {
    std::vector<int *> piso; // el 0 es el de abajo
    std::vector<void *> pedido;
    alignas(64) int quien[16][16]; // quien[h][i]: -1 si i > h
    explicit Ancho(int n) {
        for (int h = 0; h < 16; h++)
            for (int i = 0; i < 16; i++)
                quien[h][i] = i > h ? -1 : 0;
        for (int nodos = n; nodos > 1;) {
            nodos = (nodos + 15) / 16;
            size_t bytes = nodos * 64ul;
            piso.push_back((int *)aligned_alloc(64, bytes));
            __builtin_memset(piso.back(), 0, bytes);
        }
    }
    ~Ancho() {
        for (int *p : piso)
            free(p);
    }
    void cambia(int k, int x) {
        __m256i xs = _mm256_set1_epi32(x);
        for (int *p : piso) {
            __m256i *nodo = (__m256i *)&p[k & ~15];
            __m256i *si = (__m256i *)quien[k & 15];
            for (int m = 0; m < 2; m++) // ocho sumas cada vez
                nodo[m] += _mm256_and_si256(xs, si[m]);
            k >>= 4;
        }
    }
    int hasta(int k) {
        int total = 0;
        for (int *p : piso) {
            total += p[k];
            k >>= 4;
        }
        return total;
    }
};
// endregion
