#include <algorithm>
#include <math.h>

inline float lerp(float a, float b, float t) {
    return a + (b - a) * std::min(t, 1.0f);
}
