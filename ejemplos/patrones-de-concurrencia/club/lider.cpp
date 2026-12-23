#include <condition_variable>
#include <mutex>

#include "turnos.hpp"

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

int main() { cuatro_hilos("lider", por_turnos); }
