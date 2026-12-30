#include "avisos.hpp"

Aviso primero{"el primero"};
Aviso segundo{"el segundo"};

void contar() {
    static Aviso suyo{"el de contar"};
    std::puts("  contar");
}

int main() {
    std::puts("empieza main");
    contar();
    contar();
    Aviso local{"el de main"};
    std::puts("acaba main");
}
