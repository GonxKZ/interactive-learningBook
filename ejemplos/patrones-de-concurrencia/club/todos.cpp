#include "turnos.hpp"

// region: todos
void todos_esperan() {
    for (;;) {
        epoll_event e;
        epoll_wait(epoll_fd, &e, 1, -1);  // los cuatro están aquí
        atiende(static_cast<Jugador*>(e.data.ptr));
    }
}
// endregion

int main() { cuatro_hilos("todos", todos_esperan); }
