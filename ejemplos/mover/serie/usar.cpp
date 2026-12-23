#include "serie.hpp"

int main() {
    // region: usar
    std::cout << "se llena a\n";
    Serie a;
    for (int i = 0; i < 4; ++i) a.poner(i);

    std::cout << "Serie b = a;\n";
    Serie b = a;

    std::cout << "Serie c = std::move(a);\n";
    Serie c = std::move(a);

    std::cout << "b = std::move(c);\n";
    b = std::move(c);
    // endregion
    std::cout << "quedan " << a.cuantos() << ", " << b.cuantos() << " y " << c.cuantos() << '\n';

    // region: a-si-misma
    Serie& la_misma = b;
    b = std::move(la_misma);
    std::cout << "después de moverse a sí misma, b tiene " << b.cuantos() << '\n';
    // endregion
}
