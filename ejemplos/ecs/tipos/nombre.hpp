#pragma once
#include <cstdint>
#include <string_view>

// region: nombre
template <typename T> consteval std::uint32_t numero() {
    std::uint32_t suma = 2166136261;
    for (const char c : std::string_view{__PRETTY_FUNCTION__})
        suma = (suma ^ static_cast<unsigned char>(c)) * 16777619;
    return suma;
}
// endregion
