#include <print>
#include <string>
#include <utility>
#include <vector>

std::vector<std::string> alumnos, socios;

template <typename T>
void apuntar_mal(T&& nombre) {
    alumnos.push_back(std::forward<T>(nombre));
    socios.push_back(std::forward<T>(nombre));
}

template <typename T>
void apuntar(T&& nombre) {
    alumnos.push_back(nombre);
    socios.push_back(std::forward<T>(nombre));
}

int main() {
    std::string ana = "Ana, la del segundo";
    apuntar_mal(ana);
    apuntar_mal(std::string("Eva, la del cuarto"));
    apuntar(std::string("Zoe, la del bajo"));
    std::println("{}\n{}", alumnos, socios);
}
