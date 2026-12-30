#include <iostream>
#include <string>

int main() {
#ifndef VARIABLES
    // region: uno
    std::string nombre = "Ada";
    const bool hay = true;

    const std::string& quien = hay ? nombre : "nadie";
    nombre = "Eva";
    std::cout << quien << '\n';
    // endregion
#else
    // region: dos
    std::string nombre = "Ada", nadie = "nadie";
    const bool hay = true;

    const std::string& quien = hay ? nombre : nadie;
    nombre = "Eva";
    std::cout << quien << '\n';
    // endregion
#endif
}
