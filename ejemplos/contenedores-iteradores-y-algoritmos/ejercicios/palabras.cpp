#include <algorithm>
#include <iterator>
#include <print>
#include <sstream>
#include <string>
#include <vector>

int main() {
    std::istringstream texto("uno dos uno tres dos uno");
    std::vector<std::string> palabras(
        std::istream_iterator<std::string>(texto), {});

    std::sort(palabras.begin(), palabras.end());
    for (auto i = palabras.begin(); i != palabras.end();) {
        auto j = std::find_if(i, palabras.end(),
                              [&](std::string const& p) { return p != *i; });
        std::println("{} {}", *i, j - i);
        i = j;
    }
}
