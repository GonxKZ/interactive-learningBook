#include <charconv>
#include <cstdio>
#include <expected>
#include <fstream>
#include <iterator>
#include <string>

// region: expected
template <class T>
using Quiza = std::expected<T, const char*>;

Quiza<std::string> leer_todo(const char* ruta) {
    std::ifstream archivo(ruta);
    if (!archivo) return std::unexpected("no se abre");
    return std::string(std::istreambuf_iterator<char>(archivo), {});
}

Quiza<std::string> buscar_puerto(const std::string& texto) {
    auto donde = texto.find("puerto = ");
    if (donde == std::string::npos) return std::unexpected("no dice el puerto");
    donde += 9;
    return texto.substr(donde, texto.find('\n', donde) - donde);
}

Quiza<int> a_numero(const std::string& letras) {
    int numero = 0;
    auto [hasta, error] = std::from_chars(letras.data(), letras.data() + letras.size(), numero);
    bool entero = error == std::errc{} && hasta == letras.data() + letras.size();
    if (!entero) return std::unexpected("el puerto no es un número");
    return numero;
}

Quiza<int> leer_puerto(const char* ruta) {
    return leer_todo(ruta).and_then(buscar_puerto).and_then(a_numero);
}
// endregion

int main(int cuantas, char** palabras) {
    for (int i = 1; i < cuantas; ++i) {
        // region: usar
        Quiza<int> puerto = leer_puerto(palabras[i]);
        if (puerto)
            std::printf("%s: %d\n", palabras[i], *puerto);
        else
            std::printf("%s: %s\n", palabras[i], puerto.error());
        // endregion
    }
}
