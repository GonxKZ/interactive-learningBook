#include <string_view>

template <class T>
constexpr std::string_view tipo() {
    std::string_view texto = __PRETTY_FUNCTION__;
    auto desde = texto.find("T = ") + 4;
    auto hasta = texto.find(';', desde);
    if (hasta == texto.npos) hasta = texto.rfind(']');
    return texto.substr(desde, hasta - desde);
}
