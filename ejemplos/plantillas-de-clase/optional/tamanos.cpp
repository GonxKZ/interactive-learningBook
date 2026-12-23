#include <optional>
#include <print>
#include <string>

template <typename T>
void mostrar(char const* nombre) {
    std::println("{:<12} {:2}  con optional {:2}", nombre, sizeof(T), sizeof(std::optional<T>));
}

int main() {
    mostrar<bool>("bool");
    mostrar<int>("int");
    mostrar<double>("double");
    mostrar<std::string>("std::string");
}
