#include <algorithm>
#include <list>

int main() {
    std::list<int> notas{7, 3, 9};
    std::ranges::sort(notas);
}
