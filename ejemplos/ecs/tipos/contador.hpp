#pragma once
#include <cstdint>

// region: contador
inline std::uint32_t siguiente() {
    static std::uint32_t cuantos = 0;
    return cuantos++;
}
template <typename T> std::uint32_t numero() {
    static const std::uint32_t suyo = siguiente();
    return suyo;
}
// endregion
