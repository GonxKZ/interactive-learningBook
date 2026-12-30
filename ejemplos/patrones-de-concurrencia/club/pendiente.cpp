// Libera un trozo con su lectura pendiente, y mira quién lo paga.
#include <sys/socket.h>

#include <cstring>
#include <print>

#include "anillo.hpp"

int main() {
    int red[2];
    comprueba(socketpair(AF_UNIX, SOCK_STREAM, 0, red) == 0, "socketpair");
    Anillo anillo{8};
    const auto hecho = [](void*, int) {};

    // region: pendiente
    char* trozo = new char[TROZO];
    anillo.encarga(IORING_OP_RECV, red[0], trozo, TROZO, nullptr);
    anillo.encarga(IORING_OP_NOP, -1, nullptr, 0, nullptr);
    anillo.espera(hecho);  // acaba la segunda, que no hace nada
    delete[] trozo;        // y la primera sigue pendiente

    char* carta = new char[TROZO];
    std::strcpy(carta, "Querido Luis:");
    write(red[1], "e2e4", 4);  // por fin mueve
    anillo.espera(hecho);
    std::println("{}", carta);
    // endregion
    delete[] carta;
}
