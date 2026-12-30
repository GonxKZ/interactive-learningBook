#include <barrier>
#include <print>

#include "turnos.hpp"

// region: local
static thread_local int numero = 0;

#ifdef NOIPA
[[gnu::noipa]] int& mi_numero() { return numero; }
#else
[[gnu::noinline]] int& mi_numero() { return numero; }
#endif

extern Fibra fibra;

void trabajo() {
    int antes = mi_numero();
    fibra.ceder();  // para aquí, y otro hilo la continúa
    int despues = mi_numero();
    std::println("empieza en el hilo {} y cree que sigue en el {}", antes,
                 despues);
    fibra.ceder();
}
// endregion

Fibra fibra{trabajo};

int main() {
    std::barrier turno{2};  // los dos hilos siguen vivos hasta el final
    std::jthread uno{[&] {
        numero = 1;
        fibra.seguir();
        turno.arrive_and_wait();
        turno.arrive_and_wait();
    }};
    std::jthread dos{[&] {
        turno.arrive_and_wait();
        numero = 2;
        fibra.seguir();
        turno.arrive_and_wait();
    }};
}
