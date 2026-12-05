// HomeScreen.js - pantalla de inicio después del login

// Alumno: Elías Martínez
// El botón de escanear va abajo y grande, para poder pulsarlo con el pulgar.

import { useCallback, useContext, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SesionContext } from '../sesion';
import { colores, estilos } from '../tema';
import Boton from '../Boton';
import { getUrlBase, listarIncidencias, listarMaquinas } from '../api';

export default function HomeScreen({ navigation }) {
  const { sesion, cerrarSesion } = useContext(SesionContext);
  const insets = useSafeAreaInsets();
  const esAdmin = sesion.rol === 'administrador';
  const [numMias, setNumMias] = useState(null); // cuántas máquinas tengo cogidas (null = aún no se sabe)
  const [numPendientes, setNumPendientes] = useState(null); // incidencias sin resolver (solo administrador)

  // cada vez que se vuelve a ver el inicio actualizo los números de los botones
  useFocusEffect(
    useCallback(() => {
      listarMaquinas({ mias: true })
        .then((lista) => setNumMias(lista.length))
        .catch(() => setNumMias(null)); // si falla no pasa nada, el botón sale sin número
      if (esAdmin) {
        listarIncidencias(false)
          .then((lista) => setNumPendientes(lista.length))
          .catch(() => setNumPendientes(null));
      }
    }, [esAdmin])
  );

  return (
    <ScrollView
      style={estilos.pantalla}
      contentContainerStyle={{ flexGrow: 1, paddingTop: insets.top + 32, paddingBottom: insets.bottom + 20, paddingHorizontal: 24 }}
    >
      {/* arriba: quién ha entrado */}
      <View>
        <Text style={estilos.titulo}>Hola, {sesion.nombre}</Text>
        <Text style={[estilos.textoSecundario, { marginTop: 6 }]}>{esAdmin ? 'Administrador' : 'Operario'}</Text>
      </View>

      {/* en medio: el botón principal, que es lo que más se usa */}
      <View style={{ flex: 1, justifyContent: 'flex-end', paddingVertical: 20, minHeight: 190 }}>
        <Boton
          texto="Escanear QR"
          tipo="acento"
          onPress={() => navigation.navigate('Escaner')}
          style={propios.botonEscanear}
          estiloTexto={{ fontSize: 28 }}
        />
      </View>

      {/* solo el administrador: estado del almacén e incidencias */}
      {esAdmin && (
        <View style={{ flexDirection: 'row', gap: 12, marginBottom: 12 }}>
          <Boton texto="Almacén" onPress={() => navigation.navigate('Almacen')} style={{ flex: 1 }} />
          <Boton
            texto={numPendientes === null ? 'Incidencias' : 'Incidencias (' + numPendientes + ')'}
            onPress={() => navigation.navigate('Incidencias')}
            style={{ flex: 1 }}
          />
        </View>
      )}

      {/* abajo: mis máquinas, cerrar sesión y la dirección del servidor */}
      <Boton
        texto={numMias === null ? 'Mis máquinas' : 'Mis máquinas (' + numMias + ')'}
        onPress={() => navigation.navigate('MisMaquinas')}
        style={{ marginBottom: 12 }}
      />
      <Boton texto="Cerrar sesión" tipo="secundario" onPress={cerrarSesion} />
      <Text style={[estilos.textoSecundario, { marginTop: 12, textAlign: 'center', fontSize: 13 }]}>
        Servidor: {getUrlBase()}
      </Text>
    </ScrollView>
  );
}

const propios = StyleSheet.create({
  botonEscanear: {
    minHeight: 150, // botón muy grande
    borderRadius: 20,
    backgroundColor: colores.amarillo,
  },
});
