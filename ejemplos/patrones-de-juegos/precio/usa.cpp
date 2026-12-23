#include <cstdlib>
#include <print>

#include "maneras.hpp"

int main(int, char** argv) {
    const int vueltas = std::atoi(argv[2]);
    static Anillo cola;
    Suma audio;
    Guia::audio = &audio;
    long total = 0;
    for (int v = 0; v < vueltas; ++v) {
        switch (argv[1][0]) {
        case 'd': total += directa(200); break;
        case 'p': por_parametro(audio, 200); break;
        case 'g': por_la_guia(200); break;
        case 'c': a_la_cola(cola, 200), total += atiende(cola); break;
        }
    }
    std::println("{}", total + audio.total);
}
