#include <print>
#include <vector>

int main() {
    std::vector<std::vector<int>> filas;
    filas.emplace_back(3);
    std::println("{}", filas);
#ifdef PUSH
    filas.push_back(3);
#endif
}
