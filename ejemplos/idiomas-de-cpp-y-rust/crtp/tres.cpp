// Las tres curvas, usadas de la misma manera. VERSION la pone quien compila.
// APARTE hace que la suma se compile como si estuviera en otro archivo.
#include <cstdio>
#include <cstring>

#include "curvas.hpp"

using namespace VERSION;

#ifdef TODO_JUNTO
#define APARTE
#else
#define APARTE [[gnu::noipa]]
#endif

#ifdef BASE_COMUN  // una función para todas las curvas
APARTE float media(const Curva& c) { return c.media(); }
#else  // una función por curva
APARTE float media(const auto& c) { return c.media(); }
#endif

int main(int, char** argv) {
    const int vueltas = std::strcmp(argv[1], "todo") == 0 ? 1000 : 0;
    Recta r;
    Suave s;
    Escalon e;
    float total = 0;
    for (int i = 0; i < vueltas; ++i) total += media(r) + media(s) + media(e);
    std::printf("%zu %.0f\n", sizeof(Recta), static_cast<double>(total));
}
