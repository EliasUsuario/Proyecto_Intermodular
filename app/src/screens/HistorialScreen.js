// HistorialScreen.js - histórico de movimientos de un consumible (solo administrador)
// Alumno: Elías Martínez
// La API devuelve los últimos 50 movimientos, del más reciente al más antiguo.

import { useEffect, useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { historialConsumible } from '../api';
import { colores, estilos } from '../tema';
import { formatearFecha, textoMovimiento } from '../formato';

export default function HistorialScreen({ route }) {
  const { idArticulo, nombre } = route.params;
  const insets = useSafeAreaInsets();

  const [movimientos, setMovimientos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  async function cargar() {
    setCargando(true);
    setError('');
    try {
      const datos = await historialConsumible(idArticulo);
      setMovimientos(datos);
    } catch (e) {
      setError(e.message);
    } finally {
      setCargando(false);
    }
  }

  // se carga al abrir la pantalla
  useEffect(() => {
    cargar();
  }, []);

  return (
    <View style={estilos.pantalla}>
      <FlatList
        data={movimientos}
        keyExtractor={(movimiento) => String(movimiento.id_movimiento)}
        refreshing={cargando}
        onRefresh={cargar} // tirar hacia abajo para actualizar
        contentContainerStyle={{ padding: 20, paddingBottom: insets.bottom + 20 }}
        ListHeaderComponent={
          <View style={{ marginBottom: 14 }}>
            <Text style={propios.titulo}>{nombre}</Text>
            <Text style={estilos.textoSecundario}>Últimos movimientos</Text>
            {error !== '' && (
              <View style={[estilos.cajaError, { marginTop: 12 }]}>
                <Text style={estilos.textoError}>{error}</Text>
              </View>
            )}
          </View>
        }
        ListEmptyComponent={
          cargando || error !== '' ? null : (
            <Text style={estilos.textoSecundario}>Todavía no hay movimientos.</Text>
          )
        }
        renderItem={({ item }) => (
          <View style={propios.fila}>
            {/* lo que se sumó (verde) o se gastó (oscuro) */}
            <Text style={[propios.cantidad, { color: item.cantidad > 0 ? '#2E7D32' : colores.tinta }]}>
              {textoMovimiento(item.cantidad)}
            </Text>
            <View style={{ flex: 1 }}>
              <Text style={estilos.texto}>{item.usuario}</Text>
              <Text style={estilos.textoSecundario}>{formatearFecha(item.fecha)}</Text>
            </View>
          </View>
        )}
      />
    </View>
  );
}

const propios = StyleSheet.create({
  titulo: {
    fontSize: 24,
    fontWeight: '800',
    color: colores.tinta,
  },
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    backgroundColor: colores.blanco,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colores.borde,
    padding: 14,
    marginBottom: 10,
  },
  cantidad: {
    width: 72,
    fontSize: 26,
    fontWeight: '800',
  },
});
