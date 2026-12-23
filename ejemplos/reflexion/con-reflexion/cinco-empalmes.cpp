// Solo compila con GCC 16 y -std=c++26 -freflection.
#include <meta>
#include <print>
#include <string>
#include <vector>

// region: reflejos
constexpr auto tipo = ^^double;
constexpr auto plantilla = ^^std::vector;
constexpr auto espacio = ^^std;
constexpr auto funcion = ^^std::string::size;
constexpr auto valor = std::meta::reflect_constant(40 + 2);
// endregion

int main() {
    // region: empalmes
    typename [:tipo:] metros = 1.5;
    typename [:plantilla:]<int> notas{7, 9};
    [:espacio:]::string saludo = "hola";
    std::println("{} {} {} {}", metros, notas.size(), saludo.[:funcion:](), [:valor:]);
    // endregion
}
