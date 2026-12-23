#include <vector>

template <typename T>
using Lista = std::vector<T>;

template <>
using Lista<bool> = std::vector<char>;
