#include <concepts>
#include <vector>

// region: sin
template <class T>
bool tiene(const std::vector<T> &todos, const T &uno) {
  for (const T &otro : todos)
    if (otro == uno) return true;
  return false;
}
// endregion

// region: con
template <class T>
concept Comparable = requires(const T &a, const T &b) {
  { a == b } -> std::same_as<bool>;
};

template <class T>
  requires Comparable<T>
bool esta(const std::vector<T> &todos, const T &uno) {
  for (const T &otro : todos)
    if (otro == uno) return true;
  return false;
}
// endregion
