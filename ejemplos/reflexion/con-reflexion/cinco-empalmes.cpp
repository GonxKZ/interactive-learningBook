// Solo compila con GCC 16 y -std=c++26 -freflection.
#include <meta>
#include <print>
#include <vector>

struct Duende {
    int vidas() const { return 3; }
};

// region: reflejos
constexpr auto tipo = ^^double;
constexpr auto plantilla = ^^std::vector;
constexpr auto espacio = ^^std;
constexpr auto funcion = ^^Duende::vidas;
constexpr auto valor = std::meta::reflect_constant(40 + 2);
// endregion

int main() {
    // region: empalmes
    typename [:tipo:] metros = 1.5;
    typename [:plantilla:]<int> notas{7, 9};
    [:espacio:]::println("{} {} {} {}", metros, notas.size(), Duende{}.[:funcion:](), [:valor:]);
    // endregion
}
