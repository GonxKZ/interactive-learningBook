#include <utility>

#include "espia.hpp"

// region: funciones
struct Hija : Espia {};

Espia un_parametro(Espia e) { return e; }

Espia otro_tipo() {
    Hija h;
    return h;
}

Espia segun(bool b) {
    if (b) {
        Espia x;
        return x;
    }
    Espia y;
    return y;
}

Espia una_static() {
    static Espia e;
    return e;
}
// endregion

int main() {
    std::puts("un_parametro");
    un_parametro(Espia{});
    std::puts("otro_tipo");
    otro_tipo();
    std::puts("segun, con true");
    segun(true);
    std::puts("segun, con false");
    segun(false);
    std::puts("una_static");
    una_static();
}
