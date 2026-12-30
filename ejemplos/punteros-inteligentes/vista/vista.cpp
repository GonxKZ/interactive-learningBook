#include <iostream>
#include <string>
#include <string_view>

// region: usar
std::string nombre() { return "un nombre que no cabe dentro del objeto"; }

int main() {
    std::string_view v = nombre();
    std::cout << v.size() << " letras" << std::endl;
    std::cout << v << std::endl;
}
// endregion
