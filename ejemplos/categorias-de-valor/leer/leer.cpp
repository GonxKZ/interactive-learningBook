#include <iostream>
#include <sstream>
#include <string>

#ifndef ARREGLADA
// region: leer
std::istream& leer(std::istream&& entrada, std::string& palabra) {
    entrada >> palabra;
    return entrada;
}
// endregion
#else
// region: arreglada
std::istream& leer(std::istream&& entrada, std::string& palabra) {
    entrada >> palabra;
    return static_cast<std::istream&>(entrada);
}
// endregion
#endif

int main() {
    std::string palabra;
    leer(std::istringstream{"hola y adiós"}, palabra);
    std::cout << palabra << '\n';
}
