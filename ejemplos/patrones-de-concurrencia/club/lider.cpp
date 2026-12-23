#include <sys/epoll.h>

#include <condition_variable>
#include <mutex>
#include <thread>

#include "club.hpp"

struct Jugador {
    int fd;
    Partida partida;
};
const int epoll_fd = epoll_create1(0);
std::atomic<int> dentro = 0;
int puerta = -1;

void vigila(Jugador* j, int fd, int como) {
    epoll_event e{.events = EPOLLIN | EPOLLONESHOT, .data = {.ptr = j}};
    epoll_ctl(epoll_fd, como, fd, &e);
}

void atiende(Jugador* j) {
    if (j == nullptr) {
        ++dentro;
        const int fd = accept(puerta, nullptr, nullptr);
        vigila(new Jugador{fd, {}}, fd, EPOLL_CTL_ADD);
        return vigila(nullptr, puerta, EPOLL_CTL_MOD);
    }
    char trozo[TROZO];
    const ssize_t n = read(j->fd, trozo, sizeof trozo);
    if (n <= 0) {
        close(j->fd);
        delete j;
        if (--dentro == 0) cierra("lider");
        return;
    }
    std::string respuesta;
    j->partida.atiende({trozo, std::size_t(n)}, respuesta);
    write(j->fd, respuesta.data(), respuesta.size());
    vigila(j, j->fd, EPOLL_CTL_MOD);
}

// region: turno
std::mutex mutex;
std::condition_variable vacante;
bool hay_lider = false;

void por_turnos() {  // todos los hilos hacen lo mismo
    for (;;) {
        {
            std::unique_lock cerrojo{mutex};
            vacante.wait(cerrojo, [] { return !hay_lider; });
            hay_lider = true;
        }
        epoll_event e;
        epoll_wait(epoll_fd, &e, 1, -1);  // solo el líder está aquí
        {
            const std::lock_guard cerrojo{mutex};
            hay_lider = false;
        }
        vacante.notify_one();  // que espere otro, que yo tengo trabajo
        atiende(static_cast<Jugador*>(e.data.ptr));
    }
}
// endregion

int main() {
    puerta = abre_la_puerta();
    vigila(nullptr, puerta, EPOLL_CTL_ADD);
    std::jthread hilos[4];
    for (std::jthread& h : hilos) h = std::jthread{por_turnos};
}
