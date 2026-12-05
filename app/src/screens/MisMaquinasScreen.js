// MisMaquinasScreen.js - las máquinas que tengo cogidas ahora mismo

// Alumno: Elías Martínez
// Sirve para devolverlas sin tener que volver a escanear el QR.

import { useCallback, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { listarMaquinas } from '../api';
import Boton from '../Boton';
import { colores, estilos } from '../tema';
import { formatearFecha } from '../formato';

export default function MisMaquinasScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const [maquinas, setMaquinas] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  async function cargar() {
    setCargando(true);
    setError('');
    try {
      setMaquinas(await listarMaquinas({ mias: true }));
    } catch (e) {
      setError(e.message);
    } finally {
      setCargando(false);
    }
  }

  // se carga cada vez que se vuelve a ver la pantalla (por ejemplo después de devolver una)
  useFocusEffect(
    useCallback(() => {
      cargar();
    }, [])
  );

  return (
    <View style={estilos.pantalla}>
      <FlatList
        data={maquinas}
        keyExtractor={(maquina) => String(maquina.id_maquina)}
        refreshing={cargando}
        onRefresh={cargar} // tirar hacia abajo para actualizar
        contentContainerStyle={{ padding: 20, paddingBottom: insets.bottom + 20 }}
        ListHeaderComponent={
          error !== '' ? (
            <View style={[estilos.cajaError, { marginBottom: 14 }]}>
              <Text style={estilos.textoError}>{error}</Text>
            </View>
          ) : null
        }
        ListEmptyComponent={
          cargando || error !== '' ? null : (
            <View>
              <Text style={estilos.texto}>No tienes ninguna máquina cogida.</Text>
              <Boton
                texto="Escanear QR"
                tipo="acento"
                onPress={() => navigation.navigate('Escaner')}
                style={{ marginTop: 20 }}
              />
            </View>
          )
        }
        renderItem={({ item }) => (
          <Pressable
            onPress={() => navigation.navigate('Maquina', { datos: item, textoVolver: 'Volver a mis máquinas' })}
            accessibilityRole="button"
            accessibilityLabel={'Abrir ' + item.nombre}
            style={({ pressed }) => [propios.tarjeta, pressed && { opacity: 0.85 }]}
          >
            <Text style={propios.nombre}>{item.nombre}</Text>
            {item.numero_serie ? <Text style={estilos.textoSecundario}>Nº de serie {item.numero_serie}</Text> : null}
            {formatearFecha(item.fecha_salida) !== '' ? (
              <Text style={estilos.textoSecundario}>Desde el {formatearFecha(item.fecha_salida)}</Text>
            ) : null}
            <Text style={propios.devolver}>Toca para devolverla</Text>
          </Pressable>
        )}
      />
    </View>
  );
}

const propios = StyleSheet.create({
  tarjeta: {
    backgroundColor: colores.blanco,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colores.borde,
    padding: 18,
    marginBottom: 12,
  },
  nombre: {
    fontSize: 22,
    fontWeight: '800',
    color: colores.tinta,
  },
  devolver: {
    marginTop: 10,
    fontSize: 16,
    fontWeight: '700',
    color: colores.azul,
  },
});
