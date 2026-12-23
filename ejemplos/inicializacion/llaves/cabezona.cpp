#include <initializer_list>

struct Opciones {
    Opciones(int, double) {}
    Opciones(std::initializer_list<bool>) {}
};

Opciones a(80, 2.5);
Opciones b{80, 2.5};
