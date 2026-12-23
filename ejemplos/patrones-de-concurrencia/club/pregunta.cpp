// Uno pide que le analicen la partida y, detrás de él, cuatro mueven ficha.
// ¿A quién se contesta antes?
#include <poll.h>

#include <cstring>
#include <print>

#include "club.hpp"

int main() {
    pollfd p[5];
    const sockaddr_in d = direccion();
    for (pollfd& una : p) {
        una = {socket(AF_INET, SOCK_STREAM, 0), POLLIN, 0};
        while (connect(una.fd, reinterpret_cast<const sockaddr*>(&d),
                       sizeof d) != 0)
            usleep(10'000);
    }
    write(p[0].fd, "analiza\n", 8);
    usleep(50'000);
    for (int i = 1; i < 5; ++i) write(p[i].fd, "e2e4\n", 5);
    int antes = 0;
    for (poll(p, 5, -1); p[0].revents == 0; poll(p, 5, -1))
        for (int i = 1; i < 5; ++i)
            if (p[i].revents != 0) {
                ++antes;
                p[i].fd = -p[i].fd;  // a este ya no se le mira
                p[i].revents = 0;
            }
    std::println("{} han tenido su respuesta antes que él", antes);
}
