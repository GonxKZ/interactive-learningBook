#include <iostream>
#include <memory>
#include <optional>
#include <string>
#include <utility>
#include <vector>

// region: vaciar
// Se queda con lo que le den y lo tira.
template <class T>
void vaciar(T&& x) {
    [[maybe_unused]] T suyo = std::move(x);
}
// endregion

int main() {
    // region: mover
    std::string texto = "un texto que no cabe dentro del objeto";
    std::vector<int> lista{1, 2, 3};
    std::unique_ptr<int> dueno = std::make_unique<int>(5);
    int numero = 7;
    std::optional<std::string> quiza = "algo";

    vaciar(std::move(texto));
    vaciar(std::move(lista));
    vaciar(std::move(dueno));
    vaciar(std::move(numero));
    vaciar(std::move(quiza));
    // endregion

    std::cout << std::boolalpha;
    // region: mirar
    std::cout << "texto    " << texto.size() << " letras\n";
    std::cout << "lista    " << lista.size() << " números\n";
    std::cout << "dueno    " << (dueno == nullptr ? "nulo" : "tiene algo") << '\n';
    std::cout << "numero   " << numero << '\n';
    std::cout << "quiza    " << (quiza.has_value() ? "tiene algo" : "vacío") << '\n';
    // endregion
}
