#include <cstdio>

// region: interfaces
template <int N>
struct Interfaz {
    virtual void hacer() = 0;
    virtual ~Interfaz() = default;
};

struct Una : Interfaz<1> { void hacer() override {} };
struct Dos : Interfaz<1>, Interfaz<2> { void hacer() override {} };
struct Cuatro : Interfaz<1>, Interfaz<2>, Interfaz<3>, Interfaz<4> { void hacer() override {} };
// endregion

int main() {
    std::printf("%zu, %zu y %zu bytes\n", sizeof(Una), sizeof(Dos), sizeof(Cuatro));
}
