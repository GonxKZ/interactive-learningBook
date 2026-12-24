// Las fuerzas, en otro proceso. Preguntando por parejas y preguntando de una vez.
#include <sys/socket.h>
#include <sys/wait.h>
#include <unistd.h>
#include <cstdio>
#include <cstdlib>
#include "particulas.hpp"

long llamadas = 0;

void manda(int por, const void* datos, std::size_t bytes) {
    ++llamadas;
    if (send(por, datos, bytes, 0) != ssize_t(bytes)) std::exit(1);
}
bool recibe(int por, void* datos, std::size_t bytes) {
    ++llamadas;
    return recv(por, datos, bytes, MSG_WAITALL) == ssize_t(bytes);
}

// region: sirve
void sirve(int por) {
    std::uint32_t cuantas;
    while (recibe(por, &cuantas, sizeof cuantas)) {
        std::vector<Vec> parejas(2 * cuantas), salen(cuantas);
        recibe(por, parejas.data(), parejas.size() * sizeof(Vec));
        for (std::uint32_t k = 0; k < cuantas; ++k)
            salen[k] = fuerza(parejas[2 * k], parejas[2 * k + 1]);
        manda(por, salen.data(), salen.size() * sizeof(Vec));
    }
}
// endregion

std::vector<Vec> pide(int por, const std::vector<Vec>& parejas) {
    auto cuantas = std::uint32_t(parejas.size() / 2);
    std::vector<Vec> salen(cuantas);
    manda(por, &cuantas, sizeof cuantas);
    manda(por, parejas.data(), parejas.size() * sizeof(Vec));
    recibe(por, salen.data(), salen.size() * sizeof(Vec));
    return salen;
}

int main() {
    int extremos[2];
    if (socketpair(AF_UNIX, SOCK_STREAM, 0, extremos)) return 1;
    if (fork() == 0) {
        close(extremos[0]);
        sirve(extremos[1]);
        _exit(0);
    }
    close(extremos[1]);
    int servicio = extremos[0];

    std::vector<Vec> p = mil_particulas(), parejas;
    for (std::size_t i = 0; i < p.size(); ++i)
        for (std::size_t j = 0; j < p.size(); ++j)
            if (int dx = int(p[i].x) - int(p[j].x), dy = int(p[i].y) - int(p[j].y);
                i != j && dx * dx <= 1 && dy * dy <= 1)
                parejas.push_back(p[i]), parejas.push_back(p[j]);

    // region: pide
    std::vector<Vec> una_a_una;
    for (std::size_t k = 0; k < parejas.size(); k += 2)
        una_a_una.push_back(
            pide(servicio, {parejas[k], parejas[k + 1]})[0]);
    long poco_a_poco = llamadas;

    std::vector<Vec> juntas = pide(servicio, parejas);
    // endregion
    long de_una_vez = llamadas - poco_a_poco;

    bool iguales = true;
    for (std::size_t k = 0; k < juntas.size(); ++k)
        iguales &= juntas[k].x == una_a_una[k].x && juntas[k].y == una_a_una[k].y;
    std::printf("%zu parejas, y salen iguales: %s\n", juntas.size(), iguales ? "sí" : "no");
    std::printf("  una a una      %6ld llamadas al sistema en este lado\n", poco_a_poco);
    std::printf("  todas juntas   %6ld\n", de_una_vez);
    shutdown(servicio, SHUT_WR);
    wait(nullptr);
}
