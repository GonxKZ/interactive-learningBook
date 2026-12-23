#pragma once
#include <string_view>

// Lo que el compilador ha puesto en T, sacado del nombre que le da a esta función.
template <typename T>
constexpr std::string_view nombre() {
    std::string_view todo = __PRETTY_FUNCTION__;
    auto desde = todo.find("T = ") + 4;
    auto hasta = todo.find(';', desde);
    if (hasta == std::string_view::npos) hasta = todo.size() - 1;
    return todo.substr(desde, hasta - desde);
}
