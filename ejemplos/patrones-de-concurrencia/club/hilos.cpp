#include <thread>

#include "club.hpp"

std::atomic<int> dentro = 0;

// region: jugador
void juega(int fd) {
    Partida partida;
    char trozo[TROZO];
    for (ssize_t n; (n = read(fd, trozo, sizeof trozo)) > 0;) {
        std::string respuesta;
        partida.atiende({trozo, std::size_t(n)}, respuesta);
        write(fd, respuesta.data(), respuesta.size());
    }
    close(fd);
}
// endregion

int main() {
    const int puerta = abre_la_puerta();
    // region: sirve
    for (;;) {
        const int fd = accept(puerta, nullptr, nullptr);
        ++dentro;
        std::thread{[fd] {
            juega(fd);
            if (--dentro == 0) cierra("hilos");
        }}.detach();
    }
    // endregion
}
