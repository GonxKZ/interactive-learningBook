#pragma once
#include <charconv>
#include <expected>
#include <string>
#include <string_view>
#include <vector>

// region: tipo
using Quejas = std::vector<std::string>;

template <class T>
using Valido = std::expected<T, Quejas>;

struct Inscripcion {
    std::string nombre;
    int edad;
    int kilometros;
    std::string telefono;
};
// endregion

// region: campos
inline Valido<std::string> nombre(std::string_view t) {
    if (t.empty()) return std::unexpected{Quejas{"falta el nombre"}};
    return std::string{t};
}
inline Valido<int> entre(std::string_view que, std::string_view t, int desde,
                         int hasta) {
    int n = 0;
    const auto [fin, error] = std::from_chars(t.data(), t.data() + t.size(), n);
    if (error != std::errc{} || fin != t.data() + t.size())
        return std::unexpected{Quejas{std::string{que} + " no es un número"}};
    if (n < desde || n > hasta)
        return std::unexpected{Quejas{std::string{que} + " no puede ser " +
                                      std::string{t}}};
    return n;
}
inline Valido<std::string> telefono(std::string_view t) {
    if (t.size() != 9)
        return std::unexpected{Quejas{"al teléfono le sobran o le faltan cifras"}};
    return std::string{t};
}
// endregion
