#include <algorithm>
#include <vector>

int main() {
    std::vector<int> v(100, 7);
    std::sort(v.begin(), v.end(),
              [](int a, int b) { return a <= b; });
}
