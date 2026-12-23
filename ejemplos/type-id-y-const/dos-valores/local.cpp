#include <cstdio>

int main() {
    const int limite = 10;
    int* p = const_cast<int*>(&limite);
    *p = 99;
    std::printf("%d %d\n", limite, *p);
}
