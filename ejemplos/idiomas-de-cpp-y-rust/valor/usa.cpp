#include <memory>
#include <print>

#include "emisor.hpp"

int main() {
    Emisor uno;
    Emisor otro = uno;
    otro.apaga();
    std::println("uno {}, otro {}", uno.vivas(), otro.vivas());
    std::println("sizeof {}", sizeof(Emisor));
#ifdef __cpp_lib_indirect
    std::println("esta biblioteca trae std::indirect");
#else
    std::println("esta biblioteca no trae std::indirect");
#endif
}
