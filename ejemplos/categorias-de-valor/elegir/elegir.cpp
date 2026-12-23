#include <iostream>
#include <string>
#include <utility>

// region: versiones
void guardar(const std::string& t) { std::cout << "copio       " << t << '\n'; }
void guardar(std::string&& t)      { std::cout << "me lo quedo " << t << '\n'; }
// endregion

int main() {
    // region: llamadas
    std::string nombre = "Ada";
    const std::string fija = "Eva";

    guardar(nombre);
    guardar(nombre + " Byron");
    guardar("Lea");
    guardar(std::move(nombre));
    guardar(std::move(fija));
    // endregion
}
