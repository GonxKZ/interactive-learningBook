#include <print>
#include <string>
#include <vector>
#include "falla.hpp"

// region: probar
int main() {
    std::vector<std::string> aqui{"a", "b", "c"};
    const std::vector<std::string> alli{
        "un texto que no cabe dentro",
        "otro texto que tampoco cabe",
        "y uno más que no cabe dentro",
    };

    concedidas = 1;
    try {
        aqui = alli;
    } catch (const std::bad_alloc&) {
        concedidas = -1;
        std::println("no había memoria para todo");
    }
    std::println("{}", aqui);
}
// endregion
