import unicodedata

una = "caf\u00e9"
otra = "cafe\u0301"

print(una, otra, una == otra)
print(una.encode().hex(" "))
print(otra.encode().hex(" "))
print(unicodedata.normalize("NFC", otra) == una)
