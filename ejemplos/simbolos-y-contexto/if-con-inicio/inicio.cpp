#include <map>
#include <print>
#include <string>

int main() {
    std::map<std::string, int> precios{{"pan", 120}};
    if (auto sitio = precios.find("pan"); sitio != precios.end()) {
        std::println("cuesta {}", sitio->second);
    }
}
