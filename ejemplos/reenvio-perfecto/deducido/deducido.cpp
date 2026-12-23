#include "nombre.hpp"
#include <print>
#include <utility>

template <typename T>
void recibir(T&&) { std::println("T = {:<12} T&& = {}", nombre<T>(), nombre<T&&>()); }

int main() {
    int nota = 7;
    int const fija = 7;
    recibir(nota);
    recibir(fija);
    recibir(7);
    recibir(std::move(nota));
}
