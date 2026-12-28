#include <sys/epoll.h>

#include <condition_variable>
#include <deque>
#include <memory>
#include <mutex>
#include <thread>

#include "club.hpp"

struct Jugador {
    int fd;
    Partida partida;
};
const int epoll_fd = epoll_create1(0);
std::atomic<int> dentro = 0;

// region: cola
struct Mensaje {
    Jugador* quien;
    std::size_t cuantos;
    char trozo[TROZO];
};

class Cola {
public:
    void pon(std::unique_ptr<Mensaje> m) {
        {
            const std::lock_guard cerrojo{mutex_};
            pendientes_.push_back(std::move(m));
        }
        hay_.notify_one();
    }
    std::unique_ptr<Mensaje> saca() {
        std::unique_lock cerrojo{mutex_};
        hay_.wait(cerrojo, [&] { return !pendientes_.empty(); });
        auto m = std::move(pendientes_.front());
        pendientes_.pop_front();
        return m;
    }

private:
    std::mutex mutex_;
    std::condition_variable hay_;
    std::deque<std::unique_ptr<Mensaje>> pendientes_;
};
// endregion
Cola cola;

// Un aviso y se calla, hasta que quien lo atienda lo vuelva a pedir.
void vigila(Jugador* j, int como) {
    epoll_event e{.events = EPOLLIN | EPOLLONESHOT, .data = {.ptr = j}};
    epoll_ctl(epoll_fd, como, j->fd, &e);
}

// region: trabaja
void trabaja() {  // puede tardar y puede dormirse; hay más como él
    for (;;) {
        const auto m = cola.saca();
        std::string respuesta;
        m->quien->partida.atiende({m->trozo, m->cuantos}, respuesta);
        write(m->quien->fd, respuesta.data(), respuesta.size());
        vigila(m->quien, EPOLL_CTL_MOD);
    }
}
// endregion

int main() {
    const int puerta = abre_la_puerta();
    epoll_event e{.events = EPOLLIN, .data = {.ptr = nullptr}};
    epoll_ctl(epoll_fd, EPOLL_CTL_ADD, puerta, &e);
    std::jthread trabajadores[4];
    for (std::jthread& t : trabajadores) t = std::jthread{trabaja};
    // region: red
    epoll_event listos[64];
    for (;;) {  // este no espera a nadie más que al núcleo
        const int n = epoll_wait(epoll_fd, listos, 64, -1);
        for (int i = 0; i < n; ++i) {
            auto* j = static_cast<Jugador*>(listos[i].data.ptr);
            if (j == nullptr) {
                ++dentro;
                vigila(new Jugador{accept(puerta, nullptr, nullptr), {}},
                       EPOLL_CTL_ADD);
                continue;
            }
            auto m = std::make_unique_for_overwrite<Mensaje>();
            const ssize_t leidos = read(j->fd, m->trozo, TROZO);
            if (leidos <= 0) {
                close(j->fd);
                delete j;
                if (--dentro == 0) cierra("mitades");
                continue;
            }
            m->quien = j;
            m->cuantos = std::size_t(leidos);
            cola.pon(std::move(m));
        }
    }
    // endregion
}
