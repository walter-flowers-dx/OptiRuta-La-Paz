from sqlalchemy import Column, Integer, String, Float
from database import Base

class Vehiculo(Base):
    __tablename__ = "vehiculos"

    id = Column(Integer, primary_key=True, index=True)
    placa = Column(String, unique=True, index=True)
    tipo = Column(String) # Ej: "Camion Pesado", "Minivan"
    capacidad_kg = Column(Float)
    
    # Aquí podríamos añadir una columna para la "inclinación máxima tolerada"
    # que luego usará tu algoritmo VRP para evitar las subidas empinadas de La Paz.