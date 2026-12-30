#include <print>
#include <vector>

int main() {
    std::vector<int> notas{7, 5, 9};
    int &primera = notas[0];
    notas.push_back(4); // no cabe, y el vector se muda
    primera = 10;
    std::println("la primera nota es {}", notas[0]);
}
