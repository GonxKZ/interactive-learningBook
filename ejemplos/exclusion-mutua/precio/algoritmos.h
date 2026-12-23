// Cuatro maneras de que entre uno cada vez.
#pragma once
#include <algorithm>
#include <array>
#include <atomic>
#include <utility>

// Cada variable en su propia línea de caché.
template <class T>
struct alignas(64) Aparte : std::atomic<T> {
    using std::atomic<T>::operator=;
};

// region: peterson
struct Peterson {
    Aparte<bool> bandera[2] = {};
    Aparte<int> turno = {};

    void entra(int yo) {
        int otro = 1 - yo;
        bandera[yo] = true;
        turno = otro;
        while (bandera[otro] && turno == otro) {}
    }
    void sale(int yo) { bandera[yo] = false; }
};
// endregion

// region: panaderia
template <int N>
struct Panaderia {
    Aparte<bool> eligiendo[N] = {};
    Aparte<unsigned> numero[N] = {};

    void entra(int yo) {
        eligiendo[yo] = true;
        unsigned mayor = 0;
        for (auto& otro : numero) mayor = std::max(mayor, otro.load());
        const unsigned mio = mayor + 1;
        numero[yo] = mio;
        eligiendo[yo] = false;
        for (int j = 0; j < N; j++) {
            while (eligiendo[j]) {}
            for (;;) {
                const unsigned suyo = numero[j];
                if (suyo == 0) break;
                if (std::pair{suyo, j} >= std::pair{mio, yo}) break;
            }
        }
    }
    void sale(int yo) { numero[yo] = 0; }
};
// endregion

// region: rapida
template <int N>
struct Rapida {
    Aparte<bool> pide[N + 1] = {};
    Aparte<int> x = {}, y = {}; // un 0 en y quiere decir «nadie»

    void entra(int i) {
        const int yo = i + 1;
        for (;;) {
            pide[yo] = true;
            x = yo;
            if (y != 0) {
                pide[yo] = false;
                while (y != 0) {}
                continue;
            }
            y = yo;
            if (x == yo) return; // sin competencia se sale por aquí
            pide[yo] = false;
            for (auto& otro : pide)
                while (otro) {}
            if (y == yo) return;
            while (y != 0) {}
        }
    }
    void sale(int i) {
        y = 0;
        pide[i + 1] = false;
    }
};
// endregion

// region: cerrojo
struct Cerrojo {
    Aparte<bool> ocupado = {};

    void entra(int) {
        while (ocupado.exchange(true)) {}
    }
    void sale(int) { ocupado = false; }
};
// endregion
