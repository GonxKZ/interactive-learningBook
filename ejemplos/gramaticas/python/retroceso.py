import re
import sys

n = int(sys.argv[1])
print(re.match(r"(a+)+b", "a" * n))
