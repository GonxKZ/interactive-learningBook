#include <charconv>
#include <cstdio>
#include <fstream>
#include <iterator>
#include <string>

// region: codigos
enum class Fallo { ninguno, no_se_abre, sin_puerto, no_es_un_numero };

Fallo leer_todo(const char* ruta, std::string& texto) {
    std::ifstream archivo(ruta);
    if (!archivo) return Fallo::no_se_abre;
    texto.assign(std::istreambuf_iterator<char>(archivo), {});
    return Fallo::ninguno;
}

Fallo buscar_puerto(const std::string& texto, std::string& letras) {
    auto donde = texto.find("puerto = ");
    if (donde == std::string::npos) return Fallo::sin_puerto;
    donde += 9;
    letras = texto.substr(donde, texto.find('\n', donde) - donde);
    return Fallo::ninguno;
}

Fallo a_numero(const std::string& letras, int& numero) {
    auto [hasta, error] = std::from_chars(letras.data(), letras.data() + letras.size(), numero);
    bool entero = error == std::errc{} && hasta == letras.data() + letras.size();
    return entero ? Fallo::ninguno : Fallo::no_es_un_numero;
}

Fallo leer_puerto(const char* ruta, int& puerto) {
    std::string texto, letras;
    if (Fallo f = leer_todo(ruta, texto); f != Fallo::ninguno) return f;
    if (Fallo f = buscar_puerto(texto, letras); f != Fallo::ninguno) return f;
    return a_numero(letras, puerto);
}
// endregion

const char* explicar(Fallo f) {
    switch (f) {
        case Fallo::ninguno: return "todo bien";
        case Fallo::no_se_abre: return "no se abre";
        case Fallo::sin_puerto: return "no dice el puerto";
        case Fallo::no_es_un_numero: return "el puerto no es un número";
    }
    return "?";
}

int main(int cuantas, char** palabras) {
    for (int i = 1; i < cuantas; ++i) {
        // region: usar
        int puerto = 0;
        Fallo f = leer_puerto(palabras[i], puerto);
        if (f == Fallo::ninguno)
            std::printf("%s: %d\n", palabras[i], puerto);
        else
            std::printf("%s: %s\n", palabras[i], explicar(f));
        // endregion
    }
}
