#include <cstdio>
#include "reloj.hpp"

// region: localizador
struct Servicios {
    static inline Reloj* reloj = nullptr;
};

struct Mundo {
    double antes = Servicios::reloj->ahora(), x = 0;
    void paso() {
        double hora = Servicios::reloj->ahora();
        x += 3 * (hora - antes);  // va a 3 metros por segundo
        antes = hora;
    }
};
// endregion

int main() {
    RelojDeMentira reloj;
    Servicios::reloj = &reloj;
    Mundo mundo;
    reloj.hora = 2;
    mundo.paso();
    std::printf("x = %g\n", mundo.x);
}
