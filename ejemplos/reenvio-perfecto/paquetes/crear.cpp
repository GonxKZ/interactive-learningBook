#include "maleta.hpp"
#include <memory>
#include <string>
#include <utility>

struct Viaje {
    std::string destino;
    Maleta maleta;
    int& billetes;
    Viaje(std::string const& d, Maleta&& m, int& b)
        : destino(d), maleta(std::move(m)), billetes(b) { --billetes; }
};

template <typename T, typename... Args>
std::unique_ptr<T> crear(Args&&... args) {
    return std::unique_ptr<T>(new T(std::forward<Args>(args)...));
}

int main() {
    int billetes = 10;
    auto viaje = crear<Viaje>("Lugo", Maleta{}, billetes);
    std::println("a {}, y quedan {} billetes", viaje->destino, billetes);
}
