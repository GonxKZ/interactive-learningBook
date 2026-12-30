#include <cstdio>
#include "reloj.hpp"

// region: inyectado
struct Mundo {
    Reloj& reloj;
    double antes = reloj.ahora(), x = 0;

    explicit Mundo(Reloj& r) : reloj(r) {}
    void paso() {
        double hora = reloj.ahora();
        x += 3 * (hora - antes);
        antes = hora;
    }
};
// endregion

int main() {
    // region: prueba
    RelojDeMentira reloj;
    Mundo mundo{reloj};
    reloj.hora = 2;
    mundo.paso();
    std::printf("x = %g\n", mundo.x);
    // endregion
}
