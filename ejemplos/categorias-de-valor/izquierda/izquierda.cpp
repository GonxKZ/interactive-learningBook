#include <iostream>
#include <string>

int main() {
    // region: constante
    const int tope = 10;
#ifdef CONSTANTE
    tope = 11;
#endif
    // endregion
    // region: temporal
    std::string{"uno"} = "dos";
    // endregion
    std::cout << "compila, y tope sigue en " << tope << '\n';
}
