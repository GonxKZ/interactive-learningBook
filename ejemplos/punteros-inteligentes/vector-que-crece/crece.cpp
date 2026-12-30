#include <iostream>
#include <vector>

// region: usar
void f(std::vector<int>& vi) {
    vi.push_back(9);
}

int main() {
    std::vector<int> vi{1, 2};
    auto p = vi.begin();
    f(vi);
    *p = 7;
    std::cout << vi[0] << '\n';
}
// endregion
