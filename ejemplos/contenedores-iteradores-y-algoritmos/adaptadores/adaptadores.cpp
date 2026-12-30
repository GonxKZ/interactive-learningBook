#include <algorithm>
#include <iterator>
#include <print>
#include <sstream>
#include <string>
#include <vector>

int main() {
    std::istringstream texto("5 3 9 1");
    std::vector<int> v;
    std::copy(std::istream_iterator<int>(texto), std::istream_iterator<int>(),
              std::back_inserter(v));
    std::println("{}", v);

    std::sort(v.rbegin(), v.rend());
    std::println("{}", v);

    std::vector<std::string> a{"una frase que no cabe en el objeto", "otra"};
    std::vector<std::string> b(std::make_move_iterator(a.begin()),
                               std::make_move_iterator(a.end()));
    std::println("{} {}", a, b);
}
