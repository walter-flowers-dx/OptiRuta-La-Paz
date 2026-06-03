import { useState, useEffect } from 'react'
import axios from 'axios'
import { MapContainer, TileLayer, Marker, Popup, useMapEvents, Polyline } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'

const LA_PAZ_CENTER = [-16.5000, -68.1193]

function App() {
  const [vehiculos, setVehiculos] = useState([])
  const [placa, setPlaca] = useState('')
  const [tipo, setTipo] = useState('')
  const [capacidad, setCapacidad] = useState('')
  
  // NUEVO ESTADO: Para guardar qué vehículo eligió el despachador para la ruta
  const [vehiculoSeleccionado, setVehiculoSeleccionado] = useState('')
  
  const [puntosEntrega, setPuntosEntrega] = useState([])
  const [rutaTrazada, setRutaTrazada] = useState([])
  const [metricasRuta, setMetricasRuta] = useState(null)

  const cargarVehiculos = async () => {
    try {
      const respuesta = await axios.get('http://127.0.0.1:8000/vehiculos/')
      setVehiculos(respuesta.data)
    } catch (error) {
      console.error("Error", error)
    }
  }

  const registrarVehiculo = async (e) => {
    e.preventDefault()
    try {
      await axios.post('http://127.0.0.1:8000/vehiculos/', {
        placa, tipo, capacidad_kg: parseFloat(capacidad)
      })
      setPlaca(''); setTipo(''); setCapacidad('')
      cargarVehiculos()
    } catch (error) {
      console.error("Error", error)
    }
  }

  const procesarRuta = async () => {
    // NUEVA VALIDACIÓN: Obligamos a elegir un vehículo
    if (!vehiculoSeleccionado) {
      alert("⚠️ ERROR: Debes seleccionar un vehículo de la flota para calcular las restricciones topográficas y de capacidad.")
      return
    }

    if (puntosEntrega.length < 2) {
      alert("Por favor, marca al menos 2 puntos en el mapa.")
      return
    }

    try {
      // En un futuro, aquí le enviarías también el 'vehiculoSeleccionado' al backend
      // para que Python sepa si es un camión pesado o una moto y cambie el algoritmo.
      const respuesta = await axios.post('http://127.0.0.1:8000/calcular-ruta/', {
        puntos: puntosEntrega
      })
      
      if (respuesta.data.error) {
        alert(respuesta.data.error)
      } else {
        setRutaTrazada(respuesta.data.ruta_dibujo)
        setMetricasRuta({
          km: respuesta.data.distancia_km,
          min: respuesta.data.duracion_minutos
        })
      }
    } catch (error) {
      console.error("Error calculando ruta", error)
    }
  }

  const limpiarMapa = () => {
    setPuntosEntrega([])
    setRutaTrazada([])
    setMetricasRuta(null)
    setVehiculoSeleccionado('') // Limpiamos la selección también
  }

  useEffect(() => { cargarVehiculos() }, [])

  const ClicEnMapa = () => {
    useMapEvents({
      click(e) {
        setPuntosEntrega([...puntosEntrega, { lat: e.latlng.lat, lng: e.latlng.lng }])
      },
    })
    return null
  }

  return (
    <div style={{ padding: '30px', fontFamily: 'system-ui, sans-serif' }}>
      <h1 style={{ color: '#1e3a8a' }}>OptiRuta - Centro de Control Logístico</h1>
      <hr style={{ marginBottom: '30px' }} />
      
      <div style={{ display: 'flex', gap: '30px', flexWrap: 'wrap' }}>
        <div style={{ flex: '1', minWidth: '300px', background: '#f8fafc', padding: '20px', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
          <h3 style={{ marginTop: 0 }}>Registrar Unidad</h3>
          <form onSubmit={registrarVehiculo} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <input placeholder="Placa" value={placa} onChange={(e) => setPlaca(e.target.value)} required style={{ padding: '8px' }}/>
            <input placeholder="Tipo" value={tipo} onChange={(e) => setTipo(e.target.value)} required style={{ padding: '8px' }}/>
            <input type="number" placeholder="Capacidad (KG)" value={capacidad} onChange={(e) => setCapacidad(e.target.value)} required style={{ padding: '8px' }}/>
            <button type="submit" style={{ padding: '10px', background: '#2563eb', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>Guardar</button>
          </form>
        </div>

        <div style={{ flex: '2', minWidth: '400px' }}>
          <h3 style={{ marginTop: 0 }}>Flota Disponible</h3>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', background: 'white' }}>
            <thead>
              <tr style={{ background: '#e2e8f0' }}>
                <th style={{ padding: '10px', borderBottom: '2px solid #cbd5e1' }}>Placa</th>
                <th style={{ padding: '10px', borderBottom: '2px solid #cbd5e1' }}>Tipo</th>
                <th style={{ padding: '10px', borderBottom: '2px solid #cbd5e1' }}>Capacidad</th>
              </tr>
            </thead>
            <tbody>
              {vehiculos.map((v) => (
                <tr key={v.id} style={{ borderBottom: '1px solid #e2e8f0' }}>
                  <td style={{ padding: '10px', fontWeight: 'bold' }}>{v.placa}</td>
                  <td style={{ padding: '10px' }}>{v.tipo}</td>
                  <td style={{ padding: '10px' }}>{v.capacidad_kg} kg</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* CONTROLES DEL MOTOR DE ENRUTAMIENTO */}
      <div style={{ marginTop: '30px', padding: '15px', background: '#e0f2fe', borderRadius: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '15px' }}>
        <div>
          <h3 style={{ margin: 0, color: '#0369a1' }}>Asignación Algorítmica</h3>
          <p style={{ margin: '5px 0 0 0', fontSize: '14px' }}>1. Selecciona la unidad | 2. Marca los puntos en el mapa | 3. Calcula</p>
        </div>
        
        <div style={{ display: 'flex', gap: '15px', alignItems: 'center', flexWrap: 'wrap' }}>
          
          {/* NUEVO SELECTOR DE VEHÍCULOS DINÁMICO */}
          <select 
            value={vehiculoSeleccionado} 
            onChange={(e) => setVehiculoSeleccionado(e.target.value)}
            style={{ padding: '10px', borderRadius: '4px', border: '1px solid #cbd5e1', cursor: 'pointer', fontWeight: 'bold' }}
          >
            <option value="">-- Asignar Vehículo --</option>
            {vehiculos.map((v) => (
              <option key={v.id} value={v.id}>
                {v.placa} ({v.tipo} - {v.capacidad_kg}kg)
              </option>
            ))}
          </select>

          {metricasRuta && (
            <div style={{ background: 'white', padding: '8px 15px', borderRadius: '4px', fontWeight: 'bold', color: '#16a34a', border: '1px solid #16a34a' }}>
              Ruta generada: {metricasRuta.km} km | {metricasRuta.min} min
            </div>
          )}
          
          <button onClick={limpiarMapa} style={{ padding: '10px 15px', background: '#ef4444', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>Limpiar</button>
          <button onClick={procesarRuta} style={{ padding: '10px 20px', background: '#16a34a', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}>⚙️ Calcular Ruta Óptima</button>
        </div>
      </div>

      <div style={{ height: '500px', width: '100%', borderRadius: '8px', overflow: 'hidden', border: '2px solid #cbd5e1', marginTop: '15px' }}>
        <MapContainer center={LA_PAZ_CENTER} zoom={13} style={{ height: '100%', width: '100%' }}>
          <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" attribution='&copy; OpenStreetMap contributors' />
          <ClicEnMapa />
          
          {puntosEntrega.map((punto, index) => (
            <Marker key={index} position={[punto.lat, punto.lng]}>
              <Popup>{index === 0 ? "Punto de Partida" : `Entrega #${index}`}</Popup>
            </Marker>
          ))}
          
          {rutaTrazada.length > 0 && (
            <Polyline positions={rutaTrazada} color="#2563eb" weight={5} />
          )}
        </MapContainer>
      </div>
    </div>
  )
}

export default App