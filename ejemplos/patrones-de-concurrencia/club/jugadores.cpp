// Los jugadores. `rondas` jugadas cada uno, de uno en uno o todos a la vez.
#include <cstring>
#include <vector>

#include "club.hpp"

int entra() {
    const int fd = socket(AF_INET, SOCK_STREAM, 0);
    const int uno = 1;
    setsockopt(fd, IPPROTO_TCP, TCP_NODELAY, &uno, sizeof uno);
    const sockaddr_in d = direccion();
    for (int i = 0; i < 400; ++i) {
        if (connect(fd, reinterpret_cast<const sockaddr*>(&d), sizeof d) == 0)
            return fd;
        usleep(10'000);
    }
    std::perror("connect");
    std::exit(1);
}
void dice(int fd, const char* que) { write(fd, que, std::strlen(que)); }
int oye(int fd) {
    char c;
    int n = 0;
    while (read(fd, &c, 1) == 1 && c != '\n') n = n * 10 + (c - '0');
    return n;
}

int main(int, char** argv) {
    caben_muchos();
    const int cuantos = std::atoi(argv[1]), rondas = std::atoi(argv[2]);
    const bool a_la_vez = argv[3][0] == 'v';
    std::vector<int> fds;
    for (int i = 0; i < cuantos; ++i) fds.push_back(entra());
    long bien = 0;
    for (int r = 1; r <= rondas; ++r) {
        if (a_la_vez) {  // el primero lo entretiene y los demás mueven
            dice(fds[0], "analiza\n");
            usleep(5'000);
            for (int i = 1; i < cuantos; ++i) dice(fds[i], "e2e4\n");
            for (const int fd : fds) bien += oye(fd) == r;
            continue;
        }
        for (const int fd : fds) {
            dice(fd, "e2e4\n");
            bien += oye(fd) == r;
            usleep(2'000);  // para que el servidor se vuelva a dormir
        }
    }
    if (bien != long(cuantos) * rondas) std::printf("mal: %ld\n", bien);
}
