from fastapi import FastAPI, Depends
from fastapi.middleware.cors import CORSMiddleware # NUEVO IMPORT
from sqlalchemy.orm import Session
import models
import schemas
import requests
from database import engine, get_db

models.Base.metadata.create_all(bind=engine)

app = FastAPI(title="OptiRuta API")

# CONFIGURACIÓN DE CORS (Para que React pueda hablar con FastAPI)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"], # La dirección de tu panel React
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
def read_root():
    return {"mensaje": "Servidor de OptiRuta La Paz activo y conectado"}

@app.post("/vehiculos/", response_model=schemas.VehiculoResponse)
def crear_vehiculo(vehiculo: schemas.VehiculoCreate, db: Session = Depends(get_db)):
    nuevo_vehiculo = models.Vehiculo(
        placa=vehiculo.placa,
        tipo=vehiculo.tipo,
        capacidad_kg=vehiculo.capacidad_kg
    )
    db.add(nuevo_vehiculo)
    db.commit()
    db.refresh(nuevo_vehiculo)
    return nuevo_vehiculo

@app.get("/vehiculos/")
def obtener_vehiculos(db: Session = Depends(get_db)):
    vehiculos = db.query(models.Vehiculo).all()
    return vehiculos

@app.post("/calcular-ruta/")
def calcular_ruta_optima(datos: schemas.RutaRequest):
    if len(datos.puntos) < 2:
        return {"error": "Se necesitan al menos 2 puntos para calcular una ruta."}

    # OSRM requiere las coordenadas en formato "longitud,latitud"
    coordenadas_str = ";".join([f"{p.lng},{p.lat}" for p in datos.puntos])
    
    # Llamamos al motor de rutas de calles reales
    url_osrm = f"http://router.project-osrm.org/route/v1/driving/{coordenadas_str}?overview=full&geometries=geojson"
    
    try:
        respuesta = requests.get(url_osrm)
        data = respuesta.json()
        
        if data["code"] != "Ok":
            return {"error": "No se pudo calcular la ruta en esas calles."}
            
        # Extraemos la geometría de la ruta (la línea que dibujaremos)
        geometria = data["routes"][0]["geometry"]["coordinates"]
        distancia_metros = data["routes"][0]["distance"]
        duracion_segundos = data["routes"][0]["duration"]
        
        # OSRM devuelve [lng, lat], pero Leaflet en React necesita [lat, lng]
        ruta_formateada = [[coord[1], coord[0]] for coord in geometria]
        
        # Aquí es donde en el futuro integrarás tus fórmulas de penalización topográfica
        
        return {
            "distancia_km": round(distancia_metros / 1000, 2),
            "duracion_minutos": round(duracion_segundos / 60, 2),
            "ruta_dibujo": ruta_formateada
        }
        
    except Exception as e:
        return {"error": str(e)}