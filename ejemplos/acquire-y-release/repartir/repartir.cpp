#ifndef AL_SOLTAR
#define AL_SOLTAR std::memory_order::release
#define CON_VALLA
#endif
#include "compartido.hpp"
#include <print>
#include <thread>
#include <vector>

struct Datos {
    int visto[3] = {};
    ~Datos() { std::println("{} {} {}", visto[0], visto[1], visto[2]); }
};

int main() {
    std::vector<std::jthread> hilos;
    Compartido<Datos> *uno = new Compartido<Datos>;
    for (int yo = 0; yo < 3; yo++)
        hilos.emplace_back([suyo = *uno, yo] { suyo->visto[yo] = yo + 1; });
    delete uno; // main suelta el suyo. Los demás, cuando acaben
}
