#include "recorridos.hpp"

// region: a-mano
Cuentas a_mano(std::string_view texto) {  // el wc de Kernighan y Ritchie
    Cuentas n;
    bool dentro = false;
    for (const char c : texto) {
        ++n.letras;
        if (c == '\n') ++n.lineas;
        if (blanco(c)) {
            dentro = false;
        } else if (!dentro) {
            dentro = true;
            ++n.palabras;
        }
    }
    return n;
}
// endregion
