"""Se le da a `sorted` una función asíncrona para que ordene por precio."""
async def precio(cosa):
    return {"pan": 2, "queso": 9}[cosa]

print(sorted(["queso", "pan"], key=precio))
