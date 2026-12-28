#include <cstdio>
#include <vector>

int main(int cuantas, char**) {
    std::vector<int> puertos(3);
    std::puts("voy a pedir el que no hay");
    std::fflush(stdout);
    std::printf("%d\n", puertos.at(cuantas + 6));
}
