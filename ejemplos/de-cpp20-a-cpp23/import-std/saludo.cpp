// region: saludo
import std;

int main() {
    std::vector<std::string> quienes{"Ana", "Luis"};
    for (const auto &quien : quienes) std::println("hola, {}", quien);
}
// endregion
