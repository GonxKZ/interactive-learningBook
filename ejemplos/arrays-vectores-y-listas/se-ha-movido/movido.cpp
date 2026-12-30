#include <cstdio>
#include <vector>

int main() {
    std::vector<int> notas{7, 5, 9, 6};
    const int& primera = notas[0];
    std::printf("la primera nota es %d\n", primera);
    notas.push_back(8);
    std::printf("la primera nota es %d\n", primera);
}
