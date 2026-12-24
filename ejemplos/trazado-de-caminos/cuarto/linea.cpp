// Una línea al azar de las que entren, sin saber cuántas son.
#include <iostream>
#include <sstream>
#include <string>

#include "basico.hpp"

// region: linea
// `pesa` dice cuánto cuenta cada línea. Con 1 para todas, salen por igual.
template <typename Pesa>
std::string una_linea(std::istream& entra, Pesa pesa, Azar& azar) {
    std::string elegida;
    float suma = 0;
    for (std::string linea; std::getline(entra, linea);) {
        const float peso = pesa(linea);
        suma += peso;
        if (azar() * suma < peso) elegida = linea;
    }
    return elegida;
}
// endregion

// Lo mismo, con la suma puesta al día demasiado tarde.
std::string tarde(std::istream& entra, Azar& azar) {
    std::string elegida;
    float suma = 0;
    for (std::string linea; std::getline(entra, linea);) {
        if (azar() * suma < 1) elegida = linea;
        suma += 1;
    }
    return elegida;
}

float igual(const std::string&) { return 1; }
float por_letras(const std::string& linea) { return static_cast<float>(linea.size()); }

int main() {
    std::stringstream todo;
    todo << std::cin.rdbuf();
    std::vector<std::string> lineas;
    for (std::string l; std::getline(todo, l);) lineas.push_back(l);

    const int veces = 200'000;
    std::vector<int> a(lineas.size()), b(a), c(a);
    Azar azar(29);
    const auto cual = [&](const std::string& l) {
        return static_cast<std::size_t>(std::ranges::find(lineas, l) - lineas.begin());
    };
    for (int v = 0; v < veces; ++v) {
        std::istringstream una{todo.str()}, otra{todo.str()}, mal{todo.str()};
        ++a[cual(una_linea(una, igual, azar))];
        ++b[cual(una_linea(otra, por_letras, azar))];
        ++c[cual(tarde(mal, azar))];
    }
    std::printf("línea          por igual   por letras   sumando tarde\n");
    for (std::size_t i = 0; i < lineas.size(); ++i)
        std::printf("%-12s    %5.1f %%      %5.1f %%         %5.1f %%\n", lineas[i].c_str(), 100.0 * a[i] / veces,
                    100.0 * b[i] / veces, 100.0 * c[i] / veces);
}
