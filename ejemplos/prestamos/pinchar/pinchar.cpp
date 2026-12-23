#include <cstdio>
#include <vector>

int main() {
    std::vector<int> notas{7, 8, 9};
    const int& primera = notas[0];
    notas.push_back(10);
    std::printf("%d\n", primera);
}
