#include <iostream>
#include <string>
#include <utility>

#include "espia.hpp"

// region: mal
struct Descuidada : Espia {
    std::string nombre = "un nombre que no cabe dentro del objeto";
    Descuidada() = default;
    Descuidada(Descuidada&& otra) noexcept : Espia(otra), nombre(otra.nombre) {}
};
// endregion

// region: bien
struct Cuidada : Espia {
    std::string nombre = "un nombre que no cabe dentro del objeto";
    Cuidada() = default;
    Cuidada(Cuidada&& otra) noexcept
        : Espia(std::move(otra)), nombre(std::move(otra.nombre)) {}
};
// endregion

int main() {
    // region: usar
    std::cout << "Descuidada" << std::endl;
    Descuidada a;
    Descuidada b = std::move(a);
    std::cout << "    al origen le quedan " << a.nombre.size() << " letras" << std::endl;

    std::cout << "Cuidada" << std::endl;
    Cuidada c;
    Cuidada d = std::move(c);
    std::cout << "    al origen le quedan " << c.nombre.size() << " letras" << std::endl;
    // endregion
}
