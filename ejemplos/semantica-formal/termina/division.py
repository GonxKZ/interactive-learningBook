import sys

x, y = int(sys.argv[1]), int(sys.argv[2])
r, q = x, 0
while y <= r:
    r = r - y
    q = q + 1
print(f"{q} y sobran {r}")
