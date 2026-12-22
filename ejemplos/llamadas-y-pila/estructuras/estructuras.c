struct par  { long x, y; };       // 16 bytes
struct trio { long x, y, z; };    // 24 bytes

struct par  dos(long n)  { return (struct par){n, 2}; }
struct trio tres(long n) { return (struct trio){n, 2, 3}; }

long suma(struct trio t) { return t.x + t.y + t.z; }
