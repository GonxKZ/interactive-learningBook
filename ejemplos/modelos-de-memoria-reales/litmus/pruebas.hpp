#pragma once
#include <atomic>

// Cada variable, en su línea de caché.
struct Memoria {
    alignas(64) std::atomic<int> x;
    alignas(64) std::atomic<int> y;
};

// Lo que ha leído cada hilo. En r[i], la lectura i.
struct alignas(64) Lecturas {
    int r[2];
};

using Hilo = void (*)(Memoria&, Lecturas&);

struct Prueba {
    const char* nombre;
    int hilos;
    Hilo codigo[4];
    // Los registros que se apuntan: el hilo y la lectura.
    int registros, de_quien[4][2];
    bool mira_x;  // también se apunta cómo acaba x
    int buscado[5];
};

extern const Prueba pruebas[4];
