#include <iostream>

struct Espia {
    Espia() = default;
    Espia(const Espia&) { std::cout << "se copia\n"; }
    Espia(Espia&&) noexcept { std::cout << "se mueve\n"; }
};

struct Pareja {
    Espia primero, segundo;
};

Espia global;

// region: funciones
Espia del_parametro(Espia e) { return e; }
Espia entre_parentesis(Espia e) { return (e); }
Espia de_la_referencia(Espia&& e) { return e; }
Espia de_un_miembro(Pareja p) { return p.primero; }
Espia de_fuera() { return global; }
// endregion

int main() {
    std::cout << "un parámetro       ";
    del_parametro({});
    std::cout << "entre paréntesis   ";
    entre_parentesis({});
    std::cout << "un parámetro &&    ";
    de_la_referencia({});
    std::cout << "su primer miembro  ";
    de_un_miembro({});
    std::cout << "una global         ";
    de_fuera();
}
