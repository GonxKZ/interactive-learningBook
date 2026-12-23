#include <iostream>

// region: quieto
struct Quieto {
    int n;
    explicit Quieto(int v) : n(v) {}
    Quieto(const Quieto&) = delete;
    Quieto(Quieto&&) = delete;
};

Quieto crear() { return Quieto(5); }
// endregion

int main() {
    // region: usar
    Quieto a = Quieto(Quieto(crear()));
    // endregion
    std::cout << a.n << '\n';
}
