#include <charconv>
#include <cstdio>
#include <fstream>
#include <iterator>
#include <stdexcept>
#include <string>

// region: excepciones
std::string leer_todo(const char* ruta) {
    std::ifstream archivo(ruta);
    if (!archivo) throw std::runtime_error("no se abre");
    return {std::istreambuf_iterator<char>(archivo), {}};
}

std::string buscar_puerto(const std::string& texto) {
    auto donde = texto.find("puerto = ");
    if (donde == std::string::npos) throw std::runtime_error("no dice el puerto");
    donde += 9;
    return texto.substr(donde, texto.find('\n', donde) - donde);
}

int a_numero(const std::string& letras) {
    int numero = 0;
    auto [hasta, error] = std::from_chars(letras.data(), letras.data() + letras.size(), numero);
    bool entero = error == std::errc{} && hasta == letras.data() + letras.size();
    if (!entero) throw std::runtime_error("el puerto no es un número");
    return numero;
}

int leer_puerto(const char* ruta) {
    return a_numero(buscar_puerto(leer_todo(ruta)));
}
// endregion

int main(int cuantas, char** palabras) {
    for (int i = 1; i < cuantas; ++i) {
        // region: usar
        try {
            std::printf("%s: %d\n", palabras[i], leer_puerto(palabras[i]));
        } catch (const std::runtime_error& e) {
            std::printf("%s: %s\n", palabras[i], e.what());
        }
        // endregion
    }
}
