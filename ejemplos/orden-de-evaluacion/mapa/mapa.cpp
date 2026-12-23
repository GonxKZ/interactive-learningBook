#include <map>
#include <print>

int main() {
    std::map<int, int> m;
    m[0] = m.size();
    std::println("{}", m);
}
