#include "fuerzas.hpp"

// region: llama
Vector2 con_publica(const FuerzaPublica& f, Vector2 p, float masa) {
    return f.en(p, masa);
}
Vector2 con_nvi(const Fuerza& f, Vector2 p, float masa) {
    return f.en(p, masa);
}
// endregion
