#pragma once
#include <charconv>
#include <string_view>

struct Partes { std::string_view h, m, s; bool bien; };

inline Partes parte(std::string_view t) {
    const auto uno = t.find(':');
    if (uno == t.npos) return {t, t, t, false};
    const auto dos = t.find(':', uno + 1);
    if (dos == t.npos) return {t, t, t, false};
    return {t.substr(0, uno), t.substr(uno + 1, dos - uno - 1),
            t.substr(dos + 1), true};
}
inline bool lee(std::string_view t, int& n) {
    const auto [fin, error] = std::from_chars(t.data(), t.data() + t.size(), n);
    return error == std::errc{} && fin == t.data() + t.size();
}
