#include <print>
#include <string>

void anotar(bool hecho) { std::println("hecho: {}", hecho); }
void anotar(std::string const& t) { std::println("texto: {}", t); }

int main() {
    anotar("comprar pan");
}
