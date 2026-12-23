#include <print>

struct Permiso { bool vale; };

Permiso operator&&(Permiso x, Permiso y) {
    return {x.vale && y.vale};
}

bool mirar(const char* que, bool vale) {
    std::print("{} ", que);
    return vale;
}

Permiso pedir(const char* que, bool vale) {
    return {mirar(que, vale)};
}

int main() {
    bool a = mirar("llave", false) && mirar("puerta", true);
    std::println("-> {}", a);
    Permiso b = pedir("llave", false) && pedir("puerta", true);
    std::println("-> {}", b.vale);
}
