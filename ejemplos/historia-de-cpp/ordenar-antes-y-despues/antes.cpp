#include <algorithm>
#include <cstdio>
#include <string>
#include <vector>

struct MasCorto {
    bool operator()(const std::string& a, const std::string& b) const {
        return a.size() < b.size();
    }
};

int main() {
    std::vector<std::string> nombres;
    nombres.push_back("Stepanov");
    nombres.push_back("Lee");
    nombres.push_back("Koenig");
    std::sort(nombres.begin(), nombres.end(), MasCorto());
    for (std::vector<std::string>::const_iterator i = nombres.begin();
         i != nombres.end(); ++i) {
        std::printf("%s\n", i->c_str());
    }
}
