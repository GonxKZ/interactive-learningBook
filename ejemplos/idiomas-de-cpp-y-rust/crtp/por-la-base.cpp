#include "curvas.hpp"

// region: base
float media_crtp(const auto& c) { return c.media(); }
float media_base(const explicito::Curva& c) { return c.media(); }
// endregion

int main() {
    explicito::Recta r;
    return static_cast<int>(media_crtp(r) + media_base(r));
}
