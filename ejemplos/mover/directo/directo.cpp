#include <cstdio>

// region: espia
struct Espia {
    Espia() { std::puts("nace uno"); }
    Espia(const Espia&) { std::puts("se copia"); }
    Espia(Espia&&) noexcept { std::puts("se mueve"); }
};
// endregion

// region: usar
Espia crear() { return Espia(); }

int main() {
    Espia a = crear();
    (void)a;
}
// endregion
