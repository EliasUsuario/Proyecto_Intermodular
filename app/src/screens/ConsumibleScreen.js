// ConsumibleScreen.js - ficha de un consumible con los botones +1 / -1
// Alumno: Elías Martínez
//
// Se llega aquí al escanear un QR de consumible (CON-...). 
// Los botones están abajo, grandes, porque es lo que más se usa en el taller. 
// Cada pulsación manda una petición a la API y la pantalla se actualiza con el stock nuevo que devuelve.

import { useContext, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SesionContext } from '../sesion';
import { moverStock } from '../api';
import Boton from '../Boton';
import { colores, estilos } from '../tema';
import { cantidadConUnidad } from '../formato';

export default function ConsumibleScreen({ route, navigation }) {
  const { datos, textoVolver } = route.params; // el consumible y (si viene de una lista) el texto del botón de volver
  const { sesion } = useContext(SesionContext);
  const insets = useSafeAreaInsets();
  const esAdmin = sesion.rol === 'administrador';

  // el stock empieza con lo que dijo la API al escanear y se actualiza con cada movimiento
  const [stockActual, setStockActual] = useState(datos.stock_actual);
  const [stockReservado, setStockReservado] = useState(datos.stock_reservado);
  const [enviando, setEnviando] = useState(false); // true mientras espero a la API
  const [mensaje, setMensaje] = useState(''); // confirmación en verde
  const [error, setError] = useState(''); // error en rojo
  const [verCantidad, setVerCantidad] = useState(false); // apartado "Otra cantidad"
  const [cantidadTexto, setCantidadTexto] = useState('');

  const disponible = stockActual - stockReservado; // lo que se puede coger de verdad
  const stockBajo = stockActual < datos.stock_minimo; // misma regla que usa la API

  // cantidad positiva = añadir stock, negativa = gastar
  async function mover(cantidad) {
    if (enviando) {
      return; // ya hay una petición en marcha
    }
    setEnviando(true);
    setError('');
    setMensaje('');
    try {
      const respuesta = await moverStock(datos.id_articulo, cantidad);
      setStockActual(respuesta.stock_actual);
      setStockReservado(respuesta.stock_reservado);
      const accion = cantidad < 0 ? 'Restado ' : 'Añadido ';
      setMensaje(accion + cantidadConUnidad(Math.abs(cantidad), datos.unidad_medida) + '.');
    } catch (e) {
      setError(e.message); // por ejemplo "No hay stock suficiente..."
    } finally {
      setEnviando(false);
    }
  }

  // botones Restar / Sumar del apartado "Otra cantidad"
  // signo es -1 para restar y 1 para sumar
  function moverOtraCantidad(signo) {
    const texto = cantidadTexto.trim();
    if (!/^\d{1,5}$/.test(texto) || parseInt(texto, 10) < 1) {
      setMensaje('');
      setError('Escribe una cantidad entera entre 1 y 99999.');
      return;
    }
    setCantidadTexto('');
    mover(signo * parseInt(texto, 10));
  }

  return (
    <KeyboardAvoidingView style={estilos.pantalla} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      {/* parte de arriba: qué es y cuánto queda */}
      <ScrollView contentContainerStyle={{ padding: 24 }} keyboardShouldPersistTaps="handled">
        <Text style={propios.nombre}>{datos.nombre}</Text>
        <Text style={estilos.textoSecundario}>{datos.categoria || 'Sin categoría'}</Text>

        <Text style={propios.cifra} accessibilityLabel={disponible + ' ' + datos.unidad_medida + ' disponibles'}>
          {disponible} <Text style={propios.unidad}>{datos.unidad_medida} disponibles</Text>
        </Text>

        {stockReservado > 0 && (
          <Text style={estilos.textoSecundario}>
            Hay {stockActual} en total y {stockReservado} están reservados por gerencia.
          </Text>
        )}

        {stockBajo && (
          <View style={[estilos.cajaError, { marginTop: 14 }]}>
            <Text style={[estilos.textoError, { fontWeight: '700' }]}>Stock bajo</Text>
            <Text style={estilos.textoError}>
              Quedan {stockActual} y el mínimo es {datos.stock_minimo}. Avisa al administrador para reponer.
            </Text>
          </View>
        )}

        {mensaje !== '' && (
          <View style={[propios.cajaOk, { marginTop: 14 }]}>
            <Text style={propios.textoOk}>{mensaje}</Text>
          </View>
        )}
        {error !== '' && (
          <View style={[estilos.cajaError, { marginTop: 14 }]}>
            <Text style={estilos.textoError}>{error}</Text>
          </View>
        )}

        <Text style={[estilos.textoSecundario, { marginTop: 18, fontSize: 13 }]}>Código {datos.codigo_qr}</Text>
      </ScrollView>

      {/* parte de abajo: los botones, cerca del pulgar */}
      <View style={[propios.panel, { paddingBottom: insets.bottom + 16 }]}>
        {verCantidad && (
          <View style={{ marginBottom: 12 }}>
            <TextInput
              style={estilos.input}
              value={cantidadTexto}
              onChangeText={setCantidadTexto}
              keyboardType="number-pad"
              accessibilityLabel="Cantidad"
              placeholder={'Cantidad (' + datos.unidad_medida + ')'}
              placeholderTextColor={colores.gris}
            />
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}>
              <Boton texto="Restar" tipo="acento" onPress={() => moverOtraCantidad(-1)} deshabilitado={enviando} style={{ flex: 1 }} />
              <Boton texto="Sumar" onPress={() => moverOtraCantidad(1)} deshabilitado={enviando} style={{ flex: 1 }} />
            </View>
          </View>
        )}

        {/* los dos botones rápidos: gastar uno (el más habitual) y añadir uno */}
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <Boton
            texto="-1"
            etiqueta="Restar uno"
            tipo="acento"
            onPress={() => mover(-1)}
            deshabilitado={enviando}
            style={propios.botonRapido}
            estiloTexto={propios.textoRapido}
          />
          <Boton
            texto="+1"
            etiqueta="Sumar uno"
            onPress={() => mover(1)}
            deshabilitado={enviando}
            style={propios.botonRapido}
            estiloTexto={propios.textoRapido}
          />
        </View>

        <Pressable onPress={() => setVerCantidad(!verCantidad)} style={{ paddingVertical: 14, alignItems: 'center' }}>
          <Text style={[estilos.texto, { textDecorationLine: 'underline' }]}>
            {verCantidad ? 'Ocultar otra cantidad' : 'Otra cantidad'}
          </Text>
        </Pressable>

        <View style={{ flexDirection: 'row', gap: 12 }}>
          <Boton texto={textoVolver || 'Escanear otro'} tipo="secundario" onPress={() => navigation.goBack()} style={{ flex: 1 }} />
          {esAdmin && (
            <Boton
              texto="Ver histórico"
              tipo="secundario"
              onPress={() => navigation.navigate('Historial', { idArticulo: datos.id_articulo, nombre: datos.nombre })}
              style={{ flex: 1 }}
            />
          )}
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const propios = StyleSheet.create({
  nombre: {
    fontSize: 28,
    fontWeight: '800',
    color: colores.tinta,
  },
  cifra: {
    fontSize: 64,
    fontWeight: '800',
    color: colores.tinta,
    marginTop: 18,
    marginBottom: 6,
  },
  unidad: {
    fontSize: 20,
    fontWeight: '500',
    color: colores.gris,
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
  panel: {
    backgroundColor: colores.blanco,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    borderColor: colores.borde,
    paddingTop: 18,
    paddingHorizontal: 20,
  },
  botonRapido: {
    flex: 1,
    minHeight: 96, // muy grandes para pulsarlos rápido y con una mano
    borderRadius: 18,
  },
  textoRapido: {
    fontSize: 36,
    fontWeight: '800',
  },
});
