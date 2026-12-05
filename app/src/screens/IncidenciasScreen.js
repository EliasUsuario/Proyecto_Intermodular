// IncidenciasScreen.js - incidencias de las máquinas (solo administrador)

// Alumno: Elías Martínez

// Las incidencias las crean los operarios al devolver una máquina con daños.
// Al resolver una, la API deja la máquina otra vez como "disponible".

import { useCallback, useState } from 'react';
import { Alert, FlatList, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { listarIncidencias, resolverIncidencia } from '../api';
import Boton from '../Boton';
import Selector from '../Selector';
import { colores, estilos } from '../tema';
import { formatearFecha } from '../formato';

export default function IncidenciasScreen() {
  const insets = useSafeAreaInsets();
  const [resueltas, setResueltas] = useState(false); // false = pendientes, true = resueltas
  const [incidencias, setIncidencias] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [resolviendo, setResolviendo] = useState(false); // true mientras espero a la API
  const [mensaje, setMensaje] = useState('');
  const [error, setError] = useState('');

  async function cargar() {
    setCargando(true);
    setError('');
    try {
      setIncidencias(await listarIncidencias(resueltas));
    } catch (e) {
      setError(e.message);
    } finally {
      setCargando(false);
    }
  }

  // se carga al abrir la pantalla y cada vez que cambio entre pendientes y resueltas
  useFocusEffect(
    useCallback(() => {
      cargar();
    }, [resueltas])
  );

  // pregunta antes de resolver, porque la máquina vuelve a estar disponible para todos
  function confirmar(incidencia) {
    Alert.alert(
      'Resolver incidencia',
      '¿Confirmas que "' + incidencia.maquina + '" (' + incidencia.codigo_qr + ') está revisada? Volverá a estar disponible.',
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Resolver', onPress: () => resolver(incidencia.id_incidencia) },
      ]
    );
  }

  async function resolver(id) {
    if (resolviendo) {
      return;
    }
    setResolviendo(true);
    setMensaje('');
    setError('');
    try {
      await resolverIncidencia(id);
      setMensaje('Incidencia resuelta. La máquina vuelve a estar disponible.');
      await cargar(); // recargo la lista para que desaparezca de las pendientes
    } catch (e) {
      setError(e.message);
    } finally {
      setResolviendo(false);
    }
  }

  return (
    <View style={estilos.pantalla}>
      <View style={{ paddingTop: 14 }}>
        <Selector
          opciones={[
            { valor: false, texto: 'Pendientes' },
            { valor: true, texto: 'Resueltas' },
          ]}
          valor={resueltas}
          onCambio={(valor) => {
            setMensaje('');
            setResueltas(valor);
          }}
        />
      </View>

      <FlatList
        data={incidencias}
        keyExtractor={(incidencia) => String(incidencia.id_incidencia)}
        refreshing={cargando}
        onRefresh={cargar} // tirar hacia abajo para actualizar
        contentContainerStyle={{ padding: 20, paddingBottom: insets.bottom + 20 }}
        ListHeaderComponent={
          <>
            {mensaje !== '' && (
              <View style={[propios.cajaOk, { marginBottom: 14 }]}>
                <Text style={propios.textoOk}>{mensaje}</Text>
              </View>
            )}
            {error !== '' && (
              <View style={[estilos.cajaError, { marginBottom: 14 }]}>
                <Text style={estilos.textoError}>{error}</Text>
              </View>
            )}
          </>
        }
        ListEmptyComponent={
          cargando || error !== '' ? null : (
            <Text style={estilos.textoSecundario}>
              {resueltas ? 'Todavía no hay incidencias resueltas.' : 'No hay incidencias pendientes.'}
            </Text>
          )
        }
        renderItem={({ item }) => (
          <View style={propios.tarjeta}>
            <Text style={propios.nombre}>{item.maquina}</Text>
            <Text style={estilos.textoSecundario}>
              {item.codigo_qr}
              {item.numero_serie ? ' · nº de serie ' + item.numero_serie : ''}
            </Text>
            <Text style={[estilos.texto, { marginTop: 10 }]}>{item.descripcion}</Text>
            <Text style={[estilos.textoSecundario, { marginTop: 8 }]}>
              Reportada por {item.reportada_por}
              {formatearFecha(item.fecha_reporte) !== '' ? ' el ' + formatearFecha(item.fecha_reporte) : ''}
            </Text>

            {item.resuelta ? (
              <Text style={[estilos.textoSecundario, { marginTop: 4 }]}>
                Resuelta por {item.resuelta_por || 'un administrador'}
                {formatearFecha(item.fecha_resolucion) !== '' ? ' el ' + formatearFecha(item.fecha_resolucion) : ''}
              </Text>
            ) : (
              <Boton
                texto="Marcar como resuelta"
                onPress={() => confirmar(item)}
                deshabilitado={resolviendo}
                style={{ marginTop: 14 }}
              />
            )}
          </View>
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
    padding: 16,
    marginBottom: 12,
  },
  nombre: {
    fontSize: 20,
    fontWeight: '800',
    color: colores.tinta,
  },
  cajaOk: {
    backgroundColor: '#E8F5E9',
    borderRadius: 12,
    padding: 14,
  },
  textoOk: {
    fontSize: 16,
    color: '#2E7D32',
    fontWeight: '600',
  },
});
