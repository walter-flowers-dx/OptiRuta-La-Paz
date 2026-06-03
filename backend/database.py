from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker

# IMPORTANTE: Cambia "tu_contraseña" por la contraseña real de tu PostgreSQL
# El formato es: postgresql://usuario:contraseña@servidor:puerto/nombre_base_datos
URL_BASE_DATOS = "postgresql://postgres:admin123@localhost:5432/optiruta_db"

engine = create_engine(URL_BASE_DATOS)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()

# Esta función nos permitirá abrir y cerrar la conexión en cada petición web
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()