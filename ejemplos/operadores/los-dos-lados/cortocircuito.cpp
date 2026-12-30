#include <iostream>

// region: tipo
struct Respuesta {
    bool valor;
};
Respuesta operator&&(Respuesta a, Respuesta b) { return {a.valor && b.valor}; }
// endregion

// region: preguntar
Respuesta hay_particula() {
    std::cout << "  ¿hay partícula? no\n";
    return {false};
}
Respuesta esta_alta() {
    std::cout << "  ¿está alta?\n";
    return {true};
}

int main() {
    std::cout << "con Respuesta\n";
    const Respuesta r = hay_particula() && esta_alta();
    std::cout << "con bool\n";
    const bool b = hay_particula().valor && esta_alta().valor;
    std::cout << r.valor << ' ' << b << '\n';
}
// endregion
