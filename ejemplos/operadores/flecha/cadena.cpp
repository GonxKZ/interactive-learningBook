#include <iostream>

// region: cadena
struct Particula {
    double altura = 10;
};

struct Apuntador {
    Particula* p;
    Particula& operator*() const { return *p; }
    Particula* operator->() const {
        std::cout << "  la flecha de Apuntador\n";
        return p;
    }
};

struct Ficha {
    Apuntador dentro;
    Apuntador operator->() const {
        std::cout << "  la flecha de Ficha\n";
        return dentro;
    }
};
// endregion

int main() {
    // region: usar
    Particula una;
    const Apuntador a{&una};
    const Ficha f{a};
    std::cout << (*a).altura << '\n';
    std::cout << "a->altura\n";
    const double con_a = a->altura;
    std::cout << "f->altura\n";
    const double con_f = f->altura;
    // endregion
    std::cout << con_a << ' ' << con_f << '\n';
}
