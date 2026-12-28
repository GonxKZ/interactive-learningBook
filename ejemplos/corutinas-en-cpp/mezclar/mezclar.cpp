#include "generador.hpp"
#include <print>

// region: mezclar
generador<int> de_tanto_en_tanto(int paso, int hasta) {
    for (int n = paso; n <= hasta; n += paso) co_yield n;
}

generador<int> mezcla(generador<int> una, generador<int> otra) {
    bool queda_una = una.siguiente();
    bool queda_otra = otra.siguiente();
    while (queda_una || queda_otra) {
        if (!queda_otra || (queda_una && una.valor() <= otra.valor())) {
            co_yield una.valor();
            queda_una = una.siguiente();
        } else {
            co_yield otra.valor();
            queda_otra = otra.siguiente();
        }
    }
}

int main() {
    for (auto lista = mezcla(de_tanto_en_tanto(3, 12), de_tanto_en_tanto(5, 20)); lista.siguiente();)
        std::print("{} ", lista.valor());
    std::println("");
}
// endregion
