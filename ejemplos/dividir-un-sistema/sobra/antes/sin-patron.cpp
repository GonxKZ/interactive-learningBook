#include <algorithm>
#include <iostream>
#include <string>
#include <vector>

// region: directo
void escribir(std::vector<std::string> titulos) {
    std::ranges::sort(titulos);
    for (const std::string& t : titulos) std::cout << t << '\n';
}
// endregion

int main() {
    escribir({"procesos", "hilos", "memoria virtual"});
}
