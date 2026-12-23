#include <cstddef>
#include <print>
#include <tuple>
#include <utility>

struct Fila {
    char letra;
    int numero;
    double precio;
};

int main() {
    Fila fila{};
    std::pair<char, int> pareja;
    std::tuple<char, int, double> trio;

    auto lejos = [](auto const& todo, auto const& parte) {
        return reinterpret_cast<char const*>(&parte) - reinterpret_cast<char const*>(&todo);
    };

    std::println("Fila   {:2} bytes: {} {} {}", sizeof fila, lejos(fila, fila.letra),
                 lejos(fila, fila.numero), lejos(fila, fila.precio));
    std::println("pair   {:2} bytes: {} {}", sizeof pareja, lejos(pareja, pareja.first),
                 lejos(pareja, pareja.second));
    std::println("tuple  {:2} bytes: {} {} {}", sizeof trio, lejos(trio, std::get<0>(trio)),
                 lejos(trio, std::get<1>(trio)), lejos(trio, std::get<2>(trio)));
}
