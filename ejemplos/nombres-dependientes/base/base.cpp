#include <print>

void avisar() { std::println("el de fuera"); }

template <typename T>
struct Base {
    void avisar() { std::println("el de la base"); }
    int veces = 3;
};

template <typename T>
struct Hija : Base<T> {
#ifndef VECES
    using Base<T>::veces;
#endif
    void sin_nada() { avisar(); }
    void con_this() { this->avisar(); }
    void con_apellido() { Base<T>::avisar(); }
    int leer() const { return veces; }
};

int main() {
    Hija<int> hija;
    hija.sin_nada();
    hija.con_this();
    hija.con_apellido();
    std::println("{}", hija.leer());
}
