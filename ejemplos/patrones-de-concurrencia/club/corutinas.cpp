#include <sys/epoll.h>

#include <coroutine>

#include "club.hpp"

const int epoll_fd = epoll_create1(0);
int dentro = 0;
std::size_t marco = 0;

// region: tarea
struct Tarea {  // una corutina que nadie espera
    struct promise_type {
        Tarea get_return_object() { return {}; }
        std::suspend_never initial_suspend() { return {}; }
        std::suspend_never final_suspend() noexcept { return {}; }
        void return_void() {}
        void unhandled_exception() { std::abort(); }
        void* operator new(std::size_t n) {
            return ::operator new(marco = n);
        }
        void operator delete(void* p) { ::operator delete(p); }
    };
};

struct Listo {  // `co_await Listo{fd}` sigue cuando haya algo que leer
    int fd;
    bool await_ready() { return false; }
    void await_suspend(std::coroutine_handle<> yo) {
        epoll_event e{.events = EPOLLIN | EPOLLONESHOT,
                      .data = {.ptr = yo.address()}};
        if (epoll_ctl(epoll_fd, EPOLL_CTL_MOD, fd, &e) != 0)
            epoll_ctl(epoll_fd, EPOLL_CTL_ADD, fd, &e);
    }
    void await_resume() {}
};
// endregion

// region: jugador
Tarea juega(int fd) {
    Partida partida;
    for (;;) {
        co_await Listo{fd};
        char trozo[TROZO];
        const ssize_t n = read(fd, trozo, sizeof trozo);
        if (n <= 0) break;
        std::string respuesta;
        partida.atiende({trozo, std::size_t(n)}, respuesta);
        write(fd, respuesta.data(), respuesta.size());
    }
    close(fd);
    if (--dentro == 0) {
        std::fprintf(stderr, "marco de %zu bytes\n", marco);
        cierra("corutinas");
    }
}
// endregion

Tarea recibe(int puerta) {
    for (;;) {
        co_await Listo{puerta};
        ++dentro;
        juega(accept(puerta, nullptr, nullptr));
    }
}

int main() {
    recibe(abre_la_puerta());
    // region: gira
    epoll_event listos[64];
    for (;;) {
        const int n = epoll_wait(epoll_fd, listos, 64, -1);
        for (int i = 0; i < n; ++i)
            std::coroutine_handle<>::from_address(listos[i].data.ptr)
                .resume();
    }
    // endregion
}
