#include <utility>

#include "espia.hpp"

// region: una
Espia una() {
    Espia e;
    return e;
}
// endregion
// region: dos
Espia dos(bool b) {
    Espia x, y;
    if (b) return x;
    return y;
}
// endregion
// region: condicional
Espia condicional(bool b) {
    Espia x, y;
    return b ? x : y;
}
// endregion
// region: con-move
Espia con_move() {
    Espia e;
    return std::move(e);
}
// endregion

int main(int argc, char**) {
    std::puts("una");
    una();
    std::puts("dos");
    dos(argc == 1);
    std::puts("condicional");
    condicional(argc == 1);
    std::puts("con_move");
    con_move();
}
