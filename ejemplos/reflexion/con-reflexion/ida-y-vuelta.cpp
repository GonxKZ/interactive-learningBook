// Solo compila con GCC 16 y -std=c++26 -freflection.
#include <meta>
#include <print>

struct Particula {
    float x, y, masa;
};

// region: entero
constexpr std::meta::info reflejo = ^^int;
using Entero = [:reflejo:];

Entero cuantas = 3;
// endregion

// region: miembro
constexpr std::meta::info cual = ^^Particula::masa;

int main() {
    Particula p{1, 2, 0.5f};
    p.[:cual:] = 8;
    std::println("{} partículas, y la primera pesa {}", cuantas, p.masa);
}
// endregion
