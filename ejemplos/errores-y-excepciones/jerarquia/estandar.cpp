#include <cstdint>
#include <cstdio>
#include <cxxabi.h>
#include <exception>
#include <functional>
#include <new>
#include <optional>
#include <stdexcept>
#include <string>
#include <typeinfo>
#include <vector>

// region: probar
template <class F>
void probar(const char* que, F hacer) {
    try {
        hacer();
    } catch (const std::exception& e) {
        const char* rama = dynamic_cast<const std::logic_error*>(&e)     ? "logic_error"
                           : dynamic_cast<const std::runtime_error*>(&e) ? "runtime_error"
                                                                         : "exception";
        int estado = 0;
        char* nombre = abi::__cxa_demangle(typeid(e).name(), nullptr, nullptr, &estado);
        std::printf("%-22s %-26s de %-14s «%s»\n", que, nombre, rama, e.what());
        std::free(nombre);
    }
}
// endregion

int main() {
    // region: casos
    std::vector<int> tres(3);
    std::optional<int> nada;
    std::function<void()> ninguna;
    volatile std::size_t mucho = SIZE_MAX;
    probar("tres.at(7)", [&] { tres.at(7) = 1; });
    probar("stoi(\"hola\")", [] { (void)std::stoi("hola"); });
    probar("stoi(\"99999999999\")", [] { (void)std::stoi("99999999999"); });
    probar("tres.resize(mucho)", [&] { tres.resize(mucho); });
    probar("new char[mucho / 4]", [&] { delete[] new char[mucho / 4]; });
    probar("nada.value()", [&] { (void)nada.value(); });
    probar("ninguna()", [&] { ninguna(); });
    // endregion
}
