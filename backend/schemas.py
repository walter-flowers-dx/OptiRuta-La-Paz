from pydantic import BaseModel
from typing import List
# Este es el molde básico de lo que pediremos
class VehiculoCreate(BaseModel):
    placa: str
    tipo: str
    capacidad_kg: float

# Este es el molde de lo que responderemos (incluyendo el ID que crea la base de datos)
class VehiculoResponse(VehiculoCreate):
    id: int

    class Config:
        from_attributes = True

class Coordenada(BaseModel):
    lat: float
    lng: float

class RutaRequest(BaseModel):
    puntos: List[Coordenada]       