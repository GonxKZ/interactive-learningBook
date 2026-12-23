#include <cstdlib>

int main() {
    int* n = new int{3};
    std::free(n);
}
