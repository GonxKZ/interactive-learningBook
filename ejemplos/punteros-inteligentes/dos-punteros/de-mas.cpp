#include <iostream>

#include "particulas.hpp"

int main() {
    // region: usar
    std::vector<Particula> todas{{0, 1}, {5, 3}};
    Particula* a = mas_rapida(todas);
    Particula* b = clonar(todas[0]);
    std::cout << a->v << " y " << b->v << std::endl;
    delete b;
    delete a;
    // endregion
}
