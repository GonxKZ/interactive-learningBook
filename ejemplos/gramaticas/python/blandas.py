import io
import keyword
import tokenize

programa = """\
match = [1, 2]
match match:
    case [a, b]:
        print(a + b)
"""

exec(programa)
for ficha in tokenize.generate_tokens(io.StringIO(programa).readline):
    if ficha.string in ("match", "case", "if", "="):
        print(ficha.start, tokenize.tok_name[ficha.type], ficha.string)
print(keyword.softkwlist)
