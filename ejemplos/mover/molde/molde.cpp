#include <iostream>
#include <string>
#include <utility>

// region: casi
void casi(std::string&& r) { std::cout << "la función ha recibido " << r.size() << " letras\n"; }
// endregion

int main() {
    // region: usar
    std::string a = "un texto que no cabe dentro del objeto";
    casi(std::move(a));
    std::cout << "después de llamarla, a tiene " << a.size() << '\n';

    std::string b = std::move(a);
    std::cout << "después de construir b, a tiene " << a.size() << '\n';
    // endregion
}
